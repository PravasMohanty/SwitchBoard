
from collections.abc import Awaitable, Callable

from app.evaluation.benchmarks import BenchmarkQuestion


# The judge callback will be connected to a real LLM later.
JudgeFunction = Callable[
    [str, str, str, str],
    Awaitable[float],
]


async def evaluate_question(
    question: BenchmarkQuestion,
    generated_output: str,
    judge: JudgeFunction | None = None,
) -> float:
    """
    Evaluate one model response using the method
    specified by the benchmark question.

    Returns a score between 0.0 and 1.0.
    """

    if question.evaluation_method == "exact_match":
        expected = question.expected_output.strip().lower()
        actual = generated_output.strip().lower()

        return 1.0 if actual == expected else 0.0

    if question.evaluation_method == "llm_judge":
        if judge is None:
            raise RuntimeError(
                "LLM judge has not been configured."
            )

        score = await judge(
            question.prompt,
            question.expected_output,
            generated_output,
            question.rubric,
        )

        if not 0.0 <= score <= 1.0:
            raise ValueError(
                "Judge score must be between 0 and 1."
            )

        return score

    if question.evaluation_method == "code_execution":
        raise NotImplementedError(
            "Code execution evaluator has not been implemented yet."
        )

    raise ValueError(
        f"Unsupported evaluation method: "
        f"{question.evaluation_method}"
    )
