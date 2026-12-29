"""Regression tests for safe local-link resolution in the SEO audit."""
import importlib.util
from pathlib import Path
import tempfile
import unittest

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "check_seo.py"
SPEC = importlib.util.spec_from_file_location("pulsegrid_check_seo", SCRIPT)
SEO = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(SEO)


class LocalTargetSafetyTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name).resolve()
        SEO.ROOT = self.root
        SEO.SITE = "https://pulsegrid.example/PulseGrid/"
        (self.root / "tools").mkdir()
        (self.root / "tools" / "index.html").write_text("<h1>Tools</h1>", encoding="utf-8")
        (self.root / "index.html").write_text("<h1>Home</h1>", encoding="utf-8")

    def tearDown(self):
        self.temp.cleanup()

    def test_resolves_a_valid_site_local_target(self):
        result = SEO.local_target("https://pulsegrid.example/PulseGrid/tools/index.html#top", self.root / "index.html")
        self.assertIsNotNone(result)
        self.assertEqual(result[0], self.root / "tools" / "index.html")
        self.assertEqual(result[1], "top")

    def test_rejects_percent_encoded_parent_traversal(self):
        result = SEO.local_target("https://pulsegrid.example/PulseGrid/%2e%2e/outside.html#secret", self.root / "index.html")
        self.assertIsNone(result)

    def test_rejects_encoded_multi_level_traversal(self):
        result = SEO.local_target("https://pulsegrid.example/PulseGrid/%2e%2e/%2e%2e/outside.html#secret", self.root / "index.html")
        self.assertIsNone(result)

    def test_rejects_symlink_that_resolves_outside_site_root(self):
        outside = self.root.parent / (self.root.name + "-outside.html")
        outside.write_text("<h1>outside</h1>", encoding="utf-8")
        link = self.root / "outside-link.html"
        try:
            link.symlink_to(outside)
            result = SEO.local_target("https://pulsegrid.example/PulseGrid/outside-link.html#secret", self.root / "index.html")
            self.assertIsNone(result)
        finally:
            link.unlink(missing_ok=True)
            outside.unlink(missing_ok=True)


if __name__ == "__main__":
    unittest.main()
