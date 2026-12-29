# SwitchBoard Codebase Explanation

> **Update:** The backend also includes OpenAI routing, SSE streaming, and the `/api/evaluations` API. Evaluation experiments are stored in memory and are connected to the existing gateway. Consult `README.md` and `architecture-and-operations.md` for the current API and project structure.

This document explains the repository in plain, practical terms: what each file contains, why it exists, how the pieces connect, and what the code does at runtime. It describes the code as it exists now, not future folders or unused dependencies.

## 1. What the project does

SwitchBoard is a backend **LLM gateway**. A client sends a chat request to FastAPI, and the application chooses an AI provider from the model name:

- Model names beginning with `qwen` use Ollama.
- Model names beginning with `gemini` use Google Gemini.
- Other names are rejected as unsupported.

The server does not generate AI text itself. It validates and normalizes the request, forwards it to Ollama or Gemini, then converts the provider response into the same `ChatResponse` shape.

```mermaid
flowchart LR
    C[Client] --> F[FastAPI app]
    F --> A[Chat API endpoint]
    A --> G[LLMGateway]
    G --> R[ModelRouter]
    R --> P[ProviderRegistry]
    P --> O[OllamaProvider]
    P --> M[GeminiProvider]
    O --> L[Local Ollama /api/chat]
    M --> X[Google GenAI API]
    L --> O
    X --> M
    O --> G
    M --> G
    G --> A
    A --> C
```

## 2. Repository map

```text
Switchboard/
├── README.md                         Setup and user quick-start guide
├── .gitignore                        Files Git should ignore
├── docs/
│   ├── architecture-and-operations.md  Architecture, operations, and limitations
│   └── codebase-explanation.md         This file
├── backend/
│   ├── requirements.txt              Python dependencies
│   ├── pytest.ini                    Pytest configuration
│   ├── .env.example                  Example environment variables
│   └── app/
│       ├── __init__.py               Marks app as a Python package
│       ├── main.py                   FastAPI application entry point
│       ├── core/config.py            Environment/settings loading
│       ├── models/chat.py            Request and response schemas
│       ├── api/chat.py               Chat endpoint and provider setup
│       ├── gateway/engine.py         Request-to-provider orchestration
│       ├── routing/router.py         Model-name routing policy
│       └── providers/
│           ├── base.py               Provider interface
│           ├── registry.py           Provider lookup registry
│           ├── ollama.py             Ollama HTTP adapter
│           └── gemini.py             Google Gemini SDK adapter
└── backend/tests/                    Automated tests and live Ollama script
```

The `infrastructure/`, `backend/app/resilience/`, and `backend/app/services/` directories are present as scaffolding but contain no implemented code.

---

## 3. Application startup and configuration

### `backend/app/main.py`

This is the FastAPI application entry point.

```python
from fastapi import FastAPI
from app.core.config import settings
from contextlib import asynccontextmanager
from app.api.chat import router as chat_router
```

- `FastAPI` creates the web application.
- `settings` imports the project configuration once from `config.py`.
- `asynccontextmanager` allows an asynchronous startup/shutdown lifespan function.
- `chat_router` imports the route definitions from `app/api/chat.py`.

```python
@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"Starting {settings.APP_NAME}...")
    yield
    print(f"Shutting down {settings.APP_NAME}...")
```

- This context manager runs startup code before the server begins accepting traffic.
- `yield` represents the application's normal running period.
- Code after `yield` runs during shutdown.
- The parameter `app` is required by FastAPI's lifespan convention but is not otherwise used.
- There are no database connections or provider warm-ups in the current startup code.

```python
app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
    description="An intelligent LLM gateway and AI infrastructure platform."
)
app.include_router(chat_router)
```

- `app` is the ASGI application object used by Uvicorn.
- `title` and `version` appear in the API metadata and `/docs`.
- `lifespan=lifespan` attaches startup/shutdown logging.
- `include_router(...)` makes all routes from `chat.py` available on this application.

```python
@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "message": "SwitchBoard is running successfully!"
    }
```

- `@app.get("/")` registers an unauthenticated HTTP GET route.
- `async def` means the route can yield control during asynchronous work.
- The return dictionary is converted by FastAPI into a JSON object.
- This endpoint does not check provider or network health.

