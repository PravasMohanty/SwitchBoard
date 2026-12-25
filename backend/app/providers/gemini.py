from google import genai
from google.genai import types

from app.core.config import settings
from app.models.chat import ChatRequest, ChatResponse
from app.providers.base import BaseProvider


class GeminiProvider(BaseProvider):
    def __init__(self):
        if not settings.GEMINI_API_KEY:
            raise ValueError("GEMINI_API_KEY is not configured")

        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)

    async def generate(self, request: ChatRequest) -> ChatResponse:
        # Separate system instructions from conversation messages.
        system_instruction = "\n".join(
            message.content
            for message in request.messages
            if message.role == "system"
        )

        contents = [
            types.Content(
                role="model" if message.role == "assistant" else "user",
                parts=[types.Part.from_text(text=message.content)]
            )
            for message in request.messages
            if message.role != "system"
        ]

        config = types.GenerateContentConfig(
            temperature=request.temperature,
            max_output_tokens=request.max_tokens,
            system_instruction=system_instruction or None
        )

        response = await self.client.aio.models.generate_content(
            model=request.model,
            contents=contents,
            config=config
        )

        return ChatResponse(
            content=response.text or "",
            model=request.model,
            provider="gemini"
        )