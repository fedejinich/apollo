# /// script
# requires-python = ">=3.10"
# dependencies = ["pyserial==3.5"]
# ///

"""Send one Local Pet scene over native USB CDC without toggling DTR/RTS."""

from __future__ import annotations

import argparse
import glob
import os
import sys
import time

import serial


def resolve_port(explicit_port: str | None) -> str:
    if explicit_port:
        return explicit_port
    environment_port = os.environ.get("PET_SERIAL_PORT")
    if environment_port:
        return environment_port
    candidates = sorted(glob.glob("/dev/cu.usbmodem*"))
    if len(candidates) != 1:
        raise RuntimeError(
            "expected exactly one /dev/cu.usbmodem* device; "
            "set PET_SERIAL_PORT explicitly"
        )
    return candidates[0]


def send_scene(port: str, scene: str) -> str:
    connection = serial.Serial(port=None, baudrate=115200, timeout=0.4)
    connection.dtr = False
    connection.rts = False
    connection.port = port
    connection.open()
    try:
        # Opening native USB CDC resets this board. Wait for setup() before writing.
        time.sleep(2)
        connection.reset_input_buffer()
        connection.write(scene.encode("utf-8") + b"\n")
        connection.flush()

        deadline = time.monotonic() + 3
        response_lines: list[str] = []
        while time.monotonic() < deadline:
            line = connection.readline()
            if not line:
                continue
            decoded = line.decode("utf-8", "replace").strip()
            response_lines.append(decoded)
            if decoded.startswith(("OK ", "ERR ")):
                break
    finally:
        connection.close()

    response = "\n".join(response_lines)
    if not response.startswith("OK "):
        raise RuntimeError(response or "device did not acknowledge the scene")
    return response


def main() -> int:
    parser = argparse.ArgumentParser()
    parser.add_argument("scene", help="Mood name or compact scene JSON")
    parser.add_argument("--port")
    arguments = parser.parse_args()

    try:
        print(send_scene(resolve_port(arguments.port), arguments.scene))
    except (OSError, RuntimeError, serial.SerialException) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
