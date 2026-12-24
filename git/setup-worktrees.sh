#!/usr/bin/env bash
# Create separate worktrees so the owner and an agent never share one
# working directory. Run this after the first commit exists on main:
#   bash git/setup-worktrees.sh
# It creates sibling checkouts plus one branch per worktree:
#   ../cofactory-worktrees/assistant  (branch agent/assistant)
#   ../cofactory-worktrees/ceo        (branch owner/ceo)
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
worktree_root="$(dirname "$repo_root")/cofactory-worktrees"

mkdir -p "$worktree_root"
git -C "$repo_root" worktree add "$worktree_root/assistant" -b agent/assistant main
git -C "$repo_root" worktree add "$worktree_root/ceo" -b owner/ceo main

echo "Worktrees ready:"
git -C "$repo_root" worktree list
