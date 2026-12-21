"""Inicia el servidor original del Patio desde el proyecto de NOMA."""

import os
import sys
from pathlib import Path
from shutil import copyfile

SOURCE = Path(__file__).resolve().parent / "original" / "fuente"
sys.path.insert(0, str(SOURCE))

import bestiario_mesa as bestiary
from servidor_direccion import main


if __name__ == "__main__":
    default = Path(os.environ.get("LOCALAPPDATA", str(Path.home()))) / "NOMA" / "Patio de Ceniza"
    archive = Path(os.environ.get("NOMA_PATIO_ARCHIVE") or default / "salas.sqlite3")
    original_catalog = bestiary.DEST
    bestiary.DEST = archive.resolve().parent / "bestiario"
    bestiary.DEST.mkdir(parents=True, exist_ok=True)
    for asset in original_catalog.iterdir():
        destination = bestiary.DEST / asset.name
        if asset.is_file() and not destination.exists():
            copyfile(asset, destination)
    sys.argv.extend(("--archivo", str(archive)))
    main()
