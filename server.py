"""Servidor local del Dashboard MIRA. Sin dependencias externas."""
import json
from dataclasses import fields
from dataclasses import replace
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from p1_modelo.core import Params, simulate, summarize_service
from p1_modelo.versions import REGISTRY, comparable_outputs

ROOT = Path(__file__).parent
ALLOWED = {field.name for field in fields(Params)}


class Handler(BaseHTTPRequestHandler):
    def respond(self, code, payload):
        body = json.dumps(payload, allow_nan=False, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.path == "/":
            body = (ROOT / "dashboard" / "index.html").read_bytes()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
        elif self.path == "/api/health":
            self.respond(200, {"status": "ok", "model": "MIRA v1"})
        elif self.path == "/api/evidence":
            self.respond(200, {key: json.loads((ROOT / "results" / f"{key}.json").read_text(encoding="utf-8")) for key in ("metricas", "trl", "escenarios")})
        elif self.path == "/api/versions":
            self.respond(200, {"registry": REGISTRY, "comparable_v0_v1": comparable_outputs("v0", "v1")})
        else:
            self.respond(404, {"error": "Ruta desconocida"})

    def do_POST(self):
        if self.path != "/api/simulate":
            return self.respond(404, {"error": "Ruta desconocida"})
        try:
            size = int(self.headers.get("Content-Length", "0"))
            if size < 1 or size > 10000:
                raise ValueError("Tamaño de solicitud no permitido")
            data = json.loads(self.rfile.read(size))
            if not isinstance(data, dict) or set(data) - ALLOWED:
                raise ValueError("Parámetros desconocidos")
            p = replace(Params(), **data)
            rows = simulate(p)
            stride = max(1, len(rows) // 500)
            selected = rows[::stride]
            if selected[-1] is not rows[-1]:
                selected.append(rows[-1])
            self.respond(200, {"parameters": p.__dict__, "sample_count": len(rows), "summary": summarize_service(rows), "rows": selected})
        except (ValueError, TypeError, OverflowError, KeyError) as exc:
            self.respond(400, {"error": str(exc)})


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    print(f"MIRA: http://127.0.0.1:{server.server_port}/", flush=True)
    server.serve_forever()

