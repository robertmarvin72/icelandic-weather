import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
import urllib.error
import customer_grid_probe as probe


class DiagnosticTests(unittest.TestCase):
    def test_fixed_categories_never_echo_reason(self):
        for reason, expected in (
            ("Invalid API key: synthetic-secret", "api_key_rejected"),
            ("Upgrade your plan for this subscription", "subscription_or_plan_rejected"),
            ("Quota exceeded", "quota_or_rate_limit"),
            ("Cannot initialize variable from invalid String value synthetic-secret", "request_parameter_rejected"),
            ("https://example.invalid/?apikey=synthetic-secret", "unknown"),
        ):
            with self.subTest(expected=expected):
                body = io.BytesIO(json.dumps({"error": True, "reason": reason}).encode())
                self.assertEqual(probe.classify_http_error(body), expected)
        self.assertEqual(probe.classify_http_error(io.BytesIO(b"not json")), "unknown")
        self.assertEqual(probe.classify_http_error(io.BytesIO(b"x" * (probe.LIMIT + 1))), "unknown")

    def test_one_error_then_duplicate_does_not_overwrite(self):
        class Transport:
            calls = 0
            def open(self, request, timeout):
                self.calls += 1
                raise urllib.error.HTTPError("https://example.invalid", 400, "error", {},
                    io.BytesIO(b'{"reason":"Invalid API key: synthetic-secret"}'))
        transport = Transport()
        with tempfile.TemporaryDirectory() as tmp, patch.object(probe, "load_point", return_value=(0., 0., 0.)), patch.object(probe, "prompt_for_key", return_value="synthetic-secret"):
            marker, output = Path(tmp)/"m", Path(tmp)/"o"
            first = probe.run("synthetic", True, True, marker, output, transport, diagnose=True)
            self.assertEqual(first["provider_error_category"], "api_key_rejected")
            self.assertEqual(first["calls"], 1)
            saved = output.read_bytes()
            second = probe.run("synthetic", True, True, marker, output, transport, diagnose=True)
            self.assertEqual(second["calls"], 0)
            self.assertEqual(transport.calls, 1)
            self.assertEqual(output.read_bytes(), saved)
            self.assertNotIn("synthetic-secret", saved.decode())

    def test_existing_output_alone_blocks_before_key_input(self):
        with tempfile.TemporaryDirectory() as tmp, patch.object(probe, "load_point", return_value=(0., 0., 0.)), patch.object(probe, "prompt_for_key") as key:
            output = Path(tmp)/"o"
            output.write_text("retained")
            result = probe.run("synthetic", True, True, Path(tmp)/"m", output)
            self.assertEqual(result["calls"], 0)
            key.assert_not_called()
            self.assertEqual(output.read_text(), "retained")

    def test_shell_quoted_key_is_rejected_locally(self):
        self.assertIsNone(probe._clean_key(chr(34) + "synthetic" + chr(34)))
        self.assertIsNone(probe._clean_key(chr(39) + "synthetic" + chr(39)))
        self.assertEqual(probe._clean_key(" synthetic "), "synthetic")


if __name__ == "__main__":
    unittest.main()
