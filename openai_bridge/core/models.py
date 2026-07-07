from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime, timezone
from typing import Any


PARAM_TYPES = {"string", "integer", "float", "boolean", "image"}


def utc_now() -> str:
    return datetime.now(timezone.utc).isoformat()


@dataclass
class MappingTarget:
    node_id: str
    field: str

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "MappingTarget":
        return cls(node_id=str(data["node_id"]), field=str(data["field"]))

    def to_dict(self) -> dict[str, str]:
        return {"node_id": self.node_id, "field": self.field}


@dataclass
class ParamMapping:
    name: str
    type: str = "string"
    default: Any = ""
    description: str = ""
    targets: list[MappingTarget] = field(default_factory=list)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "ParamMapping":
        param_type = str(data.get("type") or "string")
        if param_type not in PARAM_TYPES:
            param_type = "string"
        return cls(
            name=str(data["name"]),
            type=param_type,
            default=data.get("default", ""),
            description=str(data.get("description") or ""),
            targets=[MappingTarget.from_dict(t) for t in data.get("targets", [])],
        )

    def to_dict(self) -> dict[str, Any]:
        return {
            "name": self.name,
            "type": self.type,
            "default": self.default,
            "description": self.description,
            "targets": [t.to_dict() for t in self.targets],
        }


@dataclass
class Workflow:
    id: str
    name: str
    comfyui_workflow: dict[str, Any]
    param_mapping: list[ParamMapping]
    output_type: str = "image"
    version: int = 1
    created_at: str = field(default_factory=utc_now)
    updated_at: str = field(default_factory=utc_now)

    @classmethod
    def from_dict(cls, data: dict[str, Any]) -> "Workflow":
        return cls(
            id=str(data["id"]),
            name=str(data.get("name") or data["id"]),
            output_type="image",
            version=int(data.get("version") or 1),
            created_at=str(data.get("created_at") or utc_now()),
            updated_at=str(data.get("updated_at") or utc_now()),
            comfyui_workflow=dict(data.get("comfyui_workflow") or {}),
            param_mapping=[ParamMapping.from_dict(p) for p in data.get("param_mapping", [])],
        )

    def to_dict(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "version": self.version,
            "created_at": self.created_at,
            "updated_at": self.updated_at,
            "output_type": self.output_type,
            "comfyui_workflow": self.comfyui_workflow,
            "param_mapping": [p.to_dict() for p in self.param_mapping],
        }

    def summary(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "name": self.name,
            "version": self.version,
            "updated_at": self.updated_at,
            "output_type": self.output_type,
            "params_count": len(self.param_mapping),
        }
