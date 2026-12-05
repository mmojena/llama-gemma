# Publicando no Google Cloud Run

Este guia segue o codelab [*Conectar o ADK a um LLM implantado no Cloud Run*](https://codelabs.developers.google.com/codelabs/cloud-run/how-to-connect-adk-to-deployed-cloud-run-llm?hl=pt-br). Ele publica duas peças:

1. **`ollama-gemma3-270m-gpu`**: o Ollama com o Gemma, a partir da pasta `ollama-backend/`.
2. **`production-adk-agent`**: o agente, a partir da pasta `adk-agent/`, conectado ao serviço 1.

> 💸 **Isto tem custo.** O Cloud Run cobra pelo uso (GPU custa bem mais do que CPU). Apague os serviços ao terminar (veja o fim deste guia). Para uso pessoal, rode localmente com `./start.sh`, que é de graça.

O chat React da pasta `web/` **não** é publicado por este guia. Na nuvem, teste pela interface de desenvolvedor do ADK (`$AGENT_URL/dev-ui/`).

## Pré-requisitos

- Um projeto no Google Cloud com faturamento ativo.
- O [Cloud Shell](https://shell.cloud.google.com) (já vem com `gcloud`) ou o [gcloud CLI](https://cloud.google.com/sdk/docs/install) instalado.
- Este repositório clonado no Cloud Shell:

  ```bash
  git clone https://github.com/mmojena/llama-gemma.git && cd llama-gemma
  ```

## 1. Configurar o projeto

Troque `SEU_PROJETO` pelo ID do seu projeto:

```bash
gcloud config set project SEU_PROJETO
```

```bash
export PROJECT_ID=$(gcloud config get-value project)
```

Ative as APIs (leva alguns minutos):

```bash
gcloud services enable run.googleapis.com artifactregistry.googleapis.com cloudbuild.googleapis.com aiplatform.googleapis.com
```

## 2. Publicar o Gemma (Ollama)

```bash
cd ollama-backend
```

### Com GPU (como no codelab)

```bash
gcloud run deploy ollama-gemma3-270m-gpu --source . --region europe-west4 --concurrency 7 --cpu 8 --set-env-vars OLLAMA_NUM_PARALLEL=4 --gpu 1 --gpu-type nvidia-l4 --max-instances 1 --memory 16Gi --allow-unauthenticated --no-cpu-throttling --no-gpu-zonal-redundancy --timeout 600 --labels dev-tutorial=codelab-agent-gpu
```

Quando perguntar se pode criar o repositório `cloud-run-source-deploy`, responda **Y**. O build leva até 5 minutos.

### Sem cota de GPU (alternativa em CPU)

Se o comando acima falhar com um erro de **quota** de GPU (comum em projetos novos e em projetos de eventos), você tem duas opções:

- Pedir cota de GPU L4 para o Cloud Run em **IAM e administrador → Cotas** (ou aos organizadores do evento) e esperar a aprovação.
- Publicar **sem GPU**. Funciona, mas as respostas ficam mais lentas e o teste de elasticidade não mostra o comportamento de uma instância com GPU:

  ```bash
  gcloud run deploy ollama-gemma3-270m-gpu --source . --region europe-west4 --concurrency 7 --cpu 8 --set-env-vars OLLAMA_NUM_PARALLEL=4 --max-instances 1 --memory 16Gi --allow-unauthenticated --no-cpu-throttling --timeout 600 --labels dev-tutorial=codelab-agent-gpu
  ```

Guarde a URL do serviço:

```bash
export OLLAMA_URL=$(gcloud run services describe ollama-gemma3-270m-gpu --region=europe-west4 --format='value(status.url)')
```

```bash
echo $OLLAMA_URL
```

## 3. Publicar o agente

```bash
cd ../adk-agent
```

```bash
gcloud run deploy production-adk-agent --source . --region europe-west4 --allow-unauthenticated --memory 4Gi --cpu 2 --max-instances 1 --concurrency 50 --timeout 300 --set-env-vars GOOGLE_CLOUD_PROJECT=$PROJECT_ID,GOOGLE_CLOUD_LOCATION=europe-west4,GEMMA_MODEL_NAME=gemma3:270m,OLLAMA_API_BASE=$OLLAMA_URL --labels dev-tutorial=codelab-agent-gpu
```

```bash
export AGENT_URL=$(gcloud run services describe production-adk-agent --region=europe-west4 --format='value(status.url)')
```

## 4. Testar

```bash
curl $AGENT_URL/health
```

Deve responder `{"status":"ok"}`. Depois abra `$AGENT_URL/dev-ui/` no navegador (rode `echo $AGENT_URL/dev-ui/` para ver o endereço), escolha **production_agent** e converse.

## 5. Teste de elasticidade

```bash
uv run locust -f elasticity_test.py -H $AGENT_URL --headless -t 60s -u 20 -r 5
```

Acompanhe as instâncias e a latência no [Console do Cloud Run](https://console.cloud.google.com/run), em **production-adk-agent → Métricas**.

## Erros que já aconteceram

| Erro | Causa e solução |
|---|---|
| `You do not have quota for using GPUs...` | O projeto não tem cota de GPU L4 na região. Peça cota ou use a alternativa em CPU (passo 2). Trocar de região raramente resolve. |
| `Dockerfile ... file with no instructions` | O `Dockerfile` está vazio ou na pasta errada. Confira com `cat Dockerfile` antes do deploy. |
| Build falha no `ollama pull` | Aumente o `sleep 5` para `sleep 15` em `ollama-backend/Dockerfile`. |
| `uv sync` falha compilando `fastuuid` (pede Rust) | O `uv` escolheu um Python novo demais. Este repositório trava o Python 3.13 em `adk-agent/.python-version`; se ainda falhar, rode `uv sync --python 3.13`. |
| Comandos do codelab usam outra região | Use a **mesma região** em todos os comandos (aqui, `europe-west4`). |

## Apagar tudo (para parar de pagar)

```bash
gcloud run services delete production-adk-agent --region europe-west4
```

```bash
gcloud run services delete ollama-gemma3-270m-gpu --region europe-west4
```

As imagens ficam no Artifact Registry, no repositório `cloud-run-source-deploy` (região `europe-west4`). Apague-o pelo console se não for mais usar.
