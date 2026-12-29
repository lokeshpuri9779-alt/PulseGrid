#!/usr/bin/env python3
"""Read-only accessibility baseline audit for every public sitemap page."""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import xml.etree.ElementTree as ET
import json

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://lokeshpuri9779-alt.github.io/PulseGrid/"
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}

class AuditParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids, self.labels, self.labelable_ids = set(), set(), set()
        self.empty_aria_labels = 0
        self.id_counts = Counter()
        self.aria_references, self.fragment_links = [], []
        self.controls, self.images = [], []
        self.skip_links = []
        self.lang = self.viewport = False
        self.main_count = self.h1_count = 0
        self._label_depth = 0
        self._labelled_nested = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
            self.id_counts[a["id"]] += 1
        if "aria-label" in a and not a["aria-label"].strip():
            self.empty_aria_labels += 1
        for attr in ("aria-labelledby", "aria-describedby", "aria-controls", "aria-owns", "aria-flowto", "aria-activedescendant", "aria-details", "aria-errormessage"):
            if a.get(attr): self.aria_references.extend(a[attr].split())
        if tag == "a" and a.get("href", "").startswith("#") and len(a["href"]) > 1:
            self.fragment_links.append(unquote(a["href"][1:]))
        if tag == "html": self.lang = bool(a.get("lang", "").strip())
        if tag == "meta" and a.get("name", "").lower() == "viewport": self.viewport = True
        if tag == "label":
            self._label_depth += 1
            if a.get("for"): self.labels.add(a["for"])
        if tag in ("button", "input", "meter", "output", "progress", "select", "textarea"):
            if a.get("id"): self.labelable_ids.add(a["id"])
        if tag in ("input", "select", "textarea"):
            self.controls.append({
                "tag": tag, "id": a.get("id"),
                "aria": bool(a.get("aria-label", "").strip() or a.get("aria-labelledby", "").strip()),
                "nested": self._label_depth > 0,
                "type": a.get("type", "").lower()
            })
        if tag == "img": self.images.append({"alt": a.get("alt"), "role": a.get("role")})
        if tag == "main": self.main_count += 1
        if tag == "h1": self.h1_count += 1
        if tag == "a" and "skip-link" in a.get("class", "").split():
            self.skip_links.append(a.get("href", ""))

    def handle_endtag(self, tag):
        if tag == "label" and self._label_depth: self._label_depth -= 1

def main():
    sitemap = ROOT / "sitemap.xml"
    tree = ET.parse(sitemap)
    paths = []
    for loc in tree.findall(".//sm:loc", NS):
        url = (loc.text or "").strip()
        parsed = urlsplit(url)
        if parsed.scheme != "https" or parsed.netloc != "lokeshpuri9779-alt.github.io":
            continue
        prefix = "/PulseGrid/"
        if not parsed.path.startswith(prefix): continue
        rel = unquote(parsed.path[len(prefix):]) or "index.html"
        paths.append(rel)
    issues = Counter()
    examples = {}
    checked = 0
    for rel in paths:
        path = ROOT / rel
        if not path.is_file():
            issues["missing_file"] += 1
            examples.setdefault("missing_file", []).append(rel)
            continue
        parser = AuditParser()
        parser.feed(path.read_text(encoding="utf-8"))
        checked += 1
        checks = {
            "missing_lang": not parser.lang,
            "missing_viewport": not parser.viewport,
            "missing_main_landmark": parser.main_count == 0,
            "multiple_main_landmarks": parser.main_count > 1,
            "h1_count_not_one": parser.h1_count != 1,
            "missing_skip_link": len(parser.skip_links) == 0,
            "duplicate_skip_links": len(parser.skip_links) > 1,
            "duplicate_ids": any(count > 1 for count in parser.id_counts.values()),
            "broken_aria_references": any(ref not in parser.ids for ref in parser.aria_references),
            "empty_aria_labels": parser.empty_aria_labels > 0,
            "labels_target_missing_control": any(target not in parser.labelable_ids for target in parser.labels),
            "broken_fragment_links": any(ref not in parser.ids for ref in parser.fragment_links),
            "skip_link_target_missing": any(href.startswith("#") and unquote(href[1:]) not in parser.ids for href in parser.skip_links),
            "images_missing_alt": any(img["alt"] is None and img["role"] != "presentation" for img in parser.images),
            "controls_missing_labels": any(
                not c["aria"] and not c["nested"] and not (c["id"] and c["id"] in parser.labels)
                and c["type"] not in ("hidden", "submit", "button", "reset", "image")
                for c in parser.controls
            ),
        }
        for key, failed in checks.items():
            if failed:
                issues[key] += 1
                examples.setdefault(key, []).append(rel)
    report = {"pages_in_sitemap": len(paths), "pages_checked": checked, "issue_pages": dict(issues), "examples": examples}
    print(json.dumps(report, indent=2, sort_keys=True))
    # Fail regression if any sitemap page violates the accessibility baseline.
    return 1 if issues or checked != len(paths) else 0

if __name__ == "__main__":
    raise SystemExit(main())
