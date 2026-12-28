from fastapi import FastAPI
from app.core.config import settings
from contextlib import asynccontextmanager
from app.api.chat import router as chat_router
from app.api.models import router as models_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    # Perform any startup tasks here
    print(f"Starting {settings.APP_NAME}...")
    yield
    # Perform any shutdown tasks here
    print(f"Shutting down {settings.APP_NAME}...")


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    lifespan=lifespan,
    description="An intelligent LLM gateway and AI infrastructure platform."
)
app.include_router(chat_router)
app.include_router(models_router)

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