#!/usr/bin/env python3
"""Static transfer-size budget audit for every public sitemap page.

Run with: python3 scripts/audit_performance.py
Uses only the Python standard library; no network requests are made.
"""
from collections import Counter
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit, unquote
import json
import re
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
SITE = "https://lokeshpuri9779-alt.github.io/PulseGrid/"
NS = {"sm": "http://www.sitemaps.org/schemas/sitemap/0.9"}
MAX_HTML = 64 * 1024
MAX_ASSET = 256 * 1024
MAX_PAGE_ASSETS = 512 * 1024


class ResourceParser(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.resources = []

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == "script" and a.get("src"):
            self.resources.append(a["src"])
        elif tag == "img":
            if a.get("src"):
                self.resources.append(a["src"])
            if a.get("srcset"):
                self.resources.extend(parse_srcset(a["srcset"]))
        elif tag in ("audio", "video", "source") and a.get("src"):
            self.resources.append(a["src"])
        elif tag == "video" and a.get("poster"):
            self.resources.append(a["poster"])
        elif tag == "link" and a.get("href"):
            rel = set(a.get("rel", "").lower().split())
            if rel.intersection({"stylesheet", "preload", "modulepreload", "icon"}):
                self.resources.append(a["href"])



def parse_srcset(value):
    """Return candidate URLs from a conventional HTML srcset attribute."""
    return [candidate.strip().split()[0] for candidate in value.split(",") if candidate.strip()]


def parse_css_resources(source):
    """Return URLs referenced by CSS url(...) and quoted @import rules."""
    found = [match.group(2).strip() for match in re.finditer(
        r"url\(\s*([\"']?)(.*?)\1\s*\)", source, re.IGNORECASE
    ) if match.group(2).strip()]
    found.extend(match.group(2) for match in re.finditer(
        r"@import\s+([\"'])(.*?)\1", source, re.IGNORECASE
    ))
    return found

def local_file(url, current_url):
    if not url or url.startswith(("data:", "blob:", "javascript:", "mailto:", "tel:")):
        return None
    absolute = urljoin(current_url, url)
    parsed, site = urlsplit(absolute), urlsplit(SITE)
    if parsed.scheme not in ("http", "https") or parsed.netloc != site.netloc:
        return None
    prefix = site.path.rstrip("/") + "/"
    if not parsed.path.startswith(prefix):
        return None
    relative = unquote(parsed.path[len(prefix):])
    target = (ROOT / relative).resolve() if relative else (ROOT / "index.html").resolve()
    try:
        target.relative_to(ROOT.resolve())
    except ValueError:
        raise ValueError("resource path escapes repository root")
    return target


def main():
    sitemap = ROOT / "sitemap.xml"
    if not sitemap.is_file():
        print("ERROR: sitemap.xml is missing")
        return 1
    try:
        tree = ET.parse(sitemap)
    except ET.ParseError as exc:
        print(f"ERROR: sitemap.xml is invalid XML: {exc}")
        return 1

    pages = []
    errors = []
    totals = []
    for loc in tree.findall(".//sm:loc", NS):
        url = (loc.text or "").strip()
        parsed, site = urlsplit(url), urlsplit(SITE)
        prefix = site.path.rstrip("/") + "/"
        if parsed.scheme != "https" or parsed.netloc != site.netloc or not parsed.path.startswith(prefix):
            errors.append(f"sitemap URL is outside production site: {url}")
            continue
        relative = unquote(parsed.path[len(prefix):])
        page = (ROOT / relative).resolve() if relative else (ROOT / "index.html").resolve()
        try:
            page.relative_to(ROOT.resolve())
        except ValueError:
            errors.append(f"sitemap path escapes repository root: {url}")
            continue
        if not page.is_file() or page.suffix.lower() != ".html":
            errors.append(f"sitemap page missing or not HTML: {url}")
            continue

        html_size = page.stat().st_size
        if html_size > MAX_HTML:
            errors.append(f"{page.relative_to(ROOT)}: HTML is {html_size} bytes; budget is {MAX_HTML}")
        parser = ResourceParser()
        parser.feed(page.read_text(encoding="utf-8"))
        asset_paths = set()
        pending = [(resource, url) for resource in parser.resources]
        while pending:
            resource, base_url = pending.pop()
            try:
                target = local_file(resource, base_url)
            except ValueError as exc:
                errors.append(f"{page.relative_to(ROOT)}: {resource}: {exc}")
                continue
            if target is None or target in asset_paths:
                continue
            if not target.is_file():
                errors.append(f"{page.relative_to(ROOT)}: missing first-party resource {resource}")
                continue
            asset_paths.add(target)
            if target.suffix.lower() == ".css":
                css_url = urljoin(base_url, resource)
                try:
                    css = target.read_text(encoding="utf-8")
                except (OSError, UnicodeError) as exc:
                    errors.append(f"{page.relative_to(ROOT)}: cannot read stylesheet {resource}: {exc}")
                    continue
                pending.extend((child, css_url) for child in parse_css_resources(css))

        asset_total = sum(p.stat().st_size for p in asset_paths)
        for asset in asset_paths:
            size = asset.stat().st_size
            if size > MAX_ASSET:
                errors.append(f"{page.relative_to(ROOT)}: {asset.relative_to(ROOT)} is {size} bytes; per-asset budget is {MAX_ASSET}")
        if asset_total > MAX_PAGE_ASSETS:
            errors.append(f"{page.relative_to(ROOT)}: first-party resources total {asset_total} bytes; page budget is {MAX_PAGE_ASSETS}")
        totals.append({"page": page.relative_to(ROOT).as_posix(), "html_bytes": html_size,
                       "first_party_asset_bytes": asset_total, "asset_count": len(asset_paths)})
        pages.append(url)

    report = {
        "pages_checked": len(pages),
        "html_budget_bytes": MAX_HTML,
        "single_asset_budget_bytes": MAX_ASSET,
        "first_party_assets_per_page_budget_bytes": MAX_PAGE_ASSETS,
        "largest_html_pages": sorted(totals, key=lambda x: x["html_bytes"], reverse=True)[:5],
        "largest_asset_pages": sorted(totals, key=lambda x: x["first_party_asset_bytes"], reverse=True)[:5],
        "errors": errors,
    }
    print(json.dumps(report, indent=2))
    return 1 if errors or not pages else 0


if __name__ == "__main__":
    raise SystemExit(main())
