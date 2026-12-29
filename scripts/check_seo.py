#!/usr/bin/env python3
"""Validate PulseGrid's public sitemap, canonical metadata, and internal links.

Run from any directory with: python3 scripts/check_seo.py
Uses only the Python standard library and reads files; it makes no network requests.
"""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
import json
import re
import sys
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://lokeshpuri9779-alt.github.io/PulseGrid/"
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
errors = []
warnings = []


class PageParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = set()
        self.links = []
        self.canonicals = []
        self.titles = []
        self.descriptions = []
        self.robots = []
        self.structured_data = []
        self._jsonld_depth = 0
        self._jsonld_text = []
        self.h1_count = 0
        self._title_depth = 0
        self._h1_depth = 0
        self._title_text = []
        self._description_seen = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if a.get("id"):
            self.ids.add(a["id"])
        if tag == "a" and a.get("href"):
            self.links.append(a["href"].strip())
        if tag == "link" and "canonical" in a.get("rel", "").lower().split():
            self.canonicals.append(a.get("href", "").strip())
        if tag == "meta" and a.get("name", "").lower() == "description":
            self.descriptions.append(a.get("content", "").strip())
        if tag == "meta" and a.get("name", "").lower() == "robots":
            self.robots.append(a.get("content", "").strip().lower())
        if tag == "script" and a.get("type", "").lower() == "application/ld+json":
            self._jsonld_depth += 1
            self._jsonld_text = []
        if tag == "title":
            self._title_depth += 1
        if tag == "h1":
            self.h1_count += 1
            self._h1_depth += 1

    def handle_endtag(self, tag):
        if tag == "script" and self._jsonld_depth:
            self._jsonld_depth -= 1
            self.structured_data.append("".join(self._jsonld_text).strip())
            self._jsonld_text = []
        if tag == "title" and self._title_depth:
            self._title_depth -= 1
            if self._title_text:
                self.titles.append("".join(self._title_text).strip())
                self._title_text = []
        if tag == "h1" and self._h1_depth:
            self._h1_depth -= 1

    def handle_data(self, data):
        if self._jsonld_depth:
            self._jsonld_text.append(data)
        if self._title_depth:
            self._title_text.append(data)


def local_target(href, current_path):
    if not href or href.startswith(("mailto:", "tel:", "javascript:", "data:")):
        return None
    if href.startswith("#"):
        return current_path, unquote(urlsplit(href).fragment)
    absolute = urljoin(SITE, href)
    parsed = urlsplit(absolute)
    site = urlsplit(SITE)
    if parsed.scheme not in ("http", "https") or parsed.netloc != site.netloc:
        return None
    base_path = site.path.rstrip("/") + "/"
    if not parsed.path.startswith(base_path):
        return None
    relative = unquote(parsed.path[len(base_path):])
    target = ((ROOT / relative) if relative else (ROOT / "index.html")).resolve()
    # Encoded dot segments can survive URL parsing and become traversal after
    # unquoting. Resolve symlinks too, then refuse any target outside the site.
    try:
        target.relative_to(ROOT.resolve())
    except ValueError:
        return None
    if target.is_dir():
        target = target / "index.html"
    return target, unquote(parsed.fragment)