```python
@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "message": f"{settings.APP_NAME} is running smoothly!"
    }
```

- `/health` is a process-liveness indication: the FastAPI process successfully handled the request.
- It does not verify Ollama, Gemini, API credentials, databases, or Redis.

### `backend/app/core/config.py`

This file loads environment configuration with Pydantic Settings.

```python
class Settings(BaseSettings):
    APP_NAME: str = "SwitchBoard"
    APP_VERSION: str = "1.0.0"
    OLLAMA_API_BASE_URL: str = "http://localhost:11434"
    GEMINI_API_KEY: str | None = None
    DEBUG: bool = True
```

- `BaseSettings` reads matching values from environment variables.
- Python uppercase field names correspond directly to environment variable names.
- `OLLAMA_API_BASE_URL` identifies the Ollama host.
- `GEMINI_API_KEY=None` is the default and means Gemini is disabled at startup.
- `DEBUG=True` is currently declared but not used by the application.

```python
model_config = SettingsConfigDict(
    env_file=".env",
    env_file_encoding="utf-8",
    extra="ignore"
)

settings = Settings()
```

- `.env` is loaded relative to the process working directory. Run Uvicorn from `backend/` so `backend/.env` is found.
- Environment variables normally override values from `.env`.
- Unknown variables are ignored instead of producing settings errors.
- `settings` is a single process-wide settings object imported by other modules.

### `backend/.env.example`

This template demonstrates supported settings:

- `APP_NAME` and `APP_VERSION` control FastAPI identity.
- `OLLAMA_API_BASE_URL` selects the Ollama server.
- `DEBUG` is for future or external debug behavior; FastAPI debug mode is not enabled from it.
- `GEMINI_API_KEY` must contain a valid key for Gemini registration.

The real `.env` is ignored by Git through `.gitignore`.

### `backend/app/__init__.py`

This file is empty. It marks `backend/app` as a Python package so imports such as `app.main` and `app.models.chat` work.

---

## 4. API models and validation

### `backend/app/models/chat.py`

Pydantic models define the JSON contract and perform automatic validation.

```python
class ChatMessage(BaseModel):
    role: Literal["system", "user", "assistant"]
    content: str
```

- `ChatMessage` accepts exactly the three declared roles.
- `content` must be a JSON string.
- Pydantic rejects an unknown role and converts the data into a Python object.

```python
class ChatRequest(BaseModel):
    model: str = "qwen2.5:3b"
    messages: list[ChatMessage]
    temperature: float = Field(default=0.7, ge=0, le=2)
    max_tokens: int | None = None
```

- `model` defaults to `qwen2.5:3b` if omitted.
- `messages` is required and must be a list of valid `ChatMessage` objects.
- `temperature` is a number from 0 through 2; values outside that range fail request validation.
- `max_tokens` is optional and has no numeric constraints.
- Pydantic also converts compatible primitive values where appropriate.

```python
class ChatResponse(BaseModel):
    content: str
    model: str
    provider: str
```

- Every provider is normalized to this shape.
- `content` is the generated text.
- `model` is the model name reported back or used for the provider call.
- `provider` identifies `ollama` or `gemini`.
- FastAPI uses this model to filter and serialize the endpoint response.

A valid Ollama request looks like:

```json
{
  "model": "qwen2.5:3b",
  "messages": [{"role": "user", "content": "Explain an API gateway."}],
  "temperature": 0.7,
  "max_tokens": 128
}
```

Invalid JSON, missing `messages`, wrong types, or an invalid role normally produces HTTP 422 before provider code runs.

---

## 5. Provider abstraction and registry

### `backend/app/providers/base.py`

```python
class BaseProvider(ABC):
    @abstractmethod
    async def generate(self, request: ChatRequest) -> ChatResponse:
        pass
```

- `ABC` marks this as an abstract base class.
- `@abstractmethod` defines a required method that subclasses must implement.
- `generate()` must accept a `ChatRequest` and return a `ChatResponse` asynchronously.
- This interface makes Ollama and Gemini replaceable while keeping gateway logic provider-neutral.
- `pass` means the base implementation deliberately does nothing; it is only a contract.

