from app.providers.registry import ProviderRegistry


class ModelRouter:
    def __init__(self, registry: ProviderRegistry):
        self.registry = registry

    def resolve(self, model: str):
        if model.startswith("qwen"):
            provider_name = "ollama"
        elif model.startswith("gemini"):
            provider_name = "gemini"
        elif model.startswith("gpt-"):
            provider_name = "openai"
        else:
            raise ValueError(f"Unsupported model: {model}")

        provider = self.registry.get(provider_name)
        return provider_name, provider