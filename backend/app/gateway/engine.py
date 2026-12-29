import asyncio
from collections.abc import AsyncIterator

from app.models.chat import ChatRequest, ProviderChatResponse
from app.routing.router import ModelRouter


class LLMGateway:

    def __init__(self, router: ModelRouter):
        self.router = router

    async def complete(self, request: ChatRequest) -> ProviderChatResponse:
        provider_name, provider = self.router.resolve(request.model)

        try:
            return await asyncio.wait_for(
                provider.generate(request),
                timeout=60
            )

        except asyncio.TimeoutError:
            raise TimeoutError(
                f"{provider_name} provider timed out after 60 seconds"
            )

        except Exception as e:
            raise RuntimeError(
                f"{provider_name} provider failed: {str(e)}"
            ) from e

    async def stream(self, request: ChatRequest) -> AsyncIterator[str]:
        provider_name, provider = self.router.resolve(request.model)

        async for chunk in provider.stream(request):
            yield chunk