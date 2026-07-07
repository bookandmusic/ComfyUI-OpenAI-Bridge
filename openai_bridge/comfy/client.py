from __future__ import annotations

import asyncio
from typing import Any

from aiohttp import ClientSession


class ComfyClient:
    def __init__(self, base_url: str):
        self.base_url = base_url.rstrip("/")

    async def prompt(self, prompt: dict[str, Any]) -> dict[str, Any]:
        async with ClientSession() as session:
            async with session.post(f"{self.base_url}/prompt", json={"prompt": prompt}) as response:
                return await self._json(response)

    async def history(self, prompt_id: str) -> dict[str, Any]:
        async with ClientSession() as session:
            async with session.get(f"{self.base_url}/history/{prompt_id}") as response:
                return await self._json(response)

    async def view_bytes(self, filename: str, subfolder: str = "", output_type: str = "output") -> bytes:
        params = {"filename": filename, "type": output_type or "output"}
        if subfolder:
            params["subfolder"] = subfolder
        async with ClientSession() as session:
            async with session.get(f"{self.base_url}/view", params=params) as response:
                if response.status >= 400:
                    raise RuntimeError(await response.text())
                return await response.read()

    async def wait_for_history(self, prompt_id: str, timeout: int = 300) -> dict[str, Any]:
        deadline = asyncio.get_running_loop().time() + timeout
        interval = 1.0
        while True:
            history = await self.history(prompt_id)
            if prompt_id in history:
                return history
            if asyncio.get_running_loop().time() > deadline:
                raise TimeoutError(f"timeout after {timeout}s")
            await asyncio.sleep(interval)
            interval = min(interval * 2, 10)

    async def _json(self, response) -> dict[str, Any]:
        if response.status >= 400:
            raise RuntimeError(await response.text())
        return await response.json()
