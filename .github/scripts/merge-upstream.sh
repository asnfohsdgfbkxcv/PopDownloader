#!/usr/bin/env bash
# Merge upstream/main into the current branch.
# Packaging-only conflicts stay on this fork. Other conflicts stop the sync.
set -euo pipefail

cd "$(git rev-parse --show-toplevel)"

upstream_url="https://github.com/SaKongA/PopDownloader.git"

if git remote get-url upstream >/dev/null 2>&1; then
  git remote set-url upstream "$upstream_url"
else
  git remote add upstream "$upstream_url"
fi

git fetch upstream main

if git merge-base --is-ancestor upstream/main HEAD; then
  echo "Upstream main is already merged."
else
  set +e
  git merge upstream/main --no-edit -m "Merge upstream/main into main"
  status=$?
  set -e

  if [[ "$status" -ne 0 ]]; then
    mapfile -t conflicts < <(git diff --name-only --diff-filter=U)

    if [[ "${#conflicts[@]}" -eq 0 ]]; then
      echo "Merge failed without file conflicts."
      git status
      exit 1
    fi

    echo "Conflicted files:"
    printf '  %s\n' "${conflicts[@]}"

    bad=0

    for file in "${conflicts[@]}"; do
      [[ -z "$file" ]] && continue

      case "$file" in
        electron/*|.github/*|Dockerfile|electron-builder.yml|.nvmrc|.dockerignore)
          git checkout --ours -- "$file"
          git add -- "$file"
          ;;
        README.md)
          # Take upstream text, then the script below puts our section back.
          git checkout --theirs -- "$file"
          git add -- "$file"
          ;;
        *)
          echo "Refusing to auto-resolve non-packaging conflict: $file"
          bad=1
          ;;
      esac
    done

    if [[ "$bad" -ne 0 ]]; then
      exit 1
    fi

    git commit -m "Merge upstream/main, keeping desktop packaging changes"
  fi
fi

node .github/scripts/ensure-desktop-readme.js

if ! git diff --quiet -- README.md; then
  git add README.md
  git commit -m "Restore desktop README section after upstream merge"
fi
