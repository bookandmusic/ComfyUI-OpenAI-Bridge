import { deleteWorkflow, getWorkflow, listWorkflows } from "./api.js";
import { openOpenAIBridgeEditor } from "./export-panel.js";
import { createEl, escapeHtml } from "./utils.js";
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

function exampleValue(param) {
  if (param.default !== undefined && param.default !== null && param.default !== "") return param.default;
  if (param.name === "prompt") return "a cat";
  if (param.type === "integer") return 1;
  if (param.type === "float") return 1.0;
  if (param.type === "boolean") return true;
  if (param.type === "image") return "data:image/png;base64,...";
  return `example_${param.name}`;
}

function curlFor(workflow) {
  const body = {
    model: workflow.id,
  };
  for (const param of workflow.param_mapping || []) {
    body[param.name] = exampleValue(param);
  }

  return `curl -X POST '${location.origin}/openai/v1/images/generations' \\
  -H 'Authorization: Bearer local' \\
  -H 'Content-Type: application/json' \\
  -d '${JSON.stringify(body, null, 2).replace(/'/g, "'\\''")}'`;
}

function modelRows(workflows) {
  if (!workflows.length) {
    return `
      <tr>
        <td colspan="6" class="oaiw-empty">
          No OpenAI models saved yet. Right-click a workflow and choose "Expose as OpenAI API".
        </td>
      </tr>
    `;
  }
  return workflows.map((workflow) => `
    <tr>
      <td>
        <div class="oaiw-model-id">${escapeHtml(workflow.id)}</div>
        <div class="oaiw-muted">${escapeHtml(workflow.name || workflow.id)}</div>
      </td>
      <td>${workflow.params_count ?? 0}</td>
      <td><span class="oaiw-node">${escapeHtml(workflow.output_type || "image")}</span></td>
      <td>v${workflow.version ?? 1}</td>
      <td><span class="oaiw-node">${escapeHtml(workflow.updated_at || "")}</span></td>
      <td class="oaiw-row-actions">
        <button class="oaiw-button oaiw-button-small oaiw-edit" data-action="edit" data-id="${escapeHtml(workflow.id)}">Edit</button>
        <button class="oaiw-button oaiw-button-small oaiw-copy" data-action="copy-curl" data-id="${escapeHtml(workflow.id)}">cURL</button>
        <button class="oaiw-button oaiw-button-small oaiw-danger" data-action="delete" data-id="${escapeHtml(workflow.id)}">Delete</button>
      </td>
    </tr>
  `).join("");
}

function modalHTML(workflows) {
  return `
    <div class="oaiw-header">
      <div>
        <h3 class="oaiw-title">OpenAI API models</h3>
        <p class="oaiw-subtitle">Manage workflow mappings saved in ComfyUI and exposed at <code>/openai/v1</code>.</p>
      </div>
      <button class="oaiw-close" title="Close">x</button>
    </div>
    <div class="oaiw-body">
      <div class="oaiw-manage-strip">
        <div>
          <div class="oaiw-code">base_url</div>
          <div class="oaiw-endpoint">${location.origin}/openai/v1</div>
        </div>
        <button class="oaiw-button oaiw-copy" id="oaiw-copy-base">Copy base URL</button>
      </div>
      <div class="oaiw-table-wrap">
        <table class="oaiw-table">
          <thead>
            <tr>
              <th>Model</th>
              <th>Params</th>
              <th>Type</th>
              <th>Version</th>
              <th>Updated</th>
              <th>Actions</th>
            </tr>
          </thead>
          <tbody id="oaiw-manage-rows">${modelRows(workflows)}</tbody>
        </table>
      </div>
    </div>
    <div class="oaiw-actions">
      <div class="oaiw-status" id="oaiw-manage-status">${workflows.length} saved model${workflows.length === 1 ? "" : "s"}</div>
      <div>
        <button class="oaiw-button oaiw-refresh" id="oaiw-refresh">Refresh</button>
        <button class="oaiw-button oaiw-primary" id="oaiw-done">Done</button>
      </div>
    </div>
  `;
}

