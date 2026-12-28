
from fastapi import APIRouter, HTTPException
from app.providers.openai import OpenAIProvider
from app.models.chat import ChatRequest, ChatResponse
from app.providers.ollama import OllamaProvider
from app.providers.registry import ProviderRegistry
from app.gateway.engine import LLMGateway
from app.providers.gemini import GeminiProvider
from app.routing.router import ModelRouter
from app.core.config import settings

router = APIRouter()

registry = ProviderRegistry()
registry.register("ollama", OllamaProvider())
if settings.GEMINI_API_KEY:
    registry.register("gemini", GeminiProvider())
if settings.OPENAI_API_KEY:
    registry.register("openai", OpenAIProvider())

model_router = ModelRouter(registry)
gateway = LLMGateway(model_router)


@router.post("/v1/chat/completions", response_model=ChatResponse)
async def chat_completion(request: ChatRequest):

    try:
        return await gateway.complete(request)

    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    except Exception as e:
        raise HTTPException(status_code=502, detail=str(e))
