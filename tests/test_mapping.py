import unittest

from openai_bridge.core.mapping import apply_params, coerce_type
from openai_bridge.core.models import Workflow


class MappingTests(unittest.TestCase):
    def test_apply_params_ignores_unknown_and_updates_targets(self):
        workflow = Workflow.from_dict(
            {
                "id": "portrait-gen",
                "name": "Portrait",
                "comfyui_workflow": {
                    "1": {"inputs": {"text": ""}},
                    "2": {"inputs": {"seed": 0}},
                },
                "param_mapping": [
                    {"name": "prompt", "type": "string", "default": "", "targets": [{"node_id": "1", "field": "text"}]},
                    {"name": "seed", "type": "integer", "default": 1, "targets": [{"node_id": "2", "field": "seed"}]},
                ],
            }
        )

        prompt, warnings = apply_params(workflow, {"prompt": "a cat", "seed": "42", "extra": "ignored"})

        self.assertEqual(prompt["1"]["inputs"]["text"], "a cat")
        self.assertEqual(prompt["2"]["inputs"]["seed"], 42)
        self.assertEqual(warnings, ["unknown param ignored: extra"])

    def test_coerce_boolean_strings(self):
        self.assertTrue(coerce_type("boolean", "true", "enabled"))
        self.assertFalse(coerce_type("boolean", "false", "enabled"))


if __name__ == "__main__":
    unittest.main()
