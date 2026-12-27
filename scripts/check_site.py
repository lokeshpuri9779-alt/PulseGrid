#!/usr/bin/env python3
"""Dependency-free static, link, metadata, and basic accessibility checks."""
from pathlib import Path
from html.parser import HTMLParser
from collections import Counter
import gzip, json, re, sys

ROOT = Path(__file__).resolve().parents[1]
errors = []
required = ["index.html", "tools.html", "admin.html", "assets/styles.css", "assets/app.js",
            "assets/admin.js", "assets/tool-runtime.js", "data/tools.json", "manifest.webmanifest",
            "sitemap.xml", "robots.txt", "_headers"]
for rel in required:
    if not (ROOT / rel).exists():
        errors.append(f"missing required frontend source: {rel}")
html_files = list(ROOT.rglob("*.html"))

class PageAudit(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids = Counter()
        self.labels_for = set()
        self.controls = []
        self.buttons = []
        self.label_depth = 0
        self.button_stack = []
        self.anchor_stack = []
        self.issues = []
        self.heading_levels = []
        self.jsonld_buffer = None
        self.jsonld = []
        self.skip_links = 0
        self.main_targets = 0
    def handle_starttag(self, tag, attrs):
        counts = Counter(k for k, _ in attrs)
        self.issues.extend(f"duplicate attribute {tag}[{k}]" for k,n in counts.items() if n > 1)
        a = dict(attrs)
        if 'style' in a: self.issues.append('inline style attribute violates strict style-src CSP')
        if "id" in a: self.ids[a["id"]] += 1
        if tag in ("h1", "h2", "h3", "h4", "h5", "h6"): self.heading_levels.append(int(tag[1]))
        if tag == "main" and a.get("id") == "main-content": self.main_targets += 1
        if tag == "a" and "skip-link" in a.get("class", "").split() and a.get("href") == "#main-content": self.skip_links += 1
        if tag == "label":
            self.label_depth += 1
            if a.get("for"): self.labels_for.add(a["for"])
        if tag in ("input", "select", "textarea") and a.get("type") not in ("hidden","submit","button","reset","image"):
            self.controls.append((a, self.label_depth > 0))
        if tag == "button": self.button_stack.append([a, ""])
        if tag == "a": self.anchor_stack.append([a, ""])
        if tag == "img" and "alt" not in a: self.issues.append("img missing alt attribute")
        if tag == "img" and not ("width" in a and "height" in a): self.issues.append("img missing explicit width/height")
        if tag == "script":
            script_type = a.get("type", "").strip().lower()
            if not a.get("src") and script_type != "application/ld+json":
                self.issues.append("executable inline script violates strict script-src CSP")
            if script_type == "application/ld+json": self.jsonld_buffer = []
        if tag == "img" and self.anchor_stack: self.anchor_stack[-1][1] += a.get("alt", "")
        if tag == "script" and a.get("src", "").startswith(("https://", "http://")):
            if not a.get("integrity") or a.get("crossorigin", "").lower() != "anonymous":
                self.issues.append("external script missing SRI or crossorigin=anonymous")
            if "pdf-lib" in a.get("src", ""):
                self.issues.append("pdf-lib must be loaded on user action through the audited lazy loader")
        if tag == "a" and a.get("target") == "_blank":
            rel = set(a.get("rel", "").lower().split())
            if not {"noopener", "noreferrer"}.issubset(rel):
                self.issues.append("target=_blank missing rel=noopener noreferrer")
    def handle_data(self, data):
        for button in self.button_stack: button[1] += data
        for anchor in self.anchor_stack: anchor[1] += data
        if self.jsonld_buffer is not None: self.jsonld_buffer.append(data)
    def handle_endtag(self, tag):
        if tag == "script" and self.jsonld_buffer is not None:
            try: self.jsonld.append(json.loads("".join(self.jsonld_buffer)))
            except Exception: self.issues.append("invalid JSON-LD structured data")
            self.jsonld_buffer = None
        if tag == "a" and self.anchor_stack:
            attrs, text = self.anchor_stack.pop()
            if not (text.strip() or attrs.get("aria-label") or attrs.get("aria-labelledby") or attrs.get("title")):
                self.issues.append("link has no accessible name")
        if tag == "button" and self.button_stack:
            attrs, text = self.button_stack.pop()
            if not (text.strip() or attrs.get("aria-label") or attrs.get("aria-labelledby") or attrs.get("title")):
                self.issues.append("button has no accessible name")
        if tag == "label" and self.label_depth: self.label_depth -= 1

for page in html_files:
    rel = page.relative_to(ROOT)
    source = page.read_text(encoding="utf-8")
    audit = PageAudit(); audit.feed(source); audit.close()
    errors.extend(f"{rel}: {issue}" for issue in audit.issues)
    if audit.skip_links != 1: errors.append(f"{rel}: expected exactly one skip link to #main-content, found {audit.skip_links}")
    if audit.main_targets != 1: errors.append(f"{rel}: expected exactly one main#main-content target, found {audit.main_targets}")
    for structured in audit.jsonld:
        if not isinstance(structured, dict) or structured.get("@context") != "https://schema.org" or structured.get("@type") not in {"WebSite", "WebApplication"}:
            errors.append(f"{rel}: JSON-LD must use schema.org WebSite/WebApplication types")
    if audit.heading_levels.count(1) != 1:
        errors.append(f"{rel}: expected exactly one h1, found {audit.heading_levels.count(1)}")
    for previous, current in zip(audit.heading_levels, audit.heading_levels[1:]):
        if current > previous + 1:
            errors.append(f"{rel}: heading level skips from h{previous} to h{current}")
    for ident, count in audit.ids.items():
        if count > 1: errors.append(f"{rel}: duplicate id {ident!r}")
    for attrs, nested in audit.controls:
        if not (nested or attrs.get("aria-label") or attrs.get("aria-labelledby") or attrs.get("id") in audit.labels_for):
            errors.append(f"{rel}: form control lacks accessible label ({attrs.get('id', attrs.get('type', 'control'))})")
    if not re.search(r"<title\b[^>]*>\s*[^<]+", source, re.I): errors.append(f"{rel}: missing title")
    if "viewport" not in source.lower(): errors.append(f"{rel}: missing viewport")
    if not re.search(r'<meta\b(?=[^>]*\bname=["\']description["\'])(?=[^>]*\bcontent=["\']\s*[^"\']+)[^>]*>', source, re.I):
        errors.append(f"{rel}: missing meta description")
    for attr in ("href", "src"):
        for target in re.findall(rf'{attr}=["\'](/[^"\'#?]+)', source):
            if target == "/" and attr == "href": continue
            if not (ROOT / target.lstrip("/")).exists(): errors.append(f"{rel}: broken local {attr} {target}")

if (ROOT / "data/trends.json").exists():
    try:
        trends = json.loads((ROOT / "data/trends.json").read_text(encoding="utf-8"))
        if not isinstance(trends.get("items"), list): errors.append("trends.json items is not a list")
    except Exception as exc: errors.append(f"trends.json invalid: {exc}")

if (ROOT / "_headers").exists():
    headers = (ROOT / "_headers").read_text(encoding="utf-8")
    if "script-src" not in headers or "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js" not in headers:
        errors.append("CSP script-src does not allow the audited pdf-lib CDN host")
    if "/admin.html" not in headers or "cache-control: no-store" not in headers.lower():
        errors.append("admin dashboard must use a no-store response policy")
    if not re.search(r"style-src\s+'self'(?:\s*;)", headers) or "unsafe-inline" in headers.lower():
        errors.append("CSP style-src must be self-only without unsafe-inline")
pdf_core_path = ROOT / "assets/pdf-tool-core.js"
if not pdf_core_path.exists():
    errors.append("missing PDF lazy-loader: assets/pdf-tool-core.js")
else:
    pdf_core = pdf_core_path.read_text(encoding="utf-8")
    if "https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js" not in pdf_core or "sha256-D5pcrQeUHwgmWGyU4InYm5GMRuXBfPLVo8b2ZuO8aU8=" not in pdf_core or "crossOrigin" not in pdf_core:
        errors.append("PDF lazy-loader CDN URL/version/SRI/CORS does not match the audited asset")

tool_count = len(list((ROOT / "tools").glob("*.html"))) if (ROOT / "tools").exists() else 0
if tool_count < 70: errors.append(f"expected at least 70 tools, found {tool_count}")

# Verify the searchable tool index maps one-to-one to actual tool pages.
if (ROOT / "data/tools.json").exists():
    try:
        tool_data = json.loads((ROOT / "data/tools.json").read_text(encoding="utf-8"))
        records = tool_data.get("items", [])
        slugs = [item.get("slug") for item in records if isinstance(item, dict)]
        if len(records) != tool_count: errors.append(f"tool index has {len(records)} records but {tool_count} tool pages exist")
        if len(slugs) != len(set(slugs)): errors.append("tool index contains duplicate slugs")
        for item in records:
            if not isinstance(item, dict):
                errors.append("tool index contains a non-object record")
                continue
            slug = item.get("slug", "")
            if not re.fullmatch(r"[a-z0-9-]+", str(slug)):
                errors.append(f"invalid tool slug: {slug!r}")
                continue
            if item.get("url") != f"/tools/{slug}.html": errors.append(f"tool index URL mismatch for {slug}")
            if not (ROOT / "tools" / f"{slug}.html").exists(): errors.append(f"tool index page missing for {slug}")
    except Exception as exc:
        errors.append(f"tools.json invalid: {exc}")

# Canonical URLs and sitemap locations must match exactly and be unique.
canonical_urls = []
for page in html_files:
    source = page.read_text(encoding="utf-8")
    match = re.search(r'<link\b(?=[^>]*\brel=["\']canonical["\'])[^>]*\bhref=["\']([^"\']+)', source, re.I)
    if match: canonical_urls.append(match.group(1))
if (ROOT / "sitemap.xml").exists():
    sitemap_urls = re.findall(r"<loc>\s*(.*?)\s*</loc>", (ROOT / "sitemap.xml").read_text(encoding="utf-8"), re.I)
    if len(sitemap_urls) != len(set(sitemap_urls)): errors.append("sitemap contains duplicate locations")
    if set(canonical_urls) != set(sitemap_urls): errors.append("canonical URL set does not match sitemap locations")

# Every service-worker precache path must exist in the candidate.
if (ROOT / "sw.js").exists():
    sw = (ROOT / "sw.js").read_text(encoding="utf-8")
    core = re.search(r"const\s+CORE\s*=\s*\[(.*?)\]", sw, re.S)
    if core:
        for target in re.findall(r"""["']([^"']+)["']""", core.group(1)):
            if target != "/" and not (ROOT / target.lstrip("/")).exists():
                errors.append(f"service-worker precache file missing: {target}")


# Privacy policy must disclose third-party processors and local-only analytics.
privacy_path = ROOT / "privacy.html"
if privacy_path.exists():
    privacy = privacy_path.read_text(encoding="utf-8").lower()
    for phrase in ["api.qrserver.com", "do not enter passwords", "cdnjs.cloudflare.com",
                   "selected pdf or image files are processed in your browser", "off by default", "30 days"]:
        if phrase not in privacy: errors.append(f"privacy.html missing disclosure: {phrase}")

# Lightweight performance budgets for static pages and first-party assets.
if html_files:
    largest_page = max(page.stat().st_size for page in html_files)
    if largest_page > 40_000: errors.append(f"HTML page exceeds 40 KB budget: {largest_page} bytes")
asset_files = [p for p in (ROOT / "assets").rglob("*") if p.is_file()] if (ROOT / "assets").exists() else []
scripts = [p for p in asset_files if p.suffix.lower() in {".js", ".mjs"}]
styles = [p for p in asset_files if p.suffix.lower() == ".css"]
for script in scripts:
    source = script.read_text(encoding="utf-8")
    if re.search(r"\.style(?:\.[A-Za-z0-9_]+|\[[^\]]+\])\s*=", source):
        errors.append(f"JavaScript inline style write violates strict style-src CSP: {script.relative_to(ROOT)}")
if scripts and max(p.stat().st_size for p in scripts) > 50_000:
    errors.append("JavaScript/MJS asset exceeds 50 KB budget")
if styles and max(p.stat().st_size for p in styles) > 50_000:
    errors.append("CSS asset exceeds 50 KB budget")
if html_files and asset_files:
    total_gzip = sum(len(gzip.compress(p.read_bytes(), compresslevel=9)) for p in html_files + asset_files)
    if total_gzip > 200_000: errors.append(f"HTML and asset gzip budget exceeded: {total_gzip} bytes")

if errors:
    print("\n".join("ERROR: " + item for item in errors))
    sys.exit(1)
print(f"OK: {len(html_files)} HTML files, {tool_count} tools, tool index, sitemap, service-worker precache, external script SRI, lazy PDF loader SRI and no eager PDF download, strict style CSP, CSP CDN allowlist, heading hierarchy, link names, local links, metadata, duplicate attributes/IDs, and basic accessibility checks passed")
