
import asyncio

from app.models.chat import ChatRequest, ChatResponse
from app.routing.router import ModelRouter


class LLMGateway:

    def __init__(self, router: ModelRouter):
        self.router = router

    async def complete(self, request: ChatRequest) -> ChatResponse:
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
