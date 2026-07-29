"use strict";
// src/main/main.ts
// Ponto de entrada — gerencia 3 estados de janela: hidden | bar | expanded
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
const logger_1 = require("../common/logger");
// ─── Estado global ────────────────────────────────────────────────────────────
let launcherWindow = null;
let windowState = 'hidden';
let activeProvider = null; // provider com sessão ativa no webview
// ─── Dimensões base ───────────────────────────────────────────────────────────
const BAR_WIDTH = 800;
const BAR_HEIGHT = 64;
function getDisplay() {
    return electron_1.screen.getPrimaryDisplay().workAreaSize;
}
// ─── Criação da janela ────────────────────────────────────────────────────────
function createLauncherWindow() {
    const reqId = (0, logger_1.nextRequestId)();
    const { width, height } = getDisplay();
    (0, logger_1.log)(reqId, 'Main', `Criando janela — resolução: ${width}x${height}, posição: ${Math.round(width / 2 - BAR_WIDTH / 2)},${Math.round(height * 0.25)}`);
    launcherWindow = new electron_1.BrowserWindow({
        width: BAR_WIDTH,
        height: BAR_HEIGHT,
        x: Math.round(width / 2 - BAR_WIDTH / 2),
        y: Math.round(height * 0.25),
        frame: false,
        transparent: true,
        alwaysOnTop: true,
        resizable: false,
        skipTaskbar: true,
        show: false,
        webPreferences: {
            preload: path_1.default.join(__dirname, '../ui/preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            webviewTag: true,
        },
    });
    if (process.platform === 'win32') {
        launcherWindow.setBackgroundMaterial('acrylic');
        (0, logger_1.log)(reqId, 'Main', 'Efeito Acrylic aplicado (Windows 11)');
    }
    launcherWindow.loadFile(path_1.default.join(__dirname, '../ui/index.html'));
    (0, logger_1.log)(reqId, 'Main', 'Janela criada e HTML carregado.');
}
// ─── Transições de estado da janela ──────────────────────────────────────────
function goToBar(reqId) {
    if (!launcherWindow)
        return;
    const { width, height } = getDisplay();
    (0, logger_1.log)(reqId, 'Main', `Transição -> bar (activeProvider: ${activeProvider ?? 'nenhum'})`);
    launcherWindow.setBounds({
        x: Math.round(width / 2 - BAR_WIDTH / 2),
        y: Math.round(height * 0.25),
        width: BAR_WIDTH,
        height: BAR_HEIGHT,
    });
    launcherWindow.setAlwaysOnTop(true);
    launcherWindow.show();
    launcherWindow.focus();
    windowState = 'bar';
    // Notifica o renderer sobre o estado atual
    launcherWindow.webContents.send('state:change', { state: 'bar', activeProvider });
}
function goToExpanded(reqId) {
    if (!launcherWindow)
        return;
    const { width, height } = getDisplay();
    (0, logger_1.log)(reqId, 'Main', `Transição -> expanded (activeProvider: ${activeProvider ?? 'nenhum'})`);
    launcherWindow.setBounds({
        x: Math.round(width / 2 - BAR_WIDTH / 2),
        y: 0,
        width: BAR_WIDTH,
        height: height,
    });
    launcherWindow.setAlwaysOnTop(false);
    launcherWindow.show();
    launcherWindow.focus();
    windowState = 'expanded';
    launcherWindow.webContents.send('state:change', { state: 'expanded', activeProvider });
}
function goToHidden(reqId) {
    if (!launcherWindow)
        return;
    (0, logger_1.log)(reqId, 'Main', 'Transição -> hidden');
    launcherWindow.hide();
    windowState = 'hidden';
}
// ─── Ctrl+Space: lógica de toggle por estado ─────────────────────────────────
function onHotkey() {
    const reqId = (0, logger_1.nextRequestId)();
    (0, logger_1.log)(reqId, 'Main', `Ctrl+Space pressionado — estado atual: ${windowState}`);
    switch (windowState) {
        case 'hidden':
            // Sem sessão ativa: abre a barra de pesquisa
            goToBar(reqId);
            break;
        case 'bar':
            // Tem sessão ativa: retoma o webview expandido
            if (activeProvider) {
                goToExpanded(reqId);
            }
            else {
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
electron_1.ipcMain.on('window:expand', (_event, data) => {
    const reqId = (0, logger_1.nextRequestId)();
    (0, logger_1.log)(reqId, 'Main/IPC', `window:expand recebido para provider: ${data.provider}`);
    activeProvider = data.provider;
    goToExpanded(reqId);
});
// Renderer pede para colapsar (Esc ou sessão encerrada)
electron_1.ipcMain.on('window:collapse', (_event, data) => {
    const reqId = (0, logger_1.nextRequestId)();
    (0, logger_1.log)(reqId, 'Main/IPC', `window:collapse recebido (keepSession: ${data?.keepSession})`);
    if (!data?.keepSession) {
        activeProvider = null;
    }
    goToBar(reqId);
});
// Renderer informa que a sessão do webview foi encerrada
electron_1.ipcMain.on('session:ended', () => {
    const reqId = (0, logger_1.nextRequestId)();
    (0, logger_1.log)(reqId, 'Main/IPC', 'session:ended recebido — limpando activeProvider');
    activeProvider = null;
});
// ─── App Events ───────────────────────────────────────────────────────────────
electron_1.app.whenReady().then(() => {
    const reqId = (0, logger_1.nextRequestId)();
    (0, logger_1.log)(reqId, 'Main', `App pronto — plataforma: ${process.platform}, versão Electron: ${process.versions.electron}`);
    createLauncherWindow();
    const shortcutOk = electron_1.globalShortcut.register('CommandOrControl+Space', onHotkey);
    if (shortcutOk) {
        (0, logger_1.log)(reqId, 'Main', 'Atalho global Ctrl+Space registrado com sucesso.');
    }
    else {
        (0, logger_1.logError)(reqId, 'Main', 'FALHA ao registrar Ctrl+Space — pode estar em uso por outro app.');
    }
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0) {
            (0, logger_1.log)(reqId, 'Main', 'App reativado — recriando janela.');
            createLauncherWindow();
        }
    });
});
electron_1.app.on('will-quit', () => {
    const reqId = (0, logger_1.nextRequestId)();
    (0, logger_1.log)(reqId, 'Main', 'App encerrando — liberando atalhos globais.');
    electron_1.globalShortcut.unregisterAll();
});
electron_1.app.on('window-all-closed', () => {
    const reqId = (0, logger_1.nextRequestId)();
    (0, logger_1.log)(reqId, 'Main', 'Todas as janelas fechadas.');
    if (process.platform !== 'darwin')
        electron_1.app.quit();
});
