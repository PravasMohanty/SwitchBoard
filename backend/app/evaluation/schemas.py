from datetime import datetime
from enum import Enum
from typing import Any

from pydantic import BaseModel, Field


class ExperimentStatus(str, Enum):
    PENDING = "pending"
    RUNNING = "running"
    COMPLETED = "completed"
    FAILED = "failed"


class DatasetRow(BaseModel):
    prompt: str
    expected_output: str | None = None
    metadata: dict[str, Any] = Field(default_factory=dict)


class CreateExperimentRequest(BaseModel):
    name: str
    benchmark_id: str
    model_ids: list[str] = Field(min_length=1)
    system_prompt: str | None = None



class ModelInvocationResult(BaseModel):
    content: str
    prompt_tokens: int | None = None
    completion_tokens: int | None = None


class EvaluationSampleResult(BaseModel):
    model_id: str
    row_index: int
    input: str
    expected_output: str | None = None
    output: str | None = None

    latency_ms: float | None = None
    prompt_tokens: int | None = None
    completion_tokens: int | None = None

    semantic_similarity: float | None = None
    judge_score: float | None = None

    error: str | None = None
    evaluation_error: str | None = None


class ModelEvaluationSummary(BaseModel):
    model_id: str
    total_samples: int
    successful_samples: int
    failed_samples: int

    average_latency_ms: float | None = None
    p95_latency_ms: float | None = None

    total_prompt_tokens: int = 0
    total_completion_tokens: int = 0

    average_semantic_similarity: float | None = None
    average_judge_score: float | None = None


class ExperimentResponse(BaseModel):
    id: str
    name: str
    status: ExperimentStatus

    model_ids: list[str]
    dataset_size: int

    created_at: datetime
    completed_at: datetime | None = None

    results: list[EvaluationSampleResult] = Field(default_factory=list)
    summaries: list[ModelEvaluationSummary] = Field(default_factory=list)