import os
import secrets
import ctypes as ct
import base64
import json
import urllib.request
import urllib.error
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

hosts = {"localhost:8000","127.0.0.1:8000"}
folder = Path(__file__).parent

class Blob(ct.Structure):
    _fields_ = [('size', ct.c_uint32), ('data', ct.c_void_p)]

def protect(data, decrypt=False):
    source = Blob(len(data), ct.cast(ct.c_char_p(data), ct.c_void_p))
    entropy = b'linz-royale:professor:localhost:8000:v1'
    scope = Blob(len(entropy), ct.cast(ct.c_char_p(entropy), ct.c_void_p))
    result = Blob()
    crypt = ct.windll.crypt32
    fn = crypt.CryptUnprotectData if decrypt else crypt.CryptProtectData
    if not fn(ct.byref(source), None, ct.byref(scope), None, None, 1, ct.byref(result)):
        raise ValueError('Credential unavailable')
    try:
        return ct.string_at(result.data, result.size)
    finally:
        ct.windll.kernel32.LocalFree(ct.c_void_p(result.data))

voices = {"prof_compiler":"cedar", "mensa_sepp":"ash", "sysadmin_heli":"echo", "pond_dj":"verse"}
class Demo(BaseHTTPRequestHandler):
    def send(self, body, mime, credential=None):
        self.send_response(200)
        if credential:
            self.send_header("X-Professor-Token", credential)
        self.send_header("Cache-Control", "no-store")
        self.send_header("Content-Type", mime)
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        if self.headers.get("Host") not in hosts:
            return self.send_error(404)
        dist = folder/".game"/"dist"
        if self.path in ("/", "/arena/", "/arena"):
            return self.send((dist/"index.html").read_bytes(), "text/html; charset=utf-8")
        if self.path.startswith("/assets/"):
            asset = (dist/self.path[1:]).resolve()
            types = {".js":"text/javascript",".css":"text/css"}
            if asset.parent == dist/"assets" and asset.suffix in types and asset.is_file():
                return self.send(asset.read_bytes(), types[asset.suffix])
        self.send_error(404)

    def do_POST(self):
        if self.path != "/session" or self.headers.get("Host") not in hosts or self.headers.get("Origin") != "http://" + self.headers["Host"]:
            return self.send_error(403)
        size = int(self.headers.get("Content-Length", 0))
        if not 0 < size < 65536:
            return self.send_error(400)
        token = self.headers.get("X-Professor-Token")
        try:
            if token and os.name == "nt":
                key = protect(base64.b64decode(token, validate=True), True).decode("ascii")
            else:
                key = self.headers.get("Authorization", "")
            if not key.startswith("Bearer sk-") or not key.isascii() or not key.isprintable() or len(key.split()) != 2:
                return self.send_error(401)
            saved = None if token or os.name != "nt" else base64.b64encode(protect(key.encode())).decode("ascii")
        except ValueError:
            return self.send_error(401)
        npc = self.headers.get("X-Campus-NPC", "prof_compiler")
        if npc not in voices:
            return self.send_error(400)
        session = dict(type="realtime", model="gpt-realtime-2.1",
                       audio={"output":{"voice":voices[npc]}})
        boundary = secrets.token_hex(24)
        data = b""
        for name, value in [("sdp", self.rfile.read(size)), ("session", json.dumps(session).encode())]:
            data += f'--{boundary}\r\nContent-Disposition: form-data; name="{name}"\r\n\r\n'.encode() + value + b"\r\n"
        req = urllib.request.Request("https://api.openai.com/v1/realtime/calls", data+b"--"+boundary.encode()+b"--\r\n",
            {"Content-Type":"multipart/form-data; boundary="+boundary,"Authorization":key})
        try:
            with urllib.request.urlopen(req, timeout=20) as res:
                self.send(res.read(), "application/sdp", saved)
        except urllib.error.HTTPError as err:
            self.send_error(err.code)
        except OSError:
            self.send_error(502)

if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1",8000),Demo).serve_forever()
