#!/usr/bin/env bash
# Regenerate Supabase database types into packages/types/src/database.ts.
#
# Requires a running local Supabase stack:
#   npx supabase start
# or a linked project (swap --local for --project-id <id>).
#
# Per ADR-004, generated types are preferred over hand-written interfaces.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
npx --yes supabase gen types typescript --local >"$ROOT/packages/types/src/database.ts"
echo "Wrote packages/types/src/database.ts"
