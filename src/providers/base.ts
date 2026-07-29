// src/providers/base.ts
// Classe base abstrata para todos os Providers de IA

import { chromium, BrowserContext, Page } from 'playwright';
import path from 'path';
import { StateMachine } from '../state/machine';
import { SessionState } from '../common/types';
import { isAuthenticated, markAuthenticated } from '../common/config';

export abstract class BaseProvider {
    protected context: BrowserContext | null = null;
    protected page: Page | null = null;
    protected machine: StateMachine = new StateMachine();

    // Cada provider define a URL de entrada e o seletor do campo de texto
    abstract readonly url: string;
    abstract readonly textareaSelector: string;
    abstract readonly providerName: string;

    getState(): SessionState {
        return this.machine.getState();
    }

    async start(userDataDir: string): Promise<void> {
        this.machine.transition('starting');

        // Pasta de dados do usuário por provider, para manter cookies e sessão
        const profilePath = path.join(userDataDir, this.providerName);

        this.context = await chromium.launchPersistentContext(profilePath, {
            headless: false,
            // Iniciar a janela fora da tela para ficar invisível ao usuário
            args: [
                '--window-position=-10000,0',
                '--window-size=1280,800',
                '--disable-extensions',
                '--no-default-browser-check',
            ],
        });

        this.machine.transition('loading');

        this.page = this.context.pages()[0] || await this.context.newPage();
        await this.page.goto(this.url, { waitUntil: 'domcontentloaded' });

        const alreadyAuthenticated = isAuthenticated(this.providerName);

        if (!alreadyAuthenticated) {
            // Primeiro acesso: traz a janela imediatamente para o usuário fazer login
            console.log(`[${this.providerName}] Primeiro acesso detectado. Abrindo janela para login manual.`);
            await this.bringToFront();

            // Espera o campo de texto aparecer (usuário fez login e chegou no chat)
            await this.page.waitForSelector(this.textareaSelector, { timeout: 0 });

            // Login concluído — marca como autenticado para as próximas vezes
            markAuthenticated(this.providerName);
            console.log(`[${this.providerName}] Login concluído. Autenticação registrada.`);
        } else {
            // Já autenticado: espera o campo de texto normalmente (fluxo rápido)
            console.log(`[${this.providerName}] Já autenticado. Aguardando carregamento da página...`);
            try {
                await this.page.waitForSelector(this.textareaSelector, { timeout: 15000 });
            } catch (err) {
                // Se falhou mesmo autenticado, pode ser que a sessão expirou
                console.log(`[${this.providerName}] Sessão pode ter expirado. Abrindo para re-login.`);
                await this.bringToFront();
                await this.page.waitForSelector(this.textareaSelector, { timeout: 0 });
                markAuthenticated(this.providerName);
            }
        }

        this.machine.transition('ready');
    }

    async sendPrompt(text: string): Promise<void> {
        if (!this.page) throw new Error(`[${this.providerName}] Provider não iniciado`);
        this.machine.transition('busy');

        const element = await this.page.$(this.textareaSelector);
        if (!element) throw new Error(`[${this.providerName}] Campo de texto não encontrado`);

        await element.click();

        // Verifica se é contenteditable (como o Claude usa) ou um textarea nativo
        const isContentEditable = await element.evaluate(el => el.getAttribute('contenteditable') === 'true');

        if (isContentEditable) {
            // Para contenteditable, precisamos usar keyboard.type
            await this.page.keyboard.type(text);
        } else {
            // Para textarea nativo, fill é mais confiável
            await element.fill(text);
        }

        await this.page.keyboard.press('Enter');

        this.machine.transition('ready');
    }

    // Traz a janela do Playwright para o primeiro plano
    async bringToFront(): Promise<void> {
        if (!this.page || !this.context) return;
        
        try {
            // Usar o Chrome DevTools Protocol para mover a janela de volta para a tela visível
            const session = await this.context.newCDPSession(this.page);
            const { windowId } = await session.send('Browser.getWindowForTarget');
            await session.send('Browser.setWindowBounds', {
                windowId,
                bounds: { windowState: 'normal', left: 100, top: 100, width: 1280, height: 800 }
            });
        } catch (e) {
            console.error(`[${this.providerName}] Erro ao mover a janela:`, e);
        }
        
        await this.page.bringToFront();
    }

    async stop(): Promise<void> {
        if (this.machine.canTransition('closing')) {
            this.machine.transition('closing');
        }
        try {
            await this.context?.close();
        } catch (e) {
            // Ignorar erros ao fechar
        }
        this.context = null;
        this.page = null;
        this.machine.reset();
    }
}
