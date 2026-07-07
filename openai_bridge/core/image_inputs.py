from __future__ import annotations

import base64
import binascii
import re
import uuid
from pathlib import Path
from typing import Any

from .models import Workflow


DATA_URL = re.compile(r"^data:(?P<mime>[-\w.]+/[-\w.+]+);base64,(?P<data>.*)$", re.DOTALL)
IMAGE_EXTENSIONS = {
    "image/png": ".png",
    "image/jpeg": ".jpg",
    "image/jpg": ".jpg",
    "image/webp": ".webp",
}


class ImageParamError(ValueError):
    def __init__(self, param: str, message: str):
        super().__init__(message)
        self.param = param


def materialize_base64_params(workflow: Workflow, params: dict[str, Any], input_dir: Path) -> tuple[dict[str, Any], list[Path]]:
    input_dir.mkdir(parents=True, exist_ok=True)
    updated = dict(params)
    created: list[Path] = []

    try:
        for param in workflow.param_mapping:
            if param.type != "image" or param.name not in params:
                continue
            value = params[param.name]
            if not isinstance(value, str):
                raise ImageParamError(param.name, f"image param {param.name!r} must be a base64 string")
            try:
                raw, extension = decode_base64_image(value)
            except ValueError as exc:
                raise ImageParamError(param.name, f"image param {param.name!r} must be a valid base64 image") from exc
            path = unique_input_path(input_dir, extension)
            with path.open("xb") as handle:
                handle.write(raw)
            created.append(path)
            updated[param.name] = path.name
    except Exception:
        for path in created:
            try:
                path.unlink()
            except FileNotFoundError:
                pass
        raise

    return updated, created


def decode_base64_image(value: str) -> tuple[bytes, str]:
    match = DATA_URL.match(value.strip())
    extension = ".png"
    payload = value
    if match:
        extension = IMAGE_EXTENSIONS.get(match.group("mime").lower(), ".png")
        payload = match.group("data")
    try:
        return base64.b64decode(payload, validate=True), extension
    except binascii.Error as exc:
        raise ValueError("invalid base64 image") from exc


def unique_input_path(input_dir: Path, extension: str) -> Path:
    extension = extension if extension.startswith(".") else f".{extension}"
    for _ in range(10):
        path = input_dir / f"openai_{uuid.uuid4().hex}{extension}"
        if not path.exists():
            return path
    raise RuntimeError("could not allocate unique input filename")
