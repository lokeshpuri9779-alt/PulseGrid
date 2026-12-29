import importlib.util
import tempfile
import unittest
from pathlib import Path

MODULE_PATH = Path(__file__).resolve().parents[1] / "scripts" / "audit_performance.py"
SPEC = importlib.util.spec_from_file_location("pulsegrid_audit_performance", MODULE_PATH)
AUDIT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(AUDIT)


class PerformanceAuditPathTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.root = Path(self.temp.name).resolve()
        self.old_root, self.old_site = AUDIT.ROOT, AUDIT.SITE
        AUDIT.ROOT = self.root
        AUDIT.SITE = "https://pulsegrid.example/PulseGrid/"
        (self.root / "assets").mkdir()
        (self.root / "assets" / "app.js").write_text("/* safe */", encoding="utf-8")

    def tearDown(self):
        AUDIT.ROOT, AUDIT.SITE = self.old_root, self.old_site
        self.temp.cleanup()

    def test_accepts_valid_first_party_resource(self):
        target = AUDIT.local_file("/PulseGrid/assets/app.js", AUDIT.SITE)
        self.assertEqual(target, self.root / "assets" / "app.js")

    def test_parses_srcset_candidates(self):
        self.assertEqual(AUDIT.parse_srcset("small.webp 480w, large.webp 960w"),
                         ["small.webp", "large.webp"])

    def test_parses_css_url_and_import_references(self):
        refs = AUDIT.parse_css_resources('body { background: url("../img/bg.webp"); } @import "theme.css";')
        self.assertEqual(refs, ["../img/bg.webp", "theme.css"])

    def test_ignores_external_resources(self):
        self.assertIsNone(AUDIT.local_file("https://cdn.example/app.js", AUDIT.SITE))

    def test_rejects_percent_encoded_parent_traversal(self):
        with self.assertRaisesRegex(ValueError, "escapes repository root"):
            AUDIT.local_file("/PulseGrid/%2e%2e/%2e%2e/outside.js", AUDIT.SITE)

    def test_rejects_symlink_resolving_outside_repository(self):
        outside = Path(self.temp.name).parent / (Path(self.temp.name).name + "-outside.js")
        outside.write_text("/* outside */", encoding="utf-8")
        try:
            (self.root / "assets" / "external.js").symlink_to(outside)
            with self.assertRaisesRegex(ValueError, "escapes repository root"):
                AUDIT.local_file("/PulseGrid/assets/external.js", AUDIT.SITE)
        finally:
            outside.unlink(missing_ok=True)


if __name__ == "__main__":
    unittest.main()
