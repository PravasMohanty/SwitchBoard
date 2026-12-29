# Architecture and Operations

This document describes the code that is present in the repository today. It distinguishes working backend paths from dependencies and directories that are scaffolding only.

## Overview

SwitchBoard is an asynchronous FastAPI service for routing chat-generation requests to language-model providers. The current request path is:

```mermaid
flowchart LR
    Client --> API[FastAPI chat endpoint]
    API --> Gateway[LLMGateway]
    Gateway --> Router[ModelRouter]
    Router --> Registry[ProviderRegistry]
    Registry --> Ollama[OllamaProvider]
    Registry --> Gemini[GeminiProvider]
    Ollama --> OllamaAPI[Ollama /api/chat]
    Gemini --> GeminiAPI[Google GenAI async API]
    OllamaAPI --> Gateway
    GeminiAPI --> Gateway
    Gateway --> Client
```

The API stores evaluation experiments only in process memory. It does not persist conversations or experiments, authenticate callers, perform fallback routing, or perform provider health checks.

## Repository Map

| Path | Responsibility | Current state |
| --- | --- | --- |
| `backend/app/main.py` | Creates the FastAPI app, lifecycle logging, root and health endpoints, and mounts the chat router. | Implemented |
| `backend/app/api/chat.py` | Defines `POST /v1/chat/completions`, constructs the registry/router/gateway, and translates exceptions into HTTP responses. | Implemented |
| `backend/app/models/chat.py` | Pydantic request, message, and response schemas. | Implemented |
| `backend/app/gateway/engine.py` | Resolves the requested model and invokes its provider. | Implemented |
| `backend/app/routing/router.py` | Maps model-name prefixes to provider names. | Implemented; prefix matching is case-sensitive |
| `backend/app/providers/base.py` | Abstract async provider contract. | Implemented |
| `backend/app/providers/registry.py` | In-memory provider registration and lookup. | Implemented |
| `backend/app/providers/ollama.py` | Sends non-streaming requests to Ollama's `/api/chat` endpoint. | Implemented |
| `backend/app/providers/gemini.py` | Converts chat messages to Google GenAI content and calls the asynchronous generation API. | Implemented; requires `GEMINI_API_KEY` |
| `backend/app/core/config.py` | Loads settings from environment and `.env`. | Implemented |
| `backend/tests/` | Offline API/provider tests and a live Ollama smoke script. | Implemented |
| `backend/app/resilience/`, `backend/app/services/` | Reserved for future service and resilience logic. | Empty/not wired |
| `infrastructure/` | Reserved for deployment and infrastructure assets. | Empty/not wired |
| `backend/app/evaluation/` | In-memory experiment API, runner, schemas, dataset helpers, and metric utilities. | Implemented; experiments are not persisted and semantic/judge callbacks are not wired |

`requirements.txt` also lists SQLAlchemy, asyncpg, Alembic, Redis, and Tenacity. No current application module uses these packages: there is no database connection, migration setup, cache integration, retry policy, or circuit breaker in the request path.

## Request Lifecycle

1. FastAPI validates the JSON body as `ChatRequest`.
2. `LLMGateway.complete()` asks `ModelRouter` to resolve the `model` string.
3. The router maps names beginning with `qwen` to `ollama` and names beginning with `gemini` to `gemini`.
4. `ProviderRegistry` returns the registered provider. Ollama is always registered. Gemini is registered only when `GEMINI_API_KEY` is non-empty.
5. The provider makes its upstream request and returns a normalized `ChatResponse` containing `content`, `model`, and `provider`.
6. FastAPI serializes that response.

Unsupported prefixes raise `ValueError` and result in HTTP 400. A recognized Gemini prefix with no Gemini key also returns HTTP 400 because the provider is not registered. Other provider/runtime exceptions are returned as HTTP 502. Invalid request bodies are handled by FastAPI with HTTP 422.

The `/health` endpoint reports the process as healthy; it does not probe Ollama, Gemini, or any external dependency.

## Configuration

Settings are loaded by Pydantic Settings from environment variables and a `.env` file relative to the process working directory. Run commands from `backend/` so `.env` is found consistently.

| Variable | Default | Purpose |
| --- | --- | --- |
| `APP_NAME` | `SwitchBoard` | FastAPI title and process status text. |
| `APP_VERSION` | `1.0.0` | Version returned by the root endpoint and shown in API metadata. |
| `OLLAMA_API_BASE_URL` | `http://localhost:11434` | Base URL for the Ollama HTTP API; the provider appends `/api/chat`. |
| `GEMINI_API_KEY` | unset | Enables Gemini provider construction and authentication. |
| `DEBUG` | `true` | Declared setting; currently not used to alter runtime behavior. |

