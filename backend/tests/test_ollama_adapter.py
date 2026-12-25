import httpx
import pytest
import respx

from app.core.config import settings
from app.models.chat import ChatMessage, ChatRequest
from app.providers.ollama import OllamaProvider


@pytest.mark.asyncio
async def test_ollama_provider_sends_chat_request_and_maps_response(monkeypatch):
    base_url = "http://ollama.test"
    monkeypatch.setattr(settings, "OLLAMA_API_BASE_URL", base_url)

    request = ChatRequest(
        model="qwen2.5:3b",
        messages=[ChatMessage(role="user", content="Hello")],
        temperature=0.2,
        max_tokens=64,
    )
    response_data = {
        "model": "qwen2.5:3b",
        "message": {"role": "assistant", "content": "Hi there."},
    }

    with respx.mock(assert_all_called=True) as mock_router:
        route = mock_router.post(f"{base_url}/api/chat").mock(
            return_value=httpx.Response(200, json=response_data)
        )

        response = await OllamaProvider().generate(request)

    assert response.content == "Hi there."
    assert response.model == "qwen2.5:3b"
    assert response.provider == "ollama"
    assert route.calls[0].request.content == (
        b'{"model":"qwen2.5:3b","messages":[{"role":"user",'
        b'"content":"Hello"}],"stream":false,"options":'
        b'{"temperature":0.2,"num_predict":64}}'
    )