from collections.abc import Awaitable, Callable


JudgeFunction = Callable[
    [str, str, str],
    Awaitable[float],
]


async def evaluate_with_llm_judge(
    prompt: str,
    expected_output: str,
    generated_output: str,
    judge: JudgeFunction,
) -> float:
    """
    Returns a judge score from 0 to 1.

    The judge callback is responsible for asking an LLM
    to evaluate the generated response.
    """

    score = await judge(
        prompt,
        expected_output,
        generated_output,
    )

    if not 0.0 <= score <= 1.0:
        raise ValueError("Judge score must be between 0 and 1.")

    return score