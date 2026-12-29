from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app.main import app
from app.models.chat import ProviderChatResponse


client = TestClient(app)


def test_create_and_list_evaluation(monkeypatch):
    create_response = client.post(
        "/api/evaluations",
        json={
            "name": "Gateway benchmark",
            "model_ids": ["qwen2.5:3b"],
            "rows": [{"prompt": "Hello", "expected_output": "Hi"}],
        },
    )

    assert create_response.status_code == 201
    experiment = create_response.json()
    assert experiment["name"] == "Gateway benchmark"
    assert experiment["status"] == "pending"
    assert experiment["dataset_size"] == 1

    list_response = client.get("/api/evaluations")
    assert list_response.status_code == 200
    assert any(item["id"] == experiment["id"] for item in list_response.json())


def test_run_evaluation_uses_gateway(monkeypatch):
    from app.api.chat import gateway

    generate = AsyncMock(
        return_value=ProviderChatResponse(
            content="Hi",
            model="qwen2.5:3b",
            provider="ollama",
            prompt_tokens=4,
            completion_tokens=2,
        )
    )
    monkeypatch.setattr(gateway, "complete", generate)

    create_response = client.post(
        "/api/evaluations",
        json={
            "name": "Live gateway run",
            "model_ids": ["qwen2.5:3b"],
            "rows": [{"prompt": "Hello", "expected_output": "Hi"}],
            "system_prompt": "Be concise.",
        },
    )
    experiment_id = create_response.json()["id"]

    run_response = client.post(f"/api/evaluations/{experiment_id}/run")

    assert run_response.status_code == 200
    result = run_response.json()
    assert result["status"] == "completed"
    assert result["results"][0]["output"] == "Hi"
    assert result["summaries"][0]["successful_samples"] == 1

    request = generate.await_args.args[0]
    assert request.model == "qwen2.5:3b"
    assert request.messages[0].role == "system"
    assert request.messages[1].role == "user"
