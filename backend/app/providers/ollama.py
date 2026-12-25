
import httpx

from app.core.config import settings
from app.models.chat import ChatRequest, ChatResponse
from app.providers.base import BaseProvider


class OllamaProvider(BaseProvider):

    async def generate(self, request: ChatRequest) -> ChatResponse:

        url = f"{settings.OLLAMA_API_BASE_URL}/api/chat"

        payload = {
            "model": request.model,
            "messages": [
                message.model_dump()
                for message in request.messages
            ],
            "stream": False,
            "options": {
                "temperature": request.temperature,
                "num_predict": request.max_tokens
            }
        }

        async with httpx.AsyncClient(timeout=120.0) as client:
            response = await client.post(url, json=payload)
            response.raise_for_status()

        result = response.json()

        return ChatResponse(
            content=result["message"]["content"],
            model=result["model"],
            provider="ollama"
        )
