"""Sirve los encuentros autónomos sin exponer el directorio de trabajo."""
import argparse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import socket
from urllib.parse import urlsplit


class Encuentro(BaseHTTPRequestHandler):
    def do_GET(self):
        name = urlsplit(self.path).path
        if name == "/":
            name = self.server.entrada
        html = self.server.partidas.get(name)
        if html is None or not html.is_file():
            self.send_error(404)
            return
        data = html.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        try:
            self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError, ConnectionAbortedError):
            pass


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--mesa", action="store_true")
    parser.add_argument("--jugador", action="store_true")
    parser.add_argument("--muestrario", action="store_true")
    parser.add_argument("--puerto", type=int, default=0)
    parser.add_argument("--bind")
    args = parser.parse_args()
    root = Path(__file__).resolve().parents[1]
    with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as route:
        route.connect(("192.0.2.1", 80))
        address = route.getsockname()[0]
    with ThreadingHTTPServer((args.bind or address, args.puerto), Encuentro) as server:
        files = ("Muestrario.html", "Taller.html") if args.muestrario else ("Jugador.html", "Mesa.html")
        server.partidas = {"/" + name: root / name for name in (*files, "Jugar.html", "Dados.html")}
        server.entrada = "/Muestrario.html" if args.muestrario else "/Mesa.html" if args.mesa else "/Jugador.html" if args.jugador else "/Jugar.html"
        print("\nConecta el teléfono a la misma Wi-Fi que el PC y abre\n")
        print(f"    http://{address}:{server.server_port}{server.entrada}\n")
        print("Cierra esta ventana cuando termines de jugar.\n", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
