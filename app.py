from __future__ import annotations
import os, platform, shutil, socket, subprocess, time
from pathlib import Path
import psutil
from fastapi import FastAPI
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles

BASE = Path(__file__).resolve().parent
MARKER = Path(os.getenv("CHECO_INSTALL_MARKER", "/var/lib/checo/installed"))
VERSION = "0.1.5"
app = FastAPI(title="Checo Server", version=VERSION)
app.mount("/static", StaticFiles(directory=BASE / "static"), name="static")

# Initialise le compteur CPU non bloquant ; les appels suivants mesurent depuis ce point.
psutil.cpu_percent(interval=None)

def network_addresses():
    result = set()
    for items in psutil.net_if_addrs().values():
        for item in items:
            if item.family == socket.AF_INET and not item.address.startswith("127."):
                result.add(item.address)
    return sorted(result)

def cpu_info():
    model = platform.processor() or "Modèle non identifié"
    try:
        for line in Path("/proc/cpuinfo").read_text(errors="ignore").splitlines():
            if line.lower().startswith(("model name", "hardware")):
                model = line.split(":", 1)[-1].strip()
                break
    except OSError:
        pass
    freq = psutil.cpu_freq()
    return {"model": model, "physical_cores": psutil.cpu_count(logical=False) or 0,
            "logical_cores": psutil.cpu_count(logical=True) or 0,
            "usage_percent": psutil.cpu_percent(interval=None),
            "frequency_mhz": round(freq.current) if freq else None}

def gpu_info():
    nvidia = shutil.which("nvidia-smi")
    if nvidia:
        try:
            r = subprocess.run([nvidia, "--query-gpu=name,memory.total,memory.used,utilization.gpu",
                "--format=csv,noheader,nounits"], capture_output=True, text=True, timeout=3, check=True)
            rows = []
            for line in r.stdout.splitlines():
                p = [x.strip() for x in line.split(",")]
                if len(p) >= 4:
                    rows.append({"name": p[0], "vendor": "NVIDIA",
                        "vram_total_mb": int(float(p[1])), "vram_used_mb": int(float(p[2])),
                        "usage_percent": float(p[3]), "source": "nvidia-smi"})
            if rows: return rows
        except (subprocess.SubprocessError, OSError, ValueError):
            pass
    lspci = shutil.which("lspci")
    if lspci:
        try:
            r = subprocess.run([lspci], capture_output=True, text=True, timeout=3, check=True)
            found = [x.strip() for x in r.stdout.splitlines()
                if any(k in x.lower() for k in ("vga compatible controller", "3d controller", "display controller"))]
            return [{"name": x.split(": ", 1)[-1], "vendor": "Non déterminé",
                "vram_total_mb": None, "vram_used_mb": None, "usage_percent": None,
                "source": "lspci (identification uniquement)"} for x in found]
        except (subprocess.SubprocessError, OSError):
            pass
    return []

@app.get("/", include_in_schema=False)
async def home():
    return FileResponse(BASE / "static" / "index.html")

@app.get("/api/health")
async def health():
    return {"ok": True, "application": "Checo Server", "version": VERSION}

@app.get("/api/status")
async def status():
    mem = psutil.virtual_memory()
    disk = shutil.disk_usage("/")
    return {
        "version": VERSION, "installation": MARKER.exists(),
        "network_addresses": network_addresses(), "port": int(os.getenv("CHECO_PORT", "8765")),
        "uptime_seconds": int(max(0, time.time() - psutil.boot_time())),
        "platform": platform.platform(), "architecture": platform.machine(),
        "cpu": cpu_info(),
        "memory": {"total_bytes": mem.total, "available_bytes": mem.available,
                   "used_bytes": mem.used, "usage_percent": mem.percent},
        "storage": {"total_bytes": disk.total, "free_bytes": disk.free,
                    "used_bytes": disk.used, "usage_percent": round(disk.used / disk.total * 100, 1) if disk.total else 0},
        "gpus": gpu_info()
    }
