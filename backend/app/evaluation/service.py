from datetime import datetime, timezone
from uuid import uuid4
from collections.abc import Awaitable, Callable

from app.evaluation.runner import run_evaluation, ModelInvoker
from app.evaluation.schemas import (
    CreateExperimentRequest,
    ExperimentResponse,
    ExperimentStatus,
)

JudgeFunction = Callable[
    [str, str, str, str],
    Awaitable[float],
]

_experiment_inputs: dict[str, CreateExperimentRequest] = {}
_experiments: dict[str, ExperimentResponse] = {}

_model_invoker: ModelInvoker | None = None
_judge_function: JudgeFunction | None = None


def set_model_invoker(invoker: ModelInvoker) -> None:
    global _model_invoker
    _model_invoker = invoker


def set_judge_function(judge: JudgeFunction) -> None:
    global _judge_function
    _judge_function = judge


def create_experiment(
    request: CreateExperimentRequest,
) -> ExperimentResponse:

    experiment_id = str(uuid4())

    experiment = ExperimentResponse(
        id=experiment_id,
        name=request.name,
        status=ExperimentStatus.PENDING,
        model_ids=request.model_ids,
        dataset_size=0,
        created_at=datetime.now(timezone.utc),
    )

    _experiments[experiment_id] = experiment
    _experiment_inputs[experiment_id] = request

    return experiment


def list_experiments() -> list[ExperimentResponse]:
    return list(_experiments.values())


def get_experiment(
    experiment_id: str,
) -> ExperimentResponse | None:
    return _experiments.get(experiment_id)


async def run_experiment(
    experiment_id: str,
) -> ExperimentResponse:

    experiment = get_experiment(experiment_id)
    request = _experiment_inputs.get(experiment_id)

    if experiment is None or request is None:
        raise ValueError("Experiment not found.")

    if _model_invoker is None:
        raise RuntimeError("Model invoker has not been configured.")

    if _judge_function is None:
        raise RuntimeError("Local LLM judge has not been configured.")

    if experiment.status == ExperimentStatus.RUNNING:
        raise ValueError("Experiment is already running.")

    experiment.status = ExperimentStatus.RUNNING

    try:
        # Benchmark integration will be added in the next batch.
        raise NotImplementedError(
            "Benchmark runner integration is the next implementation step."
        )

    except Exception:
        experiment.status = ExperimentStatus.FAILED
        experiment.completed_at = datetime.now(timezone.utc)
        raise