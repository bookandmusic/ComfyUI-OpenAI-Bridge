import unittest

from openai_bridge.api.helpers import image_outputs, output_url, parse_image_request


class OpenAIHelperTests(unittest.TestCase):
    def test_parse_image_request_forwards_extra_fields(self):
        model, params, count, response_format = parse_image_request(
            {"model": "portrait-gen", "prompt": "a cat", "n": 2, "response_format": "url", "seed": 42}
        )

        self.assertEqual(model, "portrait-gen")
        self.assertEqual(params, {"prompt": "a cat", "seed": 42})
        self.assertEqual(count, 2)
        self.assertEqual(response_format, "url")

    def test_parse_image_request_does_not_require_prompt(self):
        model, params, count, response_format = parse_image_request(
            {"model": "portrait-gen", "seed": 42, "response_format": "url"}
        )

        self.assertEqual(model, "portrait-gen")
        self.assertEqual(params, {"seed": 42})
        self.assertEqual(count, 1)
        self.assertEqual(response_format, "url")

    def test_extract_outputs_and_url(self):
        history = {
            "pid": {
                "outputs": {
                    "9": {
                        "images": [
                            {"filename": "out one.png", "subfolder": "", "type": "output"},
                        ]
                    }
                }
            }
        }

        outputs = image_outputs(history, "pid")

        self.assertEqual(outputs, [{"filename": "out one.png", "subfolder": "", "type": "output"}])
        self.assertEqual(output_url("http://127.0.0.1:8188", outputs[0]), "http://127.0.0.1:8188/view?filename=out+one.png&type=output")


if __name__ == "__main__":
    unittest.main()
