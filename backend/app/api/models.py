
from fastapi import APIRouter

router = APIRouter()


@router.get("/v1/models")
async def list_models():
    return {
        "object": "list",
        "data": [
            {
                "id": "qwen2.5:3b",
                "object": "model",
                "owned_by": "ollama"
            },
            {
                "id": "gemini-2.5-flash",
                "object": "model",
                "owned_by": "google"
            },
            {
                "id": "gpt-4o-mini",
                "object": "model",
                "owned_by": "openai"
            }
        ]
    }
