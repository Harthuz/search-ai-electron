// src/common/logger.ts
// Logger centralizado com rastreamento por requestId

let _requestCounter = 0;

/** Gera um novo requestId único e sequencial */
export function nextRequestId(): number {
    return ++_requestCounter;
}

/** Formata e imprime um log rastreável */
export function log(requestId: number | string, component: string, msg: string): void {
    const ts = new Date().toISOString();
    console.log(`[${ts}] [req:${requestId}] [${component}] ${msg}`);
}

/** Loga um erro com stack trace */
export function logError(requestId: number | string, component: string, msg: string, err?: unknown): void {
    const ts = new Date().toISOString();
    const stack = err instanceof Error ? `\n  ${err.stack}` : '';
    console.error(`[${ts}] [req:${requestId}] [${component}] ERRO: ${msg}${stack}`);
}
