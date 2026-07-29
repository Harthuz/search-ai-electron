// src/ui/renderer.js
// Lógica da UI com WebView embutido e lógica de sessão reutilizável

// ─── Config por provider ──────────────────────────────────────────────────────
const PROVIDERS = {
    chatgpt: {
        url: 'https://chatgpt.com/',
        newChatUrl: 'https://chatgpt.com/',
        // Injeta texto no textarea do ChatGPT (aguarda o elemento aparecer)
        buildInjectScript: (text) => `
            (async () => {
                const escaped = ${JSON.stringify(text)};
                for (let i = 0; i < 75; i++) {
                    const el = document.querySelector('#prompt-textarea');
                    if (el) {
                        el.focus();
                        const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
                        if (setter) {
                            setter.call(el, escaped);
                            el.dispatchEvent(new Event('input', { bubbles: true }));
                        }
                        await new Promise(r => setTimeout(r, 400));
                        const btn = document.querySelector('[data-testid="send-button"]');
                        if (btn && !btn.disabled) { btn.click(); return 'ok'; }
                        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
                        return 'ok';
                    }
                    await new Promise(r => setTimeout(r, 200));
                }
                return 'timeout';
            })();
        `,
    },
    claude: {
        url: 'https://claude.ai/new',
        newChatUrl: 'https://claude.ai/new',
        buildInjectScript: (text) => `
            (async () => {
                const escaped = ${JSON.stringify(text)};
                for (let i = 0; i < 75; i++) {
                    const el = document.querySelector('div[contenteditable="true"].ProseMirror');
                    if (el) {
                        el.focus();
                        document.execCommand('selectAll', false);
                        document.execCommand('insertText', false, escaped);
                        await new Promise(r => setTimeout(r, 400));
                        el.dispatchEvent(new KeyboardEvent('keydown', {
                            key: 'Enter', bubbles: true, cancelable: true
                        }));
                        return 'ok';
                    }
                    await new Promise(r => setTimeout(r, 200));
                }
                return 'timeout';
            })();
        `,
    },
};

// ─── Estado ────────────────────────────────────────────────────────────────────
let activeProvider  = null;  // provider com webview ativo
let webviews        = {};    // { providerName: <webview element> }
let requestCounter  = 0;     // request ID local para logs
let windowState     = 'bar'; // estado atual: 'bar' | 'expanded'

function nextReqId() { return ++requestCounter; }
function log(reqId, component, msg) {
    console.log(`[req:${reqId}] [${component}] ${msg}`);
}

// ─── Elementos ────────────────────────────────────────────────────────────────
const appEl          = document.getElementById('app');
const providerSelect = document.getElementById('providerSelect');
const searchInput    = document.getElementById('searchInput');
const expandedArea   = document.getElementById('expandedArea');
const connectingText = document.getElementById('connectingText');

searchInput.focus();

// ─── Receber mudanças de estado do Main ───────────────────────────────────────
window.searchAI.onStateChange(({ state, activeProvider: ap }) => {
    const reqId = nextReqId();
    log(reqId, 'Renderer', `state:change recebido — state=${state} activeProvider=${ap}`);

    windowState = state;

    if (state === 'bar') {
        // Colapsa para barra de pesquisa sem destruir o webview
        appEl.classList.remove('expanded');
        appEl.classList.add('idle');
        searchInput.value = '';
        searchInput.focus();

        // Se havia sessão ativa, esconde o webview (mas mantém no DOM)
        if (ap && webviews[ap]) {
            webviews[ap].style.display = 'none';
        }
    }

    if (state === 'expanded' && ap) {
        // Retoma a sessão existente — mostra o webview sem recarregar
        appEl.classList.remove('idle');
        appEl.classList.add('expanded');
        if (webviews[ap]) {
            webviews[ap].style.display = 'flex';
            connectingText.classList.add('hidden');
        }
    }
});

// ─── Eventos de UI ────────────────────────────────────────────────────────────
providerSelect.addEventListener('change', () => {
    const reqId = nextReqId();
    log(reqId, 'UI', `Provider alterado para: ${providerSelect.value}`);
});

searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && searchInput.value.trim()) {
        const reqId = nextReqId();
        const text = searchInput.value.trim();
        const selectedProvider = providerSelect.value;
        log(reqId, 'UI', `Enter pressionado — provider: ${selectedProvider}, texto: "${text}"`);
        handleSubmit(reqId, selectedProvider, text);
    }

    if (e.key === 'Escape') {
        const reqId = nextReqId();
        log(reqId, 'UI', 'Escape pressionado');
        // Com sessão ativa: retoma o webview. Sem sessão: fecha o app
        if (activeProvider) {
            window.searchAI.collapseWindow(true); // keepSession=true -> main vai para expanded
        } else {
            window.searchAI.collapseWindow(false);
        }
    }
});

