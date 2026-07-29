A ideia lembra bastante o **Spotlight (macOS)** e o **PowerToys Run**, mas com uma identidade própria: em vez de abrir uma janela nova, a própria barra "se transforma" na experiência de uso. Isso dá uma sensação de continuidade.

# Conceito

O aplicativo possui apenas dois estados visuais.

```text
Idle
↓
Expandido
```

Não existem telas diferentes, apenas uma transição.

---

# Estado 1 — Launcher

Ao pressionar o atalho global:

```text
                 ┌──────────────────────────────┐
                 │ 🔍 Pesquise qualquer coisa... │
                 └──────────────────────────────┘
```

Características:

* largura fixa (~700–900 px)
* altura de 56–64 px
* totalmente centralizado
* cantos arredondados
* sombra suave
* fundo seguindo Fluent Design do Windows
* sem barra de título
* sem bordas
* animação de fade + scale (150 ms)

A única ação possível é:

* digitar
* trocar IA
* Enter

Nada mais.

---

# Seletor de IA

A IA fica integrada à própria barra.

```text
┌─────────────────────────────────────────────────────┐
│ ChatGPT ▼ | Como funciona o Kafka?                  │
└─────────────────────────────────────────────────────┘
```

ou

```text
┌─────────────────────────────────────────────────────┐
│ 🤖 Claude ▼ | Como funciona Docker?                 │
└─────────────────────────────────────────────────────┘
```

Trocar de IA dispara imediatamente o pré-carregamento da sessão.

Enquanto isso, um pequeno indicador discreto aparece:

```text
Claude

● Carregando...
```

Depois muda para

```text
Claude

✓ Pronta
```

Sem ocupar espaço.

---

# Enter

Esse é o momento principal da interface.

Hoje:

```text
                 ┌──────────────────────────────┐
                 │ Pesquise...                  │
                 └──────────────────────────────┘
```

Depois do Enter:

A janela inteira sofre uma transformação.

Não parece que surgiu outra janela.

Parece que **a barra cresceu**.

Visualmente:

```text
ANTES

                 ┌───────────────┐
                 │ Search        │
                 └───────────────┘


DEPOIS


                 ┌───────────────┐
                 │               │
                 │               │
                 │               │
                 │               │
                 │               │
                 │               │
                 │               │
                 │               │
                 └───────────────┘
```

O topo sobe.

O rodapé desce.

A largura permanece exatamente igual.

Isso cria a sensação de que o componente simplesmente "abriu".

---

# Animação

A expansão deveria durar algo entre

```text
220 ms

ou

300 ms
```

Curva:

```text
easeOutQuart
```

ou

```text
easeInOutCubic
```

A expansão começa no centro.

O topo sobe.

O rodapé desce.

Não existe movimento lateral.

---

# Durante a expansão

Enquanto a janela cresce:

A barra desaparece.

Não some instantaneamente.

Ela dissolve.

```text
100%

↓

80%

↓

40%

↓

0%
```

Ao mesmo tempo aparece um indicador.

```text
Conectando ao ChatGPT...
```

ou

```text
Abrindo Claude...
```

Mas apenas durante alguns milissegundos.

Idealmente ele nem chega a aparecer se a IA já estiver pronta.

---

# Área expandida

Depois da expansão.

```text
┌────────────────────────────────────────────┐
│                                            │
│                                            │
│                                            │
│                                            │
│                                            │
│                                            │
│                                            │
│                                            │
└────────────────────────────────────────────┘
```

Não existe barra.

Não existe botão.

Não existe texto.

A janela fica praticamente vazia.

Ela serve apenas para mascarar a troca para o navegador.

---

# Navegador

Enquanto isso acontece:

```text
Playwright

↓

ativa aba

↓

cola prompt

↓

Enter
```

Assim que detectar que a pagina carregou

A janela do launcher faz fade.

```text
100%

↓

60%

↓

20%

↓

0%
```

E desaparece.

O foco passa totalmente para a IA.

---

# Se demorar

Caso alguma IA leve alguns segundos:

A área expandida vira um pequeno painel de status.

```text
ChatGPT

━━━━━━━━━━━━━━━━━━━━

Conectando...

Autenticando...

Carregando conversa...

Pronto.
```

Sem spinner gigante.

Sem animações chamativas.

Tudo minimalista.

---

# Aparência

Inspirada no Fluent Design:

* vidro/acrílico suave (Mica)
* fundo translúcido
* cantos de 12–16 px
* sombra leve
* tipografia Segoe UI Variable
* animações discretas
* sem ícones grandes
* sem cores vibrantes

A interface deve parecer parte do Windows, não uma aplicação web.

---

# Fluxo completo

```text
Ctrl + Espaço

        ↓

Launcher aparece

        ↓

Usuário escolhe Claude

        ↓

Claude começa a carregar em segundo plano

        ↓

Usuário digita

        ↓

ENTER

        ↓

Janela expande verticalmente

        ↓

Campo dissolve

        ↓

Playwright envia o prompt

        ↓

Claude começa a responder

        ↓

Launcher desaparece

        ↓

Usuário continua na interface da IA
```

## Um refinamento que reforça a sensação de fluidez

Em vez de a expansão terminar antes da transição para a IA, sincronize os dois eventos. Assim que a janela atingir aproximadamente **80% da altura final**, o navegador já deve estar visível por trás dela. Os últimos 20% da animação podem reduzir gradualmente a opacidade da janela do launcher, dando a impressão de que ela "se transforma" na página da IA. O usuário percebe uma única transição contínua, sem cortes bruscos ou a sensação de que uma janela fechou e outra abriu. Isso torna a experiência muito mais próxima de um componente nativo do sistema operacional.
