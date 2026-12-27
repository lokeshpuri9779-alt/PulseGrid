#!/usr/bin/env python3
"""Replace the recovery placeholder origin after the owner supplies the real HTTPS domain."""
from __future__ import annotations
import argparse
import html
import ipaddress
import re
from pathlib import Path
from urllib.parse import urlsplit

TEXT_SUFFIXES = {'.html', '.xml', '.json', '.webmanifest', '.txt', '.js', '.mjs', '.css'}
SKIP_DIRS = {'.git', 'node_modules', '.wrangler', '__pycache__', 'docs', 'tests'}

def validate_origin(value: str) -> str:
    parsed = urlsplit(value)
    host = (parsed.hostname or '').lower().rstrip('.')
    if (parsed.scheme != 'https' or not host or parsed.username or parsed.password or
            parsed.query or parsed.fragment or parsed.path not in ('', '/') or
            parsed.port not in (None, 443)):
        raise ValueError('Origin must be HTTPS scheme + hostname only, without path, credentials, query, or fragment.')
    if '.' not in host:
        raise ValueError('Origin must use a public hostname or globally routable IP address.')
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        address = None
    if address is not None and (not address.is_global or address.is_multicast or address.is_reserved or address.is_unspecified):
        raise ValueError('Private, loopback, link-local and reserved IP addresses cannot be production origins.')
    if host in {'example.com', 'example.net', 'example.org'} or host.endswith(('.example', '.invalid', '.test', '.localhost', '.local')):
        raise ValueError('Reserved/example hostnames cannot be used as a production origin.')
    return f'https://{host}'

def validate_worker_url(value: str) -> str:
    parsed = urlsplit(value)
    host = (parsed.hostname or '').lower().rstrip('.')
    try:
        port = parsed.port
    except ValueError as error:
        raise ValueError('Worker URL has an invalid port.') from error
    try:
        address = ipaddress.ip_address(host)
    except ValueError:
        address = None
    if (parsed.scheme != 'https' or not host or '.' not in host or (address is not None and not address.is_global) or host.endswith(('.example', '.invalid', '.test', '.localhost', '.local')) or
            parsed.username or parsed.password or parsed.query or parsed.fragment or parsed.path.rstrip('/') != '/api/trends' or port not in (None, 443)):
        raise ValueError('Worker URL must be a public HTTPS endpoint ending exactly in /api/trends.')
    return f'https://{host}/api/trends'

def _meta_tag(text: str, attribute: str, value: str) -> str | None:
    for tag in re.findall(r'<meta\b[^>]*>', text, flags=re.I):
        if re.search(rf'\b{attribute}\s*=\s*([\"\']){re.escape(value)}\1', tag, flags=re.I):
            return tag
    return None

def _content(tag: str | None) -> str | None:
    if not tag:
        return None
    match = re.search(r'\bcontent\s*=\s*([\"\'])(.*?)\1', tag, flags=re.I | re.S)
    return html.unescape(match.group(2)) if match else None

def _add_social_metadata(text: str) -> str:
    if re.search(r'<meta\b[^>]*name\s*=\s*[\"\']robots[\"\'][^>]*content\s*=\s*[\"\'][^\"\']*noindex', text, flags=re.I):
        return text
    title_match = re.search(r'<title\b[^>]*>(.*?)</title>', text, flags=re.I | re.S)
    title = html.unescape(re.sub(r'<[^>]+>', '', title_match.group(1))).strip() if title_match else ''
    description = _content(_meta_tag(text, 'name', 'description')) or ''
    additions = []
    if not _meta_tag(text, 'property', 'og:type'):
        additions.append('<meta property="og:type" content="website">')
    if title and not _meta_tag(text, 'property', 'og:title'):
        additions.append(f'<meta property="og:title" content="{html.escape(title, quote=True)}">')
    if description and not _meta_tag(text, 'property', 'og:description'):
        additions.append(f'<meta property="og:description" content="{html.escape(description, quote=True)}">')
    canonical = re.search(r'<link\b(?=[^>]*\brel\s*=\s*([\"\'])canonical\1)[^>]*\bhref\s*=\s*([\"\'])(.*?)\2[^>]*>', text, flags=re.I | re.S)
    if canonical and not _meta_tag(text, 'property', 'og:url'):
        additions.append(f'<meta property="og:url" content="{html.escape(html.unescape(canonical.group(3)), quote=True)}">')
    if not _meta_tag(text, 'name', 'twitter:card'):
        additions.append('<meta name="twitter:card" content="summary">')
    if additions:
        if title_match:
            text = text[:title_match.end()] + ''.join(additions) + text[title_match.end():]
        elif re.search(r'</head>', text, flags=re.I):
            text = re.sub(r'</head>', ''.join(additions) + '</head>', text, count=1, flags=re.I)
    return text


