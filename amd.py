"""Servicio AMD. Comparte la etiqueta de exclusión con Actions."""
import os
import subprocess
import sys
import time
from pathlib import Path


def delay(state, base, previous):
    if state in {"RUNNING", "STOP", "LOCKED", "LIMIT", "ACCEPTED", "EXISTS"}:
        return 0
    if state == "WAIT":
        return base
    if state == "READY":
        return max(base, 600)
    return min(3600, 2 * max(previous, base))


def main():
    base = int(os.getenv("INTERVAL_SECONDS", "120"))
    if not 60 <= base <= 3600:
        raise ValueError("Intervalo fuera de rango")
    required = ["OCI_API_KEY", "OCI_SETTINGS", "WRITE_KEY"]
    if os.getenv("AUTO") == "YES":
        required.extend(["GITHUB_SHA", "GH_TOKEN", "GITHUB_REPOSITORY"])
    if any(not os.getenv(k) for k in required):
        sys.exit("Falta configuración del servicio")
    previous = base
    while True:
        started = time.monotonic()
        try:
            result = subprocess.run(
                [sys.executable, str(Path(__file__).with_name("monitor.py"))],
                capture_output=True, text=True, timeout=240
            )
            state = next((line for line in result.stdout.splitlines()
                          if line in {"RUNNING","STOP","LOCKED","LIMIT","ACCEPTED",
                                      "EXISTS","WAIT","READY","ERROR"}), "ERROR")
            if "panel sin actualizar" in result.stdout and state in {"WAIT", "READY"}:
                state = "ERROR"
        except subprocess.TimeoutExpired:
            state = "ERROR"
        previous = delay(state, base, previous)
        print(state, "intervalo", previous, flush=True)
        if not previous:
            return
        time.sleep(max(5, previous - (time.monotonic() - started)))


if __name__ == "__main__":
    main()
