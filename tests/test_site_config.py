import tempfile
import unittest
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.configure_site import configure_site, validate_origin, validate_worker_url

class SiteConfigurationTests(unittest.TestCase):
    def make_root(self):
        tmp = tempfile.TemporaryDirectory()
        root = Path(tmp.name)
        (root / 'index.html').write_text('<html lang="en"><head><title>PulseGrid Home</title><meta name="description" content="Home page"><link rel="canonical" href="https://example.com/"></head><body></body></html>')
        (root / '404.html').write_text('<html><head><meta name="robots" content="noindex"><title>Not found</title></head></html>')
        (root / 'sitemap.xml').write_text('<urlset><url><loc>https://example.com/</loc></url></urlset>')
        (root / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
        (root / 'assets').mkdir()
        (root / 'assets' / 'runtime-config.js').write_text("window.PULSEGRID_TREND_API = window.PULSEGRID_TREND_API || '';\n")
        (root / 'docs').mkdir()
        (root / 'docs' / 'notes.md').write_text('Do not rewrite https://example.com in audit notes')
        return tmp, root

    def test_replaces_public_origin_adds_social_tags_and_worker_url(self):
        tmp, root = self.make_root()
        with tmp:
            changed = configure_site(root, 'https://pulsegrid-preview.com', worker_url='https://trends.pulsegrid-preview.com/api/trends')
            page = (root / 'index.html').read_text()
            self.assertIn('https://pulsegrid-preview.com/', page)
            self.assertIn('property="og:type"', page)
            self.assertIn('property="og:title"', page)
            self.assertIn('property="og:description"', page)
            self.assertIn('property="og:url"', page)
            self.assertIn('name="twitter:card"', page)
            self.assertIn('https://trends.pulsegrid-preview.com/api/trends', (root / 'assets' / 'runtime-config.js').read_text())
            self.assertIn('Disallow: /', (root / 'robots.txt').read_text())
            noindex_page = (root / '404.html').read_text()
            self.assertNotIn('og:type', noindex_page)
            self.assertNotIn('twitter:card', noindex_page)
            self.assertIn('https://example.com', (root / 'docs' / 'notes.md').read_text())
            self.assertIn('index.html', changed)
            second = configure_site(root, 'https://pulsegrid-preview.com', worker_url='https://trends.pulsegrid-preview.com/api/trends')
            self.assertEqual(second, [])

    def test_indexing_requires_confirmation(self):
        tmp, root = self.make_root()
        with tmp:
            with self.assertRaises(ValueError):
                configure_site(root, 'https://pulsegrid-preview.com', enable_indexing=True)
            configure_site(root, 'https://pulsegrid-preview.com', enable_indexing=True, confirm_public_indexing=True)
            robots = (root / 'robots.txt').read_text()
            self.assertIn('Allow: /', robots)
            self.assertIn('Sitemap: https://pulsegrid-preview.com/sitemap.xml', robots)
            self.assertNotIn('Disallow: /', robots)

    def test_indexing_changes_only_wildcard_robots_group(self):
        tmp, root = self.make_root()
        with tmp:
            (root / 'robots.txt').write_text(
                'User-agent: ExampleBot\nDisallow: /\n'
                'User-agent: *\nDisallow: /\n'
            )
            configure_site(root, 'https://pulsegrid-preview.com',
                           enable_indexing=True, confirm_public_indexing=True)
            robots = (root / 'robots.txt').read_text()
            self.assertIn('User-agent: ExampleBot\nDisallow: /\n', robots)
            self.assertIn('User-agent: *\nAllow: /\n', robots)
            self.assertEqual(robots.count('User-agent: *'), 1)
            self.assertNotIn('User-agent: *\nDisallow: /\n', robots)
            self.assertIn('Sitemap: https://pulsegrid-preview.com/sitemap.xml', robots)

    def test_indexing_refuses_wildcard_path_specific_disallow(self):
        tmp, root = self.make_root()
        with tmp:
            (root / 'robots.txt').write_text('User-agent: *\nDisallow: /private\n')
            original_index = (root / 'index.html').read_text()
            with self.assertRaisesRegex(ValueError, 'path-specific Disallow'):
                configure_site(root, 'https://pulsegrid-preview.com',
                               enable_indexing=True, confirm_public_indexing=True)
            self.assertEqual((root / 'index.html').read_text(), original_index)

    def test_rejects_non_https_and_reserved_origins(self):
        for origin in ['http://pulsegrid-preview.com', 'https://example.com', 'https://host.test/path', 'https://127.0.0.1', 'https://192.168.1.20', 'https://169.254.1.1', 'https://172.16.1.1', 'https://100.64.0.1', 'https://224.0.0.1', 'https://[::1]']:
            with self.subTest(origin=origin), self.assertRaises(ValueError):
                validate_origin(origin)
        for url in ['http://worker.example/api/trends', 'https://worker.example/', 'https://worker.example/api/trends?token=x', 'https://worker.test/api/trends', 'https://worker-preview.com:99999/api/trends', 'https://10.0.0.8/api/trends', 'https://169.254.1.1/api/trends']:
            with self.subTest(worker_url=url), self.assertRaises(ValueError):
                validate_worker_url(url)

if __name__ == '__main__':
    unittest.main()
