import tempfile
import unittest
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from scripts.configure_site import configure_site, validate_origin

class SiteConfigurationTests(unittest.TestCase):
    def make_root(self):
        tmp = tempfile.TemporaryDirectory()
        root = Path(tmp.name)
        (root / 'index.html').write_text('<html lang="en"><head><title>PulseGrid Home</title><meta name="description" content="Home page"><link rel="canonical" href="https://example.com/"></head><body></body></html>')
        (root / 'sitemap.xml').write_text('<urlset><url><loc>https://example.com/</loc></url></urlset>')
        (root / 'robots.txt').write_text('User-agent: *\nDisallow: /\n')
        (root / 'docs').mkdir()
        (root / 'docs' / 'notes.md').write_text('Do not rewrite https://example.com in audit notes')
        return tmp, root

    def test_replaces_public_origin_and_adds_missing_social_tags(self):
        tmp, root = self.make_root()
        with tmp:
            changed = configure_site(root, 'https://pulsegrid-preview.com')
            page = (root / 'index.html').read_text()
            self.assertIn('https://pulsegrid-preview.com/', page)
            self.assertIn('property="og:title"', page)
            self.assertIn('property="og:description"', page)
            self.assertIn('property="og:url"', page)
            self.assertIn('Disallow: /', (root / 'robots.txt').read_text())
            self.assertIn('https://example.com', (root / 'docs' / 'notes.md').read_text())
            self.assertIn('index.html', changed)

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

    def test_rejects_non_https_and_reserved_origins(self):
        for origin in ['http://pulsegrid-preview.com', 'https://example.com', 'https://host.test/path']:
            with self.subTest(origin=origin), self.assertRaises(ValueError):
                validate_origin(origin)

if __name__ == '__main__':
    unittest.main()
