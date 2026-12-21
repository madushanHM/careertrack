#!/usr/bin/env bash
set -eu
PORT=3100 DEMO_DB=:memory: node server.js --demo &
pid=$!
trap 'kill "$pid" || true' EXIT
curl -fsS --retry 8 --retry-connrefused --retry-delay 1 http://127.0.0.1:3100/api/config >/dev/null
kill -0 "$pid"
node browser.js