def _enable_robots_indexing(content: str, origin: str) -> str:
    """Enable indexing only in wildcard crawler groups; preserve named-agent rules."""
    lines = content.splitlines()
    groups: list[dict[str, object]] = []
    current: dict[str, object] | None = None
    for index, raw_line in enumerate(lines):
        line = raw_line.split('#', 1)[0].strip()
        if not line:
            continue
        agent = re.match(r'^User-agent:\s*(.+)
    origin = validate_origin(origin)
    runtime_config = None
    runtime_updated = None
    if worker_url:
        worker_url = validate_worker_url(worker_url)
        runtime_config = root / 'assets' / 'runtime-config.js'
        if not runtime_config.exists():
            raise ValueError('assets/runtime-config.js is missing; cannot configure the trend Worker endpoint.')
        current_runtime = runtime_config.read_text(encoding='utf-8')
        pattern = r"window\.PULSEGRID_TREND_API\s*=\s*window\.PULSEGRID_TREND_API\s*\|\|\s*(['\"])[^'\"]*\1\s*;"
        replacement = "window.PULSEGRID_TREND_API = window.PULSEGRID_TREND_API || '" + worker_url + "';"
        if not re.search(pattern, current_runtime):
            raise ValueError('Could not find the expected trend endpoint assignment in assets/runtime-config.js.')
        runtime_updated = re.sub(pattern, replacement, current_runtime, count=1)
    if enable_indexing and not confirm_public_indexing:
        raise ValueError('Enabling indexing requires the explicit --confirm-public-indexing flag.')
    changed = []
    for path in root.rglob('*'):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        relative = path.relative_to(root)
        if any(part in SKIP_DIRS for part in relative.parts) or relative.name.endswith('.example'):
            continue
        try:
            original = path.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            continue
        updated = original.replace('https://example.com', origin).replace('http://example.com', origin)
        if path.suffix.lower() == '.html':
            updated = _add_social_metadata(updated)
        if updated != original:
            path.write_text(updated, encoding='utf-8')
            changed.append(relative.as_posix())
    if runtime_config and runtime_updated is not None and runtime_updated != current_runtime:
        runtime_config.write_text(runtime_updated, encoding='utf-8')
        changed.append('assets/runtime-config.js')
    robots = root / 'robots.txt'
    if enable_indexing:
        content = robots.read_text(encoding='utf-8') if robots.exists() else ''
        updated_robots = _enable_robots_indexing(content, origin)
        if updated_robots != content:
            robots.write_text(updated_robots, encoding='utf-8')
            changed.append('robots.txt')
    return sorted(set(changed))

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--origin', required=True, help='Actual production HTTPS origin, e.g. https://your-domain.tld')
    parser.add_argument('--worker-url', help='Deployed HTTPS Worker endpoint ending in /api/trends')
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1], help=argparse.SUPPRESS)
    parser.add_argument('--enable-indexing', action='store_true', help='Change robots.txt from disallow-all to allow-all and add sitemap')
    parser.add_argument('--confirm-public-indexing', action='store_true', help='Required together with --enable-indexing')
    args = parser.parse_args()
    try:
        changed = configure_site(args.root.resolve(), args.origin, worker_url=args.worker_url, enable_indexing=args.enable_indexing, confirm_public_indexing=args.confirm_public_indexing)
    except ValueError as error:
        parser.error(str(error))
    print(f'Updated {len(changed)} files for {validate_origin(args.origin)}')
    for item in changed:
        print('- ' + item)
    if not args.enable_indexing:
        print('Search indexing remains blocked in robots.txt.')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
