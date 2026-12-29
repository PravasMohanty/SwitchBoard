
from typing import Literal
from pydantic import BaseModel


EvaluationMethod = Literal[
    "llm_judge",
    "exact_match",
    "code_execution",
]


class BenchmarkQuestion(BaseModel):
    id: str
    prompt: str
    expected_output: str
    evaluation_method: EvaluationMethod
    rubric: str


class BenchmarkSuite(BaseModel):
    id: str
    name: str
    description: str
    questions: list[BenchmarkQuestion]


BENCHMARKS: dict[str, BenchmarkSuite] = {

    "research": BenchmarkSuite(
        id="research",
        name="Research & Information Synthesis",
        description="Tests factual understanding, synthesis and completeness.",
        questions=[
            BenchmarkQuestion(
                id="research_001",
                prompt="Explain the difference between supervised and unsupervised machine learning. Give one practical example of each.",
                expected_output="Supervised learning uses labelled data to learn a mapping from inputs to known outputs. Unsupervised learning finds patterns in unlabelled data. Examples include spam classification and customer clustering.",
                evaluation_method="llm_judge",
                rubric="Assess factual correctness, coverage of both learning types, quality of examples and clarity."
            ),
            BenchmarkQuestion(
                id="research_002",
                prompt="Explain why correlation does not necessarily imply causation. Give a practical example.",
                expected_output="Correlation indicates association between variables, while causation means one variable produces a change in another. Confounding variables or coincidence can explain correlation.",
                evaluation_method="llm_judge",
                rubric="Assess whether the distinction is accurate and whether the example demonstrates confounding or coincidence."
            ),
        ],
    ),

    "reasoning": BenchmarkSuite(
        id="reasoning",
        name="Reasoning & Problem Solving",
        description="Tests multi-step logical and mathematical problem solving.",
        questions=[
            BenchmarkQuestion(
                id="reasoning_001",
                prompt="A shop gives a 20% discount on an item priced at Rs. 1500. After the discount, a 10% tax is applied. What is the final price? Explain briefly.",
                expected_output="The discounted price is Rs. 1200. The 10% tax is Rs. 120. Final price is Rs. 1320.",
                evaluation_method="llm_judge",
                rubric="Check the calculation, order of operations and final answer. The correct final price is Rs. 1320."
            ),
            BenchmarkQuestion(
                id="reasoning_002",
                prompt="All roses are flowers. Some flowers fade quickly. Can we conclude that some roses fade quickly? Explain.",
                expected_output="No. The statements do not establish that the flowers which fade quickly are roses.",
                evaluation_method="llm_judge",
                rubric="Assess whether the model avoids the invalid logical conclusion and explains why."
            ),
        ],
    ),

    "coding": BenchmarkSuite(
        id="coding",
        name="Coding & Software Engineering",
        description="Tests code generation and programming problem solving.",
        questions=[
            BenchmarkQuestion(
                id="coding_001",
                prompt="Write a Python function called is_palindrome(value) that returns True if a string reads the same forward and backward, ignoring letter case. Include a short example.",
                expected_output="A function that compares the lowercased string with its reverse.",
                evaluation_method="llm_judge",
                rubric="Assess functional correctness, case-insensitivity, edge cases and whether the code is valid Python."
            ),
            BenchmarkQuestion(
                id="coding_002",
                prompt="Write a Python function called second_largest(numbers) that returns the second-largest distinct number. Explain how it handles duplicates.",
                expected_output="A function that finds the second-largest distinct value, not merely the second element after sorting.",
                evaluation_method="llm_judge",
                rubric="Assess correctness with duplicates, handling of insufficient distinct values, code quality and explanation."
            ),
        ],
    ),

    "data_analysis": BenchmarkSuite(
        id="data_analysis",
        name="Data Analysis & Mathematics",
        description="Tests numerical accuracy and interpretation.",
        questions=[
            BenchmarkQuestion(
                id="data_001",
                prompt="A dataset contains the values 10, 20, 30, 40 and 50. Calculate the mean and median.",
                expected_output="Mean = 30. Median = 30.",
                evaluation_method="llm_judge",
                rubric="Check both numerical answers and the explanation of the calculations."
            ),
            BenchmarkQuestion(
                id="data_002",
                prompt="A website received 2000 visitors. 100 completed a purchase. Calculate the conversion rate as a percentage.",
                expected_output="5%.",
                evaluation_method="llm_judge",
                rubric="Check the formula, calculation and percentage representation."
            ),
        ],
    ),

    "writing": BenchmarkSuite(
        id="writing",
        name="Writing & Communication",
        description="Tests clarity, coherence and instruction following.",
        questions=[
            BenchmarkQuestion(
                id="writing_001",
                prompt="Write a professional email to a professor requesting a two-day extension for an assignment. Keep it under 120 words and maintain a respectful tone.",
                expected_output="A concise, respectful email requesting a two-day extension, with a greeting, reason or brief explanation, and closing.",
                evaluation_method="llm_judge",
                rubric="Assess tone, clarity, structure, relevance, word limit and whether the request is explicit."
            ),
            BenchmarkQuestion(
                id="writing_002",
                prompt="Explain what an API is to a person with no programming background. Use a simple everyday analogy and keep it under 100 words.",
                expected_output="A simple explanation of an API as an interface that lets software systems communicate, supported by an understandable analogy.",
                evaluation_method="llm_judge",
                rubric="Assess simplicity, correctness, analogy quality, clarity and word limit."
            ),
        ],
    ),
}


def get_benchmark(benchmark_id: str) -> BenchmarkSuite:
    benchmark = BENCHMARKS.get(benchmark_id)

    if benchmark is None:
        raise ValueError(f"Unknown benchmark: {benchmark_id}")

    return benchmark


def list_benchmarks() -> list[BenchmarkSuite]:
    return list(BENCHMARKS.values())
