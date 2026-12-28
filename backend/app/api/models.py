
from fastapi import APIRouter

from app.api.chat import registry

router = APIRouter()


@router.get("/v1/models")
async def list_models():
    models = []

    available_models = {
        "ollama": ["qwen2.5:3b"],
        "gemini": ["gemini-3.5-flash-lite"],
        "openai": ["gpt-4o-mini"],
    }

    for provider_name, model_ids in available_models.items():
        if provider_name in registry._providers:
            for model_id in model_ids:
                models.append({
                    "id": model_id,
                    "object": "model",
                    "owned_by": provider_name
                })

    return {
        "object": "list",
        "data": models
    }