, line, flags=re.I)
        if agent:
            if current is None or current['rules']:
                current = {'agents': [], 'rules': []}
                groups.append(current)
            current['agents'].append(agent.group(1).strip().lower())
            continue
        directive = re.match(r'^(Disallow|Allow):\s*(.*)
    origin = validate_origin(origin)
    runtime_config = None
    runtime_updated = None
    if worker_url:
        worker_url = validate_worker_url(worker_url)
        runtime_config = root / 'assets' / 'runtime-config.js'
        if not runtime_config.exists():
            raise ValueError('assets/runtime-config.js is missing; cannot configure the trend Worker endpoint.')
        current_runtime = runtime_config.read_text(encoding='utf-8')
        pattern = r"window\.PULSEGRID_TREND_API\s*=\s*window\.PULSEGRID_TREND_API\s*\|\|\s*(['\"])[^'\"]*\1\s*;"
        replacement = "window.PULSEGRID_TREND_API = window.PULSEGRID_TREND_API || '" + worker_url + "';"
        if not re.search(pattern, current_runtime):
            raise ValueError('Could not find the expected trend endpoint assignment in assets/runtime-config.js.')
        runtime_updated = re.sub(pattern, replacement, current_runtime, count=1)
    if enable_indexing and not confirm_public_indexing:
        raise ValueError('Enabling indexing requires the explicit --confirm-public-indexing flag.')
    changed = []
    for path in root.rglob('*'):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        relative = path.relative_to(root)
        if any(part in SKIP_DIRS for part in relative.parts) or relative.name.endswith('.example'):
            continue
        try:
            original = path.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            continue
        updated = original.replace('https://example.com', origin).replace('http://example.com', origin)
        if path.suffix.lower() == '.html':
            updated = _add_social_metadata(updated)
        if updated != original:
            path.write_text(updated, encoding='utf-8')
            changed.append(relative.as_posix())
    if runtime_config and runtime_updated is not None and runtime_updated != current_runtime:
        runtime_config.write_text(runtime_updated, encoding='utf-8')
        changed.append('assets/runtime-config.js')
    robots = root / 'robots.txt'
    if enable_indexing and robots.exists():
        content = robots.read_text(encoding='utf-8')
        content = re.sub(r'(?im)^\s*Disallow:\s*/\s*$', 'Allow: /', content)
        sitemap_line = f'Sitemap: {origin}/sitemap.xml'
        if sitemap_line not in content:
            content = content.rstrip() + '\n' + sitemap_line + '\n'
        robots.write_text(content, encoding='utf-8')
        changed.append('robots.txt')
    return sorted(set(changed))

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--origin', required=True, help='Actual production HTTPS origin, e.g. https://your-domain.tld')
    parser.add_argument('--worker-url', help='Deployed HTTPS Worker endpoint ending in /api/trends')
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1], help=argparse.SUPPRESS)
    parser.add_argument('--enable-indexing', action='store_true', help='Change robots.txt from disallow-all to allow-all and add sitemap')
    parser.add_argument('--confirm-public-indexing', action='store_true', help='Required together with --enable-indexing')
    args = parser.parse_args()
    try:
        changed = configure_site(args.root.resolve(), args.origin, worker_url=args.worker_url, enable_indexing=args.enable_indexing, confirm_public_indexing=args.confirm_public_indexing)
    except ValueError as error:
        parser.error(str(error))
    print(f'Updated {len(changed)} files for {validate_origin(args.origin)}')
    for item in changed:
        print('- ' + item)
    if not args.enable_indexing:
        print('Search indexing remains blocked in robots.txt.')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
, line, flags=re.I)
        if directive and current is not None:
            current['rules'].append((index, directive.group(1).lower(), directive.group(2).strip()))

    wildcard_groups = [group for group in groups if '*' in group['agents']]
    wildcard_rules = [rule for group in wildcard_groups for rule in group['rules']]
    for index, name, value in wildcard_rules:
        if name == 'disallow':
            if value != '/':
                raise ValueError('Cannot enable indexing while the wildcard robots group contains path-specific Disallow rules.')
            prefix, separator, comment = lines[index].partition('#')
            lines[index] = re.sub(r'^(\s*)Disallow', r'\1Allow', prefix, count=1, flags=re.I) + (separator + comment if separator else '')

    wildcard_rules = [rule for group in wildcard_groups for rule in group['rules']]
    has_allow_all = any(name == 'allow' and value == '/' for _, name, value in wildcard_rules)
    if not has_allow_all:
        lines.extend(['', 'User-agent: *', 'Allow: /'])

    sitemap_line = f'Sitemap: {origin}/sitemap.xml'
    if not any(line.split('#', 1)[0].strip() == sitemap_line for line in lines):
        lines.append(sitemap_line)
    return '\n'.join(lines).rstrip() + '\n'


