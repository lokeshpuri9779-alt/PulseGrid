import importlib.util
from pathlib import Path
import unittest
ROOT = Path(__file__).resolve().parents[1]
SPEC = importlib.util.spec_from_file_location("audit_accessibility", ROOT / "scripts" / "audit_accessibility.py")
AUDIT = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(AUDIT)
class AccessibilityParserTests(unittest.TestCase):
    def parse(self, html):
        parser = AUDIT.AuditParser()
        parser.feed(html)
        return parser
    def test_nonempty_aria_label_is_accepted(self):
        self.assertEqual(self.parse('<button aria-label="Open menu">+</button>').empty_aria_labels, 0)
    def test_empty_aria_label_is_detected(self):
        self.assertEqual(self.parse('<button aria-label="   ">+</button>').empty_aria_labels, 1)
    def test_label_for_reference_matches_form_control(self):
        parser = self.parse('<label for="email">Email</label><input id="email">')
        self.assertIn("email", parser.labelable_ids)
    def test_label_for_reference_without_control_is_detectable(self):
        parser = self.parse('<label for="missing">Email</label>')
        self.assertIn("missing", parser.labels)
        self.assertNotIn("missing", parser.labelable_ids)
    def test_label_for_reference_accepts_other_labelable_elements(self):
        parser = self.parse('<label for="submit">Submit</label><button id="submit">Go</button><label for="meter">Progress</label><meter id="meter"></meter>')
        self.assertIn("submit", parser.labelable_ids)
        self.assertIn("meter", parser.labelable_ids)
    def test_aria_labelledby_tokens_are_collected(self):
        self.assertEqual(self.parse('<input aria-labelledby="field-title field-help">').aria_references, ["field-title", "field-help"])
if __name__ == "__main__":
    unittest.main()