### `backend/app/providers/registry.py`

```python
self._providers: dict[str, BaseProvider] = {}
```

- The registry stores provider objects in an in-memory dictionary.
- A key is the provider name, such as `ollama` or `gemini`.
- The value is an object implementing `BaseProvider.generate()`.

```python
def register(self, name: str, provider: BaseProvider):
    self._providers[name] = provider
```

- `register()` inserts or replaces a provider by name.

```python
def get(self, name: str) -> BaseProvider:
    provider = self._providers.get(name)
    if provider is None:
        raise ValueError(f"Provider '{name}' is not registered")
    return provider
```

- `get()` looks up a provider.
- Missing providers raise `ValueError`, for example when Gemini routing is selected but no Gemini key is configured.

`list_providers()` returns the dictionary keys. It is not currently used by the request path.

---

## 6. Routing and gateway flow

### `backend/app/routing/router.py`

```python
class ModelRouter:
    def __init__(self, registry: ProviderRegistry):
        self.registry = registry
```

- The router holds a registry reference.
- It does not create providers itself.

```python
if model.startswith("qwen"):
    provider_name = "ollama"
elif model.startswith("gemini"):
    provider_name = "gemini"
else:
    raise ValueError(f"Unsupported model: {model}")
```

- Routing is prefix-based and case-sensitive.
- `qwen2.5:3b` maps to Ollama.
- `gemini-2.5-flash` maps to Gemini.
- `Qwen...` or `Gemini...` does not match the lowercase prefixes.
- No model alias, fallback provider, or provider health selection exists.

```python
provider = self.registry.get(provider_name)
return provider_name, provider
```

- The provider name is resolved against the registry.
- A missing Gemini provider raises `ValueError: Provider 'gemini' is not registered`.

### `backend/app/gateway/engine.py`

```python
class LLMGateway:
    def __init__(self, router: ModelRouter):
        self.router = router
```

- The gateway depends on a `ModelRouter` rather than providers directly.
- This keeps provider routing separate from provider HTTP or SDK implementation.

```python
async def complete(self, request: ChatRequest) -> ChatResponse:
    provider_name, provider = self.router.resolve(request.model)
    response = await provider.generate(request)
    return response
```

- `resolve()` maps the model to a provider.
- `provider.generate()` performs the asynchronous upstream operation.
- The normalized `ChatResponse` is returned unchanged.
- `provider_name` is resolved but not used further in this method.

### `backend/app/api/chat.py`

This file constructs the provider registry, router, and gateway at module import time.

```python
router = APIRouter()
registry = ProviderRegistry()
registry.register("ollama", OllamaProvider())
if settings.GEMINI_API_KEY:
    registry.register("gemini", GeminiProvider())

model_router = ModelRouter(registry)
gateway = LLMGateway(model_router)
```

- Ollama is always registered because it needs no API key.
- Gemini is registered only if `GEMINI_API_KEY` is a non-empty string.
- If Gemini is absent, Gemini model names route to the name but fail registry lookup.
- One registry, router, and gateway instance are shared by all requests.
- Ollama and Gemini objects hold no per-request mutable chat state in this implementation.

```python
@router.post("/v1/chat/completions", response_model=ChatResponse)
async def chat_completion(request: ChatRequest):
```

- Registers `POST /v1/chat/completions`.
- FastAPI automatically reads and validates the JSON body into `ChatRequest`.
- `response_model=ChatResponse` instructs FastAPI to serialize the result to the public response contract.

```python
try:
    return await gateway.complete(request)
except ValueError as e:
    raise HTTPException(status_code=400, detail=str(e))
except Exception as e:
    raise HTTPException(status_code=502, detail=str(e))
```

- `ValueError` represents expected routing or configuration errors, such as an unsupported model or missing provider.
- These become HTTP 400 responses.
- Other exceptions represent provider or runtime failures and become HTTP 502.
- `detail=str(e)` exposes provider exception text directly; there is no error sanitization or structured logging yet.

HTTP outcomes:

