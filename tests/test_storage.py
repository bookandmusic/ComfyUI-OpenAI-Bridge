import tempfile
import unittest
from pathlib import Path

from openai_bridge.core.storage import WorkflowStore


class StorageTests(unittest.TestCase):
    def test_save_updates_existing_version(self):
        with tempfile.TemporaryDirectory() as tmp:
            store = WorkflowStore(Path(tmp))
            payload = {
                "id": "portrait-gen",
                "name": "Portrait",
                "comfyui_workflow": {"1": {"class_type": "SaveImage", "inputs": {"filename_prefix": "openai"}}},
                "param_mapping": [],
            }

            first = store.save(payload)
            second = store.save(payload)

            self.assertEqual(first.version, 1)
            self.assertEqual(second.version, 2)
            self.assertTrue((Path(tmp) / "portrait-gen.json").exists())
            self.assertEqual(store.get("portrait-gen").id, "portrait-gen")

    def test_rejects_path_traversal_ids(self):
        with tempfile.TemporaryDirectory() as tmp:
            store = WorkflowStore(Path(tmp))
            with self.assertRaises(ValueError):
                store.save({"id": "../bad", "name": "bad", "comfyui_workflow": {}, "param_mapping": []})

    def test_save_rejects_workflows_without_image_output(self):
        with tempfile.TemporaryDirectory() as tmp:
            store = WorkflowStore(Path(tmp))
            with self.assertRaisesRegex(ValueError, "image output"):
                store.save(
                    {
                        "id": "text-model",
                        "name": "Text",
                        "comfyui_workflow": {"1": {"class_type": "SaveText", "inputs": {"text": ""}}},
                        "param_mapping": [],
                    }
                )


if __name__ == "__main__":
    unittest.main()
