import csv
import io
import json

from app.evaluation.schemas import DatasetRow


def validate_dataset(rows: list[DatasetRow]) -> list[DatasetRow]:
    if not rows:
        raise ValueError("Dataset cannot be empty.")

    for index, row in enumerate(rows):
        if not row.prompt.strip():
            raise ValueError(f"Prompt at row {index} is empty.")

    return rows


def load_jsonl_dataset(content: str) -> list[DatasetRow]:
    rows = []

    for line_number, line in enumerate(content.splitlines(), start=1):
        if not line.strip():
            continue

        try:
            data = json.loads(line)
            rows.append(DatasetRow(**data))
        except Exception as exc:
            raise ValueError(
                f"Invalid JSONL at line {line_number}: {exc}"
            ) from exc

    return validate_dataset(rows)


def load_csv_dataset(content: str) -> list[DatasetRow]:
    rows = []
    reader = csv.DictReader(io.StringIO(content))

    if not reader.fieldnames or "prompt" not in reader.fieldnames:
        raise ValueError("CSV must contain a 'prompt' column.")

    for row in reader:
        expected_output = row.get("expected_output")

        rows.append(
            DatasetRow(
                prompt=row["prompt"],
                expected_output=expected_output or None,
            )
        )

    return validate_dataset(rows)