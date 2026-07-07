# ComfyUI-OpenAI-Bridge

[中文](./README.md) | English

A ComfyUI plugin that exposes ComfyUI workflows as OpenAI-compatible APIs. It currently focuses on image generation and can be extended later for text, audio, or other output types.

This plugin runs inside the existing ComfyUI server. It does not require a separate `comfy-swap` service.

## Features

- Save the current ComfyUI workflow as an OpenAI-compatible model.
- Mount OpenAI-compatible endpoints under `/openai/v1`.
- Support `GET /openai/v1/models`.
- Support `POST /openai/v1/images/generations`.
- Support `response_format=url` and `response_format=b64_json`.
- Support base64 image inputs for mapped `image` parameters.
- Optional API key enforcement through an environment variable.
- Provide a management UI for listing, editing, deleting, and copying model call examples.
- Only workflows with image output nodes can be exposed. Text, audio, and generic file outputs are intentionally not exposed yet.

## Installation

Place this directory under ComfyUI's `custom_nodes` directory:

```text
ComfyUI/custom_nodes/ComfyUI-OpenAI-Bridge/
```

Then restart ComfyUI.

## Usage

1. Open or build a ComfyUI workflow.
2. Make sure the workflow contains an image output node, such as `SaveImage` or `PreviewImage`.
3. Right-click the canvas and choose **Expose as OpenAI API**.
4. Select the parameters to expose.
5. Save the workflow as a model.

You can manage saved models from:

```text
Workflow -> Manage OpenAI API Models
```

The management panel supports:

- Listing saved models.
- Editing parameter mappings.
- Deleting model mappings.
- Copying the `base_url`.
- Copying a cURL example for the current model.

## API

OpenAI-compatible endpoints:

```text
GET  /openai/v1/models
GET  /openai/v1/models/{model}
POST /openai/v1/images/generations
```

Text-to-image, img2img, inpaint, variation, and other image workflows are exposed through `POST /openai/v1/images/generations`; actual capabilities depend on the saved ComfyUI workflow and parameter mapping.

Management endpoints:

```text
GET    /openai/workflows
POST   /openai/workflows
GET    /openai/workflows/{id}
DELETE /openai/workflows/{id}
```

## OpenAI SDK Example

```python
from openai import OpenAI

client = OpenAI(
    api_key="local",
    base_url="http://127.0.0.1:8188/openai/v1",
)

result = client.images.generate(
    model="portrait-gen",
    prompt="a cat",
    extra_body={
        "seed": 42,
        "steps": 30,
        "cfg": 7.5,
    },
)
```

## Raw HTTP Example

```bash
curl -X POST 'http://127.0.0.1:8188/openai/v1/images/generations' \
  -H 'Authorization: Bearer local' \
  -H 'Content-Type: application/json' \
  -d '{
    "model": "portrait-gen",
    "prompt": "a cat",
    "seed": 42,
    "steps": 30,
    "response_format": "url"
  }'
```

## API Key Enforcement

Authentication is disabled by default. If `COMFYUI_OPENAI_BRIDGE_API_KEY` is set before starting ComfyUI, the plugin validates the Bearer token for `/openai/v1/...` OpenAI-compatible endpoints.

```bash
export COMFYUI_OPENAI_BRIDGE_API_KEY="your-secret-key"
```

Send requests with:

```text
Authorization: Bearer your-secret-key
```

If the environment variable is not set or is empty, authentication is disabled. The ComfyUI management UI and `/openai/workflows` management endpoints do not use this API key.

## Base64 Image Inputs

If a mapped parameter has type `image`, the request must pass a base64 image using that exact parameter name. The plugin writes it to ComfyUI's input directory for the current request, passes the generated filename to the mapped workflow parameter, and removes the temporary file after execution.

```json
{
  "model": "img2img",
  "prompt": "a cat",
  "reference": "data:image/png;base64,...",
  "mask": "data:image/png;base64,...",
  "response_format": "url"
}
```

`reference` and `mask` must be mapped `image` parameters. The names are not fixed; they come from the saved model mapping.

Non-image parameters are not treated as images. If an `image` parameter is not valid base64, the API returns an OpenAI-style error with `error.param` set to the parameter name.

## Response Format

By default, the API returns image URLs:

```json
{
  "created": 1751870000,
  "data": [
    {
      "url": "http://127.0.0.1:8188/view?filename=xxx.png&type=output"
    }
  ]
}
```

When the request includes `"response_format": "b64_json"`, the API returns base64:

```json
{
  "created": 1751870000,
  "data": [
    {
      "b64_json": "iVBORw0KGgoAAA..."
    }
  ]
}
```

## Persistence

Saved model mappings are stored under:

```text
ComfyUI/user/default/openai_bridge/
```

## Scope

Implemented:

- OpenAI-compatible models API.
- OpenAI-compatible image generations API.
- Image workflow exposure and parameter mapping.
- `url` / `b64_json` response formats.
- Base64 image inputs for `image` parameters.
- Optional API key enforcement.
- img2img, inpaint, variation, and other image-input workflows through `POST /openai/v1/images/generations`; support depends on the saved ComfyUI workflow and parameter mapping.
- Right-click export entry.
- Model management UI.
- Persistent mapping files.

Not implemented:

- Text workflow outputs.
- Audio workflow outputs.
