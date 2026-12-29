#!/bin/sh
set -eu

ROOT=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$ROOT"

echo 'PulseGrid regression suite (local only; no network, deployment, or CI)'
TZ=America/New_York node --test \
  tests/calculators.test.cjs \
  tests/worker.test.cjs \
  tests/discovery-core.test.cjs \
  tests/listings-core.test.cjs \
  tests/listings-ui.test.cjs \
  tests/telemetry.test.cjs \
  tests/pdf-tools.test.cjs \
  tests/image-target-core.test.cjs \
  tests/salary-core.test.cjs \
  tests/gold-jewellery-core.test.cjs \
  tests/standalone-calculators.test.cjs \
  tests/new-calculators.test.cjs \
  tests/trend-visibility.test.cjs \
  tests/service-worker.test.cjs \
  tests/release-preflight.test.cjs \
  tests/admin-dashboard.test.cjs

python -m unittest discover -s tests -p 'test_*.py'

echo 'Regression suites completed. This does not validate live Cloudflare, D1, Cron, providers, or browser behavior.'
