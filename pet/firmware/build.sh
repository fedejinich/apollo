#!/usr/bin/env bash
set -euo pipefail

repo_root="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"
build_dir="${PET_FIRMWARE_BUILD_DIR:-/tmp/apollo-local-pet-build}"

arduino-cli compile \
  --fqbn 'esp32:esp32:esp32c3:CDCOnBoot=cdc,CPUFreq=160,FlashFreq=80,FlashMode=qio,FlashSize=4M,PartitionScheme=default,DebugLevel=none,EraseFlash=none' \
  --build-path "$build_dir" \
  "$repo_root/pet/firmware/local_pet"

echo "Firmware build: $build_dir"
