
import asyncio

from app.models.chat import ChatRequest, ChatMessage
from app.providers.ollama import OllamaProvider


async def main():
    provider = OllamaProvider()

    request = ChatRequest(
        model="qwen2.5:3b",
        messages=[
            ChatMessage(
                role="user",
                content="Explain what an API gateway does in two sentences."
            )
        ]
    )

    result = await provider.generate(request)

    print("\nProvider:", result.provider)
    print("Model:", result.model)
    print("Response:", result.content)


if __name__ == "__main__":
    asyncio.run(main())
