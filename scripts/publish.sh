#!/usr/bin/env bash
# Publishes files to the `data` branch, which the app downloads from
# (raw.githubusercontent.com/<repo>/data/<file>). The branch keeps a single
# commit so the repository does not grow by a camera file every day.
#   scripts/publish.sh <dir with new files> "<message>"
set -euo pipefail
src=$(realpath "$1"); msg=$2
work=$(mktemp -d)
git clone --quiet --depth 1 --branch data "https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git" "$work" 2>/dev/null \
  || { git init --quiet "$work"; git -C "$work" remote add origin "https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git"; }
cp -r "$src"/. "$work"/
cd "$work"
git checkout --quiet --orphan next
git add -A
git -c user.name="detour-data bot" -c user.email="41898282+github-actions[bot]@users.noreply.github.com" commit --quiet -m "$msg"
git push --quiet --force origin next:data
echo "published: $(ls "$src" | tr '\n' ' ')"
