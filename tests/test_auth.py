import unittest

from openai_bridge.api.auth import authorization_error, bearer_token, is_authorized


class Request:
    def __init__(self, authorization=""):
        self.headers = {}
        if authorization:
            self.headers["Authorization"] = authorization


class AuthTests(unittest.TestCase):
    def test_auth_disabled_without_api_key(self):
        self.assertTrue(is_authorized(Request(), ""))

    def test_auth_requires_bearer_token_when_api_key_is_set(self):
        self.assertFalse(is_authorized(Request(), "secret"))

    def test_auth_rejects_wrong_token(self):
        self.assertFalse(is_authorized(Request("Bearer wrong"), "secret"))

    def test_auth_accepts_matching_bearer_token(self):
        self.assertTrue(is_authorized(Request("Bearer secret"), "secret"))

    def test_bearer_token_is_case_insensitive(self):
        self.assertEqual(bearer_token("bearer secret"), "secret")

    def test_authorization_error_uses_openai_shape(self):
        error = authorization_error()

        self.assertEqual(error["error"]["type"], "invalid_request_error")
        self.assertEqual(error["error"]["code"], "invalid_api_key")


if __name__ == "__main__":
    unittest.main()
