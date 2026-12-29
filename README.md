# SwitchBoard

SwitchBoard is a backend LLM gateway built with FastAPI. It provides a single OpenAI-style chat-completions interface and routes requests to Ollama, Google Gemini, or OpenAI based on the requested model name.

The repository currently implements the backend gateway, provider adapters, model routing, an Ollama smoke script, Docker packaging, and an offline pytest suite. It does not include a frontend or active database, cache, authentication, or infrastructure services.

## Features

- Ollama integration through the local Ollama `/api/chat` HTTP API
- Gemini integration through the Google Gen AI Python SDK
- OpenAI integration through the `AsyncOpenAI` SDK
- Prefix-based routing for `qwen`, `gemini`, and `gpt-` model names
- OpenAI-compatible `POST /v1/chat/completions` and `GET /v1/models` routes
- Non-streaming chat responses
- Server-Sent Events (SSE) streaming when `stream: true`
- Pydantic request validation and structured error responses
- Provider abstraction with an in-memory provider registry
- In-memory evaluation experiments with latency and token summaries
- Docker support with host Ollama access from the backend container
- FastAPI Swagger UI and ReDoc

## Project Overview

A client sends a chat request to SwitchBoard instead of implementing provider-specific SDK or HTTP integrations for every model. FastAPI validates the request, `LLMGateway` resolves the model, `ModelRouter` chooses a provider prefix, and `ProviderRegistry` returns the corresponding provider implementation.

Ollama is always registered. Gemini and OpenAI are registered only when their API-key settings are non-empty at application startup.

## Architecture

```mermaid
flowchart LR
    Client[HTTP Client] --> FastAPI[FastAPI Application]
    FastAPI --> ChatAPI[Chat Completions API]
    ChatAPI --> Gateway[LLMGateway]
    Gateway --> Router[ModelRouter]
    Router --> Registry[ProviderRegistry]

    Registry --> Ollama[Ollama Provider]
    Registry --> Gemini[Gemini Provider]
    Registry --> OpenAI[OpenAI Provider]

    Ollama --> OllamaAPI[Ollama /api/chat]
    Gemini --> GeminiAPI[Google Gen AI API]
    OpenAI --> OpenAIAPI[OpenAI Chat Completions API]

    OllamaAPI --> Gateway
    GeminiAPI --> Gateway
    OpenAIAPI --> Gateway
    Gateway --> FastAPI
    FastAPI --> Client
```

For a non-streaming request:

1. FastAPI validates the JSON body as `ChatRequest`.
2. `LLMGateway.complete()` resolves the requested model with `ModelRouter`.
3. The router maps the model prefix to a provider name.
4. `ProviderRegistry` retrieves the provider instance.
5. The provider converts the request and calls its upstream service.
6. The gateway returns a normalized `ProviderChatResponse`.
7. FastAPI returns an OpenAI-style `chat.completion` JSON response.

For a streaming request, `LLMGateway.stream()` calls the provider's async stream implementation. The API emits an assistant role chunk, provider content chunks, a final stop chunk, and `[DONE]` using `text/event-stream`.

## Tech Stack

### Application

- Python 3.12 in the Docker image; source uses Python 3.10+ syntax
- FastAPI
- Uvicorn
- Pydantic and Pydantic Settings
- HTTPX
- Google Gen AI SDK (`google-genai`)
- OpenAI Python SDK (`openai`)

### Testing

- pytest
- pytest-asyncio
- FastAPI `TestClient`
- HTTPX and `respx`

### Docker and Infrastructure

- Docker
- Docker Compose
- Python Alpine image
- Reserved infrastructure directories for Docker, Floci, and monitoring assets

### Declared but not currently connected

The dependencies and directories below exist in the repository but are not used in the active request path:

- SQLAlchemy, asyncpg, and Alembic
- Redis
- Tenacity
- `backend/app/resilience/`
- `backend/app/services/`
- `infrastructure/docker/`, `infrastructure/floci/`, `infrastructure/monitoring/`

## Project Structure

