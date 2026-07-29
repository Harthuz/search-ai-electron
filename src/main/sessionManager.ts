// src/main/sessionManager.ts
// Gerencia qual IA está ativa no momento, garantindo que só existe UMA viva por vez.

import path from 'path';
import { app } from 'electron';
import { BaseProvider } from '../providers/base';
import { ChatGPTProvider } from '../providers/chatgpt';
import { ClaudeProvider } from '../providers/claude';
import { ProviderName } from '../common/types';

// Pasta de dados do usuário onde serão guardados os perfis/cookies do Playwright
const USER_DATA_DIR = path.join(app.getPath('userData'), 'browser-profiles');

// Mapa de factories de providers
const PROVIDERS: Record<ProviderName, () => BaseProvider> = {
    chatgpt: () => new ChatGPTProvider(),
    claude:  () => new ClaudeProvider(),
};

export class SessionManager {
    private current: BaseProvider | null = null;
    private currentName: ProviderName | null = null;

    // Token de cancelamento: se o requestId mudar antes de start() terminar, abortamos
    private requestId = 0;

    // Cache: guarda o provider por X segundos após ser trocado, evitando reinicializar
    private cacheTimer: ReturnType<typeof setTimeout> | null = null;
    private cached: { provider: BaseProvider; name: ProviderName } | null = null;
    private readonly CACHE_TTL_MS = 60_000; // 60 segundos

    onStatusChange?: (status: string) => void;

    private emit(msg: string) {
        console.log(`[SessionManager] ${msg}`);
        this.onStatusChange?.(msg);
    }

    async switch(name: ProviderName): Promise<void> {
        // Incrementa o request ID para invalidar qualquer start() anterior em andamento
        const myRequest = ++this.requestId;

        this.emit(`Trocando para: ${name}`);

        // Verificar se existe no cache
        if (this.cached && this.cached.name === name) {
            this.emit(`${name} encontrado no cache, reutilizando.`);
            // Limpar o timer de expiração do cache pois vamos usá-lo
            if (this.cacheTimer) clearTimeout(this.cacheTimer);
            this.cacheTimer = null;

            // Fechar o atual se for diferente
            if (this.current && this.currentName !== name) {
                await this.closeCurrentWithCache();
            }

            this.current = this.cached.provider;
            this.currentName = this.cached.name;
            this.cached = null;
            return;
        }

        // Fechar o atual (com cache) antes de iniciar o novo
        if (this.current) {
            await this.closeCurrentWithCache();
        }

        // Criar e iniciar o novo provider
        const provider = PROVIDERS[name]();
        this.emit(`Iniciando ${name}...`);

        try {
            await provider.start(USER_DATA_DIR);
        } catch (err) {
            // Se o token de request mudou, ignora o resultado
            if (myRequest !== this.requestId) {
                this.emit(`Início de ${name} cancelado (request desatualizado).`);
                await provider.stop().catch(() => {});
                return;
            }
            throw err;
        }

        // Verificar novamente se ainda somos o request mais recente
        if (myRequest !== this.requestId) {
            this.emit(`Início de ${name} cancelado após loading.`);
            await provider.stop().catch(() => {});
            return;
        }

        this.current = provider;
        this.currentName = name;
        this.emit(`${name} pronto.`);
    }

    async sendPrompt(text: string): Promise<void> {
        if (!this.current) throw new Error('Nenhuma IA ativa.');
        await this.current.sendPrompt(text);
    }

    // Traz a janela do Playwright para frente (usado durante a transição visual)
    async bringToFront(): Promise<void> {
        await this.current?.bringToFront();
    }

    getState() {
        return this.current?.getState() ?? 'idle';
    }

    getCurrentName(): ProviderName | null {
        return this.currentName;
    }

    // Fecha o provider atual e o coloca no cache temporariamente
    private async closeCurrentWithCache(): Promise<void> {
        if (!this.current || !this.currentName) return;

        // Se o cache já tiver outro provider, fechar o antigo definitivamente
        if (this.cached) {
            this.emit(`Descartando ${this.cached.name} do cache.`);
            await this.cached.provider.stop().catch(() => {});
            if (this.cacheTimer) clearTimeout(this.cacheTimer);
        }

        const toCache = { provider: this.current, name: this.currentName };
        this.cached = toCache;

        this.emit(`Mantendo ${this.currentName} no cache por ${this.CACHE_TTL_MS / 1000}s.`);

        this.cacheTimer = setTimeout(async () => {
            if (this.cached === toCache) {
                this.emit(`Cache de ${toCache.name} expirado. Fechando.`);
                await toCache.provider.stop().catch(() => {});
                this.cached = null;
                this.cacheTimer = null;
            }
        }, this.CACHE_TTL_MS);

        this.current = null;
        this.currentName = null;
    }

    // Encerra tudo ao fechar o app
    async dispose(): Promise<void> {
        if (this.cacheTimer) clearTimeout(this.cacheTimer);
        await this.current?.stop().catch(() => {});
        await this.cached?.provider.stop().catch(() => {});
    }
}
