
import httpx
import json

url = "http://127.0.0.1:8000/v1/chat/completions"

payload = {
    "model": "qwen2.5:3b",
    "stream": True,
    "messages": [
        {
            "role": "user",
            "content": "Explain how an API gateway works."
        }
    ]
}

with httpx.stream("POST", url, json=payload, timeout=120) as response:
    response.raise_for_status()

    for line in response.iter_lines():
        if line.startswith("data: "):
            data = line[6:]

            if data == "[DONE]":
                break

            chunk = json.loads(data)
            print(chunk.get("content", ""), end="", flush=True)

print()
