from openai import AsyncOpenAI

from app.core.config import settings
from app.models.chat import ChatRequest, ProviderChatResponse
from app.providers.base import BaseProvider


class OpenAIProvider(BaseProvider):

    def __init__(self):
        if not settings.OPENAI_API_KEY:
            raise ValueError("OPENAI_API_KEY is not configured")

        self.client = AsyncOpenAI(
            api_key=settings.OPENAI_API_KEY
        )

    async def generate(self, request: ChatRequest) -> ProviderChatResponse:

        response = await self.client.chat.completions.create(
            model=request.model,
            messages=[
                message.model_dump()
                for message in request.messages
            ],
            temperature=request.temperature,
            max_tokens=request.max_tokens
        )

        usage = getattr(response, "usage", None)

        return ProviderChatResponse(
            content=response.choices[0].message.content or "",
            model=response.model,
            provider="openai",
            prompt_tokens=getattr(usage, "prompt_tokens", None),
            completion_tokens=getattr(usage, "completion_tokens", None)
        )

    async def stream(self, request: ChatRequest):
        response = await self.client.chat.completions.create(
            model=request.model,
            messages=[
                message.model_dump()
                for message in request.messages
            ],
            temperature=request.temperature,
            max_tokens=request.max_tokens,
            stream=True
        )

        async for chunk in response:
            if not chunk.choices:
                continue

            content = chunk.choices[0].delta.content

            if content:
                yield content