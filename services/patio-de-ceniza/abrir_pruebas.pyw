"""Starts the private local Patio preview and opens its fixed URL."""
import ctypes
import os
from pathlib import Path
import subprocess
import sys
import time
from urllib.request import urlopen
import webbrowser

HOME=Path(os.environ["LOCALAPPDATA"])/"NOMA"/"Patio de pruebas"
ROOT=Path(__file__).resolve().parents[2]
URL="http://localhost:43213/patio"

def ready():
    try:
        with urlopen(URL,timeout=1.5) as r:
            return r.status==200 and r.headers.get("X-Frame-Options")=="DENY"
    except OSError:
        return False

def main():
    if not ready():
        if not (HOME/"mesa.json").is_file() or not (HOME/"salas.sqlite3").is_file():
            raise RuntimeError("No se encuentra la sala local de pruebas.")
        env=os.environ.copy()
        env["NOMA_PATIO_ARCHIVE"]=str(HOME/"salas.sqlite3")
        with (HOME/"servidor.log").open("ab") as log:
            executable=Path(sys.executable).with_name("python.exe")
            server=subprocess.Popen(
                [str(executable),"-B",str(ROOT/"services/patio-de-ceniza/start.py"),"--puerto","43213",
                 "--bind","127.0.0.1","--preview-room-file",str(HOME/"mesa.json")],
                cwd=ROOT,env=env,stdin=subprocess.DEVNULL,stdout=log,stderr=log,
                creationflags=subprocess.CREATE_NO_WINDOW,
            )
        for _ in range(35):
            if ready():
                break
            if server.poll() is not None:
                raise RuntimeError("El servidor local no arrancó. Comprueba el puerto 43213.")
            time.sleep(.2)
        else:
            raise RuntimeError("La mesa local no ha respondido a tiempo.")
    if "--solo-servidor" in sys.argv:
        return
    candidates=[Path(os.environ[v])/"Google/Chrome/Application/chrome.exe"
                for v in ("PROGRAMFILES","PROGRAMFILES(X86)","LOCALAPPDATA") if os.environ.get(v)]
    chrome=next((x for x in candidates if x.is_file()),None)
    if chrome:
        subprocess.Popen([str(chrome),URL])
    else:
        webbrowser.open(URL)

if __name__=="__main__":
    try:
        main()
    except Exception as e:
        if "--solo-servidor" in sys.argv:
            raise
        ctypes.windll.user32.MessageBoxW(None,str(e),"NOMA | Patio de pruebas",16)

