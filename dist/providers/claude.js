"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ClaudeProvider = void 0;
// src/providers/claude.ts
const base_1 = require("./base");
class ClaudeProvider extends base_1.BaseProvider {
    url = 'https://claude.ai/new';
    providerName = 'claude';
    // Seletor do textarea principal do Claude
    textareaSelector = 'div[contenteditable="true"].ProseMirror';
}
exports.ClaudeProvider = ClaudeProvider;
