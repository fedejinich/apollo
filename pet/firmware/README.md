# Local Pet firmware

Target: `ESP32-2424S012C-I-Y(B)` with ESP32-C3, GC9A01 240×240 display, and native USB CDC.

The pinout and display initialization are derived from the MIT-licensed [RoundWatch](https://github.com/AlphaMeep/RoundWatch) implementation for this board family. Apollo's ESP32-S3 firmware is intentionally not reused.

## Toolchain

- Arduino CLI
- Espressif Arduino core `3.3.6`
- `GFX Library for Arduino` `1.6.7`

```sh
brew install arduino-cli
ESP32_URL='https://espressif.github.io/arduino-esp32/package_esp32_index.json'
arduino-cli core update-index --additional-urls "$ESP32_URL"
arduino-cli core install esp32:esp32@3.3.6 --additional-urls "$ESP32_URL"
arduino-cli lib install 'GFX Library for Arduino'
```

## Build

```sh
pet/firmware/build.sh
```

Build output defaults to `/tmp/apollo-local-pet-build` so generated binaries never enter Git.

## Behavior

- On boot, the display automatically cycles through all eight pet moods every seven seconds.
- Pressing the side button advances to the next mood and enables demo cycling.
- Sending a mood name followed by a newline over USB CDC selects it and pauses the cycle.
- The versioned scene JSON produced by `pet/state-engine.js` is also accepted.

Examples:

```text
focused
{"v":1,"mood":"attentive","color":"#5cb8ff","intensity":0.22,"cadenceMs":4200}
```

Only `mood`, `intensity`, and `cadenceMs` are consumed in this first firmware. Color remains tied to the validated mood catalog.

## Flash safety

Do not flash until a complete 4 MB backup exists and has been verified. Uploading replaces the existing partition table, bootloader, and application. Restore uses the separately stored full-flash backup, not files in this repository.
