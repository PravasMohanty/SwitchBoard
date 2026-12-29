
from unittest.mock import AsyncMock

from fastapi.testclient import TestClient

from app.main import app
from app.models.chat import ProviderChatResponse


client = TestClient(app)


def test_create_and_list_evaluation():

    create_response = client.post(
        "/api/evaluations",
        json={
            "name": "Gateway benchmark",
            "benchmark_id": "reasoning",
            "model_ids": ["qwen2.5:3b"],
        },
    )

    assert create_response.status_code == 201

    experiment = create_response.json()

    assert experiment["name"] == "Gateway benchmark"
    assert experiment["status"] == "pending"
    assert experiment["dataset_size"] == 2
    assert experiment["model_ids"] == ["qwen2.5:3b"]

    list_response = client.get("/api/evaluations")

    assert list_response.status_code == 200

    assert any(
        item["id"] == experiment["id"]
        for item in list_response.json()
    )


def test_run_evaluation_uses_gateway(monkeypatch):

    from app.api.chat import gateway
    from app.evaluation import service

    # Mock candidate model response
    generate = AsyncMock(
        return_value=ProviderChatResponse(
            content="The answer is 1320.",
            model="qwen2.5:3b",
            provider="ollama",
            prompt_tokens=20,
            completion_tokens=10,
        )
    )

    monkeypatch.setattr(gateway, "complete", generate)

    # Mock local LLM judge
    judge = AsyncMock(return_value=0.85)

    monkeypatch.setattr(
        service,
        "_judge_function",
        judge,
    )

    create_response = client.post(
        "/api/evaluations",
        json={
            "name": "Live gateway run",
            "benchmark_id": "reasoning",
            "model_ids": ["qwen2.5:3b"],
            "system_prompt": "Be concise.",
        },
    )

    assert create_response.status_code == 201

    experiment_id = create_response.json()["id"]

    run_response = client.post(
        f"/api/evaluations/{experiment_id}/run"
    )

    assert run_response.status_code == 200

    result = run_response.json()

    assert result["status"] == "completed"

    # Reasoning benchmark contains two questions
    assert len(result["results"]) == 2

    # Candidate model was invoked twice
    assert generate.await_count == 2

    # Judge evaluated both generated responses
    assert judge.await_count == 2

    # Verify individual scores
    for sample in result["results"]:
        assert sample["output"] == "The answer is 1320."
        assert sample["judge_score"] == 0.85
        assert sample["error"] is None
        assert sample["evaluation_error"] is None

    # Verify summary
    summary = result["summaries"][0]

    assert summary["successful_samples"] == 2
    assert summary["failed_samples"] == 0
    assert summary["average_judge_score"] == 0.85

    # Verify candidate model received system and user messages
    request = generate.await_args.args[0]

    assert request.model == "qwen2.5:3b"
    assert request.messages[0].role == "system"
    assert request.messages[1].role == "user"
