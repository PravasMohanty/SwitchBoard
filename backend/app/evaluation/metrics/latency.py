import math


def calculate_latency_metrics(latencies: list[float]) -> dict:
    if not latencies:
        return {
            "average_latency_ms": None,
            "p95_latency_ms": None,
        }

    sorted_values = sorted(latencies)

    p95_index = math.ceil(0.95 * len(sorted_values)) - 1

    return {
        "average_latency_ms": sum(latencies) / len(latencies),
        "p95_latency_ms": sorted_values[p95_index],
    }