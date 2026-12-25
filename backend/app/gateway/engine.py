
from app.models.chat import ChatRequest, ChatResponse
from app.routing.router import ModelRouter


class LLMGateway:

    def __init__(self, router: ModelRouter):
        self.router = router

    async def complete(self, request: ChatRequest) -> ChatResponse:

        provider_name, provider = self.router.resolve(request.model)

        response = await provider.generate(request)

        return response
