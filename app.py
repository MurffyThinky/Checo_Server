from __future__ import annotations

import os
import socket
from pathlib import Path
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
INSTALL_MARKER = Path(os.getenv("CHECO_INSTALL_MARKER", "/var/lib/checo/installed"))

app = FastAPI(title="Checo Server", version="0.1.0")
app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")


def get_network_addresses() -> list[str]:
    """Return non-loopback IPv4 addresses known to this machine."""
    addresses: set[str] = set()
    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            address = info[4][0]
            if not address.startswith("127.") and address != "0.0.0.0":
                addresses.add(address)
    except OSError:
        pass
    return sorted(addresses)


@app.get("/", include_in_schema=False)
async def home():
    return FileResponse(STATIC_DIR / "index.html")


@app.get("/api/health")
async def health():
    return {"ok": True, "application": "Checo Server", "version": app.version}


@app.get("/api/status")
async def status():
    try:
        uptime_seconds = float(Path("/proc/uptime").read_text().split()[0])
    except (OSError, ValueError, IndexError):
        uptime_seconds = None

    return {
        "application": "Checo Server",
        "version": app.version,
        "installation": INSTALL_MARKER.exists(),
        "service": "running",
        "network_addresses": get_network_addresses(),
        "port": int(os.getenv("CHECO_PORT", "8765")),
        "uptime_seconds": uptime_seconds,
    }