def main():
    sitemap = ROOT / "sitemap.xml"
    if not sitemap.is_file():
        print("ERROR: sitemap.xml is missing")
        return 1
    robots_path = ROOT / "robots.txt"
    if not robots_path.is_file():
        errors.append("robots.txt is missing")
    else:
        robots_text = robots_path.read_text(encoding="utf-8")
        if not re.search(r"(?im)^\s*User-agent:\s*\*\s*$", robots_text):
            errors.append("robots.txt must contain a wildcard User-agent group")
        if not re.search(r"(?im)^\s*Allow:\s*/\s*$", robots_text):
            errors.append("robots.txt must explicitly allow crawling")
        sitemap_directives = re.findall(r"(?im)^\s*Sitemap:\s*(\S+)\s*$", robots_text)
        if SITE + "sitemap.xml" not in sitemap_directives:
            errors.append("robots.txt must declare the production sitemap URL")

    try:
        tree = ET.parse(sitemap)
    except ET.ParseError as exc:
        print(f"ERROR: sitemap.xml is invalid XML: {exc}")
        return 1

    entries = tree.findall(".//sm:url", NS)
    urls = []
    for entry in entries:
        loc = (entry.findtext("sm:loc", default="", namespaces=NS) or "").strip()
        if not loc:
            errors.append("sitemap entry has no <loc>")
            continue
        urls.append(loc)
        lastmod = (entry.findtext("sm:lastmod", default="", namespaces=NS) or "").strip()
        if lastmod and not re.fullmatch(r"\d{4}-\d{2}-\d{2}", lastmod):
            errors.append(f"{loc}: lastmod must use YYYY-MM-DD")
    duplicates = [url for url, count in Counter(urls).items() if count > 1]
    for url in duplicates:
        errors.append(f"sitemap contains duplicate URL: {url}")

    parsed_pages = {}
    for url in urls:
        parsed = urlsplit(url)
        site = urlsplit(SITE)
        prefix = site.path.rstrip("/") + "/"
        if parsed.scheme != "https" or parsed.netloc != site.netloc or not parsed.path.startswith(prefix):
            errors.append(f"sitemap URL is outside the production HTTPS site: {url}")
            continue
        relative = unquote(parsed.path[len(prefix):])
        path = ROOT / relative if relative else ROOT / "index.html"
        if not path.is_file() or path.suffix.lower() != ".html":
            errors.append(f"sitemap URL has no matching HTML file: {url}")
            continue
        source = path.read_text(encoding="utf-8")
        parser = PageParser()
        try:
            parser.feed(source)
            parser.close()
        except Exception as exc:
            errors.append(f"{path.relative_to(ROOT)}: HTML parsing failed: {exc}")
            continue
        parsed_pages[url] = (path, parser)
        expected = url
        if len(parser.canonicals) != 1:
            errors.append(f"{path.relative_to(ROOT)}: expected exactly one canonical link, found {len(parser.canonicals)}")
        elif parser.canonicals[0] != expected:
            errors.append(f"{path.relative_to(ROOT)}: canonical mismatch ({parser.canonicals[0]})")
        if len(parser.titles) != 1 or not parser.titles[0]:
            errors.append(f"{path.relative_to(ROOT)}: missing or duplicate page title")
        if len(parser.descriptions) != 1 or not parser.descriptions[0]:
            errors.append(f"{path.relative_to(ROOT)}: missing or duplicate meta description")
        if any("noindex" in value.split(",") for value in parser.robots):
            errors.append(f"{path.relative_to(ROOT)}: noindex page must not be included in sitemap")
        if parser.h1_count != 1:
            errors.append(f"{path.relative_to(ROOT)}: expected exactly one h1, found {parser.h1_count}")
        for index, raw_jsonld in enumerate(parser.structured_data, start=1):
            label = f"{path.relative_to(ROOT)}: JSON-LD block {index}"
            try:
                data = json.loads(raw_jsonld)
            except json.JSONDecodeError as exc:
                errors.append(f"{label} is invalid JSON: {exc}")
                continue
            if not isinstance(data, (dict, list)):
                errors.append(f"{label} must contain a JSON object or array")
                continue
            objects = data if isinstance(data, list) else [data]
            for item in objects:
                if not isinstance(item, dict):
                    errors.append(f"{label} contains a non-object item")
                    continue
                if "@context" not in item:
                    errors.append(f"{label} is missing @context")
                if "@type" not in item and "@graph" not in item:
                    errors.append(f"{label} is missing @type or @graph")
                structured_url = item.get("url")
                if isinstance(structured_url, str) and structured_url != expected:
                    errors.append(f"{label} URL does not match canonical URL ({structured_url})")

    # Metadata length and duplication checks are advisory; snippets vary by query/device.
    title_owners = {}
    description_owners = {}
    for url, (path, parser) in parsed_pages.items():
        rel = path.relative_to(ROOT).as_posix()
        title = parser.titles[0] if len(parser.titles) == 1 else ""
        description = parser.descriptions[0] if len(parser.descriptions) == 1 else ""
        if title:
            if len(title) < 20:
                warnings.append(f"{rel}: title is unusually short ({len(title)} characters)")
            elif len(title) > 70:
                warnings.append(f"{rel}: title is long ({len(title)} characters); review for truncation")
            title_owners.setdefault(" ".join(title.casefold().split()), []).append(rel)
        if description:
            if len(description) < 70:
                warnings.append(f"{rel}: meta description is short ({len(description)} characters)")
            elif len(description) > 170:
                warnings.append(f"{rel}: meta description is long ({len(description)} characters); review for truncation")
            description_owners.setdefault(" ".join(description.casefold().split()), []).append(rel)
    for owners in title_owners.values():
        if len(owners) > 1:
            warnings.append("duplicate page title across: " + ", ".join(owners))
    for owners in description_owners.values():
        if len(owners) > 1:
            warnings.append("duplicate meta description across: " + ", ".join(owners))

    for url, (path, parser) in parsed_pages.items():
        for href in parser.links:
            result = local_target(href, path)
            if result is None:
                continue
            target, fragment = result
            rel = path.relative_to(ROOT)
            if not target.is_file():
                errors.append(f"{rel}: broken internal link {href}")
            elif fragment:
                target_parser = parser if href.startswith("#") else parsed_pages.get(urljoin(SITE, href), (None, None))[1]
                if target_parser is None and target.suffix.lower() == ".html":
                    target_parser = PageParser()
                    target_parser.feed(target.read_text(encoding="utf-8"))
                if target_parser is not None and fragment not in target_parser.ids:
                    errors.append(f"{rel}: missing fragment target {href}")

    if warnings:
        print("\n".join("WARNING: " + item for item in warnings))
    if errors:
        print("\n".join("ERROR: " + item for item in errors))
        print(f"FAILED: {len(errors)} issue(s), {len(warnings)} metadata warning(s), {len(urls)} sitemap URLs checked.")
        return 1
    print(f"OK: {len(urls)} unique sitemap URLs; all map to HTML files with matching canonical URLs, titles, descriptions, one H1, and valid internal link targets.")
    print(f"Metadata quality review: {len(warnings)} warning(s); warnings do not fail validation.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
