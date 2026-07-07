import assert from "node:assert/strict";
import { detectCandidateParams, detectOutputType } from "../../web/modules/utils.js";

const workflow = {
  "1": { class_type: "ModelLoader", inputs: { model: ["10", 0] } },
  "2": { class_type: "SenseNovaInfographicAPI", inputs: {
    prompt: "make an infographic",
    seed: 1,
    steps: 20,
    cfg: 7.5,
    target_pixels: "1024x1024",
    temperature: 0.8,
    top_p: 0.9,
    enhance: true,
    images: ["3", 0],
  } },
  "3": { class_type: "SaveImage", inputs: { filename_prefix: "openai" } },
};
const params = detectCandidateParams(workflow);
const names = new Set(params.map((param) => param.name));

for (const name of ["prompt", "seed", "steps", "cfg", "target_pixels", "temperature", "top_p", "enhance"]) {
  assert(names.has(name), `expected ${name} to be detected`);
}

assert(!names.has("model"), "linked model input should not be detected");
assert(!names.has("images"), "linked images input should not be detected");
assert(!names.has("filename_prefix"), "SaveImage filename_prefix should not be detected");

const prompt = params.find((param) => param.name === "prompt");
assert.equal(prompt.type, "string");
assert.deepEqual(prompt.targets, [{ node_id: "2", field: "prompt" }]);

const enhance = params.find((param) => param.name === "enhance");
assert.equal(enhance.type, "boolean");

assert.equal(detectOutputType({ "1": { class_type: "SaveImage", inputs: {} } }), "image");
assert.equal(detectOutputType({ "1": { class_type: "PreviewImage", inputs: {} } }), "image");
assert.equal(detectOutputType({ "1": { class_type: "CustomSaveImageProxy", inputs: {} } }), "");
