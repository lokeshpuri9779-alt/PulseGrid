from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]

class InlineStylePolicyTests(unittest.TestCase):
    def test_html_pages_have_no_inline_style_attributes(self):
        for page in ROOT.rglob("*.html"):
            source = page.read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"\sstyle\s*=", source, re.I), str(page))

    def test_javascript_uses_classes_instead_of_inline_style_writes(self):
        pattern = re.compile(r"\.style(?:\.[A-Za-z0-9_]+|\[[^\]]+\])\s*=")
        for script in (ROOT / "assets").rglob("*"):
            if script.suffix.lower() in {".js", ".mjs"}:
                self.assertIsNone(pattern.search(script.read_text(encoding="utf-8")), str(script))

if __name__ == "__main__":
    unittest.main()
