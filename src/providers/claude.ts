// src/providers/claude.ts
import { BaseProvider } from './base';

export class ClaudeProvider extends BaseProvider {
    readonly url = 'https://claude.ai/new';
    readonly providerName = 'claude';
    // Seletor do textarea principal do Claude
    readonly textareaSelector = 'div[contenteditable="true"].ProseMirror';
}
