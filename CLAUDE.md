# SearchAI - Contexto do Projeto

## Sobre o Projeto
O SearchAI é um launcher de Inteligência Artificial para desktop, desenhado para ser rápido e invisível até ser chamado, usando o atalho global `Ctrl + Space`. 
O usuário digita um prompt na barra central e, ao pressionar Enter, a janela expande para acomodar a visualização web nativa (webview) da IA escolhida (ChatGPT, Claude, etc).

## Stack Tecnológica
- **Backend:** Electron (Node.js), IPC, BrowserWindow API.
- **Frontend:** Vanilla JavaScript, HTML5, CSS3 nativo (sem frameworks, focado em performance pura).
- **Tipagem:** TypeScript no lado do Node.js.

## Diretrizes de Arquitetura e Código (Obrigatórias)
1. **Simplicidade Extrema:** Priorize soluções determinísticas, diretas e de fácil manutenção.
2. **Sem Over-engineering:** Não use arquiteturas complexas (como Clean Architecture, DDD, Redux, React, Vue). Mantenha o fluxo simples e limpo.
3. **Estado Determinístico:** As trocas de estado da janela (`hidden`, `bar`, `expanded`) e a reutilização de sessões do webview são o núcleo do app. Não injete complexidade aqui.
4. **Sem Ferramentas Externas:** O webview nativo substituiu o Playwright. Qualquer injeção no DOM das IAs deve ser feita via `executeJavaScript` no `webview`.

## Fluxo do Git e Versionamento
- Sempre atue na branch local correta de desenvolvimento definida pelo usuário (normalmente `hernandes`).
- Mensagens de commit **obrigatoriamente em Português do Brasil**.
- As mensagens devem ser curtas, diretas e focadas estritamente na alteração realizada (ex: `feat: adiciona atalho esc para esconder janela`, `fix: corrige timeout na injeção do webview`).
- Não use mensagens genéricas como "ajustes", "atualizações" ou "refatoração".

## Logs e Rastreabilidade
- Mantenha e utilize o sistema de logs em `src/common/logger.ts`.
- Qualquer evento importante (IPC, criação/destruição de webview, atalho) deve conter um `reqId` sequencial e ser logado para facilitar debugging de concorrência.
