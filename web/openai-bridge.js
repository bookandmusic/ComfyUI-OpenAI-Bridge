import { app } from "../../scripts/app.js";
import { openOpenAIBridgeExport } from "./modules/export-panel.js";
import { openOpenAIBridgeManager } from "./modules/manage-panel.js";

async function handleExport() {
  await openOpenAIBridgeExport(() => app.graphToPrompt());
}

async function handleManage() {
  await openOpenAIBridgeManager();
}

app.registerExtension({
  name: "OpenAIBridge",

  commands: [
    {
      id: "openai-bridge.expose",
      label: "Expose as OpenAI API",
      function: handleExport,
    },
    {
      id: "openai-bridge.manage",
      label: "Manage OpenAI API Models",
      function: handleManage,
    },
  ],

  menuCommands: [
    {
      path: ["Workflow"],
      commands: ["openai-bridge.expose", "openai-bridge.manage"],
    },
  ],

  getCanvasMenuItems() {
    return [
      null,
      {
        content: "Expose as OpenAI API",
        callback: handleExport,
      },
    ];
  },
});
