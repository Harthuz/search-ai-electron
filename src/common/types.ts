// src/common/types.ts
// Tipos compartilhados entre Main e Renderer

export type ProviderName = 'chatgpt' | 'claude';

export type SessionState = 'idle' | 'starting' | 'loading' | 'ready' | 'busy' | 'closing';

export interface AIProvider {
    start(): Promise<void>;
    stop(): Promise<void>;
    sendPrompt(text: string): Promise<void>;
    getState(): SessionState;
}

// Eventos IPC entre Renderer e Main
export type IPCChannel =
    | 'provider:select'   // Renderer -> Main: usuário selecionou uma IA
    | 'prompt:submit'     // Renderer -> Main: usuário enviou o prompt
    | 'session:status'    // Main -> Renderer: atualização de estado da sessão
    | 'window:hide';      // Main -> Renderer: esconder janela do launcher
