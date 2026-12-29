import time
from collections.abc import Awaitable, Callable

from app.evaluation.benchmarks import BenchmarkQuestion
from app.evaluation.evaluators import (
    JudgeFunction,
    evaluate_question,
)
from app.evaluation.schemas import (
    EvaluationSampleResult,
    ModelInvocationResult,
    ModelEvaluationSummary,
)

from app.evaluation.metrics.latency import calculate_latency_metrics
from app.evaluation.metrics.token_usage import calculate_token_usage


ModelInvoker = Callable[
    [str, str, str | None],
    Awaitable[ModelInvocationResult],
]


async def run_evaluation(
    model_ids: list[str],
    questions: list[BenchmarkQuestion],
    system_prompt: str | None,
    invoke_model: ModelInvoker,
    judge: JudgeFunction,
) -> tuple[
    list[EvaluationSampleResult],
    list[ModelEvaluationSummary],
]:

    all_results = []
    summaries = []

    for model_id in model_ids:
        model_results = []

        for index, question in enumerate(questions):

            start_time = time.perf_counter()

            try:
                response = await invoke_model(
                    model_id,
                    question.prompt,
                    system_prompt,
                )

                latency_ms = (
                    time.perf_counter() - start_time
                ) * 1000

                result = EvaluationSampleResult(
                    model_id=model_id,
                    row_index=index,
                    input=question.prompt,
                    expected_output=question.expected_output,
                    output=response.content,
                    latency_ms=latency_ms,
                    prompt_tokens=response.prompt_tokens,
                    completion_tokens=response.completion_tokens,
                )

            except Exception as exc:
                result = EvaluationSampleResult(
                    model_id=model_id,
                    row_index=index,
                    input=question.prompt,
                    expected_output=question.expected_output,
                    error=str(exc),
                )

                model_results.append(result)
                all_results.append(result)
                continue

            try:
                score = await evaluate_question(
                    question=question,
                    generated_output=response.content,
                    judge=judge,
                )

                result.judge_score = score

            except Exception as exc:
                result.evaluation_error = str(exc)

            model_results.append(result)
            all_results.append(result)

        successful = [
            result for result in model_results
            if result.error is None
        ]

        latencies = [
            result.latency_ms
            for result in successful
            if result.latency_ms is not None
        ]

        prompt_tokens = [
            result.prompt_tokens
            for result in successful
            if result.prompt_tokens is not None
        ]

        completion_tokens = [
            result.completion_tokens
            for result in successful
            if result.completion_tokens is not None
        ]

        judge_scores = [
            result.judge_score
            for result in successful
            if result.judge_score is not None
        ]

        latency_metrics = calculate_latency_metrics(latencies)

        token_metrics = calculate_token_usage(
            prompt_tokens,
            completion_tokens,
        )

        summaries.append(
            ModelEvaluationSummary(
                model_id=model_id,
                total_samples=len(model_results),
                successful_samples=len(successful),
                failed_samples=len(model_results) - len(successful),
                average_latency_ms=latency_metrics["average_latency_ms"],
                p95_latency_ms=latency_metrics["p95_latency_ms"],
                total_prompt_tokens=token_metrics["total_prompt_tokens"],
                total_completion_tokens=token_metrics["total_completion_tokens"],
                average_judge_score=(
                    sum(judge_scores) / len(judge_scores)
                    if judge_scores else None
                ),
            )
        )

    return all_results, summaries