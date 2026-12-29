def calculate_token_usage(
    prompt_tokens: list[int],
    completion_tokens: list[int],
) -> dict:
    return {
        "total_prompt_tokens": sum(prompt_tokens),
        "total_completion_tokens": sum(completion_tokens),
        "total_tokens": sum(prompt_tokens) + sum(completion_tokens),
    }