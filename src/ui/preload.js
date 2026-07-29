// src/ui/preload.js
// Preload script: exposição segura de APIs do Electron para o Renderer via contextBridge

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('searchAI', {
    // Renderer -> Main: expandir a janela para tela cheia vertical
    expandWindow: () => ipcRenderer.send('window:expand'),

    // Renderer -> Main: colapsar a janela para modo barra
    collapseWindow: () => ipcRenderer.send('window:collapse'),

    // Main -> Renderer: main pede para o renderer colapsar (quando Ctrl+Space com janela expandida)
    onCollapse: (callback) => {
        ipcRenderer.on('do:collapse', () => callback());
    },
});
