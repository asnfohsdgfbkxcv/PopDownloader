#!/usr/bin/env bash
# Create an independent candidate from main. Never auto-resolve conflicts.
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"

test "$(git symbolic-ref --short HEAD)" = main
test -z "$(git status --porcelain)"
base="$(git rev-parse HEAD)"
upstream_url="https://github.com/SaKongA/PopDownloader.git"
if git remote get-url upstream >/dev/null 2>&1; then
  git remote set-url upstream "$upstream_url"
else
  git remote add upstream "$upstream_url"
fi

git fetch --no-tags upstream refs/heads/main:refs/remotes/upstream/main
upstream_sha="$(git rev-parse refs/remotes/upstream/main)"
if git merge-base --is-ancestor "$upstream_sha" "$base"; then
  echo "Upstream main is already merged."
  exit 0
fi

candidate="sync/upstream-${base:0:12}-${upstream_sha:0:12}"
git switch -c "$candidate"
if ! git merge --no-ff --no-edit -m "Merge upstream/main into $candidate" "$upstream_sha"; then
  echo "Automatic sync stopped. Resolve conflicts manually on a candidate, then verify."
  git diff --name-only --diff-filter=U
  git merge --abort || true
  exit 1
fi

# Never execute newly merged workflow/helper code using the write token.
# A workflow/helper change needs explicit review, even if Git merged it cleanly.
if ! git diff --quiet "$base" HEAD -- .github; then
  echo "Automation/helper files changed upstream; manual review required before candidate dispatch."
  git diff --name-only "$base" HEAD -- .github
  exit 1
fi

# Refuse unexpected symlinks in the retained README workflow.
test -f README.md && test ! -L README.md
node .github/scripts/ensure-desktop-readme.js
if ! git diff --quiet -- README.md; then
  git add -- README.md
  git commit -m "Restore desktop README section after upstream merge"
fi
git merge-base --is-ancestor "$base" HEAD
git merge-base --is-ancestor "$upstream_sha" HEAD
