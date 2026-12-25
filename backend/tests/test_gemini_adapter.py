from types import SimpleNamespace
from unittest.mock import AsyncMock

import pytest

from app.core.config import settings
from app.models.chat import ChatMessage, ChatRequest
from app.providers.gemini import GeminiProvider


@pytest.mark.asyncio
async def test_gemini_provider_maps_messages_and_response(monkeypatch):
    monkeypatch.setattr(settings, "GEMINI_API_KEY", "test-key")
    generate_content = AsyncMock(return_value=SimpleNamespace(text="A concise answer."))
    client = SimpleNamespace(
        aio=SimpleNamespace(
            models=SimpleNamespace(generate_content=generate_content)
        )
    )
    monkeypatch.setattr(
        "app.providers.gemini.genai.Client",
        lambda api_key: client,
    )
    provider = GeminiProvider()
    request = ChatRequest(
        model="gemini-2.5-flash",
        messages=[
            ChatMessage(role="system", content="Be concise."),
            ChatMessage(role="user", content="Question one"),
            ChatMessage(role="assistant", content="Answer one"),
            ChatMessage(role="user", content="Question two"),
        ],
        temperature=0.4,
        max_tokens=128,
    )

    response = await provider.generate(request)

    assert response.content == "A concise answer."
    assert response.model == "gemini-2.5-flash"
    assert response.provider == "gemini"
    generate_content.assert_awaited_once()
    call = generate_content.await_args.kwargs
    assert call["model"] == "gemini-2.5-flash"
    assert [content.role for content in call["contents"]] == [
        "user",
        "model",
        "user",
    ]
    assert call["config"].system_instruction == "Be concise."
    assert call["config"].temperature == 0.4
    assert call["config"].max_output_tokens == 128