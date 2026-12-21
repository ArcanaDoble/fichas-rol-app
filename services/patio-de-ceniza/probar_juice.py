"""Prepara la prueba visual del Patio y, con --enviar, pide una maqueta a Juice."""

import argparse
import base64
import hashlib
import json
import os
from pathlib import Path
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


PATIO = Path(__file__).resolve().parent
DESIGN = PATIO.parents[1] / "docs" / "design"
BRIEF = DESIGN / "proposals/patio-juice-1.txt"
IMAGES = (
    DESIGN / "references/patio-ficha-manual.webp",
    DESIGN / "references/patio-peanas-turno-seleccion.webp",
    PATIO / "original/arte/muestras-mandoble/pano-con.webp",
)
API = "https://api.tryjuice.ai/v1/generations"


def payload():
    return {
        "model": "juice-1",
        "prompt": BRIEF.read_text(encoding="utf-8").strip(),
        "images": ["data:image/webp;base64," + base64.b64encode(p.read_bytes()).decode("ascii")
                   for p in IMAGES],
    }


def generate(body, key):
    auth = {"Authorization": f"Bearer {key}", "User-Agent": "Patio-de-Ceniza/1.0"}
    headers = {**auth, "Content-Type": "application/json",
               "Idempotency-Key": hashlib.sha256(body).hexdigest()}
    with urlopen(Request(API, data=body, headers=headers), timeout=60) as response:
        job = json.load(response)
    print(f"Juice · {job['id']}", file=sys.stderr, flush=True)
    url = f"{API}/{job['id']}"
    while job["status"] in ("pending", "processing"):
        time.sleep(5)
        with urlopen(Request(url, headers=auth), timeout=60) as response:
            job = json.load(response)
    if job["status"] != "completed":
        raise SystemExit(f"Juice · {job['status']} · {job.get('error') or job['id']}")
    with urlopen(Request(url + "/html", headers=auth), timeout=60) as response:
        return response.read()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("salida", type=Path, help="Archivo JSON local o maqueta HTML con --enviar")
    parser.add_argument("--enviar", action="store_true", help="Usar el saldo de la cuenta de Juice")
    args = parser.parse_args()
    body = json.dumps(payload(), ensure_ascii=False).encode("utf-8")
    if args.enviar:
        key = os.getenv("JUICE_API_KEY")
        if not key:
            parser.exit(1, "Falta JUICE_API_KEY en el entorno.\n")
        try:
            body = generate(body, key)
        except HTTPError as err:
            parser.exit(1, f"Juice devolvió HTTP {err.code}: {err.read(2000).decode(errors='replace')}\n")
        except (URLError, TimeoutError) as err:
            parser.exit(1, f"No se pudo conectar con Juice: {err}\n")
    args.salida.write_bytes(body)


if __name__ == "__main__":
    main()
