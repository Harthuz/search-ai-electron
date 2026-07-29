// src/main/main.ts
// Ponto de entrada do processo principal do Electron
// Arquitetura com WebView embutido (sem Playwright externo)

import { app, BrowserWindow, globalShortcut, ipcMain, screen } from 'electron';
import path from 'path';

let launcherWindow: BrowserWindow | null = null;
let isExpanded = false;

function createLauncherWindow() {
    const primaryDisplay = screen.getPrimaryDisplay();
    const { width, height } = primaryDisplay.workAreaSize;

    launcherWindow = new BrowserWindow({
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
            preload: path.join(__dirname, '../ui/preload.js'),
            contextIsolation: true,
            nodeIntegration: false,
            webviewTag: true, // Habilita o uso de <webview> no renderer
        },
    });

    if (process.platform === 'win32') {
        launcherWindow.setBackgroundMaterial('acrylic');
    }

    launcherWindow.loadFile(path.join(__dirname, '../ui/index.html'));
}

function showLauncher() {
    if (!launcherWindow) return;

    if (!isExpanded) {
        // Reposiciona no centro ao mostrar no estado idle
        const primaryDisplay = screen.getPrimaryDisplay();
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
    if (!launcherWindow) return;
    launcherWindow.hide();
}

// ---- IPC: Renderer -> Main ----

// Expandir janela para tela cheia vertical (quando o usuário pressionou Enter)
ipcMain.on('window:expand', () => {
    if (!launcherWindow) return;
    isExpanded = true;

    const primaryDisplay = screen.getPrimaryDisplay();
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
ipcMain.on('window:collapse', () => {
    if (!launcherWindow) return;
    isExpanded = false;

    const primaryDisplay = screen.getPrimaryDisplay();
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

app.whenReady().then(() => {
    createLauncherWindow();

    // Atalho global: Ctrl + Space para mostrar/esconder o launcher
    globalShortcut.register('CommandOrControl+Space', () => {
        if (launcherWindow?.isVisible()) {
            // Se expandido, colapsa antes de esconder
            if (isExpanded) {
                launcherWindow.webContents.send('do:collapse');
            }
            hideLauncher();
        } else {
            showLauncher();
        }
    });

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createLauncherWindow();
    });
});

app.on('will-quit', () => {
    globalShortcut.unregisterAll();
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') app.quit();
});
