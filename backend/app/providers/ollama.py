import httpx
import json
from app.core.config import settings
from app.models.chat import ChatRequest, ProviderChatResponse
from app.providers.base import BaseProvider


class OllamaProvider(BaseProvider):

    async def generate(self, request: ChatRequest) -> ProviderChatResponse:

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

        return ProviderChatResponse(
            content=result["message"]["content"],
            model=result["model"],
            provider="ollama",
            prompt_tokens=result.get("prompt_eval_count"),
            completion_tokens=result.get("eval_count")
        )

    async def stream(self, request: ChatRequest):

        url = f"{settings.OLLAMA_API_BASE_URL}/api/chat"

        payload = {
            "model": request.model,
            "messages": [
                message.model_dump()
                for message in request.messages
            ],
            "stream": True,
            "options": {
                "temperature": request.temperature,
                "num_predict": request.max_tokens
            }
        }

        async with httpx.AsyncClient(timeout=120.0) as client:
            async with client.stream("POST", url, json=payload) as response:
                response.raise_for_status()

                async for line in response.aiter_lines():
                    if not line:
                        continue

                    data = json.loads(line)
                    content = data.get("message", {}).get("content", "")

                    if content:
                        yield content