def configure_site(root: Path, origin: str, *, worker_url: str | None = None, enable_indexing: bool = False, confirm_public_indexing: bool = False) -> list[str]:
    origin = validate_origin(origin)
    runtime_config = None
    runtime_updated = None
    if worker_url:
        worker_url = validate_worker_url(worker_url)
        runtime_config = root / 'assets' / 'runtime-config.js'
        if not runtime_config.exists():
            raise ValueError('assets/runtime-config.js is missing; cannot configure the trend Worker endpoint.')
        current_runtime = runtime_config.read_text(encoding='utf-8')
        pattern = r"window\.PULSEGRID_TREND_API\s*=\s*window\.PULSEGRID_TREND_API\s*\|\|\s*(['\"])[^'\"]*\1\s*;"
        replacement = "window.PULSEGRID_TREND_API = window.PULSEGRID_TREND_API || '" + worker_url + "';"
        if not re.search(pattern, current_runtime):
            raise ValueError('Could not find the expected trend endpoint assignment in assets/runtime-config.js.')
        runtime_updated = re.sub(pattern, replacement, current_runtime, count=1)
    if enable_indexing and not confirm_public_indexing:
        raise ValueError('Enabling indexing requires the explicit --confirm-public-indexing flag.')
    changed = []
    for path in root.rglob('*'):
        if not path.is_file() or path.suffix.lower() not in TEXT_SUFFIXES:
            continue
        relative = path.relative_to(root)
        if any(part in SKIP_DIRS for part in relative.parts) or relative.name.endswith('.example'):
            continue
        try:
            original = path.read_text(encoding='utf-8')
        except UnicodeDecodeError:
            continue
        updated = original.replace('https://example.com', origin).replace('http://example.com', origin)
        if path.suffix.lower() == '.html':
            updated = _add_social_metadata(updated)
        if updated != original:
            path.write_text(updated, encoding='utf-8')
            changed.append(relative.as_posix())
    if runtime_config and runtime_updated is not None and runtime_updated != current_runtime:
        runtime_config.write_text(runtime_updated, encoding='utf-8')
        changed.append('assets/runtime-config.js')
    robots = root / 'robots.txt'
    if enable_indexing and robots.exists():
        content = robots.read_text(encoding='utf-8')
        content = re.sub(r'(?im)^\s*Disallow:\s*/\s*$', 'Allow: /', content)
        sitemap_line = f'Sitemap: {origin}/sitemap.xml'
        if sitemap_line not in content:
            content = content.rstrip() + '\n' + sitemap_line + '\n'
        robots.write_text(content, encoding='utf-8')
        changed.append('robots.txt')
    return sorted(set(changed))

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--origin', required=True, help='Actual production HTTPS origin, e.g. https://your-domain.tld')
    parser.add_argument('--worker-url', help='Deployed HTTPS Worker endpoint ending in /api/trends')
    parser.add_argument('--root', type=Path, default=Path(__file__).resolve().parents[1], help=argparse.SUPPRESS)
    parser.add_argument('--enable-indexing', action='store_true', help='Change robots.txt from disallow-all to allow-all and add sitemap')
    parser.add_argument('--confirm-public-indexing', action='store_true', help='Required together with --enable-indexing')
    args = parser.parse_args()
    try:
        changed = configure_site(args.root.resolve(), args.origin, worker_url=args.worker_url, enable_indexing=args.enable_indexing, confirm_public_indexing=args.confirm_public_indexing)
    except ValueError as error:
        parser.error(str(error))
    print(f'Updated {len(changed)} files for {validate_origin(args.origin)}')
    for item in changed:
        print('- ' + item)
    if not args.enable_indexing:
        print('Search indexing remains blocked in robots.txt.')
    return 0

if __name__ == '__main__':
    raise SystemExit(main())
