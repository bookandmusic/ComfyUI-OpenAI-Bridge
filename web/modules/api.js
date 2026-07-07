export async function listWorkflows() {
  const response = await fetch("/openai/workflows");
  if (!response.ok) return [];
  const data = await response.json();
  return data.workflows || [];
}

export async function getWorkflow(id) {
  const response = await fetch(`/openai/workflows/${encodeURIComponent(id)}`);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Load failed");
  return data;
}

export async function saveWorkflow(payload) {
  const response = await fetch("/openai/workflows", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Save failed");
  return data;
}

export async function deleteWorkflow(id) {
  const response = await fetch(`/openai/workflows/${encodeURIComponent(id)}`, {
    method: "DELETE",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Delete failed");
  return data;
}
