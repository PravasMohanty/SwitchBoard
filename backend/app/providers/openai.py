
from openai import AsyncOpenAI

from app.core.config import settings
from app.models.chat import ChatRequest, ChatResponse
from app.providers.base import BaseProvider


class OpenAIProvider(BaseProvider):

    def __init__(self):
        if not settings.OPENAI_API_KEY:
            raise ValueError("OPENAI_API_KEY is not configured")

        self.client = AsyncOpenAI(
            api_key=settings.OPENAI_API_KEY
        )

    async def generate(self, request: ChatRequest) -> ChatResponse:

        response = await self.client.chat.completions.create(
            model=request.model,
            messages=[
                message.model_dump()
                for message in request.messages
            ],
            temperature=request.temperature,
            max_tokens=request.max_tokens
        )

        return ChatResponse(
            content=response.choices[0].message.content or "",
            model=response.model,
            provider="openai"
        )