async function copyText(text, label) {
  try {
    const clipboard = typeof navigator !== "undefined" ? navigator.clipboard : null;
    if (clipboard && typeof clipboard.writeText === "function") {
      await clipboard.writeText.call(clipboard, text);
    } else {
      fallbackCopy(text);
    }
    toast(`Copied ${label}`, "success");
  } catch (error) {
    try {
      fallbackCopy(text);
      toast(`Copied ${label}`, "success");
    } catch (fallbackError) {
      toast(`Copy failed: ${fallbackError.message || error.message}`, "error");
      throw fallbackError;
    }
  }
}

function setStatus(modal, message) {
  modal.querySelector("#oaiw-manage-status").textContent = message;
}

function fallbackCopy(text) {
  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.left = "-9999px";
  textarea.style.top = "0";
  document.body.appendChild(textarea);
  textarea.focus();
  textarea.select();
  const ok = document.execCommand("copy");
  textarea.remove();
  if (!ok) throw new Error("clipboard permission denied");
}

async function reload(modal) {
  const workflows = await listWorkflows();
  modal.querySelector("#oaiw-manage-rows").innerHTML = modelRows(workflows);
  modal.querySelector("#oaiw-manage-status").textContent = `${workflows.length} saved model${workflows.length === 1 ? "" : "s"}`;
}

function confirmDelete(modelId) {
  return new Promise((resolve) => {
    const overlay = createEl("div", { class: "oaiw-confirm-overlay" });
    const box = createEl("div", { class: "oaiw-confirm" });
    box.innerHTML = `
      <h4>Delete OpenAI model?</h4>
      <p>Delete <strong>${escapeHtml(modelId)}</strong> from saved mappings. The original ComfyUI workflow is not deleted.</p>
      <div class="oaiw-confirm-actions">
        <button class="oaiw-button" data-confirm="no">Cancel</button>
        <button class="oaiw-button oaiw-danger" data-confirm="yes">Delete</button>
      </div>
    `;
    overlay.appendChild(box);
    document.body.appendChild(overlay);
    overlay.addEventListener("click", (event) => {
      const button = event.target.closest("button[data-confirm]");
      if (!button && event.target !== overlay) return;
      const confirmed = button?.dataset.confirm === "yes";
      overlay.remove();
      resolve(confirmed);
    });
  });
}

export async function openOpenAIBridgeManager() {
  ensureStyles();
  const workflows = await listWorkflows();

  const overlay = createEl("div", { class: "oaiw-overlay" });
  const modal = createEl("div", { class: "oaiw-modal" });
  modal.innerHTML = modalHTML(workflows);
  overlay.appendChild(modal);
  document.body.appendChild(overlay);

  const close = () => overlay.remove();
  modal.querySelector(".oaiw-close").addEventListener("click", close);
  modal.querySelector("#oaiw-done").addEventListener("click", close);
  overlay.addEventListener("click", (event) => {
    if (event.target === overlay) close();
  });
  modal.querySelector("#oaiw-refresh").addEventListener("click", async () => {
    await reload(modal);
  });
  modal.querySelector("#oaiw-copy-base").addEventListener("click", async () => {
    try {
      await copyText(`${location.origin}/openai/v1`, "base URL");
      setStatus(modal, "Copied base URL");
    } catch {
      setStatus(modal, "Copy failed");
    }
  });
  modal.querySelector("#oaiw-manage-rows").addEventListener("click", async (event) => {
    const button = event.target.closest("button[data-action]");
    if (!button) return;
    const id = button.dataset.id;
    if (button.dataset.action === "edit") {
      const workflow = await getWorkflow(id);
      openOpenAIBridgeEditor(workflow);
    }
    if (button.dataset.action === "copy-curl") {
      try {
        const workflow = await getWorkflow(id);
        await copyText(curlFor(workflow), "cURL");
        setStatus(modal, `Copied cURL for ${id}`);
      } catch {
        setStatus(modal, "Copy failed");
      }
    }
    if (button.dataset.action === "delete") {
      if (!(await confirmDelete(id))) return;
      await deleteWorkflow(id);
      toast(`Deleted ${id}`, "success");
      await reload(modal);
    }
  });
}
