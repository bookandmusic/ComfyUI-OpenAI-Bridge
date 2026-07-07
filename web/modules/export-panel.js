import { listWorkflows, saveWorkflow } from "./api.js";
import { buildPayload, createEl, detectCandidateParams, detectOutputType, escapeHtml, generateWorkflowName, slugify } from "./utils.js";
import { styles } from "./styles.js";

function ensureStyles() {
  let style = document.getElementById("oaiw-style");
  if (!style) {
    style = document.createElement("style");
    style.id = "oaiw-style";
    document.head.appendChild(style);
  }
  style.textContent = styles;
}

function toast(message, type = "") {
  const old = document.querySelector(".oaiw-toast");
  if (old) old.remove();
  const el = createEl("div", { class: `oaiw-toast ${type}` }, message);
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 3200);
}

function rows(params) {
  if (!params.length) {
    return `<tr><td colspan="6">No parameters detected. Add a text, sampler, image, or size input to expose.</td></tr>`;
  }
  return params.map((param, index) => {
    const nodes = (param.targets || []).map((target) => `${target.node_id}.${target.field}`).join(", ");
    return `
      <tr class="${param.selected === false ? "oaiw-disabled" : ""}">
        <td style="width:34px;text-align:center;"><input type="checkbox" data-i="${index}" data-k="selected" ${param.selected !== false ? "checked" : ""}></td>
        <td><input data-i="${index}" data-k="name" value="${escapeHtml(param.name)}"></td>
        <td>
          <select data-i="${index}" data-k="type">
            ${["string", "integer", "float", "boolean", "image"].map((type) => `<option value="${type}" ${type === param.type ? "selected" : ""}>${type}</option>`).join("")}
          </select>
        </td>
        <td><input data-i="${index}" data-k="default" value="${escapeHtml(param.default)}"></td>
        <td><input data-i="${index}" data-k="description" value="${escapeHtml(param.description || "")}"></td>
        <td><span class="oaiw-node">${escapeHtml(nodes)}</span></td>
      </tr>
    `;
  }).join("");
}

function modalHTML(state, existing) {
  return `
    <div class="oaiw-header">
      <div>
        <h3 class="oaiw-title">Expose workflow as OpenAI model</h3>
        <p class="oaiw-subtitle">Save this ComfyUI workflow behind <code>/openai/v1/images/generations</code>. External callers use the model id and the selected parameters.</p>
      </div>
      <button class="oaiw-close" title="Close">x</button>
    </div>
    <div class="oaiw-body">
      <div class="oaiw-grid">
        <div class="oaiw-field">
          <label for="oaiw-id">Model id</label>
          <input id="oaiw-id" value="${escapeHtml(state.id)}" placeholder="portrait-gen">
          <div class="oaiw-code">base_url: ${location.origin}/openai/v1</div>
        </div>
        <div class="oaiw-field">
          <label for="oaiw-name">Display name</label>
          <input id="oaiw-name" value="${escapeHtml(state.name)}" placeholder="Portrait Generator">
          <div class="oaiw-code">${existing.length} saved model${existing.length === 1 ? "" : "s"}</div>
        </div>
        <div class="oaiw-field">
          <label for="oaiw-output-type">Output</label>
          <select id="oaiw-output-type" disabled>
            <option value="image" ${state.outputType === "image" ? "selected" : ""}>Image</option>
          </select>
          <div class="oaiw-code">Uses OpenAI Images response</div>
        </div>
      </div>
      <div class="oaiw-table-wrap">
        <table class="oaiw-table">
          <thead>
            <tr>
              <th></th>
              <th>Name</th>
              <th>Type</th>
              <th>Default</th>
              <th>Description</th>
              <th>Target</th>
            </tr>
          </thead>
          <tbody id="oaiw-rows">${rows(state.params)}</tbody>
        </table>
      </div>
    </div>
    <div class="oaiw-actions">
      <div class="oaiw-status" id="oaiw-status">Selected ${state.params.filter((p) => p.selected !== false).length} parameter(s)</div>
      <div>
        <button class="oaiw-button" id="oaiw-cancel">Cancel</button>
        <button class="oaiw-button oaiw-primary" id="oaiw-save">Save model</button>
      </div>
    </div>
  `;
}

function refresh(modal, state) {
  modal.querySelector("#oaiw-rows").innerHTML = rows(state.params);
  modal.querySelector("#oaiw-status").textContent = `Selected ${state.params.filter((p) => p.selected !== false).length} parameter(s)`;
}

function mergeSavedParams(prompt, savedParams) {
  const detected = detectCandidateParams(prompt).map((param) => ({ ...param, selected: false }));
  const byTarget = new Map();
  detected.forEach((param, index) => {
    for (const target of param.targets || []) {
      byTarget.set(`${target.node_id}.${target.field}`, index);
    }
  });

  for (const saved of savedParams || []) {
    let matched = false;
    for (const target of saved.targets || []) {
      const index = byTarget.get(`${target.node_id}.${target.field}`);
      if (index === undefined) continue;
      detected[index] = { ...saved, selected: true };
      matched = true;
      break;
    }
    if (!matched) detected.push({ ...saved, selected: true });
  }
  return detected;
}

