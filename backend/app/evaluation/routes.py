from fastapi import APIRouter, HTTPException, status

from app.evaluation.schemas import (
    CreateExperimentRequest,
    ExperimentResponse,
)

from app.evaluation.service import (
    create_experiment,
    list_experiments,
    get_experiment,
    run_experiment,
)


router = APIRouter(
    prefix="/api/evaluations",
    tags=["Evaluations"],
)


@router.post(
    "",
    response_model=ExperimentResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_evaluation(
    request: CreateExperimentRequest,
):
    return create_experiment(request)


@router.get(
    "",
    response_model=list[ExperimentResponse],
)
async def get_all_evaluations():
    return list_experiments()


@router.get(
    "/{experiment_id}",
    response_model=ExperimentResponse,
)
async def get_evaluation(experiment_id: str):

    experiment = get_experiment(experiment_id)

    if experiment is None:
        raise HTTPException(
            status_code=404,
            detail="Experiment not found.",
        )

    return experiment


@router.post(
    "/{experiment_id}/run",
    response_model=ExperimentResponse,
)
async def execute_evaluation(experiment_id: str):

    try:
        return await run_experiment(experiment_id)

    except ValueError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc),
        )

    except RuntimeError as exc:
        raise HTTPException(
            status_code=503,
            detail=str(exc),
        )