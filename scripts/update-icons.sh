#!/usr/bin/env bash
set -euo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
exec "${ICON_PYTHON:-python3}" "$ROOT/scripts/atlas-icon-assets.py" "${1:-}"
