#!/usr/bin/env bash
# Sync the OpenComOS overlay with the duskbot base.
#
# OpenComOS = duskbot base + apps/company-os + deploy/company-os overlay.
# This script adds the upstream remote, fetches it and rebases the overlay
# branch so engine and runtime fixes keep flowing in from DuskBotAI.
#
# Usage:
#   ./scripts/sync-base.sh            # rebase current branch onto upstream main
set -euo pipefail

REMOTE_URL="https://github.com/DuskBotAI/duskbot.git"
REMOTE="duskbot"

if ! git remote get-url "$REMOTE" >/dev/null 2>&1; then
  git remote add "$REMOTE" "$REMOTE_URL"
fi

git fetch "$REMOTE" main
BRANCH="$(git rev-parse --abbrev-ref HEAD)"
echo "Rebasing $BRANCH onto $REMOTE/main ..."
git rebase "$REMOTE/main"
echo "Done. Conflicts, if any, will be in: apps/company-os, deploy/docker-compose.company-os.yml, deploy/company-os.env.example, deploy/docker/company-os.Dockerfile, README.md, pnpm-workspace.yaml"