```text
Switchboard/
├── compose.yaml
├── README.md
├── backend/
│   ├── Dockerfile
│   ├── .dockerignore
│   ├── .env.example
│   ├── requirements.txt
│   ├── pytest.ini
│   ├── test-stream.py
│   ├── app/
│   │   ├── main.py                 # FastAPI app, lifecycle, root, and health routes
│   │   ├── core/config.py          # Pydantic settings and environment loading
│   │   ├── api/chat.py             # Chat completions route and response/error handling
│   │   ├── api/models.py           # Model-list route
│   │   ├── gateway/engine.py       # Provider execution and timeout handling
│   │   ├── routing/router.py       # Model-prefix routing
│   │   ├── providers/
│   │   │   ├── base.py
│   │   │   ├── registry.py
│   │   │   ├── ollama.py
│   │   │   ├── gemini.py
│   │   │   └── openai.py
│   │   ├── models/chat.py          # Request and response schemas
│   │   ├── evaluation/
│   │   │   ├── routes.py           # Experiment API routes
│   │   │   ├── service.py          # In-memory experiment lifecycle
│   │   │   ├── runner.py           # Model benchmark execution
│   │   │   ├── schemas.py          # Experiment and result schemas
│   │   │   ├── datasets.py         # JSONL/CSV dataset helpers
│   │   │   └── metrics/            # Latency, token, similarity, and judge utilities
│   │   ├── resilience/             # Reserved for future resilience logic
│   │   └── services/               # Reserved for future service logic
│   └── tests/
│       ├── conftest.py
│       ├── test_api.py
│       ├── test_ollama_adapter.py
│       ├── test_gemini_adapter.py
│       └── test_evaluation.py
├── docs/
│   ├── architecture-and-operations.md
│   └── codebase-explanation.md
└── infrastructure/
    ├── docker/
    ├── floci/
    └── monitoring/
```

## Prerequisites

- Python 3.10 or newer for local development
- `pip` and `venv`
- Docker Engine and Docker Compose for container deployment
- Ollama for Ollama-backed requests
- A Gemini API key for Gemini requests
- An OpenAI API key for OpenAI requests

For local Ollama usage, start Ollama and pull at least one model whose name starts with `qwen`. The repository's Ollama example and model listing use:

```sh
ollama pull qwen2.5:3b
```

This does not limit the router to that exact model: Ollama routing accepts model strings beginning with `qwen`, while the upstream Ollama service must have the requested model installed.

## Environment Configuration

Pydantic Settings reads environment variables and a `.env` file relative to the process working directory. Run the local server from `backend/` so `backend/.env` is loaded.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_NAME` | `SwitchBoard` | FastAPI title and startup/shutdown log text. |
| `APP_VERSION` | `1.0.0` | FastAPI version and root endpoint version. |
| `OLLAMA_API_BASE_URL` | `http://localhost:11434` | Base Ollama URL; `/api/chat` is appended by the provider. |
| `GEMINI_API_KEY` | unset | Registers and authenticates the Gemini provider. |
| `OPENAI_API_KEY` | unset | Registers and authenticates the OpenAI provider. |
| `DEBUG` | `true` | Declared setting; the current application does not consume it to change runtime behavior. |

Copy the provided template:

```sh
cp backend/.env.example backend/.env
```

The template contains no real secrets:

```dotenv
APP_NAME=SwitchBoard
APP_VERSION=1.0.0
OLLAMA_API_BASE_URL=http://localhost:11434
DEBUG=true
GEMINI_API_KEY=
OPENAI_API_KEY=
```

Provider behavior:

- Ollama is registered without an API key.
- Gemini is registered only when `GEMINI_API_KEY` has a value.
- OpenAI is registered only when `OPENAI_API_KEY` has a value.
- A model prefix can be recognized even if its provider is not registered, in which case provider lookup fails with `Provider '<name>' is not registered`.

When running the backend in Docker, `compose.yaml` overrides `OLLAMA_API_BASE_URL` with `http://host.docker.internal:11434` so the container can reach Ollama on the host.

## Local Development Setup

From the repository root:

```sh
cd backend
python3 -m venv .venv
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/python -m pip install -r requirements.txt
cp -n .env.example .env
```

Edit `backend/.env` for optional provider keys or a different Ollama URL. Start Ollama separately, then start the API:

```sh
./.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Useful URLs:

- Root: `http://127.0.0.1:8000/`
- Health: `http://127.0.0.1:8000/health`
- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

The health route only reports application process status; it does not probe provider availability.

## Docker Deployment

The Dockerfile uses `python:3.12-alpine`, installs `backend/requirements.txt`, copies the backend directory, exposes port 8000, and starts Uvicorn on `0.0.0.0:8000`.

The Compose service:

- builds from `./backend`
- publishes container port 8000 as host port 8000
- reads `backend/.env`
- sets `OLLAMA_API_BASE_URL=http://host.docker.internal:11434`
- adds `host.docker.internal:host-gateway`
- uses `unless-stopped` restart behavior

Build and start:

```sh
docker compose up --build -d
```

