# Local Pet Display

## Purpose

Turn the ESP32-2424S012C-I-Y(B) round display into a silent ambient companion that reflects Federico's current workload and new activity without requiring a cloud backend.

## User and job

Federico glances at the display while working at his Mac. The pet should communicate whether the day feels calm, active, focused, overloaded, newly interrupted, or finished without becoming another dashboard or demanding attention.

## Confirmed scope

- Ambient role: readable at a glance, almost no persistent text.
- Abstract face: eyes, mouth, breathing, motion, and an edge color.
- Initial sources: macOS Reminders, Calendar, and GitHub.
- Local architecture: a macOS daemon owns integrations and state; the ESP32 renders scenes.
- USB serial is the MVP transport. No cloud server, account, speech, microphone, or external AI.
- Hardware target: ESP32-C3-MINI-1U with a round 240×240 GC9A01 display and CST816D touch controller.

## Product principles

1. Reflect pressure without judging the user.
2. Use motion and expression before numbers or text.
3. Let brief events decay back into a stable base mood.
4. Keep credentials and source-specific logic off the microcontroller.
5. Every input can be disabled, simulated, and inspected locally.

## First prototype success

A desktop simulator reproduces the exact 240×240 composition, accepts realistic input signals, resolves them deterministically into a scene, and makes all eight moods distinguishable before any device is flashed.
