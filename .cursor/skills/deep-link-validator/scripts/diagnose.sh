#!/usr/bin/env bash
# Run diagnostics: prefers published CLI, optional hosted API.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
SKILL_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"

usage() {
  echo "Usage: diagnose.sh [--from-project] [<domain>] [--cwd DIR] [--ios TEAMID.bundle] [--package com.app] [--sha256 FP]... [--path URL-or-path]... [--json]" >&2
  echo "Uses: npx deeplink-doctor-cli diagnose (or DEEPLINK_DOCTOR_API_URL for hosted API)" >&2
  exit 2
}

[[ $# -ge 1 ]] || usage

if [[ -n "${DEEPLINK_DOCTOR_API_URL:-}" ]]; then
  exec node "$SCRIPT_DIR/diagnose-api.mjs" "$@"
fi

has_json=false
for a in "$@"; do [[ "$a" == "--json" ]] && has_json=true; done
args=("diagnose" "$@")
$has_json || args+=("--json")

# Monorepo development (Deep Link Doctor repo): use locally built package CLI if present.
for candidate in \
  "$(cd "$SKILL_ROOT/../../.." 2>/dev/null && pwd)/packages/deep-link-doctor/dist/src/cli.js" \
  "${DEEPLINK_DOCTOR_ROOT:-}/packages/deep-link-doctor/dist/src/cli.js"; do
  if [[ -n "$candidate" && -f "$candidate" ]]; then
    exec node "$candidate" "${args[@]}"
  fi
done

if command -v deeplink-doctor-cli >/dev/null 2>&1; then
  exec deeplink-doctor-cli "${args[@]}"
fi

exec npx --yes deeplink-doctor-cli "${args[@]}"