export async function openOpenAIBridgeExport(graphToPrompt) {
  ensureStyles();

  let exported;
  try {
    exported = await graphToPrompt();
  } catch (error) {
    toast(`Export failed: ${error.message}`, "error");
    return;
  }
  const prompt = exported?.output || exported;
  if (!prompt || !Object.keys(prompt).length) {
    toast("No workflow to expose", "error");
    return;
  }
  const outputType = detectOutputType(prompt);
  if (outputType !== "image") {
    toast("Only workflows with image output can be exposed", "error");
    return;
  }

  const id = generateWorkflowName(prompt);
  const state = {
    id,
    name: id,
    outputType,
    params: detectCandidateParams(prompt),
  };
  const existing = await listWorkflows();

  const overlay = createEl("div", { class: "oaiw-overlay" });
  const modal = createEl("div", { class: "oaiw-modal" });
  modal.innerHTML = modalHTML(state, existing);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  modal.querySelector(".oaiw-close").addEventListener("click", close);
  modal.querySelector("#oaiw-cancel").addEventListener("click", close);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });

  modal.querySelector("#oaiw-id").addEventListener("input", (event) => {
    state.id = slugify(event.target.value);
  });
  modal.querySelector("#oaiw-name").addEventListener("input", (event) => {
    state.name = event.target.value.trim();
  });
  modal.querySelector("#oaiw-rows").addEventListener("input", (event) => {
    const input = event.target;
    const index = Number(input.dataset.i);
    const key = input.dataset.k;
    if (!state.params[index] || !key) return;
    state.params[index][key] = input.value;
  });
  modal.querySelector("#oaiw-rows").addEventListener("change", (event) => {
    const input = event.target;
    const index = Number(input.dataset.i);
    const key = input.dataset.k;
    if (!state.params[index] || !key) return;
    if (key === "selected") state.params[index].selected = input.checked;
    else state.params[index][key] = input.value;
    refresh(modal, state);
  });

  modal.querySelector("#oaiw-save").addEventListener("click", async () => {
    try {
      const payload = buildPayload(state, prompt);
      if (!payload.id) throw new Error("Model id is required");
      if (!payload.param_mapping.length) throw new Error("Select at least one parameter");
      const saved = await saveWorkflow(payload);
      toast(`Saved ${saved.id}`, "success");
      close();
    } catch (error) {
      toast(error.message, "error");
    }
  });
}

export async function openOpenAIBridgeEditor(workflow) {
  ensureStyles();

  const state = {
    id: workflow.id,
    name: workflow.name || workflow.id,
    outputType: workflow.output_type || "image",
    params: mergeSavedParams(workflow.comfyui_workflow || {}, workflow.param_mapping || []),
  };
  const existing = await listWorkflows();
  const prompt = workflow.comfyui_workflow || {};

  const overlay = createEl("div", { class: "oaiw-overlay" });
  const modal = createEl("div", { class: "oaiw-modal" });
  modal.innerHTML = modalHTML(state, existing).replace("Expose workflow as OpenAI model", "Edit OpenAI model");
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  modal.querySelector(".oaiw-close").addEventListener("click", close);
  modal.querySelector("#oaiw-cancel").addEventListener("click", close);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });

  const idInput = modal.querySelector("#oaiw-id");
  idInput.disabled = true;
  idInput.title = "Model id cannot be changed while editing";
  modal.querySelector("#oaiw-name").addEventListener("input", (event) => {
    state.name = event.target.value.trim();
  });
  modal.querySelector("#oaiw-rows").addEventListener("input", (event) => {
    const input = event.target;
    const index = Number(input.dataset.i);
    const key = input.dataset.k;
    if (!state.params[index] || !key) return;
    state.params[index][key] = input.value;
  });
  modal.querySelector("#oaiw-rows").addEventListener("change", (event) => {
    const input = event.target;
    const index = Number(input.dataset.i);
    const key = input.dataset.k;
    if (!state.params[index] || !key) return;
    if (key === "selected") state.params[index].selected = input.checked;
    else state.params[index][key] = input.value;
    refresh(modal, state);
  });

  modal.querySelector("#oaiw-save").textContent = "Save changes";
  modal.querySelector("#oaiw-save").addEventListener("click", async () => {
    try {
      const payload = buildPayload(state, prompt);
      if (!payload.param_mapping.length) throw new Error("Select at least one parameter");
      const saved = await saveWorkflow(payload);
      toast(`Updated ${saved.id}`, "success");
      close();
    } catch (error) {
      toast(error.message, "error");
    }
  });
}