| Condition | Status | Reason |
| --- | --- | --- |
| Valid body and successful provider call | 200 | Normal chat response |
| Unsupported model prefix | 400 | `ValueError` from `ModelRouter` |
| Gemini model selected with no registered Gemini provider | 400 | `ValueError` from `ProviderRegistry` |
| Invalid JSON or schema | 422 | FastAPI/Pydantic validation |
| HTTP/provider/runtime failure | 502 | `Exception` from provider or gateway |

---

## 7. Ollama provider

### `backend/app/providers/ollama.py`

The Ollama provider translates the common request format into Ollama's HTTP API.

```python
url = f"{settings.OLLAMA_API_BASE_URL}/api/chat"
```

- The provider appends Ollama's chat endpoint path to the configured base URL.
- If the base URL ends with `/`, this can produce `//api/chat`; callers should therefore use a normal base URL such as `http://localhost:11434`.

```python
payload = {
    "model": request.model,
    "messages": [message.model_dump() for message in request.messages],
    "stream": False,
    "options": {
        "temperature": request.temperature,
        "num_predict": request.max_tokens
    }
}
```

- `model` passes the exact model name to Ollama.
- `model_dump()` converts each Pydantic message to a dictionary with `role` and `content`.
- `stream:false` asks Ollama for one complete JSON response rather than a token stream.
- `temperature` maps directly to Ollama options.
- `num_predict` is Ollama's option for maximum generated tokens.
- `num_predict` is sent as JSON `null` when `max_tokens` is omitted.

```python
async with httpx.AsyncClient(timeout=120.0) as client:
    response = await client.post(url, json=payload)
    response.raise_for_status()
```

- `AsyncClient` is created for one provider call and closed when the context exits.
- The call is asynchronous and does not block the event loop while waiting for HTTP I/O.
- `timeout=120.0` applies a 120-second timeout to the HTTP client operation.
- `raise_for_status()` raises an HTTP status exception for 4xx or 5xx responses.

```python
result = response.json()
return ChatResponse(
    content=result["message"]["content"],
    model=result["model"],
    provider="ollama"
)
```

- The JSON response is parsed as a dictionary.
- `message.content` is the generated text.
- `model` is taken from Ollama's response rather than assumed.
- The provider name is explicitly normalized to `ollama`.
- Missing fields or an unexpected response shape raise a normal Python exception.

This provider does not:

- retry failed calls;
- implement streaming;
- maintain conversation history;
- use authentication;
- verify Ollama until a real request is made.

---

## 8. Gemini provider

### `backend/app/providers/gemini.py`

The Gemini provider converts common chat messages into Google GenAI SDK objects.

```python
class GeminiProvider(BaseProvider):
    def __init__(self):
        if not settings.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY is not configured")
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
```

- A Gemini provider should exist only when its API key is configured, but constructor validation also protects direct construction.
- `genai.Client` is the Google SDK client.
- `self.client` stores the client for later `generate()` calls.

```python
system_instruction = "\n".join(
    message.content
    for message in request.messages
    if message.role == "system"
)
```

- Gemini receives system messages separately from normal conversation contents.
- All system message text is joined with newline characters.
- This creates a single system instruction string.

```python
contents = [
    types.Content(
        role="model" if message.role == "assistant" else "user",
        parts=[types.Part.from_text(text=message.content)]
    )
    for message in request.messages
    if message.role != "system"
]
```

- System messages are excluded from the normal contents list.
- User messages become Gemini `user` contents.
- Assistant messages become Gemini `model` contents.
- Each text string becomes a `types.Part` inside a `types.Content` object.
- The original message order remains unchanged after removing system messages.

```python
config = types.GenerateContentConfig(
    temperature=request.temperature,
    max_output_tokens=request.max_tokens,
    system_instruction=system_instruction or None
)
```

- `temperature` and `max_output_tokens` are passed to Gemini.
- `system_instruction` is `None` when no system message exists.

```python
response = await self.client.aio.models.generate_content(
    model=request.model,
    contents=contents,
    config=config
)
```

- `client.aio` selects the SDK's asynchronous API.
- `generate_content()` sends the model name, conversation contents, and generation config.
- The await is necessary because this network operation is asynchronous.

```python
return ChatResponse(
    content=response.text or "",
    model=request.model,
    provider="gemini"
)
```

