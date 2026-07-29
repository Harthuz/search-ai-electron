// src/ui/preload.js
// Bridge segura entre renderer e main process

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('searchAI', {
    // Renderer -> Main: expandir janela para tela cheia
    expandWindow: (provider) => ipcRenderer.send('window:expand', { provider }),

    // Renderer -> Main: colapsar janela para barra de pesquisa
    collapseWindow: (keepSession) => ipcRenderer.send('window:collapse', { keepSession: !!keepSession }),

    // Renderer -> Main: sessão do webview encerrada
    sessionEnded: () => ipcRenderer.send('session:ended'),

    // Main -> Renderer: notificação de mudança de estado da janela
    onStateChange: (callback) => {
        ipcRenderer.on('state:change', (_event, data) => callback(data));
    },
});
