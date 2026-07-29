// src/ui/renderer.js
// Lógica da UI com WebView embutido — sem Playwright externo

// ─── Config por provider ──────────────────────────────────────────────────────
// Define a URL e como injetar o prompt em cada IA
const PROVIDERS = {
    chatgpt: {
        url: 'https://chatgpt.com/',
        // Aguarda o textarea aparecer, insere o texto e envia
        inject: (text) => `
            (async () => {
                const escaped = ${JSON.stringify(text)};
                const MAX_WAIT = 15000;
                const INTERVAL = 200;
                let elapsed = 0;

                while (elapsed < MAX_WAIT) {
                    const el = document.querySelector('#prompt-textarea');
                    if (el) {
                        el.focus();
                        // Usa React's synthetic event para garantir que o value é reconhecido
                        const nativeInputValueSetter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value').set;
                        nativeInputValueSetter.call(el, escaped);
                        el.dispatchEvent(new Event('input', { bubbles: true }));
                        await new Promise(r => setTimeout(r, 300));
                        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
                        return 'ok';
                    }
                    await new Promise(r => setTimeout(r, INTERVAL));
                    elapsed += INTERVAL;
                }
                return 'timeout';
            })();
        `,
    },
    claude: {
        url: 'https://claude.ai/new',
        inject: (text) => `
            (async () => {
                const escaped = ${JSON.stringify(text)};
                const MAX_WAIT = 15000;
                const INTERVAL = 200;
                let elapsed = 0;

                while (elapsed < MAX_WAIT) {
                    const el = document.querySelector('div[contenteditable="true"].ProseMirror');
                    if (el) {
                        el.focus();
                        // Insere via execCommand para manter compatibilidade com ProseMirror
                        document.execCommand('insertText', false, escaped);
                        await new Promise(r => setTimeout(r, 300));
                        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, returnValue: true }));
                        return 'ok';
                    }
                    await new Promise(r => setTimeout(r, INTERVAL));
                    elapsed += INTERVAL;
                }
                return 'timeout';
            })();
        `,
    },
};

// ─── Estado ────────────────────────────────────────────────────────────────────
let currentProvider = 'chatgpt';
let currentWebview  = null;
let isExpanded      = false;

// ─── Elementos de UI ──────────────────────────────────────────────────────────
const appEl          = document.getElementById('app');
const providerSelect = document.getElementById('providerSelect');
const searchInput    = document.getElementById('searchInput');
const expandedArea   = document.getElementById('expandedArea');
const connectingText = document.getElementById('connectingText');

// ─── Inicialização ─────────────────────────────────────────────────────────────
searchInput.focus();

// Main pede para colapsar (Ctrl+Space com janela expandida)
window.searchAI.onCollapse(() => {
    collapseAndReset();
});

// ─── Eventos de UI ────────────────────────────────────────────────────────────
providerSelect.addEventListener('change', () => {
    currentProvider = providerSelect.value;
});

searchInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && searchInput.value.trim()) {
        expand(searchInput.value.trim());
    }
    if (e.key === 'Escape') {
        collapseAndReset();
        window.searchAI.collapseWindow();
    }
});

// ─── Expansão: cria o webview e carrega a IA ───────────────────────────────────
function expand(promptText) {
    if (isExpanded) return;
    isExpanded = true;

    const config = PROVIDERS[currentProvider];

    // 1. Muda o visual do app para expandido
    appEl.classList.remove('idle');
    appEl.classList.add('expanded');

    // 2. Pede ao main para redimensionar a janela nativa
    window.searchAI.expandWindow();

    // 3. Mostra o texto de "conectando"
    connectingText.textContent = `Conectando ao ${currentProvider}...`;
    connectingText.classList.remove('hidden');

    // 4. Cria (ou reutiliza) o webview
    if (!currentWebview || currentWebview.dataset.provider !== currentProvider) {
        // Remove webview anterior se existir
        if (currentWebview) currentWebview.remove();

        currentWebview = document.createElement('webview');
        currentWebview.dataset.provider = currentProvider;
        // partition persist: mantém cookies entre sessões por provider
        currentWebview.setAttribute('partition', `persist:${currentProvider}`);
        currentWebview.setAttribute('src', config.url);
        currentWebview.classList.add('ai-webview');
        expandedArea.appendChild(currentWebview);

        // Quando a página carregar, injeta o prompt
        currentWebview.addEventListener('dom-ready', () => {
            injectPrompt(currentWebview, config, promptText);
        });

    } else {
        // Webview já existe para este provider — navega para nova conversa e injeta
        currentWebview.setAttribute('src', config.url);
        currentWebview.addEventListener('dom-ready', () => {
            injectPrompt(currentWebview, config, promptText);
        }, { once: true });
    }
}

// ─── Injeção do prompt no webview ─────────────────────────────────────────────
async function injectPrompt(webview, config, promptText) {
    try {
        const result = await webview.executeJavaScript(config.inject(promptText));

        if (result === 'ok') {
            // Prompt enviado com sucesso: esconde o texto de "conectando" e mostra o webview
            connectingText.classList.add('hidden');
            webview.classList.add('loaded');
        } else {
            // Timeout: pode precisar de login. Mostra o webview para o usuário agir
            connectingText.textContent = 'Faça login para continuar...';
            webview.classList.add('loaded');
        }
    } catch (err) {
        console.error('[Renderer] Erro ao injetar prompt:', err);
        connectingText.textContent = 'Erro ao conectar. Pressione Esc para voltar.';
        webview.classList.add('loaded');
    }
}

// ─── Colapso: volta ao modo barra ─────────────────────────────────────────────
function collapseAndReset() {
    if (!isExpanded) return;
    isExpanded = false;

    appEl.classList.remove('expanded');
    appEl.classList.add('idle');

    // Reseta o input e oculta o webview (mas mantém em memória para reutilizar)
    searchInput.value = '';
    connectingText.textContent = 'Conectando...';
    connectingText.classList.remove('hidden');

    if (currentWebview) {
        currentWebview.classList.remove('loaded');
    }

    // Foca o input novamente
    searchInput.focus();
}
