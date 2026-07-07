import tempfile
import unittest
from pathlib import Path

from openai_bridge.core.image_inputs import ImageParamError, materialize_base64_params
from openai_bridge.core.models import Workflow


class ImageInputTests(unittest.TestCase):
    def test_materialize_image_params_writes_unique_input_file(self):
        with tempfile.TemporaryDirectory() as tmp:
            workflow = Workflow.from_dict(
                {
                    "id": "img2img",
                    "name": "Img2Img",
                    "comfyui_workflow": {"1": {"inputs": {}}},
                    "param_mapping": [
                        {"name": "reference", "type": "image", "targets": [{"node_id": "1", "field": "image"}]},
                        {"name": "mask", "type": "image", "targets": [{"node_id": "1", "field": "mask"}]},
                        {"name": "prompt", "type": "string", "targets": [{"node_id": "1", "field": "text"}]},
                    ],
                }
            )
            params = {
                "prompt": "a cat",
                "reference": "data:image/png;base64,iVBORw0KGgo=",
                "mask": "YWJj",
            }

            first, first_files = materialize_base64_params(workflow, params, Path(tmp))
            second, second_files = materialize_base64_params(workflow, params, Path(tmp))

            self.assertEqual(first["prompt"], "a cat")
            self.assertIn("reference", first)
            self.assertIn("mask", first)
            self.assertTrue((Path(tmp) / first["reference"]).exists())
            self.assertTrue((Path(tmp) / first["mask"]).exists())
            self.assertTrue(first["reference"].endswith(".png"))
            self.assertTrue(first["mask"].endswith(".png"))
            self.assertNotEqual(first["reference"], second["reference"])
            self.assertEqual(len(first_files), 2)
            self.assertEqual(len(second_files), 2)

    def test_materialize_base64_cleans_up_after_partial_failure(self):
        with tempfile.TemporaryDirectory() as tmp:
            workflow = Workflow.from_dict(
                {
                    "id": "img2img",
                    "name": "Img2Img",
                    "comfyui_workflow": {"1": {"inputs": {}}},
                    "param_mapping": [
                        {"name": "reference", "type": "image", "targets": [{"node_id": "1", "field": "image"}]},
                        {"name": "mask", "type": "image", "targets": [{"node_id": "1", "field": "mask"}]},
                    ],
                }
            )
            params = {"reference": "YWJj", "mask": "not-base64!"}

            with self.assertRaises(ValueError):
                materialize_base64_params(workflow, params, Path(tmp))

            self.assertEqual(list(Path(tmp).iterdir()), [])

    def test_materialize_image_param_rejects_non_base64_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            workflow = Workflow.from_dict(
                {
                    "id": "img2img",
                    "name": "Img2Img",
                    "comfyui_workflow": {"1": {"inputs": {}}},
                    "param_mapping": [{"name": "reference", "type": "image", "targets": [{"node_id": "1", "field": "image"}]}],
                }
            )

            with self.assertRaisesRegex(ImageParamError, "reference") as error:
                materialize_base64_params(workflow, {"reference": "input.png"}, Path(tmp))
            self.assertEqual(error.exception.param, "reference")


if __name__ == "__main__":
    unittest.main()
