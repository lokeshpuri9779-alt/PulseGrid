#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"

echo 'PulseGrid regression suite (all checked-in Node.js and Python tests; no deployment)'
TZ=America/New_York node --test tests/*.test.cjs tests/*.test.mjs

python3 -m unittest discover -s tests -p 'test_*.py'

echo 'Regression suites completed. This does not validate live Cloudflare, D1, Cron, providers, or comprehensive browser/device behavior.'
