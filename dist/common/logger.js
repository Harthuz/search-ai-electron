"use strict";
// src/common/logger.ts
// Logger centralizado com rastreamento por requestId
Object.defineProperty(exports, "__esModule", { value: true });
exports.nextRequestId = nextRequestId;
exports.log = log;
exports.logError = logError;
let _requestCounter = 0;
/** Gera um novo requestId único e sequencial */
function nextRequestId() {
    return ++_requestCounter;
}
/** Formata e imprime um log rastreável */
function log(requestId, component, msg) {
    const ts = new Date().toISOString();
    console.log(`[${ts}] [req:${requestId}] [${component}] ${msg}`);
}
/** Loga um erro com stack trace */
function logError(requestId, component, msg, err) {
    const ts = new Date().toISOString();
    const stack = err instanceof Error ? `\n  ${err.stack}` : '';
    console.error(`[${ts}] [req:${requestId}] [${component}] ERRO: ${msg}${stack}`);
}
