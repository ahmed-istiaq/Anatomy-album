#!/usr/bin/env bash
# Fetches the Detailed model data (Human Atlas, MIT code + BodyParts3D CC BY 4.0) into ./human-atlas/.
# The site draws it itself (js/atlas3d.js), so only the model files are needed: no Node, no npm, no build.
# Needs internet + git. The GitHub Pages workflow runs this automatically.
#
#   Local test:   ./scripts/build-human-atlas.sh && python3 serve.py
set -euo pipefail

REPO_URL="https://github.com/ashemag/human-atlas"
COMMIT="${HUMAN_ATLAS_COMMIT:-1c38bf35c254a891200d3cedecfd57abebe83d8d}"   # pinned so builds are repeatable
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

git clone --quiet "$REPO_URL" "$WORK/src"
git -C "$WORK/src" checkout --quiet "$COMMIT"

rm -rf "$ROOT/human-atlas"
mkdir -p "$ROOT/human-atlas"
cp -r "$WORK/src/public/models" "$ROOT/human-atlas/models"
cp "$WORK/src/public/ATTRIBUTION.md" "$ROOT/human-atlas/ATTRIBUTION.md"
cp "$WORK/src/LICENSE" "$ROOT/human-atlas/LICENSE"                       # keep the MIT license next to the data
echo "Done: $(du -sh "$ROOT/human-atlas" | cut -f1) in $ROOT/human-atlas"
