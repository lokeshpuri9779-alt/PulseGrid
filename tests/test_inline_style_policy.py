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
        csp_pattern = re.compile(r"style-src\s+'self'(?:\s*;)")
        js_pattern = re.compile(r"\.style(?:\.[A-Za-z0-9_]+|\[[^\]]+\])\s*=")
        self.assertIsNotNone(csp_pattern.search("style-src 'self';"))
        self.assertIsNotNone(js_pattern.search("element.style.color = 'red'"))
        self.assertIsNotNone(js_pattern.search('element.style["color"] = "red"'))

    def test_static_checker_rejects_executable_inline_scripts(self):
        checker = (ROOT / "scripts" / "check_site.py").read_text(encoding="utf-8")
        self.assertIn("executable inline script violates strict script-src CSP", checker)
        self.assertIn('script_type != "application/ld+json"', checker)

    def test_html_pages_only_use_external_or_jsonld_scripts(self):
        script_tag = re.compile(r"<script\\b([^>]*)>", re.I)
        for page in ROOT.rglob("*.html"):
            source = page.read_text(encoding="utf-8")
            for match in script_tag.finditer(source):
                attrs = match.group(1)
                has_src = re.search(r"\\bsrc\\s*=", attrs, re.I)
                script_type = re.search(r"\\btype\\s*=\\s*['\\\"]([^'\\\"]+)", attrs, re.I)
                is_jsonld = bool(script_type and script_type.group(1).lower() == "application/ld+json")
                self.assertTrue(has_src or is_jsonld, f"{page}: executable inline script")

    def test_javascript_uses_classes_instead_of_inline_style_writes(self):
        pattern = re.compile(r"\.style(?:\.[A-Za-z0-9_]+|\[[^\]]+\])\s*=")
        for script in (ROOT / "assets").rglob("*"):
            if script.suffix.lower() in {".js", ".mjs"}:
                self.assertIsNone(pattern.search(script.read_text(encoding="utf-8")), str(script))

if __name__ == "__main__":
    unittest.main()
