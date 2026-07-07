from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

from .models import Workflow, utc_now


SAFE_ID = re.compile(r"^[a-zA-Z0-9][a-zA-Z0-9_.-]{0,127}$")
IMAGE_OUTPUT_NODES = {"saveimage", "previewimage"}


def default_storage_dir() -> Path:
    try:
        import folder_paths  # type: ignore

        get_user_directory = getattr(folder_paths, "get_user_directory", None)
        if callable(get_user_directory):
            return Path(get_user_directory()) / "default" / "openai_bridge"
    except Exception:
        pass
    return Path.cwd() / "user" / "default" / "openai_bridge"


def default_input_dir() -> Path:
    try:
        import folder_paths  # type: ignore

        get_input_directory = getattr(folder_paths, "get_input_directory", None)
        if callable(get_input_directory):
            return Path(get_input_directory())
    except Exception:
        pass
    return Path.cwd() / "input"


def has_image_output(workflow: dict[str, Any]) -> bool:
    for node in workflow.values():
        if not isinstance(node, dict):
            continue
        class_type = str(node.get("class_type") or "").lower()
        if class_type in IMAGE_OUTPUT_NODES:
            return True
    return False


class WorkflowStore:
    def __init__(self, root: Path | None = None):
        self.root = Path(root) if root else default_storage_dir()
        self.root.mkdir(parents=True, exist_ok=True)

    def _path(self, workflow_id: str) -> Path:
        if not SAFE_ID.match(workflow_id):
            raise ValueError("workflow id must contain only letters, numbers, dot, dash, or underscore")
        return self.root / f"{workflow_id}.json"

    def list(self) -> list[Workflow]:
        workflows: list[Workflow] = []
        for path in sorted(self.root.glob("*.json")):
            try:
                workflows.append(Workflow.from_dict(json.loads(path.read_text(encoding="utf-8"))))
            except Exception:
                continue
        workflows.sort(key=lambda wf: wf.updated_at, reverse=True)
        return workflows

    def get(self, workflow_id: str) -> Workflow:
        path = self._path(workflow_id)
        if not path.exists():
            raise KeyError(f"workflow {workflow_id!r} not found")
        return Workflow.from_dict(json.loads(path.read_text(encoding="utf-8")))

    def save(self, payload: dict[str, Any]) -> Workflow:
        workflow = Workflow.from_dict(payload)
        if not has_image_output(workflow.comfyui_workflow):
            raise ValueError("Only workflows with an image output can be exposed")
        path = self._path(workflow.id)
        if path.exists():
            existing = self.get(workflow.id)
            workflow.created_at = existing.created_at
            workflow.version = existing.version + 1
        workflow.updated_at = utc_now()
        path.write_text(json.dumps(workflow.to_dict(), ensure_ascii=False, indent=2), encoding="utf-8")
        return workflow

    def delete(self, workflow_id: str) -> None:
        path = self._path(workflow_id)
        if path.exists():
            path.unlink()
