#!/bin/sh
nvm_sh="${NVM_DIR:-$HOME/.nvm}/nvm.sh"
[ -s "$nvm_sh" ] && [ -n "$CLAUDE_ENV_FILE" ] && [ -n "$CLAUDE_PROJECT_DIR" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
. "$nvm_sh" >/dev/null 2>&1
node_bin="$(nvm which "$(cat .nvmrc)" 2>/dev/null)" || {
  echo "warning: Node $(cat .nvmrc) from .nvmrc is not installed; run: nvm install"
  exit 0
}
echo "export PATH=\"$(dirname "$node_bin"):\$PATH\"" >>"$CLAUDE_ENV_FILE"
