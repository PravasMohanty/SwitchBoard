from abc import ABC, abstractmethod
from collections.abc import AsyncIterator

from app.models.chat import ChatRequest, ProviderChatResponse


class BaseProvider(ABC):

    @abstractmethod
    async def generate(self, request: ChatRequest) -> ProviderChatResponse:
        pass

    @abstractmethod
    def stream(self, request: ChatRequest) -> AsyncIterator[str]:
        pass