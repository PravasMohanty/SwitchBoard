# SwitchBoard

SwitchBoard is a Python/FastAPI LLM gateway. Its current backend exposes a chat-completions endpoint and routes requests to Ollama or Google Gemini based on the requested model name.

> **Current scope:** this repository currently contains the backend gateway only. Database, Redis, resilience, frontend, and deployment infrastructure are not implemented or connected yet. See [Architecture and Operations](docs/architecture-and-operations.md) for the verified module flow and current limitations.

## Quick Start

Requirements: Python 3.10 or newer. Ollama is required for local Ollama completions; Gemini is optional and requires a Google AI API key.

From the repository root:

```sh
cd backend
python3 -m venv .venv
./.venv/bin/python -m pip install --upgrade pip
./.venv/bin/python -m pip install -r requirements.txt
cp -n .env.example .env
```

Edit `backend/.env` as needed. Set `OLLAMA_API_BASE_URL` if Ollama is not listening at `http://localhost:11434`. Set `GEMINI_API_KEY` to enable Gemini routing. Do not commit `.env` or put credentials in source control.

Start Ollama separately, then pull a model supported by the current router:

```sh
ollama pull qwen2.5:3b
```

Start the API from `backend/` using the project venv:

```sh
./.venv/bin/uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Check `http://127.0.0.1:8000/health`. Interactive API documentation is available at `http://127.0.0.1:8000/docs`.

## Test

From `backend/`, invoke pytest through the project venv:

```sh
./.venv/bin/python -m pytest -q
```

The pytest suite is offline: provider HTTP/SDK behavior is stubbed so the tests do not need a running model service or a paid Gemini call. To make a real local Ollama request, ensure the service and model are available, then run:

```sh
./.venv/bin/python -m tests.test_ollama
```

More detailed endpoint examples, test coverage, module responsibilities, and limitations are in [Architecture and Operations](docs/architecture-and-operations.md).
