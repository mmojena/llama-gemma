# Gem · Gemma rodando no seu computador

Um chat no estilo ChatGPT/Claude que conversa com o **Gemma 3** (modelo de IA aberto do Google) **rodando 100% na sua máquina**: sem conta, sem chave de API, sem internet depois da instalação e sem custo.

O assistente se chama **Gem**, um guia de zoológico que responde perguntas sobre animais. O projeto nasceu do codelab do Google [*Conectar o ADK a um LLM implantado no Cloud Run*](https://codelabs.developers.google.com/codelabs/cloud-run/how-to-connect-adk-to-deployed-cloud-run-llm?hl=pt-br) e foi adaptado para rodar localmente, com uma interface web nova.

![Chat no tema claro](docs/img/chat-claro.png)

<table>
  <tr>
    <td><img src="docs/img/inicio.png" alt="Tela inicial com sugestões de perguntas"></td>
    <td><img src="docs/img/chat-escuro.png" alt="Chat no tema escuro"></td>
    <td width="22%"><img src="docs/img/celular.png" alt="Chat no celular"></td>
  </tr>
</table>

---

## Sumário

1. [Como funciona (explicação simples)](#1-como-funciona-explicação-simples)
2. [O que você precisa](#2-o-que-você-precisa)
3. [Instalando os pré-requisitos](#3-instalando-os-pré-requisitos)
4. [Baixando o projeto](#4-baixando-o-projeto)
5. [Ligando tudo](#5-ligando-tudo)
6. [Usando o chat](#6-usando-o-chat)
7. [Desligando](#7-desligando)
8. [Problemas comuns](#8-problemas-comuns)
9. [Trocando o modelo](#9-trocando-o-modelo)
10. [Onde ficam as conversas](#10-onde-ficam-as-conversas)
11. [Teste de carga](#11-teste-de-carga)
12. [Para desenvolvedores](#12-para-desenvolvedores)
13. [Publicando na nuvem (Cloud Run)](#13-publicando-na-nuvem-cloud-run)
14. [Créditos e licença](#14-créditos-e-licença)

---

## 1. Como funciona (explicação simples)

Pense num restaurante:

| No restaurante | No projeto | Onde roda |
|---|---|---|
| 🧑‍🍳 **Cozinheiro**: sabe cozinhar, mas não fala com clientes | **Ollama** com o modelo **Gemma 3**: é a IA que gera as respostas | `localhost:11434` |
| 🤵 **Garçom**: anota o pedido, lembra quem é você e leva para a cozinha | **Agente ADK** (Python): dá a personalidade do Gem, guarda o histórico das conversas | `localhost:8080` |
| 🍽️ **Salão**: onde você se senta e conversa | **Chat web** (React): a tela que você usa no navegador | `localhost:5173` |

```
Você (navegador) ──► Chat web :5173 ──► Agente ADK :8080 ──► Ollama + Gemma :11434
```

Tudo isso roda **direto no seu sistema**, sem Docker. No Mac com chip Apple (M1/M2/M3/M4), o Ollama usa a placa de vídeo (GPU) do próprio chip, por isso as respostas são rápidas.

Um único comando, o `./start.sh`, liga as três partes na ordem certa. Você não precisa entender cada peça para usar.

---

## 2. O que você precisa

| Item | Requisito |
|---|---|
| Sistema | **macOS** ou **Linux**. No **Windows**, use o [WSL2](https://learn.microsoft.com/pt-br/windows/wsl/install) (Ubuntu) e siga os passos de Linux dentro dele. |
| Memória | 4 GB de RAM livres já bastam para o modelo padrão (`gemma3:270m`, ~300 MB). |
| Disco | ~2 GB livres (modelo + dependências). |
| Internet | Só na primeira vez, para baixar programas e o modelo. Depois funciona offline. |
| Programas | **Git**, **Ollama**, **uv** e **Node.js 22 ou mais novo**. O passo 3 mostra como instalar cada um. |

> 💡 Você vai digitar comandos no **Terminal**. No Mac: aperte `⌘ + Espaço`, digite **Terminal** e dê Enter. No Linux/WSL: abra o aplicativo **Terminal**. Para rodar um comando, copie, cole no Terminal e aperte **Enter**.

---

## 3. Instalando os pré-requisitos

Faça só uma vez. Se você já tem algum desses programas, pule para o próximo.

### 3.1 macOS

1. **Homebrew** (instalador de programas do Mac). Confira se já tem:

   ```bash
   brew --version
   ```

   Se aparecer `command not found`, instale seguindo as instruções de [brew.sh](https://brew.sh/pt-br/). No fim da instalação, o Homebrew mostra **dois comandos em "Next steps"**: rode-os, senão o `brew` não é encontrado.

2. **Git, Ollama e Node.js**:

   ```bash
   brew install git ollama node
   ```

   > Prefere instalar pelo site? Também funciona: Ollama em [ollama.com/download](https://ollama.com/download) e Node.js (versão **LTS**) em [nodejs.org](https://nodejs.org/pt).

3. **uv** (gerenciador de Python; ele mesmo baixa a versão certa do Python):

   ```bash
   curl -LsSf https://astral.sh/uv/install.sh | sh
   ```

4. **Feche o Terminal e abra de novo** (para ele enxergar os programas novos).

### 3.2 Linux / WSL2 (Ubuntu)

1. **Git e curl**:

   ```bash
   sudo apt update && sudo apt install -y git curl
   ```

2. **Ollama**:

   ```bash
   curl -fsSL https://ollama.com/install.sh | sh
   ```

3. **Node.js 22** (pelo [nvm](https://github.com/nvm-sh/nvm), sem precisar de `sudo`):

   ```bash
   curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
   ```

   Feche e abra o Terminal, depois:

   ```bash
   nvm install 22
   ```

4. **uv**:

   ```bash
   curl -LsSf https://astral.sh/uv/install.sh | sh
   ```

5. **Feche o Terminal e abra de novo.**

### 3.3 Conferindo se deu tudo certo

Rode os quatro comandos. Cada um deve mostrar um número de versão, e não `command not found`:

```bash
git --version
```

```bash
ollama --version
```

```bash
uv --version
```

```bash
node --version
```

O `node --version` precisa mostrar **v22.12 ou maior** (ex.: `v22.20.0`, `v24.11.0`). Se mostrar `v18` ou `v20.x` antigo, atualize o Node (passo 3.1 ou 3.2).

> O Ollama pode mostrar um aviso como `could not connect to a running Ollama instance` junto da versão. É normal: o `start.sh` liga o Ollama para você.

---

## 4. Baixando o projeto

Escolha uma pasta (ex.: a pasta pessoal) e baixe o código:

```bash
git clone https://github.com/mmojena/llama-gemma.git
```

Entre na pasta do projeto:

```bash
cd llama-gemma
```

> Sem Git? No GitHub, clique em **Code → Download ZIP**, descompacte e, no Terminal, entre na pasta com `cd` (dica: digite `cd ` com espaço e arraste a pasta para dentro do Terminal).

---

## 5. Ligando tudo

Dentro da pasta do projeto, rode:

```bash
./start.sh
```

O que acontece:

| Etapa | Primeira vez | Próximas vezes |
|---|---|---|
| Confere se Ollama, uv e Node estão instalados | ✅ | ✅ |
| Cria a configuração `adk-agent/.env` | ✅ | — |
| Liga o Ollama (se ainda não estiver ligado) | ✅ | ✅ |
| Baixa o modelo `gemma3:270m` (~300 MB) | ✅ ~1 min | — |
| Instala as dependências do Python e do chat | ✅ 1–3 min | — |
| Liga o agente e abre o chat no navegador | ✅ | ✅ ~5 s |

Quando aparecer:

```
▶ Tudo pronto! Chat em http://127.0.0.1:5173  —  para desligar, aperte Ctrl+C nesta janela.
```

o navegador abre sozinho no chat. Se não abrir, acesse **http://127.0.0.1:5173**.

> ⚠️ **Deixe essa janela do Terminal aberta** enquanto usa o chat. Ela é o "motor" do projeto.

> Se aparecer `permission denied: ./start.sh`, rode `chmod +x start.sh` e tente de novo.

---

## 6. Usando o chat

- **Perguntar**: digite na caixa de baixo e aperte **Enter**. Ou clique numa das sugestões da tela inicial.
- **Quebrar linha** sem enviar: **Shift + Enter**.
- **Parar** uma resposta no meio: botão ■ ou tecla **Esc**.
- **Nova conversa**: botão **Nova conversa**, ou **⇧⌘O** (Mac) / **Ctrl+Shift+O** (Linux/Windows).
- **Conversas antigas**: ficam na barra lateral, agrupadas por Hoje, Ontem, Últimos 7 dias e Mais antigas. Clique para reabrir. Passe o mouse e clique na lixeira para apagar.
- **Tema**: Claro, Escuro ou Sistema, no rodapé da barra lateral.
- **Copiar**: botão **Copiar** abaixo de cada resposta e em cada bloco de código.
- **Esconder a barra lateral**: ícone ao lado do nome **Gem**. No celular, ela abre pelo menu ☰.
- **Status**: o rodapé da barra lateral mostra **Agente online** (verde) ou offline.

Cada conversa tem um link próprio (`http://127.0.0.1:5173/#/c/...`), então dá para salvar nos favoritos.

> **Sobre as respostas**: o `gemma3:270m` é um modelo **bem pequeno** (270 milhões de parâmetros), feito para ser leve. Ele responde rápido, mas erra fatos com frequência e funciona melhor em inglês. Para respostas melhores, troque o modelo (seção 9).

### Acessar pelo celular?

Por segurança, o chat só aceita conexões do **próprio computador** (`127.0.0.1`). Ele não fica visível na rede Wi-Fi.

---

## 7. Desligando

Na janela do Terminal onde o `./start.sh` está rodando, aperte **Ctrl + C**. Isso desliga o chat, o agente e o Ollama (se foi o `start.sh` que ligou).

Para usar de novo, entre na pasta e rode `./start.sh`. Da segunda vez em diante, liga em poucos segundos.

> No Mac, se você instalou o Ollama pelo app (ícone de lhama na barra de menus), ele continua ligado depois do Ctrl+C. Isso é normal e não atrapalha. Para fechar, clique no ícone da lhama → **Quit Ollama**.

---

## 8. Problemas comuns

| Mensagem ou sintoma | O que fazer |
|---|---|
| `Ollama não encontrado` / `uv não encontrado` / `Node.js não encontrado` | O programa não foi instalado, ou o Terminal foi aberto antes da instalação. Refaça o passo 3 e **feche e abra o Terminal**. |
| `Node.js vX é antigo` | Instale o Node 22 ou mais novo (passo 3) e abra um Terminal novo. Confira com `node --version`. |
| `A porta 8080 já está em uso` (ou `5173`) | O projeto já está aberto em outra janela do Terminal: use aquela, ou feche-a com Ctrl+C. Se não achar a janela, rode `lsof -ti :8080,5173` para ver os processos e `lsof -ti :8080,5173 \| xargs kill` para encerrá-los. ⚠️ Isso fecha **qualquer** programa nessas portas, não só este projeto. |
| `O Ollama não ligou` | Veja o arquivo `ollama.log` na pasta do projeto. No Mac, tente abrir o app Ollama manualmente. Depois rode `./start.sh` de novo. |
| `O agente não respondeu` | Leia as mensagens em vermelho logo acima. Geralmente é falta de internet na primeira instalação (o `uv` não conseguiu baixar pacotes). Conecte-se e rode de novo. |
| Chat mostra **Agente offline** | A janela do `start.sh` foi fechada ou caiu. Rode `./start.sh` de novo. |
| A **primeira** resposta demora | O Ollama está carregando o modelo na memória. As seguintes são rápidas. |
| Respostas sem sentido ou erradas | Limitação do modelo de 270M. Use um modelo maior (seção 9). |
| `pull model manifest: file does not exist` | O nome do modelo em `adk-agent/.env` está errado. Confira em [ollama.com/library](https://ollama.com/library). |
| Página em branco ou chat desatualizado | Recarregue com **⌘+Shift+R** (Mac) ou **Ctrl+Shift+R**. |

Nada resolveu? Abra uma [issue](https://github.com/mmojena/llama-gemma/issues) colando o que apareceu no Terminal.

---

## 9. Trocando o modelo

O modelo fica no arquivo `adk-agent/.env` (criado no primeiro `./start.sh`):

```ini
GEMMA_MODEL_NAME=gemma3:270m
OLLAMA_API_BASE=http://localhost:11434
```

Para trocar:

1. Desligue o projeto (Ctrl+C).
2. Abra `adk-agent/.env` em qualquer editor de texto e mude o valor de `GEMMA_MODEL_NAME`.
3. Rode `./start.sh`. Ele baixa o modelo novo sozinho.

| Modelo | Download | Memória livre sugerida | Qualidade |
|---|---|---|---|
| `gemma3:270m` (padrão) | ~300 MB | 1 GB | Básica, muito rápido |
| `gemma3:1b` | ~800 MB | 2 GB | Boa para conversa simples |
| `gemma3:4b` | ~3 GB | 6 GB | Bem melhor |
| `gemma3:12b` | ~8 GB | 12 GB | Ótima, precisa de máquina forte |

Funciona com qualquer modelo de [ollama.com/library](https://ollama.com/library) (ex.: `llama3.2:3b`, `qwen3:4b`).

> A etiqueta `gemma3:270m` no topo do chat é fixa (está em `web/src/App.tsx`). Trocar o modelo não muda essa etiqueta.

Modelos antigos continuam ocupando espaço. Liste com `ollama list` e apague com `ollama rm <nome>`.

---

## 10. Onde ficam as conversas

O histórico fica em **`adk-agent/sessions.db`** (banco SQLite) e sobrevive a reinícios. Esse arquivo **nunca vai para o GitHub** (está no `.gitignore`).

- **Apagar uma conversa**: lixeira na barra lateral.
- **Apagar tudo**: com o projeto desligado, apague o arquivo `adk-agent/sessions.db`. Ele é recriado vazio no próximo `./start.sh`.
- **Usar outro banco**: defina `SESSION_DB_URI` antes de ligar (ex.: `SESSION_DB_URI=sqlite:////caminho/conversas.db ./start.sh`). Aceita qualquer URL de banco suportada pelo ADK.

---

## 11. Teste de carga

O projeto traz um teste com [Locust](https://locust.io) que simula 20 pessoas conversando ao mesmo tempo por 60 segundos. Com o projeto **ligado**, abra **outro** Terminal na pasta do projeto e rode:

```bash
cd adk-agent && uv run locust -f elasticity_test.py -H http://127.0.0.1:8080 --headless -t 60s -u 20 -r 5
```

Resultado de referência num MacBook com chip M4 (modelo `gemma3:270m`): **267 requisições, 0 falhas, `/run` com mediana de 2,9 s**.

As conversas do teste são gravadas com usuários próprios (`user_...`) e não aparecem no chat.

---

## 12. Para desenvolvedores

### Estrutura

```
llama-gemma/
├── start.sh                  # Liga tudo (Ollama → agente → chat)
├── adk-agent/                # Agente em Python (Google ADK + LiteLLM)
│   ├── production_agent/
│   │   └── agent.py          # Personalidade do Gem e conexão com o Ollama
│   ├── server.py             # Servidor FastAPI do ADK (+ /health, /feedback)
│   ├── elasticity_test.py    # Teste de carga (Locust)
│   ├── .env.example          # Modelo da configuração
│   ├── pyproject.toml        # Dependências Python (Python 3.13, travado no uv.lock)
│   └── Dockerfile            # Imagem do agente para o Cloud Run
├── ollama-backend/
│   └── Dockerfile            # Imagem do Ollama + Gemma para o Cloud Run
├── web/                      # Chat em React 19 + Vite + Tailwind v4
│   ├── src/api.ts            # Cliente da API do ADK (sessões + streaming SSE)
│   ├── src/sse.ts            # Parser de Server-Sent Events
│   ├── src/App.tsx           # Estado, rotas (#/c/<id>) e atalhos
│   ├── src/components/       # Sidebar, Thread (mensagens), Composer, Logo
│   └── tests/sse.test.ts     # Testes do parser
└── docs/                     # Imagens e guia do Cloud Run
```

### Ligando as peças separadamente

Útil para depurar. Cada comando em um Terminal, a partir da pasta do projeto:

```bash
ollama serve
```

```bash
cd adk-agent && cp -n .env.example .env; uv run uvicorn server:app --host 127.0.0.1 --port 8080 --reload
```

```bash
cd web && npm install && npm run dev
```

- Chat: http://127.0.0.1:5173
- Interface de desenvolvedor do ADK (eventos, traces): http://127.0.0.1:8080/dev-ui/
- Documentação da API (Swagger): http://127.0.0.1:8080/docs

### Como o chat fala com o agente

O Vite faz proxy de `/api/*` para `http://127.0.0.1:8080/*`. O front usa a API REST do ADK com o app `production_agent` e o usuário fixo `local`:

| Ação | Requisição |
|---|---|
| Listar conversas | `GET /apps/production_agent/users/local/sessions` |
| Criar conversa | `POST /apps/production_agent/users/local/sessions` com `{"state": {"title": "..."}}` |
| Abrir conversa | `GET /apps/production_agent/users/local/sessions/{id}` |
| Apagar conversa | `DELETE /apps/production_agent/users/local/sessions/{id}` |
| Enviar mensagem (streaming) | `POST /run_sse` com `"streaming": true` |

O ADK recusa `POST` de origens que não estão em `allow_origins` (proteção contra CSRF). A lista em `adk-agent/server.py` libera só `http://127.0.0.1:5173` e `http://localhost:5173`. Se mudar a porta do chat, atualize essa lista.

### Comandos úteis

```bash
cd web && npm run build
```

```bash
cd web && npm run lint
```

```bash
cd web && node --test tests/sse.test.ts
```

---

## 13. Publicando na nuvem (Cloud Run)

As pastas `ollama-backend/` e `adk-agent/` têm os Dockerfiles do codelab original para publicar o modelo e o agente no Google Cloud Run (com GPU NVIDIA L4). O passo a passo, incluindo o que fazer quando o projeto não tem cota de GPU, está em **[docs/CLOUD_RUN.md](docs/CLOUD_RUN.md)**.

O Docker **não** é necessário para rodar localmente. No Mac, aliás, o Docker não tem acesso à GPU do chip Apple, então o `./start.sh` é mais rápido.

---

## 14. Créditos e licença

- Baseado no codelab [*How to connect ADK to a deployed Cloud Run LLM*](https://codelabs.developers.google.com/codelabs/cloud-run/how-to-connect-adk-to-deployed-cloud-run-llm) e no repositório [GoogleCloudPlatform/devrel-demos](https://github.com/GoogleCloudPlatform/devrel-demos), © Google LLC, sob a licença Apache 2.0.
- Mudanças em relação ao original:
  - `server.py`: conversas salvas em SQLite e CORS liberado para o chat local.
  - `agent.py`: removido o Cloud Logging; região padrão `europe-west4`.
  - `elasticity_test.py`: indentação corrigida.
  - `Dockerfile` do agente: Python 3.13.
  - `pyproject.toml` e `uv.lock`: dependências refeitas.
  - Novos: `start.sh`, a pasta `web/`, `.env.example` e esta documentação.
- Gemma é um modelo do Google, distribuído sob os [Termos de Uso do Gemma](https://ai.google.dev/gemma/terms).
- Licença: [Apache 2.0](LICENSE).