- `response.text` contains generated text, or `None` when unavailable.
- `or ""` converts that unavailable value into an empty string.
- The requested model name is returned because it is more direct in this adapter than depending on provider metadata.

---

## 9. Complete request lifecycle

Consider this request:

```http
POST /v1/chat/completions
Content-Type: application/json

{
  "model": "qwen2.5:3b",
  "messages": [{"role": "user", "content": "Hello"}],
  "temperature": 0.2,
  "max_tokens": 64
}
```

Execution is:

1. Uvicorn sends the HTTP request to `app.main.app`.
2. FastAPI selects `chat_completion` using the `/v1/chat/completions` route.
3. Pydantic constructs `ChatRequest` and `ChatMessage` objects.
4. Pydantic checks the temperature range and role literals.
5. `chat_completion` calls `gateway.complete(request)`.
6. `LLMGateway.complete()` calls `ModelRouter.resolve(request.model)`.
7. The model prefix `qwen` selects `provider_name="ollama"`.
8. `ProviderRegistry.get("ollama")` retrieves the shared `OllamaProvider`.
9. `OllamaProvider.generate()` builds a payload and posts to `OLLAMA_API_BASE_URL/api/chat`.
10. `httpx` waits for the Ollama response asynchronously.
11. `raise_for_status()` rejects HTTP error responses.
12. Ollama JSON is converted into `ChatResponse(content, model, provider="ollama")`.
13. FastAPI serializes the `ChatResponse` into JSON.
14. The client receives HTTP 200 and a response such as:

```json
{
  "content": "Hi there.",
  "model": "qwen2.5:3b",
  "provider": "ollama"
}
```

For Gemini, steps 7–12 differ: `gemini` is selected, Gemini contents and system instructions are constructed, and the asynchronous Google SDK call returns the text.

---

## 10. Test suite explained

All tests run from `backend/` through pytest.

### `backend/pytest.ini`

```ini
[pytest]
asyncio_default_fixture_loop_scope = function
```

- This configures pytest-asyncio behavior.
- The default event loop scope for async fixtures is the function scope.
- It is associated with the async tests that use `@pytest.mark.asyncio`.

### `backend/tests/test_api.py`

Imports:

- `TestClient` uses FastAPI/Starlette with the application in a simulated HTTP environment.
- `AsyncMock` replaces asynchronous provider methods with controlled test behavior.
- `SimpleNamespace` is used to provide a small fake object with attributes.
- `registry` is imported from `app.api.chat` so tests can patch the actual shared providers.

**Root and health test**

- Sends real HTTP-style GET calls to `/` and `/health` through `TestClient`.
- Checks status code 200 and required JSON fields.
- It verifies response construction, not external service health.

**Ollama routing test**

- Gets the real Ollama provider from the registry.
- Replaces only its `generate` method with `AsyncMock`.
- Posts a chat request to `/v1/chat/completions`.
- Verifies status, JSON response, that `generate` was awaited, and that the Pydantic request reached the provider.
- This tests routing and endpoint orchestration without calling Ollama.

**Gemini routing test**

- Inserts a fake Gemini provider into `registry._providers`.
- The test can cover Gemini routing even if the environment has no Gemini key.
- It sends a model beginning with `gemini` and verifies the response/provider plus `await` call.

**Unsupported model test**

- Sends an unsupported model prefix.
- Expects HTTP 400 and the exact `Unsupported model: unsupported-model` detail.

### `backend/tests/test_ollama_adapter.py`

- Marks the test async with `pytest.mark.asyncio`.
- Changes `settings.OLLAMA_API_BASE_URL` temporarily through a monkeypatch.
- Uses `respx.mock` to intercept the HTTP POST and return a fake Ollama response.
- Builds an actual `ChatRequest` with a Pydantic message and generation settings.
- Calls `OllamaProvider.generate()` directly.
- Verifies normalized `ChatResponse` fields.
- Examines the serialized request body to verify exact model, messages, streaming flag, temperature, and token limit mapping.

This test does not require an Ollama server.

### `backend/tests/test_gemini_adapter.py`

