from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    APP_NAME: str = "SwitchBoard"
    APP_VERSION: str = "1.0.0"
    OLLAMA_API_BASE_URL: str = "http://localhost:11434"
    GEMINI_API_KEY: str | None = None
    OPENAI_API_KEY: str | None = None
    DEBUG: bool = True

    model_config = SettingsConfigDict(
        env_file=".env", 
        env_file_encoding="utf-8",
        extra="ignore"
        )

settings = Settings()