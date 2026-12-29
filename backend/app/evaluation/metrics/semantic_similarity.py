import math
from collections.abc import Callable


def cosine_similarity(
    vector_a: list[float],
    vector_b: list[float],
) -> float:
    if len(vector_a) != len(vector_b):
        raise ValueError("Embedding dimensions must match.")

    dot_product = sum(a * b for a, b in zip(vector_a, vector_b))

    magnitude_a = math.sqrt(sum(a * a for a in vector_a))
    magnitude_b = math.sqrt(sum(b * b for b in vector_b))

    if magnitude_a == 0 or magnitude_b == 0:
        return 0.0

    return dot_product / (magnitude_a * magnitude_b)


def calculate_semantic_similarity(
    generated_text: str,
    expected_text: str,
    embed: Callable[[str], list[float]],
) -> float:
    generated_embedding = embed(generated_text)
    expected_embedding = embed(expected_text)

    return cosine_similarity(
        generated_embedding,
        expected_embedding,
    )