- Temporarily sets a fake Gemini key.
- Replaces `genai.Client` with a lambda that returns a fake nested SDK client.
- `AsyncMock` represents `generate_content`.
- Builds a mixed system/user/assistant conversation.
- Calls `GeminiProvider.generate()` directly.
- Verifies:
  - `system_instruction` is the system message text;
  - roles become `user`, `model`, `user`;
  - temperature and maximum output token values are forwarded;
  - response text is normalized into `ChatResponse`.

This test does not call Google or require credentials.

### `backend/tests/test_ollama.py`

This is a live smoke script, not a normal pytest test function.

- Uses `asyncio.run(main())` to execute the async entry point.
- Creates `OllamaProvider()`.
- Creates a valid request asking about an API gateway.
- Calls Ollama.
- Prints provider, model, and content.

It requires a running Ollama instance and the default `qwen2.5:3b` model unless the code or configuration is changed.

---

## 11. Dependencies

### `backend/requirements.txt`

Runtime web dependencies:

- `fastapi` provides route definitions, validation, and OpenAPI.
- `uvicorn[standard]` runs the ASGI application.
- `pydantic` provides schema and validation classes.
- `pydantic-settings` loads `.env` and environment variables.
- `python-dotenv` provides dotenv support used by settings.
- `httpx` sends Ollama HTTP requests.
- `google-genai` provides Gemini SDK types and async generation.

Testing dependencies:

- `pytest` runs the test suite.
- `pytest-asyncio` supports async test functions.
- `respx` intercepts `httpx` requests for the Ollama adapter test.

Present but not used in the current request path:

- `sqlalchemy[asyncio]` and `asyncpg` for a future async database;
- `alembic` for future migrations;
- `redis` for caching or coordination;
- `tenacity` for future retries.

Versions are not pinned, so fresh installs can resolve different dependency releases over time.

---

## 12. Supporting repository files

### `README.md`

Provides:

- project purpose;
- Python and Ollama requirements;
- virtual-environment setup;
- environment setup;
- model download and server startup commands;
- testing commands;
- links to architecture documentation.

### `docs/architecture-and-operations.md`

Documents the verified runtime architecture, setup, API contract, test strategy, and known limitations. It is operational guidance; it does not change runtime behavior.

### `.gitignore`

Ignores:

- `backend/.env`, protecting credentials;
- `backend/.venv/`, keeping the virtual environment out of Git;
- Python cache directories;
- pytest and coverage artifacts.

### Infrastructure and empty directories

- `infrastructure/docker/` has no implemented Dockerfile or Compose configuration.
- `infrastructure/floci/` has no implemented infrastructure code.
- `infrastructure/monitoring/` has no implementation.
- `backend/app/resilience/` has no retry or circuit-breaker code.
- `backend/app/services/` has no extra application services.

`tenacity` and infrastructure directories do not currently affect chat requests.

---

## 13. Important implementation characteristics

- **Stateless:** no conversation IDs or chat history are stored.
- **Non-streaming:** Ollama uses `stream:false`; Gemini does not implement streaming.
- **No authentication:** any caller can access the endpoint while the server is reachable.
- **No fallback:** a model maps to one provider and a provider call can fail immediately.
- **No retry/circuit breaker:** resilience dependencies and directories are not active.
- **No database/cache:** SQL and Redis dependencies are not connected.
- **No health probes:** `/health` does not call upstream providers.
- **Prefix routing:** names are matched by lowercase strings and are case-sensitive.
- **Shared objects:** registry/router/gateway are constructed once and reused by requests.
- **Offline tests:** HTTP and Gemini SDK behavior is mocked in pytest.
- **Direct exception details:** upstream error text is currently returned in HTTP 400/502 details.

## 14. Fast mental model

If you are debugging the project, follow this chain:

```text
main.py
  → chat.py endpoint
  → chat.py gateway object
  → engine.py LLMGateway
  → router.py ModelRouter
  → registry.py ProviderRegistry
  → ollama.py or gemini.py
  → normalized ChatResponse
  → FastAPI JSON response
```

To change the API request shape, edit `models/chat.py` and any provider payload mapping. To add a provider, implement `BaseProvider`, register it in `api/chat.py`, and add a model-prefix rule in `routing/router.py`. To change provider HTTP behavior, edit `ollama.py` or `gemini.py`. To change startup behavior or public metadata, edit `main.py` and `core/config.py`.
