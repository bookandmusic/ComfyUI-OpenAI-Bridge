# ComfyUI-OpenAI-Bridge

中文 | [English](./README_EN.md)

将 ComfyUI workflow 映射为 OpenAI 兼容 API 的 ComfyUI 插件。当前主要支持图片生成接口，后续可以扩展到文本、音频或其他输出类型。

本插件直接挂载在 ComfyUI 自带服务上，不需要单独启动服务。

## 功能

- 在 ComfyUI 中将当前 workflow 保存为 OpenAI model。
- 提供 OpenAI 兼容路径前缀：`/openai/v1`。
- 支持 `GET /openai/v1/models`。
- 支持 `POST /openai/v1/images/generations`。
- 支持 `response_format=url` 和 `response_format=b64_json`。
- 映射类型为 `image` 的参数支持 base64 图片入参。
- 可通过环境变量启用 API key 校验。
- 提供管理界面，可查看、编辑、删除已保存的 model 映射。
- 仅允许包含图片输出节点的 workflow 暴露为 model；文本、音频和通用文件输出暂不处理。

## 安装

将本目录放入 ComfyUI 的 `custom_nodes` 目录：

```text
ComfyUI/custom_nodes/ComfyUI-OpenAI-Bridge/
```

然后重启 ComfyUI。

## 使用

1. 打开或创建一个 ComfyUI workflow。
2. 确认 workflow 包含图片输出节点，例如 `SaveImage` 或 `PreviewImage`。
3. 在画布右键选择 **Expose as OpenAI API**。
4. 选择需要暴露给 API 调用方的参数。
5. 保存为一个 model。

也可以通过 ComfyUI 菜单打开管理界面：

```text
Workflow -> Manage OpenAI API Models
```

管理界面支持：

- 查看已保存 model。
- 编辑参数映射。
- 删除 model 映射。
- 复制 `base_url`。
- 复制当前 model 的 cURL 示例。

## API

OpenAI 兼容接口：

```text
GET  /openai/v1/models
GET  /openai/v1/models/{model}
POST /openai/v1/images/generations
```

图片生成、img2img、inpaint、variation 等图片工作流统一通过 `POST /openai/v1/images/generations` 暴露；具体能力取决于保存的 ComfyUI workflow 和参数映射。

插件管理接口：

```text
GET    /openai/workflows
POST   /openai/workflows
GET    /openai/workflows/{id}
DELETE /openai/workflows/{id}
```

## OpenAI SDK 调用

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

## HTTP 调用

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

## API key 校验

默认不需要认证。如果在启动 ComfyUI 前设置环境变量 `COMFYUI_OPENAI_BRIDGE_API_KEY`，插件会校验 `/openai/v1/...` OpenAI 兼容接口的 Bearer token。

```bash
export COMFYUI_OPENAI_BRIDGE_API_KEY="your-secret-key"
```

请求时传入：

```text
Authorization: Bearer your-secret-key
```

未设置该环境变量，或环境变量为空时，不启用认证。ComfyUI 内部管理页面和 `/openai/workflows` 管理接口不使用这个 API key。

## 图片 base64 入参

如果某个映射参数的类型是 `image`，请求中必须用这个参数名传入 base64 图片。插件会把图片临时写入 ComfyUI input 目录，将生成的文件名传给 workflow 参数，并在执行结束后删除临时文件。

```json
{
  "model": "img2img",
  "prompt": "a cat",
  "reference": "data:image/png;base64,...",
  "mask": "data:image/png;base64,...",
  "response_format": "url"
}
```

这里的 `reference` 和 `mask` 必须是保存 model 时映射的 `image` 类型参数名。参数名不固定，由用户映射决定。

非 `image` 类型参数不会按图片处理。`image` 类型参数如果不是合法 base64，会返回 OpenAI 风格错误，并在 `error.param` 中标出具体参数名。

## 响应格式

默认返回图片 URL：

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

当请求中传入 `"response_format": "b64_json"` 时，返回 base64：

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

## 持久化

已保存的 model 映射存储在：

```text
ComfyUI/user/default/openai_bridge/
```

## 当前范围

已实现：

- OpenAI-compatible models API。
- OpenAI-compatible image generations API。
- 图片 workflow 暴露与参数映射。
- `url` / `b64_json` 响应格式。
- image 类型参数的 base64 图片入参。
- 可选 API key 校验。
- 通过 `POST /openai/v1/images/generations` 调用 img2img、inpaint、variation 等图片输入工作流；是否支持取决于保存的 ComfyUI workflow 和参数映射。
- 右键导出入口。
- model 管理界面。
- 持久化映射文件。

暂不支持：

- 文本 workflow 输出。
- 音频 workflow 输出。
