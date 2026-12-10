#!/bin/sh
# Keep existing project actions working while the installer lives with fork tooling.
set -eu
SCRIPT_DIR=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
exec "$SCRIPT_DIR/fork/build-install-nightly-mac-arm64.sh" "$@"
