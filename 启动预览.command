#!/bin/zsh
set -eu
cd "${0:A:h}"
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
if ! command -v npm >/dev/null || ! node -e "const [a,b]=process.versions.node.split('.').map(Number);process.exit(a>22||a===22&&b>=12?0:1)"; then
  echo "编辑需要 Node.js 22.12 或更新版。"
  if [[ -f dist/index.html ]]; then open dist/index.html; fi
  exit 0
fi
if [[ ! -d node_modules/lucide-static || package-lock.json -nt node_modules/.package-lock.json ]]; then npm ci; fi
npm run dev -- --open
