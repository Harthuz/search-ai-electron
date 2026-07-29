# SearchAI

Um launcher de IA para desktop, inspirado na velocidade e estética do Spotlight (macOS) e PowerToys Run (Windows).

O SearchAI permite invocar instantaneamente sessões do ChatGPT ou Claude de qualquer lugar do sistema com um atalho de teclado, inserindo seu prompt e obtendo respostas através de uma janela nativa embutida.

## 🚀 Funcionalidades

- **Atalho Global (`Ctrl + Space`)**: Mostra/esconde o launcher instantaneamente.
- **Múltiplas IAs**: Suporte integrado para ChatGPT e Claude (facilmente extensível).
- **Integração Fluida**:
  - Estado *Idle (Barra)*: Uma barra de pesquisa minimalista e translúcida (64px) no centro da tela.
  - Estado *Expanded (Webview)*: A janela expande verticalmente para 100% da tela, exibindo a IA conectada.
- **Sessões Persistentes**: Mantém sua conta logada usando a funcionalidade de partições persistentes (`persist:<provider>`) do Electron.
- **Efeito Visual Nativo**: Utiliza o efeito *Acrylic* do Fluent Design no Windows 11 para uma aparência premium.
- **Reutilização Inteligente de Sessões**: Se a janela já estiver aberta em uma IA e você enviar um novo prompt, ele simplesmente injeta o texto na mesma conversa, economizando memória e tempo de carregamento.

## 🏗️ Arquitetura

O projeto foi construído usando **Electron**, **TypeScript** e **Vanilla JS/CSS** para garantir máxima performance sem o peso de frameworks front-end.

- **Processo Principal (`src/main/main.ts`)**: Gerencia o ciclo de vida da janela nativa, escuta os atalhos globais, gerencia os 3 estados da janela (`hidden`, `bar`, `expanded`) e orquestra a comunicação via IPC.
- **Preload (`src/ui/preload.js`)**: Ponte de segurança (ContextBridge) que expõe eventos do Main Processo (expand/collapse) para o Frontend.
- **Renderer (`src/ui/renderer.js`)**: Lógica visual e gerenciamento da tag `<webview>` do Electron. Injeta os prompts diretamente na interface web de cada provedor (ChatGPT/Claude) após o carregamento do DOM.
- **Gerência de Estado (`src/state/machine.ts`)**: Máquina de estados finitos que previne comportamentos anômalos garantindo o fluxo: `idle` -> `starting` -> `loading` -> `ready` -> `busy` -> `closing` -> `idle`.
- **Registro de Autenticação (`src/common/config.ts`)**: Quando você loga em um provedor pela primeira vez, o status é salvo localmente. Isso evita timeouts nas próximas inicializações.
- **Rastreabilidade (`src/common/logger.ts`)**: Todo evento crítico do sistema é logado com um timestamp ISO e um `reqId` correlacionado para facilitar o debugging.

## 🛠️ Instalação e Execução

### Pré-requisitos
- Node.js (v18+)

### Comandos
1. Instale as dependências:
   ```bash
   npm install
   ```

2. Compile os arquivos TypeScript e copie os assets de UI:
   ```bash
   npx tsc && Copy-Item src\ui\*.html,src\ui\*.css,src\ui\*.js dist\ui\ -Force
   ```
   *(Nota: em sistemas baseados em Unix, substitua o comando `Copy-Item` por `cp -r src/ui/* dist/ui/`)*

3. Inicie o aplicativo:
   ```bash
   npm start
   ```
   *(Ou execute `npx electron .` diretamente)*

## 🧠 Como adicionar uma nova IA (Provider)

No arquivo `src/ui/renderer.js`, existe o objeto `PROVIDERS`. Para adicionar um novo provedor (ex: Perplexity):

1. Defina a `url` inicial.
2. Defina a função `buildInjectScript(text)` que retorna uma string de um script JS a ser executado via `webview.executeJavaScript()`. Esse script deve aguardar o `textarea` do respectivo site estar disponível, injetar o texto, focar o elemento, clicar no botão de submit ou disparar um evento `Enter`, e então retornar `'ok'`.

## 📜 Licença

Distribuído sob a licença MIT.