Start an existing deployment:

```sh
docker compose up -d
```

View logs:

```sh
docker compose logs -f switchboard
```

Restart:

```sh
docker compose restart switchboard
```

Stop and remove the Compose service:

```sh
docker compose down
```

With Ollama running on the Docker host, `host.docker.internal` is the address the backend container uses to reach port 11434. Compose adds the Docker host mapping with `host-gateway`; Docker Desktop commonly provides this behavior directly. On Linux, Docker 20.10+ supports `host-gateway` with `extra_hosts` as configured by this repository.

Allow Ollama only the network access you need through the host firewall and ensure the Ollama listener is reachable by the Docker bridge. Do not disable the host firewall. Ollama or host firewall configuration that binds or filters port 11434 may need to permit the container network address range. The repository does not include a reverse proxy or TLS setup.

## API Documentation

### `GET /v1/models`

Returns the model IDs currently advertised for providers registered at startup.

Request:

```sh
curl http://127.0.0.1:8000/v1/models
```

Response:

```json
{
  "object": "list",
  "data": [
    {"id": "qwen2.5:3b", "object": "model", "owned_by": "ollama"},
    {"id": "gemini-3.5-flash-lite", "object": "model", "owned_by": "gemini"},
    {"id": "gpt-4o-mini", "object": "model", "owned_by": "openai"}
  ]
}
```

The exact providers shown depend on startup configuration:

- Ollama is always included.
- Gemini appears only with `GEMINI_API_KEY`.
- OpenAI appears only with `OPENAI_API_KEY`.

### `POST /v1/chat/completions`

#### Request parameters

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `model` | string | `qwen2.5:3b` | Model name; routing uses a case-sensitive prefix. |
| `messages` | array | required | Objects containing `role` and `content`. |
| `temperature` | number | `0.7` | Value between `0` and `2`, inclusive. |
| `max_tokens` | integer or null | `null` | Maximum output tokens when supported by the provider. |
| `stream` | boolean | `false` | Enables SSE streaming when `true`. |

A message's `role` must be `system`, `user`, or `assistant`, and `content` must be a string.

#### Non-streaming request

```sh
curl http://127.0.0.1:8000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "qwen2.5:3b",
    "messages": [
      {"role": "system", "content": "Be concise."},
      {"role": "user", "content": "What does an API gateway do?"}
    ],
    "temperature": 0.7,
    "max_tokens": 128,
    "stream": false
  }'
```

Example response:

```json
{
  "id": "chatcmpl-<generated-id>",
  "object": "chat.completion",
  "created": 1730000000,
  "model": "qwen2.5:3b",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "An API gateway routes and manages API requests."
      },
      "finish_reason": "stop"
    }
  ]
}
```

#### Streaming request

```sh
curl -N http://127.0.0.1:8000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "qwen2.5:3b",
    "messages": [{"role": "user", "content": "Explain a gateway briefly."}],
    "stream": true
  }'
```

The response is an SSE stream whose events use `data: ` lines:

```text
data: {"id":"chatcmpl-<id>","object":"chat.completion.chunk","created":1730000000,"model":"qwen2.5:3b","choices":[{"index":0,"delta":{"role":"assistant","content":null},"finish_reason":null}]}

data: {"id":"chatcmpl-<id>","object":"chat.completion.chunk","created":1730000000,"model":"qwen2.5:3b","choices":[{"index":0,"delta":{"role":null,"content":"A gateway "},"finish_reason":null}]}

data: {"id":"chatcmpl-<id>","object":"chat.completion.chunk","created":1730000000,"model":"qwen2.5:3b","choices":[{"index":0,"delta":{"role":null,"content":null},"finish_reason":"stop"}]}

data: [DONE]
```

The streaming route does not apply the gateway's 60-second `wait_for` timeout. Provider implementations may impose their own HTTP/SDK behavior.

#### Error responses

Validation errors from Pydantic/FastAPI use the standard FastAPI HTTP 422 response.

Other non-streaming application errors use this JSON shape:

```json
{
  "error": {
    "message": "Unsupported model: unsupported-model",
    "type": "invalid_request_error",
    "code": "invalid_request"
  }
}
```

Status codes in the implementation:

- `400` for unsupported model names or provider-registration `ValueError` cases
- `504` for a non-streaming provider timeout in `LLMGateway.complete()`
- `502` for other provider/runtime failures
- `422` for invalid request bodies

Streaming exceptions are emitted inside the SSE body as an `server_error`/`provider_error` JSON event rather than as an HTTP JSON error response:

