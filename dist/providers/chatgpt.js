"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatGPTProvider = void 0;
// src/providers/chatgpt.ts
const base_1 = require("./base");
class ChatGPTProvider extends base_1.BaseProvider {
    url = 'https://chatgpt.com/';
    providerName = 'chatgpt';
    // Seletor do textarea principal do ChatGPT
    textareaSelector = '#prompt-textarea';
}
exports.ChatGPTProvider = ChatGPTProvider;
