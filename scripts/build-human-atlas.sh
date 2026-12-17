#!/usr/bin/env bash
# Builds the "Detailed model" (Human Atlas, MIT) and puts the static files in ./human-atlas/.
# Needs Node 22.13+ and internet. The GitHub Pages workflow runs this automatically.
#
#   Local test:   BASE=/human-atlas/ ./scripts/build-human-atlas.sh && python3 serve.py
#   GitHub Pages: BASE=/<repo-name>/human-atlas/ ./scripts/build-human-atlas.sh   (the workflow does this)
set -euo pipefail

REPO_URL="https://github.com/ashemag/human-atlas"
COMMIT="${HUMAN_ATLAS_COMMIT:-1c38bf35c254a891200d3cedecfd57abebe83d8d}"   # pinned so builds are repeatable
BASE="${BASE:-/human-atlas/}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

git clone --quiet "$REPO_URL" "$WORK/src"
git -C "$WORK/src" checkout --quiet "$COMMIT"
node "$ROOT/scripts/patch-human-atlas.mjs" "$WORK/src"
( cd "$WORK/src" && npm ci --no-audit --no-fund && npx vite build --base="$BASE" )

rm -rf "$ROOT/human-atlas"
cp -r "$WORK/src/dist" "$ROOT/human-atlas"
cp "$WORK/src/LICENSE" "$ROOT/human-atlas/LICENSE"      # keep the MIT license next to the app
echo "Done: $(du -sh "$ROOT/human-atlas" | cut -f1) in $ROOT/human-atlas (base $BASE)"
