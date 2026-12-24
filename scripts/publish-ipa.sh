#!/usr/bin/env bash
set -euo pipefail
file=$1
for _ in 1 2 3 4 5; do
  if gh release view "$GITHUB_REF_NAME" --repo "$GITHUB_REPOSITORY" >/dev/null 2>&1; then
    if gh release upload "$GITHUB_REF_NAME" "$file" --clobber --repo "$GITHUB_REPOSITORY"; then exit 0; fi
  elif gh release create "$GITHUB_REF_NAME" "$file" --repo "$GITHUB_REPOSITORY" --title "OpenBot $GITHUB_REF_NAME" \
    --notes "Not signed. Sign it with your own certificate. Widgets, share sheet, Watch app and CarPlay are not part of this build."; then
    exit 0
  fi
  sleep 60
done
exit 1
