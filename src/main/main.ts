// src/main/main.ts
// Ponto de entrada — gerencia 3 estados de janela: hidden | bar | expanded

import { app, BrowserWindow, globalShortcut, ipcMain, screen } from 'electron';
import path from 'path';
import { log, logError, nextRequestId } from '../common/logger';

// ─── Tipos ────────────────────────────────────────────────────────────────────
type WindowState = 'hidden' | 'bar' | 'expanded';

// ─── Estado global ────────────────────────────────────────────────────────────
let launcherWindow: BrowserWindow | null = null;
let windowState: WindowState = 'hidden';
let activeProvider: string | null = null; // provider com sessão ativa no webview

// ─── Dimensões base ───────────────────────────────────────────────────────────
const BAR_WIDTH  = 800;
const BAR_HEIGHT = 64;

function getDisplay() {
    return screen.getPrimaryDisplay().workAreaSize;
}

// ─── Criação da janela ────────────────────────────────────────────────────────
function createLauncherWindow(): void {
    const reqId = nextRequestId();
    const { width, height } = getDisplay();
    log(reqId, 'Main', `Criando janela — resolução: ${width}x${height}, posição: ${Math.round(width / 2 - BAR_WIDTH / 2)},${Math.round(height * 0.25)}`);

    launcherWindow = new BrowserWindow({
        width:  BAR_WIDTH,
        height: BAR_HEIGHT,
        x: Math.round(width / 2 - BAR_WIDTH / 2),
        y: Math.round(height * 0.25),
        frame:       false,
        transparent: true,
        alwaysOnTop: true,
        resizable:   false,
        skipTaskbar: true,
        show:        false,
        webPreferences: {
            preload:          path.join(__dirname, '../ui/preload.js'),
            contextIsolation: true,
            nodeIntegration:  false,
            webviewTag:       true,
        },
    });

    if (process.platform === 'win32') {
        launcherWindow.setBackgroundMaterial('acrylic');
        log(reqId, 'Main', 'Efeito Acrylic aplicado (Windows 11)');
    }

    launcherWindow.loadFile(path.join(__dirname, '../ui/index.html'));
    log(reqId, 'Main', 'Janela criada e HTML carregado.');
}

// ─── Transições de estado da janela ──────────────────────────────────────────

function goToBar(reqId: number): void {
    if (!launcherWindow) return;
    const { width, height } = getDisplay();

    log(reqId, 'Main', `Transição -> bar (activeProvider: ${activeProvider ?? 'nenhum'})`);

    launcherWindow.setBounds({
        x:      Math.round(width / 2 - BAR_WIDTH / 2),
        y:      Math.round(height * 0.25),
        width:  BAR_WIDTH,
        height: BAR_HEIGHT,
    });
    launcherWindow.setAlwaysOnTop(true);
    launcherWindow.show();
    launcherWindow.focus();

    windowState = 'bar';
    // Notifica o renderer sobre o estado atual
    launcherWindow.webContents.send('state:change', { state: 'bar', activeProvider });
}

function goToExpanded(reqId: number): void {
    if (!launcherWindow) return;
    const { width, height } = getDisplay();

    log(reqId, 'Main', `Transição -> expanded (activeProvider: ${activeProvider ?? 'nenhum'})`);

    launcherWindow.setBounds({
        x:      Math.round(width / 2 - BAR_WIDTH / 2),
        y:      0,
        width:  BAR_WIDTH,
        height: height,
    });
    launcherWindow.setAlwaysOnTop(false);
    launcherWindow.show();
    launcherWindow.focus();

    windowState = 'expanded';
    launcherWindow.webContents.send('state:change', { state: 'expanded', activeProvider });
}

function goToHidden(reqId: number): void {
    if (!launcherWindow) return;
    log(reqId, 'Main', 'Transição -> hidden');
    launcherWindow.hide();
    windowState = 'hidden';
}

// ─── Ctrl+Space: lógica de toggle por estado ─────────────────────────────────

function onHotkey(): void {
    const reqId = nextRequestId();
    log(reqId, 'Main', `Ctrl+Space pressionado — estado atual: ${windowState}`);

    switch (windowState) {
        case 'hidden':
            // Sem sessão ativa: abre a barra de pesquisa
            goToBar(reqId);
            break;

        case 'bar':
            // Tem sessão ativa: retoma o webview expandido
            if (activeProvider) {
                goToExpanded(reqId);
            } else {
                // Sem sessão: esconde o app
                goToHidden(reqId);
            }
            break;

        case 'expanded':
            // Minimiza para a barra de pesquisa (webview continua vivo no DOM)
            goToBar(reqId);
            break;
    }
}

// ─── IPC: Renderer -> Main ────────────────────────────────────────────────────

// Renderer pede para expandir (Enter pressionado)
ipcMain.on('window:expand', (_event, data: { provider: string }) => {
    const reqId = nextRequestId();
    log(reqId, 'Main/IPC', `window:expand recebido para provider: ${data.provider}`);
    activeProvider = data.provider;
    goToExpanded(reqId);
});

// Renderer pede para colapsar (Esc ou sessão encerrada)
ipcMain.on('window:collapse', (_event, data?: { keepSession?: boolean }) => {
    const reqId = nextRequestId();
    log(reqId, 'Main/IPC', `window:collapse recebido (keepSession: ${data?.keepSession})`);

    if (!data?.keepSession) {
        activeProvider = null;
    }

    goToBar(reqId);
});

// Renderer informa que a sessão do webview foi encerrada
ipcMain.on('session:ended', () => {
    const reqId = nextRequestId();
    log(reqId, 'Main/IPC', 'session:ended recebido — limpando activeProvider');
    activeProvider = null;
});

// ─── App Events ───────────────────────────────────────────────────────────────

app.whenReady().then(() => {
    const reqId = nextRequestId();
    log(reqId, 'Main', `App pronto — plataforma: ${process.platform}, versão Electron: ${process.versions.electron}`);

    createLauncherWindow();

    const shortcutOk = globalShortcut.register('CommandOrControl+Space', onHotkey);
    if (shortcutOk) {
        log(reqId, 'Main', 'Atalho global Ctrl+Space registrado com sucesso.');
    } else {
        logError(reqId, 'Main', 'FALHA ao registrar Ctrl+Space — pode estar em uso por outro app.');
    }

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            log(reqId, 'Main', 'App reativado — recriando janela.');
            createLauncherWindow();
        }
    });
});

app.on('will-quit', () => {
    const reqId = nextRequestId();
    log(reqId, 'Main', 'App encerrando — liberando atalhos globais.');
    globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
    const reqId = nextRequestId();
    log(reqId, 'Main', 'Todas as janelas fechadas.');
    if (process.platform !== 'darwin') app.quit();
});
