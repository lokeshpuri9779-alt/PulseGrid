# Release preflight gate

Run from the repository root with a current Node.js runtime:

```sh
node scripts/release-preflight.cjs
```

The command is dependency-free and exits non-zero while any release blocker remains. It deliberately requires a real `wrangler.toml`; the example template is not a deployable configuration. It also blocks release while canonical URLs still point at `example.com`, the trend Worker URL is blank, or the safe pre-launch `robots.txt` disallow rule remains.

Do not bypass these checks by guessing the production domain, inventing Cloudflare identifiers, enabling indexing early, or deploying an unreviewed Worker. After the real domain and Cloudflare account/database are deliberately configured, rerun this gate and the full static-site, calculator, and Worker test suites. A passing gate is necessary, not sufficient: browser, accessibility, performance, security-header, and live-provider validation remain separate release requirements.
