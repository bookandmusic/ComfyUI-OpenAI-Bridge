from __future__ import annotations

from typing import Any
from urllib.parse import urlencode


OPENAI_CONTROL_FIELDS = {"model", "n", "response_format", "user"}


def parse_image_request(data: dict[str, Any]) -> tuple[str, dict[str, Any], int, str]:
    model = str(data.get("model") or "")
    if not model:
        raise ValueError("model is required")
    n = int(data.get("n") or 1)
    if n < 1:
        n = 1
    response_format = str(data.get("response_format") or "url")
    if response_format not in {"url", "b64_json"}:
        raise ValueError("response_format must be url or b64_json")

    params = {key: value for key, value in data.items() if key not in OPENAI_CONTROL_FIELDS}
    return model, params, n, response_format


def image_outputs(history: dict[str, Any], prompt_id: str) -> list[dict[str, str]]:
    item = history.get(prompt_id)
    if not isinstance(item, dict):
        return []
    outputs = item.get("outputs")
    if not isinstance(outputs, dict):
        return []

    result: list[dict[str, str]] = []
    for node in outputs.values():
        if not isinstance(node, dict):
            continue
        images = node.get("images")
        if not isinstance(images, list):
            continue
        for image in images:
            if not isinstance(image, dict):
                continue
            result.append(
                {
                    "filename": str(image.get("filename") or ""),
                    "subfolder": str(image.get("subfolder") or ""),
                    "type": str(image.get("type") or "output"),
                }
            )
    return result


def output_url(base_url: str, output: dict[str, str]) -> str:
    params = {"filename": output["filename"], "type": output.get("type") or "output"}
    if output.get("subfolder"):
        params["subfolder"] = output["subfolder"]
    return f"{base_url}/view?{urlencode(params)}"