```json
data: {"error":{"message":"...","type":"server_error","code":"provider_error"}}
```

## Evaluation API

Evaluation experiments are stored in process memory and are lost when the application restarts.

- `POST /api/evaluations` creates an experiment.
- `GET /api/evaluations` lists experiments.
- `GET /api/evaluations/{experiment_id}` retrieves an experiment.
- `POST /api/evaluations/{experiment_id}/run` executes all dataset rows across the requested model IDs.

Create an experiment:

```sh
curl http://127.0.0.1:8000/api/evaluations \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "Gateway benchmark",
    "model_ids": ["qwen2.5:3b"],
    "rows": [{"prompt": "Hello", "expected_output": "Hi"}],
    "system_prompt": "Be concise."
  }'
```

Run it using the returned `id`:

```sh
curl -X POST http://127.0.0.1:8000/api/evaluations/<experiment-id>/run
```

Results include per-row output and errors, plus per-model latency and token summaries. Evaluation invokes the existing gateway and only includes token counts when the provider response supplies them. Semantic-similarity and LLM-judge utilities exist, but no embedding or judge callback is currently wired into experiment execution.

### `POST /v1/chat/completions`

#### Request parameters

| Parameter | Type | Default | Description |
| --- | --- | --- | --- |
| `model` | string | `qwen2.5:3b` | Model name; routing uses a case-sensitive prefix. |
| `messages` | array | required | Objects containing `role` and `content`. |
| `temperature` | number | `0.7` | Value between `0` and `2`, inclusive. |
| `max_tokens` | integer or null | `null` | Maximum output tokens when supported by the provider. |
| `stream` | boolean | `false` | Enables SSE streaming when `true`. |

A message's `role` must be `system`, `user`, or `assistant`, and `content` must be a string.

#### Non-streaming request

```sh
curl http://127.0.0.1:8000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "qwen2.5:3b",
    "messages": [
      {"role": "system", "content": "Be concise."},
      {"role": "user", "content": "What does an API gateway do?"}
    ],
    "temperature": 0.7,
    "max_tokens": 128,
    "stream": false
  }'
```

Example response:

```json
{
  "id": "chatcmpl-<generated-id>",
  "object": "chat.completion",
  "created": 1730000000,
  "model": "qwen2.5:3b",
  "choices": [
    {
      "index": 0,
      "message": {
        "role": "assistant",
        "content": "An API gateway routes and manages API requests."
      },
      "finish_reason": "stop"
    }
  ]
}
```

#### Streaming request

```sh
curl -N http://127.0.0.1:8000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "qwen2.5:3b",
    "messages": [{"role": "user", "content": "Explain a gateway briefly."}],
    "stream": true
  }'
```

The response is an SSE stream whose events use `data: ` lines:

```text
data: {"id":"chatcmpl-<id>","object":"chat.completion.chunk","created":1730000000,"model":"qwen2.5:3b","choices":[{"index":0,"delta":{"role":"assistant","content":null},"finish_reason":null}]}

data: {"id":"chatcmpl-<id>","object":"chat.completion.chunk","created":1730000000,"model":"qwen2.5:3b","choices":[{"index":0,"delta":{"role":null,"content":"A gateway "},"finish_reason":null}]}

data: {"id":"chatcmpl-<id>","object":"chat.completion.chunk","created":1730000000,"model":"qwen2.5:3b","choices":[{"index":0,"delta":{"role":null,"content":null},"finish_reason":"stop"}]}

data: [DONE]
```

The streaming route does not apply the gateway's 60-second `wait_for` timeout. Provider implementations may impose their own HTTP/SDK behavior.

#### Error responses

Validation errors from Pydantic/FastAPI use the standard FastAPI HTTP 422 response.

Other non-streaming application errors use this JSON shape:

```json
{
  "error": {
    "message": "Unsupported model: unsupported-model",
    "type": "invalid_request_error",
    "code": "invalid_request"
  }
}
```

Status codes in the implementation:

- `400` for unsupported model names or provider-registration `ValueError` cases
- `504` for a non-streaming provider timeout in `LLMGateway.complete()`
- `502` for other provider/runtime failures
- `422` for invalid request bodies

Streaming exceptions are emitted inside the SSE body as an `server_error`/`provider_error` JSON event rather than as an HTTP JSON error response:

```json
data: {"error":{"message":"...","type":"server_error","code":"provider_error"}}
```

## Supported Providers and Models

