from __future__ import annotations

import base64
import os
import time

from aiohttp import web

from ..comfy.client import ComfyClient
from ..core.image_inputs import ImageParamError, materialize_base64_params
from ..core.mapping import apply_params
from ..core.storage import WorkflowStore, default_input_dir
from .auth import authorization_error, is_authorized
from .helpers import image_outputs, output_url, parse_image_request


API_KEY_ENV = "COMFYUI_OPENAI_BRIDGE_API_KEY"


def request_base_url(request: web.Request) -> str:
    scheme = request.headers.get("X-Forwarded-Proto", request.scheme)
    host = request.headers.get("X-Forwarded-Host", request.host)
    return f"{scheme}://{host}"


def openai_error(message: str, status: int = 400, param: str = "", code: str = "invalid_request") -> web.Response:
    return web.json_response(
        {
            "error": {
                "message": message,
                "type": "invalid_request_error" if status < 500 else "server_error",
                "param": param or None,
                "code": code,
            }
        },
        status=status,
    )


class OpenAIBridgeAPI:
    def __init__(self, store: WorkflowStore | None = None, api_key: str | None = None):
        self.store = store or WorkflowStore()
        self.input_dir = default_input_dir()
        self.api_key = os.environ.get(API_KEY_ENV, "") if api_key is None else api_key

    def auth(self, request: web.Request) -> web.Response | None:
        if is_authorized(request, self.api_key):
            return None
        return web.json_response(authorization_error(), status=401, headers={"WWW-Authenticate": "Bearer"})

    async def list_workflows(self, request: web.Request) -> web.Response:
        return web.json_response({"workflows": [wf.summary() for wf in self.store.list()]})

    async def get_workflow(self, request: web.Request) -> web.Response:
        workflow_id = request.match_info["workflow_id"]
        try:
            return web.json_response(self.store.get(workflow_id).to_dict())
        except KeyError:
            return web.json_response({"error": "workflow not found"}, status=404)

    async def save_workflow(self, request: web.Request) -> web.Response:
        try:
            workflow = self.store.save(await request.json())
            return web.json_response(workflow.to_dict())
        except Exception as exc:
            return web.json_response({"error": str(exc)}, status=400)

    async def delete_workflow(self, request: web.Request) -> web.Response:
        self.store.delete(request.match_info["workflow_id"])
        return web.json_response({"deleted": request.match_info["workflow_id"]})

    async def list_models(self, request: web.Request) -> web.Response:
        if error := self.auth(request):
            return error
        models = [
            {
                "id": wf.id,
                "object": "model",
                "created": int(time.time()),
                "owned_by": "comfyui-openai-bridge",
            }
            for wf in self.store.list()
        ]
        return web.json_response({"object": "list", "data": models})

    async def get_model(self, request: web.Request) -> web.Response:
        if error := self.auth(request):
            return error
        model = request.match_info["model"]
        try:
            self.store.get(model)
        except KeyError:
            return openai_error("model not found", status=404, param="model", code="model_not_found")
        return web.json_response(
            {
                "id": model,
                "object": "model",
                "created": int(time.time()),
                "owned_by": "comfyui-openai-bridge",
            }
        )

    async def image_generations(self, request: web.Request) -> web.Response:
        if error := self.auth(request):
            return error
        try:
            model, params, count, response_format = parse_image_request(await request.json())
            workflow = self.store.get(model)
            client = ComfyClient(request_base_url(request))
        except KeyError:
            return openai_error("model not found", status=404, param="model", code="model_not_found")
        except Exception as exc:
            return openai_error(str(exc))

        data: list[dict[str, str]] = []
        temporary_files = []
        try:
            params, temporary_files = materialize_base64_params(workflow, params, self.input_dir)
        except ImageParamError as exc:
            return openai_error(str(exc), param=exc.param)
        except Exception as exc:
            return openai_error(str(exc))

        try:
            for _ in range(count):
                prompt, _warnings = apply_params(workflow, params)
                prompt_result = await client.prompt(prompt)
                prompt_id = str(prompt_result.get("prompt_id") or "")
                if not prompt_id:
                    return openai_error("ComfyUI response did not include prompt_id", status=502, code="missing_prompt_id")
                history = await client.wait_for_history(prompt_id)
                outputs = image_outputs(history, prompt_id)
                if not outputs:
                    return openai_error("No output images found", status=502, code="no_output_images")
                for output in outputs:
                    if response_format == "url":
                        data.append({"url": output_url(request_base_url(request), output)})
                    else:
                        raw = await client.view_bytes(output["filename"], output.get("subfolder", ""), output.get("type", "output"))
                        data.append({"b64_json": base64.b64encode(raw).decode("ascii")})
        except Exception as exc:
            return openai_error(str(exc), status=502, code="upstream_error")
        finally:
            for path in temporary_files:
                try:
                    path.unlink()
                except FileNotFoundError:
                    pass

        return web.json_response({"created": int(time.time()), "data": data})


def register_routes(routes, api: OpenAIBridgeAPI) -> None:
    routes.get("/openai/workflows")(api.list_workflows)
    routes.post("/openai/workflows")(api.save_workflow)
    routes.get("/openai/workflows/{workflow_id}")(api.get_workflow)
    routes.delete("/openai/workflows/{workflow_id}")(api.delete_workflow)
    routes.get("/openai/v1/models")(api.list_models)
    routes.get("/openai/v1/models/{model}")(api.get_model)
    routes.post("/openai/v1/images/generations")(api.image_generations)
