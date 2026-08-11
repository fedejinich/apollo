# Local Pet prototype

This directory explores the local-only product that will replace Apollo's cloud/voice architecture for Federico's display.

## Confirmed hardware

`ESP32-2424S012C-I-Y(B)` / `ESP32-C3-MINI-1U`:

- round 1.28-inch 240×240 GC9A01 SPI display;
- CST816D capacitive touch;
- no microphone, speaker, vibration motor, or accelerometer.

These details currently come from the community [RoundWatch](https://github.com/AlphaMeep/RoundWatch) implementation for the ESP32-2424S012C-I. Verify the exact board revision before flashing.

Apollo Firmware is not compatible: it deliberately targets only the Waveshare ESP32-S3-Touch-LCD-1.85C V2. Apollo remains a reference for separating semantic mood from device rendering.

## Run the no-flash simulator

```sh
bun run pet:simulator
```

Open <http://127.0.0.1:4173>. The circular face renders at the display's exact logical resolution of 240×240. When the flashed display is connected, **Enviar esta escena a la pantalla** sends the currently resolved scene over USB.

Run the state-engine tests:

```sh
bun run test:pet
```

## Proposed local architecture

1. A native macOS daemon reads Reminders and Calendar through EventKit and polls GitHub locally.
2. The state engine resolves normalized signals into a small deterministic scene.
3. USB CDC sends one versioned JSON line whenever the scene changes.
4. The ESP32 renders the face, edge ring, and bounded event reactions.

Example scene:

```json
{"v":1,"mood":"attentive","color":"#5cb8ff","intensity":0.16,"cadenceMs":4200}
```

No service, account, speech provider, or cloud storage is required.

## Device prototype

The first hardware build lives under `pet/firmware/`. It renders the same eight states, runs an autonomous demo, and accepts the simulator's scene payload over USB CDC. Build and restore details are documented in `pet/firmware/README.md`.

The original full-flash backup is intentionally stored outside this repository because it may contain Wi-Fi credentials and other private device data.
