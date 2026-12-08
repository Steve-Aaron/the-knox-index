#!/usr/bin/env bash
# scripts/recount-publish.sh
# --------------------------
# Rebuilds the Recount data from public/recount/data and publishes it to
# gs://knoxdigi-recount/v1/, overwriting the JSON in place.
#
#   Photos and videos are named by their content, so a file that already exists
#   is never re-uploaded and can be cached for a year.
#   Each MP's JSON, lookup.json and manifest.json are cached for 5 minutes,
#   so a refresh reaches everyone within 5 minutes.
#
#   bash scripts/recount-publish.sh
set -euo pipefail
cd "$(dirname "$0")/.."

BUCKET=gs://knoxdigi-recount/v1
SHORT="public, max-age=300"
LONG="public, max-age=31536000, immutable"

node scripts/recount-split.mjs v1
gcloud storage cp --no-clobber --cache-control="$LONG" "recount-build/v1/media/*" "$BUCKET/media/"
gcloud storage cp -z json --cache-control="$SHORT" "recount-build/v1/people/*.json" "$BUCKET/people/"
gcloud storage cp -z json --cache-control="$SHORT" recount-build/v1/lookup.json recount-build/v1/manifest.json "$BUCKET/"
echo "Published to $BUCKET"
