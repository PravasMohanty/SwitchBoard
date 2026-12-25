
from abc import ABC, abstractmethod

from app.models.chat import ChatRequest, ChatResponse


class BaseProvider(ABC):

    @abstractmethod
    async def generate(self, request: ChatRequest) -> ChatResponse:
        pass
