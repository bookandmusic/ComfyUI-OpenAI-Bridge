"""
ComfyUI-OpenAI-Bridge exposes saved ComfyUI workflows through an
OpenAI-compatible image generation API mounted on the existing ComfyUI server.
"""

import server

from .openai_bridge.api.openai import OpenAIBridgeAPI, register_routes

__version__ = "0.1.0"

WEB_DIRECTORY = "./web"
NODE_CLASS_MAPPINGS = {}
NODE_DISPLAY_NAME_MAPPINGS = {}

_api = OpenAIBridgeAPI()
register_routes(server.PromptServer.instance.routes, _api)

__all__ = ["WEB_DIRECTORY", "NODE_CLASS_MAPPINGS", "NODE_DISPLAY_NAME_MAPPINGS"]
