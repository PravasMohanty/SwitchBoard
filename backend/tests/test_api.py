xfrom types import SimpleNamespace
from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app.api.chat import registry
from app.main import app
from app.models.chat import ChatResponse


client = TestClient(app)


def test_root_and_health_endpoints():
    root_response = client.get("/")
    health_response = client.get("/health")

    assert root_response.status_code == 200
    assert root_response.json()["name"]
    assert health_response.status_code == 200
    assert health_response.json()["status"] == "healthy"


def test_chat_completion_routes_through_ollama_provider(monkeypatch):
    provider = registry.get("ollama")
    generate = AsyncMock(
        return_value=ChatResponse(
            content="A gateway routes requests.",
            model="qwen2.5:3b",
            provider="ollama",
        )
    )
    monkeypatch.setattr(provider, "generate", generate)

    response = client.post(
        "/v1/chat/completions",
        json={
            "model": "qwen2.5:3b",
            "messages": [{"role": "user", "content": "Explain a gateway."}],
        },
    )

    assert response.status_code == 200
    assert response.json() == {
        "content": "A gateway routes requests.",
        "model": "qwen2.5:3b",
        "provider": "ollama",
    }
    generate.assert_awaited_once()
    request = generate.await_args.args[0]
    assert request.model == "qwen2.5:3b"
    assert request.messages[0].content == "Explain a gateway."


def test_chat_completion_routes_gemini_model_to_registered_provider(monkeypatch):
    generate = AsyncMock(
        return_value=ChatResponse(
            content="A Gemini answer.",
            model="gemini-test-model",
            provider="gemini",
        )
    )
    monkeypatch.setitem(
        registry._providers,
        "gemini",
        SimpleNamespace(generate=generate),
    )

    response = client.post(
        "/v1/chat/completions",
        json={
            "model": "gemini-test-model",
            "messages": [{"role": "user", "content": "Hello Gemini."}],
        },
    )

    assert response.status_code == 200
    assert response.json()["provider"] == "gemini"
    generate.assert_awaited_once()


def test_chat_completion_rejects_unsupported_model():
    response = client.post(
        "/v1/chat/completions",
        json={
            "model": "unsupported-model",
            "messages": [{"role": "user", "content": "Hello"}],
        },
    )

    assert response.status_code == 400
    assert response.json()["detail"] == "Unsupported model: unsupported-model"