export function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9_]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 64) || "workflow";
}

export function createEl(tag, attrs = {}, text = "") {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(attrs)) {
    if (key === "class") el.className = value;
    else el.setAttribute(key, value);
  }
  if (text) el.textContent = text;
  return el;
}

export function generateWorkflowName(prompt) {
  const parts = [];
  for (const node of Object.values(prompt || {})) {
    const classType = String(node.class_type || "").toLowerCase();
    const inputs = node.inputs || {};
    if (classType.includes("checkpointloader") && inputs.ckpt_name) {
      parts.push(String(inputs.ckpt_name).replace(/\.(safetensors|ckpt|pt)$/i, "").split(/[\\/]/).pop());
    }
    if (classType.includes("emptylatent") && inputs.width && inputs.height) {
      parts.push(`${inputs.width}x${inputs.height}`);
    }
  }
  if (!parts.length) {
    const date = new Date();
    parts.push(`workflow-${date.getMonth() + 1}${date.getDate()}`);
  }
  return slugify(parts.join("-"));
}

export function detectCandidateParams(prompt) {
  const candidates = [];
  for (const [nodeId, node] of Object.entries(prompt || {})) {
    for (const [field, value] of Object.entries(node.inputs || {})) {
      if (!isCandidateInput(field, value, node.class_type || "")) continue;
      candidates.push({
        name: inferName(field, node.class_type || ""),
        type: inferType(field, value),
        default: value,
        description: descriptionFor(field),
        targets: [{ node_id: String(nodeId), field }],
        selected: true,
      });
    }
  }
  return mergeCandidates(candidates);
}

function isCandidateInput(field, value, classType) {
  if (Array.isArray(value)) return false;
  if (!["string", "number", "boolean"].includes(typeof value)) return false;

  const loweredClass = String(classType).toLowerCase();
  if (loweredClass.includes("saveimage") || loweredClass.includes("previewimage")) return false;

  const ignored = new Set(["filename_prefix"]);
  if (ignored.has(field)) return false;
  if (field.startsWith("_")) return false;

  return true;
}

export function detectOutputType(prompt) {
  for (const node of Object.values(prompt || {})) {
    const classType = String(node.class_type || "").toLowerCase();
    if (classType === "saveimage" || classType === "previewimage") {
      return "image";
    }
  }
  return "";
}

function inferName(field, classType) {
  const lowered = String(classType).toLowerCase();
  if (field === "text" && lowered.includes("cliptextencode")) {
    return "prompt";
  }
  if (field === "prompt") return "prompt";
  if (field === "negative") return "negative_prompt";
  return field;
}

function inferType(field, value) {
  if (field === "image") return "image";
  if (field.endsWith("image") || field.endsWith("_image")) return "image";
  if (["seed", "steps", "width", "height", "batch_size", "clip_skip", "max_new_tokens", "top_k"].includes(field)) return "integer";
  if (["cfg", "denoise", "temperature", "top_p", "img_cfg", "timestep_shift", "repetition_penalty"].includes(field)) return "float";
  if (typeof value === "boolean") return "boolean";
  if (typeof value === "number") return Number.isInteger(value) ? "integer" : "float";
  return "string";
}

function descriptionFor(field) {
  return {
    text: "Prompt text",
    seed: "Random seed",
    steps: "Sampling steps",
    cfg: "Guidance scale",
    denoise: "Denoise strength",
    width: "Image width",
    height: "Image height",
    image: "Input image",
    negative: "Negative prompt",
    sampler_name: "Sampler",
    scheduler: "Scheduler",
    ckpt_name: "Checkpoint",
    batch_size: "Batch size",
    prompt: "Prompt text",
    target_pixels: "Target size or aspect ratio",
    img_mode: "Image mode",
    img_cfg: "Image guidance scale",
    temperature: "Sampling temperature",
    top_p: "Nucleus sampling",
    top_k: "Top-k sampling",
    max_new_tokens: "Maximum new tokens",
    enhance: "Enhance prompt",
  }[field] || "";
}

function mergeCandidates(candidates) {
  const map = new Map();
  for (const item of candidates) {
    const key = `${item.name}:${item.type}`;
    if (!map.has(key)) {
      map.set(key, { ...item, targets: [] });
    }
    map.get(key).targets.push(...item.targets);
  }
  return Array.from(map.values());
}

export function buildPayload(state, prompt) {
  return {
    id: slugify(state.id),
    name: state.name || state.id,
    output_type: state.outputType || "image",
    comfyui_workflow: prompt,
    param_mapping: state.params
      .filter((param) => param.selected !== false)
      .map((param) => ({
        name: param.name,
        type: param.type,
        default: param.default,
        description: param.description || "",
        targets: param.targets,
      })),
  };
}

export function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
