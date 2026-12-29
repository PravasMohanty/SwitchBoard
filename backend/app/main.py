from contextlib import asynccontextmanager
import json

from app.evaluation.service import (
    set_model_invoker,
    set_judge_function,
)
from fastapi import FastAPI

from app.api.chat import gateway, router as chat_router
from app.api.models import router as models_router
from app.core.config import settings
from app.evaluation.routes import router as evaluation_router
from app.evaluation.schemas import ModelInvocationResult
from app.evaluation.service import set_model_invoker
from app.models.chat import ChatMessage, ChatRequest


async def evaluation_model_invoker(
    model_id: str,
    prompt: str,
    system_prompt: str | None,
) -> ModelInvocationResult:
    messages = []

    if system_prompt:
        messages.append(ChatMessage(role="system", content=system_prompt))

    messages.append(ChatMessage(role="user", content=prompt))

    response = await gateway.complete(
        ChatRequest(model=model_id, messages=messages)
    )

    return ModelInvocationResult(
        content=response.content,
        prompt_tokens=response.prompt_tokens,
        completion_tokens=response.completion_tokens,
    )


set_model_invoker(evaluation_model_invoker)


@asynccontextmanager
async def lifespan(app: FastAPI):
    print(f"Starting {settings.APP_NAME}...")
    yield
    print(f"Shutting down {settings.APP_NAME}...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
    description="An intelligent LLM gateway and AI infrastructure platform.",
)
app.include_router(chat_router)
app.include_router(models_router)
app.include_router(evaluation_router)


@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "message": "SwitchBoard is running successfully!"
    }


@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "message": f"{settings.APP_NAME} is running smoothly!"
    }