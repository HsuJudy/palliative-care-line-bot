#!/usr/bin/env bash
# Recreate the usual LINE dev loop: ngrok + APP_URL + copy-paste URLs for Console.
# Run from project root: ./recreate-line-dev-setup.sh

set -e
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
exec bash "$ROOT/line_testing/scripts/recreate-line-dev-setup.sh"
