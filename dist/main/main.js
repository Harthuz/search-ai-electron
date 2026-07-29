"use strict";
// src/main/main.ts
// Ponto de entrada do processo principal do Electron
// Arquitetura com WebView embutido (sem Playwright externo)
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
let launcherWindow = null;
let isExpanded = false;
function createLauncherWindow() {
    const primaryDisplay = electron_1.screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    launcherWindow = new electron_1.BrowserWindow({
        width: 800,
        height: 64,
        x: Math.round(width / 2 - 400),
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
            webviewTag: true, // Habilita o uso de <webview> no renderer
        },
    });
    if (process.platform === 'win32') {
        launcherWindow.setBackgroundMaterial('acrylic');
    }
    launcherWindow.loadFile(path_1.default.join(__dirname, '../ui/index.html'));
}
function showLauncher() {
    if (!launcherWindow)
        return;
    if (!isExpanded) {
        // Reposiciona no centro ao mostrar no estado idle
        const primaryDisplay = electron_1.screen.getPrimaryDisplay();
        const { width, height } = primaryDisplay.workAreaSize;
        launcherWindow.setBounds({
            x: Math.round(width / 2 - 400),
            y: Math.round(height * 0.25),
            width: 800,
            height: 64,
        });
    }
    launcherWindow.show();
    launcherWindow.focus();
}
function hideLauncher() {
    if (!launcherWindow)
        return;
    launcherWindow.hide();
}
// ---- IPC: Renderer -> Main ----
// Expandir janela para tela cheia vertical (quando o usuário pressionou Enter)
electron_1.ipcMain.on('window:expand', () => {
    if (!launcherWindow)
        return;
    isExpanded = true;
    const primaryDisplay = electron_1.screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    // Expande para 100% da altura da tela, mantendo largura e centralizado
    launcherWindow.setBounds({
        x: Math.round(width / 2 - 400),
        y: 0,
        width: 800,
        height: height,
    });
    // Desativa alwaysOnTop quando expandido para não atrapalhar
    launcherWindow.setAlwaysOnTop(false);
    console.log('[Main] Janela expandida para 100% da tela.');
});
// Colapsar janela de volta ao estado de barra de pesquisa
electron_1.ipcMain.on('window:collapse', () => {
    if (!launcherWindow)
        return;
    isExpanded = false;
    const primaryDisplay = electron_1.screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;
    launcherWindow.setBounds({
        x: Math.round(width / 2 - 400),
        y: Math.round(height * 0.25),
        width: 800,
        height: 64,
    });
    // Reativa alwaysOnTop no modo barra
    launcherWindow.setAlwaysOnTop(true);
    console.log('[Main] Janela colapsada para modo barra.');
});
// ---- App Events ----
electron_1.app.whenReady().then(() => {
    createLauncherWindow();
    // Atalho global: Ctrl + Space para mostrar/esconder o launcher
    electron_1.globalShortcut.register('CommandOrControl+Space', () => {
        if (launcherWindow?.isVisible()) {
            // Se expandido, colapsa antes de esconder
            if (isExpanded) {
                launcherWindow.webContents.send('do:collapse');
            }
            hideLauncher();
        }
        else {
            showLauncher();
        }
    });
    electron_1.app.on('activate', () => {
        if (electron_1.BrowserWindow.getAllWindows().length === 0)
            createLauncherWindow();
    });
});
electron_1.app.on('will-quit', () => {
    electron_1.globalShortcut.unregisterAll();
});
electron_1.app.on('window-all-closed', () => {
    if (process.platform !== 'darwin')
        electron_1.app.quit();
});
