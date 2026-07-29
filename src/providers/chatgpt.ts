// src/providers/chatgpt.ts
import { BaseProvider } from './base';

export class ChatGPTProvider extends BaseProvider {
    readonly url = 'https://chatgpt.com/';
    readonly providerName = 'chatgpt';
    // Seletor do textarea principal do ChatGPT
    readonly textareaSelector = '#prompt-textarea';
}
