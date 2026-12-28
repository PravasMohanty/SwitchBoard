
import json
import time
import uuid

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse, JSONResponse

from app.models.chat import (
    ChatRequest,
    OpenAIChatResponse,
    OpenAIMessage,
    ChatChoice,
    ChatStreamChunk,
    ChatChunkChoice,
    ChatChunkDelta,
)
from app.providers.ollama import OllamaProvider
from app.providers.gemini import GeminiProvider
from app.providers.openai import OpenAIProvider
from app.providers.registry import ProviderRegistry
from app.gateway.engine import LLMGateway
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

def error_response(message: str, status_code: int, error_type: str, code: str):
    return JSONResponse(
        status_code=status_code,
        content={
            "error": {
                "message": message,
                "type": error_type,
                "code": code
            }
        }
    )


@router.post("/v1/chat/completions")
async def chat_completion(request: ChatRequest):

    if request.stream:

        async def event_generator():
            chunk_id = f"chatcmpl-{uuid.uuid4().hex[:12]}"
            created = int(time.time())

            try:
                # Initial assistant role chunk
                initial_chunk = ChatStreamChunk(
                    id=chunk_id,
                    created=created,
                    model=request.model,
                    choices=[
                        ChatChunkChoice(
                            delta=ChatChunkDelta(role="assistant")
                        )
                    ]
                )

                yield f"data: {initial_chunk.model_dump_json()}\n\n"

                async for content in gateway.stream(request):
                    chunk = ChatStreamChunk(
                        id=chunk_id,
                        created=created,
                        model=request.model,
                        choices=[
                            ChatChunkChoice(
                                delta=ChatChunkDelta(content=content)
                            )
                        ]
                    )

                    yield f"data: {chunk.model_dump_json()}\n\n"

                # Final chunk
                final_chunk = ChatStreamChunk(
                    id=chunk_id,
                    created=created,
                    model=request.model,
                    choices=[
                        ChatChunkChoice(
                            delta=ChatChunkDelta(),
                            finish_reason="stop"
                        )
                    ]
                )

                yield f"data: {final_chunk.model_dump_json()}\n\n"
                yield "data: [DONE]\n\n"

            except Exception as e:
                error = {
                    "error": {
                    "message": str(e),
                    "type": "server_error",
                    "code": "provider_error"
                        }
                }
                yield f"data: {json.dumps(error)}\n\n"
        return StreamingResponse(
            event_generator(),
            media_type="text/event-stream"
        )

    try:
        result = await gateway.complete(request)

        return OpenAIChatResponse(
            id=f"chatcmpl-{uuid.uuid4().hex[:12]}",
            created=int(time.time()),
            model=result.model,
            choices=[
                ChatChoice(
                    message=OpenAIMessage(
                        role="assistant",
                        content=result.content
                    ),
                    finish_reason="stop"
                )
            ]
        )

    except ValueError as e:
        return error_response(str(e), 400, "invalid_request_error", "invalid_request")

    except ValueError as e:
        return error_response(
            str(e), 400, "invalid_request_error", "invalid_request"
        )

    except TimeoutError as e:
        return error_response(
            str(e), 504, "server_error", "provider_timeout"
    )

    except Exception as e:
        return error_response(
            str(e), 502, "server_error", "provider_error"
        )
        
