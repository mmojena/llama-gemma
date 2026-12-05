#!/usr/bin/env bash
# Liga tudo: Ollama (modelo) -> agente ADK (:8080) -> chat React (:5173). Ctrl+C desliga.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
ENV_FILE="$ROOT/adk-agent/.env"
PIDS=()
trap 'kill "${PIDS[@]}" 2>/dev/null || true' EXIT

say() { printf '\n\033[1;36m▶ %s\033[0m\n' "$*"; }
fail() { printf '\n\033[1;31m✖ %s\033[0m\n' "$*" >&2; exit 1; }
port_busy() { (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null; }

# 1. Pré-requisitos
command -v ollama >/dev/null || fail "Ollama não encontrado. Instale em https://ollama.com/download (veja o README, passo 2)."
command -v uv >/dev/null || fail "uv não encontrado. Instale com: curl -LsSf https://astral.sh/uv/install.sh | sh  (veja o README, passo 2)."
command -v npm >/dev/null || fail "Node.js não encontrado. Instale a versão LTS em https://nodejs.org (veja o README, passo 2)."
node -e 'const [a,b]=process.versions.node.split(".").map(Number); process.exit(a>22||(a===22&&b>=12)||(a===20&&b>=19)?0:1)' \
  || fail "Node.js $(node -v) é antigo. Instale a versão LTS (22 ou mais nova) em https://nodejs.org."
for p in 8080 5173; do
  port_busy "$p" && fail "A porta $p já está em uso — o projeto já está aberto em outra janela? Feche-a (Ctrl+C) ou veja 'Problemas comuns' no README."
done

# 2. Configuração (só na primeira vez)
[ -f "$ENV_FILE" ] || { cp "$ROOT/adk-agent/.env.example" "$ENV_FILE"; say "Criei adk-agent/.env a partir do exemplo."; }
MODEL="$(grep -E '^GEMMA_MODEL_NAME=' "$ENV_FILE" | cut -d= -f2-)"
MODEL="${MODEL:-gemma3:270m}"

# 3. Ollama + modelo
if ! curl -sf http://127.0.0.1:11434/api/tags >/dev/null; then
  say "Ligando o Ollama..."
  ollama serve >"$ROOT/ollama.log" 2>&1 &
  PIDS+=($!)
  for _ in $(seq 1 30); do curl -sf http://127.0.0.1:11434/api/tags >/dev/null && break; sleep 1; done
  curl -sf http://127.0.0.1:11434/api/tags >/dev/null || fail "O Ollama não ligou. Veja o arquivo ollama.log."
fi
if ! ollama list | awk 'NR>1{print $1}' | grep -qx "$MODEL"; then
  say "Baixando o modelo $MODEL (só na primeira vez)..."
  ollama pull "$MODEL"
fi

# 4. Dependências (só demoram na primeira vez)
say "Conferindo dependências do agente (Python)..."
(cd "$ROOT/adk-agent" && uv sync --quiet)
if [ ! -d "$ROOT/web/node_modules" ]; then
  say "Instalando dependências do chat (Node)..."
  npm --prefix "$ROOT/web" install --no-fund --no-audit
fi

# 5. Agente
say "Ligando o agente..."
(cd "$ROOT/adk-agent" && exec uv run uvicorn server:app --host 127.0.0.1 --port 8080 --log-level warning) &
PIDS+=($!)
for _ in $(seq 1 60); do curl -sf http://127.0.0.1:8080/health >/dev/null && break; sleep 1; done
curl -sf http://127.0.0.1:8080/health >/dev/null || fail "O agente não respondeu. Veja as mensagens acima."

# 6. Chat (abre o navegador sozinho)
say "Tudo pronto! Chat em http://127.0.0.1:5173  —  para desligar, aperte Ctrl+C nesta janela."
npm --prefix "$ROOT/web" run dev -- --open