| Provider | Registration condition | Routing prefix | Provider implementation |
| --- | --- | --- | --- |
| Ollama | Always registered | `qwen` | `POST {OLLAMA_API_BASE_URL}/api/chat` |
| Gemini | `GEMINI_API_KEY` is non-empty | `gemini` | Google Gen AI async SDK |
| OpenAI | `OPENAI_API_KEY` is non-empty | `gpt-` | OpenAI async chat-completions SDK |

Prefix matching is case-sensitive. For example:

- `qwen2.5:3b` routes to Ollama
- `gemini-2.5-flash` routes to Gemini
- `gpt-4o-mini` routes to OpenAI
- `Qwen2.5:3b` is unsupported

The model IDs advertised by `/v1/models` are currently fixed in `app/api/models.py`: `qwen2.5:3b`, `gemini-3.5-flash-lite`, and `gpt-4o-mini`. A provider may receive another matching model name, but the upstream service must support it.

Provider behavior:

- Ollama sends `temperature` and `max_tokens` as `options.temperature` and `options.num_predict`; it has a 120-second HTTPX timeout.
- Gemini separates system messages into a system instruction and maps assistant messages to the SDK's `model` role.
- OpenAI sends the request directly through `AsyncOpenAI.chat.completions.create()`.

## Testing

From `backend/`, using the project virtual environment:

```sh
./.venv/bin/python -m pytest -q
```

The suite includes:

- Root and health endpoint checks
- Ollama routing and response mapping with provider generation mocked
- Gemini routing with a registered fake provider
- Unsupported-model rejection
- Ollama HTTP payload and response mapping with `respx`
- Gemini message conversion and response mapping with a mocked SDK client
- Evaluation experiment creation, listing, execution, and gateway invocation

The verified automated suite currently contains 8 passing tests. It does not use a paid provider or require a live Ollama server. No live Gemini or OpenAI test is included.

A live Ollama smoke script is also available:

```sh
./.venv/bin/python -m tests.test_ollama
```

It requires Ollama to run, `qwen2.5:3b` to be installed, and `OLLAMA_API_BASE_URL` to point to the service.

A separate streaming smoke script is available:

```sh
./.venv/bin/python test-stream.py
```

It sends a streaming request to `http://127.0.0.1:8000/v1/chat/completions`; the local API must already be running and the configured Ollama model must be available.

## Troubleshooting

### Ollama connection fails

- Verify Ollama is running and inspect `ollama list`.
- Pull the requested model, for example `ollama pull qwen2.5:3b`.
- For local development, check `OLLAMA_API_BASE_URL=http://localhost:11434`.
- For Docker, verify Compose sets `OLLAMA_API_BASE_URL=http://host.docker.internal:11434`.
- Test Ollama directly at `http://localhost:11434/api/chat` and review Ollama logs.

### Docker cannot reach Ollama

- Confirm Ollama is listening on the host's port 11434.
- Confirm Compose's `host.docker.internal:host-gateway` mapping is present.
- On Linux, verify Docker supports `host-gateway` and that firewall rules permit the Docker bridge to connect to Ollama's listener.
- Inspect container logs:

```sh
 docker compose logs -f switchboard
```

- Keep host firewall filtering enabled and add a narrow rule or network configuration for the required container-to-host connection.

### Provider is not registered

- Set `GEMINI_API_KEY` or `OPENAI_API_KEY` before starting the process.
- Restart FastAPI or recreate the Docker container after changing `.env`.
- Use a model prefix recognized for that provider.

### Unsupported model response

- Ollama names must begin with `qwen`.
- Gemini names must begin with `gemini`.
- OpenAI names must begin with `gpt-`.
- Routing is case-sensitive.

### API key or provider failures

- Confirm the key has no accidental whitespace or quotation marks in `.env`.
- Verify the upstream account, model availability, and network access.
- Check provider logs and HTTP status details. Provider exception text is currently returned in gateway error responses and is not sanitized.

### Health endpoint reports healthy but providers fail

This is expected: `/health` only reports process status. It does not perform a provider readiness check.

## Roadmap

The following are potential future improvements, not implemented features:

- Authentication and caller authorization
- Rate limiting and usage quotas
- Database-backed conversation history
- Redis-backed caching or coordination
- Provider fallback and load balancing
- Active retry and circuit-breaker policies
- Provider health and readiness checks
- Per-provider model configuration and aliases
- Sanitized structured provider logging
- Live Gemini and OpenAI test coverage
- Production secrets management and pinned dependencies
- A frontend and deployment dashboards

## License

No license file is present in the repository. A license therefore is not specified in this project state. Do not assume reuse or distribution rights beyond those permitted by applicable law.