Start from `backend/.env.example` and create a private `backend/.env`. Keep API keys out of logs and version control. `GEMINI_API_KEY` is optional for Ollama-only operation.

## Setup and Run

Use Python 3.10 or newer. From the repository root:

```sh
cd backend
python3 -m venv .venv
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/python -m pip install -r requirements.txt
cp -n .env.example .env
```

The `.env` file is optional when using defaults for Ollama. Edit it to set a non-default Ollama URL or a Gemini key.

### Ollama

Install and start Ollama separately. Pull a model whose name begins with `qwen`, for example:

```sh
ollama pull qwen2.5:3b
```

Set `OLLAMA_API_BASE_URL` if the Ollama service is not at the default URL. The API provider uses `/api/chat`, requests a non-streaming response, passes `temperature` and `max_tokens` as Ollama options, and has a 120-second HTTP timeout.

### Gemini

Set `GEMINI_API_KEY` to a valid Google AI API key. Use a model name beginning with `gemini` that is available to the key, such as `gemini-2.5-flash` where supported by the account/API. Gemini system messages are combined into one system instruction; user messages remain `user` and assistant messages are translated to `model` roles.

### Start the API

From `backend/` with the venv active:

```sh
./.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Useful URLs:

| URL | Purpose |
| --- | --- |
| `http://127.0.0.1:8000/` | Name, version, and basic process response. |
| `http://127.0.0.1:8000/health` | Basic process health response. |
| `http://127.0.0.1:8000/docs` | Swagger UI generated by FastAPI. |
| `http://127.0.0.1:8000/redoc` | ReDoc API reference. |

## API

### `POST /v1/chat/completions`

Example request for Ollama:

```json
{
  "model": "qwen2.5:3b",
  "messages": [
    {"role": "system", "content": "Be concise."},
    {"role": "user", "content": "What does an API gateway do?"}
  ],
  "temperature": 0.7,
  "max_tokens": 128
}
```

`messages` is an array of objects with `role` (`system`, `user`, or `assistant`) and string `content`. `model` defaults to `qwen2.5:3b`; `temperature` defaults to `0.7` and is constrained to 0 through 2; `max_tokens` is optional. The response is:

```json
{
  "content": "...",
  "model": "qwen2.5:3b",
  "provider": "ollama"
}
```

Example request using curl:

```sh
curl http://127.0.0.1:8000/v1/chat/completions \
  -H 'Content-Type: application/json' \
  -d '{"model":"qwen2.5:3b","messages":[{"role":"user","content":"Say hello."}]}'
```

Change `model` to a Gemini model name to route to Gemini when `GEMINI_API_KEY` is configured.

## Tests and Verification

Run the automated offline suite from `backend/`:

```sh
./.venv/bin/python -m pytest -q
```

Tests cover:

- Root and health endpoint responses.
- Chat API flow through the real gateway, model router, and registry, with provider generation mocked.
- Rejection of an unsupported model prefix.
- Ollama HTTP request construction and response normalization using `respx`.
- Gemini message-role/system-instruction/options mapping and response normalization using a fake SDK client.

These tests do not call Google or require a live Ollama server. A live Ollama smoke test is available separately:

```sh
./.venv/bin/python -m tests.test_ollama
```

It sends a real prompt to the configured Ollama instance using the model specified in `backend/tests/test_ollama.py`. The service and model must be available first. No live Gemini API call is included in the test suite because it requires valid credentials and may incur account usage.

## Current Limitations and Follow-up Work

- There is no frontend in this repository yet.
- There is no persistence, conversation identifier, or chat history.
- There is no authentication, authorization, rate limiting, or request quota.
- Responses are non-streaming; there is no streaming/SSE implementation.
- Model routing is a case-sensitive prefix check; there are no aliases, per-model configuration, or fallback chains.
- `/health` is a process check, not a dependency/readiness check.
- Provider errors are surfaced as HTTP 502 details; error sanitization and structured logging are not implemented.
- `DEBUG` is configured but not consumed by the app; the FastAPI app does not enable debug mode from it.
- SQL, Redis, Tenacity, and the empty service/resilience/infrastructure directories are scaffolding, not active runtime features.
- Dependency versions are unpinned and no lockfile is present, so installs may resolve newer versions over time.