Essa arquitetura pode ficar extremamente rápida se você tratar cada IA como um **worker de navegador** com estados bem definidos, em vez de deixar todas abertas.

## Arquitetura

```text
┌─────────────────────────────────────────┐
│              Electron App               │
├─────────────────────────────────────────┤
│                                         │
│ Search Bar                              │
│                                         │
│ IA selecionada: ChatGPT ▼               │
│                                         │
│ Pergunta: ________________              │
│                                         │
└─────────────────────────────────────────┘
                  │
                  ▼
         Session Manager
                  │
     ┌────────────┴─────────────┐
     │                          │
Browser Process           State Machine
     │                          │
     ▼                          ▼
Playwright              Idle
Chromium                Starting
                         Ready
                         Busy
                         Closing
```

---

# Fluxo

Imagine que o usuário abre o launcher.

```text
Ctrl + Espaço

Pesquisar...
```

Nenhuma IA está carregada.

```text
Estado

ChatGPT   Idle
Claude    Idle
Gemini    Idle
```

---

## Usuário muda a IA

Seleciona:

```
Claude
```

Imediatamente:

```
SessionManager

↓

start("Claude")
```

Enquanto isso:

```
Usuário começa a digitar...
```

Nos bastidores:

```
Chromium inicia

↓

Abre claude.ai

↓

Cookies

↓

Login

↓

Espera textarea aparecer

↓

READY
```

Quando o usuário termina de digitar, provavelmente a página já está pronta.

---

## Usuário muda de ideia

Ainda digitando:

```
Claude

↓

Gemini
```

O Manager recebe:

```
switch(Gemini)
```

Ele faz:

```
Claude

↓

SIGTERM

↓

Fecha Context

↓

Libera RAM

↓

Start Gemini
```

Enquanto isso:

```
Gemini

↓

Carregando...
```

---

# Máquina de estados

```text
           START
             │
             ▼
          Starting
             │
             ▼
           Loading
             │
             ▼
            Ready
             │
      ┌──────┴───────┐
      ▼              ▼
    Busy         Closing
      │              │
      └──────┬───────┘
             ▼
            Idle
```

Isso evita vários bugs de concorrência.

---

# Session Manager

Ele mantém apenas UMA IA viva.

```typescript
class SessionManager {

    current

    async switch(provider){

        if(current){

            await current.close()

        }

        current = await ProviderFactory.start(provider)

    }

}
```

---

# Provider

Todos implementam a mesma interface.

```typescript
interface AIProvider{

    start()

    stop()

    sendPrompt(text)

    isReady()

}
```

Depois:

```
ChatGPTProvider

ClaudeProvider

GeminiProvider

PerplexityProvider
```

Cada um conhece apenas sua própria página.

---

# Durante a digitação

Esse é o diferencial.

Não espere o Enter.

Assim que acontecer:

```
Selecionou ChatGPT
```

Faça

```
start(ChatGPT)
```

Enquanto isso:

```
H
He
Hel
Hell
Hello
```

A IA está carregando.

Quando chegar no Enter:

```
Página pronta

↓

Textarea encontrada

↓

Cola texto

↓

Enter
```

Tempo praticamente instantâneo.

---

# Cancelamento inteligente

Imagine:

```
Seleciona Claude

200 ms

↓

Seleciona Gemini

100 ms

↓

Seleciona ChatGPT
```

Não vale iniciar três navegadores.

Use um token.

```text
Request #12

↓

Claude
```

Antes de terminar:

```
Request #13

↓

Gemini
```

Automaticamente:

```
Claude

↓

Cancelado
```

---

# Cache

Se o usuário costuma alternar entre duas IAs:

```
ChatGPT

Claude

ChatGPT

Claude
```

Você pode manter um cache curto.

```
Última IA utilizada

↓

mantém viva

↓

60 segundos

↓

depois fecha
```

Assim evita reiniciar processos desnecessariamente.

---

# Estrutura do projeto

```text
src/

main/
    sessionManager.ts
    browserManager.ts

providers/
    chatgpt.ts
    claude.ts
    gemini.ts
    perplexity.ts
    grok.ts

ui/
    SearchWindow.tsx
    SearchBar.tsx
    ProviderSelector.tsx

common/
    events.ts
    types.ts

state/
    machine.ts
```