// ─── Lógica central de submissão ──────────────────────────────────────────────
function handleSubmit(reqId, selectedProvider, text) {
    const isSameProvider = (selectedProvider === activeProvider);
    log(reqId, 'Submit', `isSameProvider=${isSameProvider}, activeProvider=${activeProvider}`);

    if (isSameProvider && webviews[selectedProvider]) {
        // ─── Mesmo provider: injeta no chat já aberto ───────────────────────
        log(reqId, 'Submit', 'Reutilizando sessão existente — injetando texto');
        const wv = webviews[selectedProvider];
        wv.style.display = 'flex';
        connectingText.textContent = 'Enviando...';
        connectingText.classList.remove('hidden');

        appEl.classList.remove('idle');
        appEl.classList.add('expanded');
        window.searchAI.expandWindow(selectedProvider);

        injectPrompt(reqId, wv, selectedProvider, text);

    } else {
        // ─── Provider diferente ou primeira sessão: cria/substitui webview ─
        log(reqId, 'Submit', `Iniciando nova sessão para: ${selectedProvider}`);

        // Esconde e remove o webview anterior se existir
        if (activeProvider && webviews[activeProvider]) {
            log(reqId, 'Submit', `Descartando webview antigo de: ${activeProvider}`);
            webviews[activeProvider].remove();
            delete webviews[activeProvider];
        }

        activeProvider = selectedProvider;

        appEl.classList.remove('idle');
        appEl.classList.add('expanded');
        connectingText.textContent = `Conectando ao ${selectedProvider}...`;
        connectingText.classList.remove('hidden');

        window.searchAI.expandWindow(selectedProvider);

        // Cria o webview DEPOIS do expand (evita o erro GUEST_VIEW_MANAGER_CALL)
        setTimeout(() => {
            createWebview(reqId, selectedProvider, text);
        }, 50);
    }
}

// ─── Criação correta do webview ───────────────────────────────────────────────
function createWebview(reqId, providerName, promptText) {
    const config = PROVIDERS[providerName];
    if (!config) {
        log(reqId, 'Webview', `Provider desconhecido: ${providerName}`);
        return;
    }

    log(reqId, 'Webview', `Criando webview para: ${providerName} url=${config.url}`);

    const wv = document.createElement('webview');

    // IMPORTANTE: definir todos os atributos ANTES de adicionar ao DOM
    wv.setAttribute('partition', `persist:${providerName}`);
    wv.setAttribute('src', config.url);
    wv.setAttribute('allowpopups', '');
    wv.style.cssText = 'flex:1; width:100%; border:none; display:flex;';

    webviews[providerName] = wv;
    expandedArea.appendChild(wv);

    // Aguarda o carregamento completo para injetar o prompt
    wv.addEventListener('did-finish-load', () => {
        log(reqId, 'Webview', `did-finish-load — ${providerName}`);
        injectPrompt(reqId, wv, providerName, promptText);
    });

    // Log de erros de carregamento
    wv.addEventListener('did-fail-load', (e) => {
        log(reqId, 'Webview', `did-fail-load — errorCode=${e.errorCode} desc=${e.errorDescription}`);
        connectingText.textContent = 'Erro ao carregar página. Verifique sua conexão.';
    });

    // Quando o processo do webview travar ou sair
    wv.addEventListener('crashed', () => {
        log(reqId, 'Webview', `CRASHED — ${providerName}`);
        connectingText.textContent = 'A IA travou. Pressione Esc e tente novamente.';
        wv.remove();
        delete webviews[providerName];
        activeProvider = null;
        window.searchAI.sessionEnded();
    });
}

// ─── Injeção do prompt ────────────────────────────────────────────────────────
async function injectPrompt(reqId, wv, providerName, promptText) {
    const config = PROVIDERS[providerName];
    log(reqId, 'Inject', `Injetando prompt em ${providerName}: "${promptText}"`);

    try {
        const result = await wv.executeJavaScript(config.buildInjectScript(promptText));
        log(reqId, 'Inject', `Resultado da injeção: ${result}`);

        if (result === 'ok') {
            connectingText.classList.add('hidden');
        } else {
            log(reqId, 'Inject', 'Timeout ao aguardar textarea — pode precisar de login');
            connectingText.textContent = 'Faça login para continuar...';
        }
    } catch (err) {
        log(reqId, 'Inject', `Erro ao executar script: ${err?.message ?? err}`);
        connectingText.textContent = 'Erro ao enviar. Pressione Esc e tente novamente.';
    }
}
