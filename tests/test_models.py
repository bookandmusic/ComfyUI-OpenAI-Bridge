import json
import unittest

from openai_bridge.core.models import Workflow


class ModelTests(unittest.TestCase):
    def test_saved_json_shape(self):
        workflow = Workflow.from_dict(
            {
                "id": "x",
                "name": "X",
                "comfyui_workflow": {"1": {"inputs": {}}},
                "param_mapping": [{"name": "prompt", "targets": [{"node_id": "1", "field": "text"}]}],
            }
        )
        encoded = json.loads(json.dumps(workflow.to_dict()))
        self.assertEqual(encoded["param_mapping"][0]["name"], "prompt")
        self.assertEqual(encoded["output_type"], "image")

    def test_workflow_normalizes_output_type_to_image(self):
        workflow = Workflow.from_dict(
            {
                "id": "audio-model",
                "name": "Audio",
                "output_type": "audio",
                "comfyui_workflow": {"1": {"inputs": {}}},
                "param_mapping": [],
            }
        )

        self.assertEqual(workflow.output_type, "image")
        self.assertEqual(workflow.summary()["output_type"], "image")


if __name__ == "__main__":
    unittest.main()
