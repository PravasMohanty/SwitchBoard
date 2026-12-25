
from app.providers.base import BaseProvider


class ProviderRegistry:

    def __init__(self):
        self._providers: dict[str, BaseProvider] = {}

    def register(self, name: str, provider: BaseProvider):
        self._providers[name] = provider

    def get(self, name: str) -> BaseProvider:
        provider = self._providers.get(name)

        if provider is None:
            raise ValueError(f"Provider '{name}' is not registered")

        return provider

    def list_providers(self) -> list[str]:
        return list(self._providers.keys())
