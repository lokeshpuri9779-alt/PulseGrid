from pathlib import Path
import re
import unittest

ROOT = Path(__file__).resolve().parents[1]

class InlineStylePolicyTests(unittest.TestCase):
    def test_html_pages_have_no_inline_style_attributes(self):
        for page in ROOT.rglob("*.html"):
            source = page.read_text(encoding="utf-8")
            self.assertIsNone(re.search(r"\sstyle\s*=", source, re.I), str(page))

    def test_static_checker_regexes_are_not_double_escaped(self):
        checker = (ROOT / "scripts" / "check_site.py").read_text(encoding="utf-8")
        self.assertIn('re.search(r"style-src\\s+', checker)
        self.assertIn('re.search(r"\\.style', checker)

    def test_policy_regexes_match_real_csp_and_javascript_patterns(self):
        csp_pattern = re.compile(r"style-src\\s+'self'(?:\\s*;)")
        js_pattern = re.compile(r"\\.style(?:\\.[A-Za-z0-9_]+|\\[[^\\]]+\\])\\s*=")
        self.assertIsNotNone(csp_pattern.search("style-src 'self';"))
        self.assertIsNotNone(js_pattern.search("element.style.color = 'red'"))
        self.assertIsNotNone(js_pattern.search('element.style["color"] = "red"'))

    def test_javascript_uses_classes_instead_of_inline_style_writes(self):
        pattern = re.compile(r"\.style(?:\.[A-Za-z0-9_]+|\[[^\]]+\])\s*=")
        for script in (ROOT / "assets").rglob("*"):
            if script.suffix.lower() in {".js", ".mjs"}:
                self.assertIsNone(pattern.search(script.read_text(encoding="utf-8")), str(script))

if __name__ == "__main__":
    unittest.main()
