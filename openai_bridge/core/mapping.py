from __future__ import annotations

import copy
from typing import Any

from .models import Workflow


def apply_params(workflow: Workflow, params: dict[str, Any]) -> tuple[dict[str, Any], list[str]]:
    prompt = copy.deepcopy(workflow.comfyui_workflow)
    warnings: list[str] = []
    mapping = {p.name: p for p in workflow.param_mapping}

    for name in params:
        if name not in mapping:
            warnings.append(f"unknown param ignored: {name}")

    for param in workflow.param_mapping:
        value = params[param.name] if param.name in params else param.default
        typed = coerce_type(param.type, value, param.name)
        for target in param.targets:
            node = prompt.get(target.node_id)
            if not isinstance(node, dict):
                warnings.append(f"target node missing: {target.node_id}.{target.field}")
                continue
            inputs = node.get("inputs")
            if not isinstance(inputs, dict):
                warnings.append(f"missing inputs: {target.node_id}")
                continue
            inputs[target.field] = typed
    return prompt, warnings


def coerce_type(param_type: str, value: Any, name: str) -> Any:
    if param_type in {"string", "image"}:
        return "" if value is None else str(value)
    if param_type == "integer":
        try:
            return int(value)
        except (TypeError, ValueError):
            raise ValueError(f"{value!r} cannot be converted to integer for param {name!r}")
    if param_type == "float":
        try:
            return float(value)
        except (TypeError, ValueError):
            raise ValueError(f"{value!r} cannot be converted to float for param {name!r}")
    if param_type == "boolean":
        if isinstance(value, bool):
            return value
        if isinstance(value, str):
            normalized = value.strip().lower()
            if normalized in {"true", "1", "yes", "on"}:
                return True
            if normalized in {"false", "0", "no", "off"}:
                return False
        raise ValueError(f"{value!r} cannot be converted to boolean for param {name!r}")
    return value
