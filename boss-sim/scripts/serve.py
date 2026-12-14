"""Start or reuse one loopback-only office per Codex thread."""

import argparse
import fcntl
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import os
from pathlib import Path
import secrets
import select
import socket
import subprocess
import sys
import tempfile
import time
from urllib.parse import urlsplit
from uuid import UUID


SCRIPT = Path(__file__).resolve()
ASSETS = SCRIPT.parent.parent / "assets"
FILES = {"index.html", "office.css", "office.js", "computer.js", "computer.css",
         "office.png", "vacant.png", "motion.js", "typing.js", "ambient.js", "furniture.js"}
TYPES = {".html": "text/html; charset=utf-8", ".css": "text/css",
         ".js": "text/javascript", ".png": "image/png"}


class Office(BaseHTTPRequestHandler):
    timeout = 5

    def log_message(self, *args):
        pass  # URLs contain the private viewing key.

    def do_GET(self):
        host = self.server.host
        if self.headers.get("Host") != host or not self.path.startswith(self.server.prefix):
            return self.send_error(404)

        # A link from Codex or another tab can be a cross-site navigation.
        # Only the JSON endpoint contains session data.
        name = self.path[len(self.server.prefix):] or "index.html"
        if name == "state":
            if (self.headers.get("Origin", "http://" + host) != "http://" + host
                    or self.headers.get("Sec-Fetch-Site", "none") not in ("none", "same-origin")):
                return self.send_error(404)
            state = self.server.observer.snapshot()
            body = json.dumps(state, ensure_ascii=False).encode()
            mime = "application/json; charset=utf-8"
        elif name in FILES and (ASSETS / name).is_file():
            path = ASSETS / name
            body = path.read_bytes()
            mime = TYPES[path.suffix]
        else:
            return self.send_error(404)

        self.send_response(200)
        self.send_header("Content-Type", mime)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("Cross-Origin-Resource-Policy", "same-origin")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; "
                         "img-src 'self' data:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'")
        self.end_headers()
        self.wfile.write(body)


def serve(thread_id, previous):
    from observe import Observer

    with ThreadingHTTPServer(("127.0.0.1", previous.port or 0), Office) as http, socket.socket(socket.AF_UNIX) as control:
        http.host = f"127.0.0.1:{http.server_port}"
        http.prefix = previous.path or f"/{secrets.token_urlsafe(24)}/"
        http.observer = Observer(thread_id)
        url = f"http://{http.host}{http.prefix}".encode()
        # The private socket is also the readiness signal. HTTP cannot stop or rebind the office.
        control.bind(thread_id)
        control.listen()
        while True:
            ready, _, _ = select.select([control, http], [], [])
            if control in ready:
                with control.accept()[0] as conn:
                    if conn.recv(16) == b"stop":
                        http.server_close()
                        os.unlink(thread_id)
                        conn.sendall(b"stopped")
                        return
                    conn.sendall(url)
            if http in ready:
                http.handle_request()


def query(thread_id, stop):
    with socket.socket(socket.AF_UNIX) as conn:
        try:
            conn.connect(thread_id)
        except (FileNotFoundError, ConnectionRefusedError):
            return None
        conn.sendall(b"stop" if stop else b"url")
        return conn.recv(256).decode()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--thread", type=UUID, default=os.environ.get("CODEX_THREAD_ID"))
    action = parser.add_mutually_exclusive_group()
    action.add_argument("--stop", action="store_true")
    action.add_argument("--restart", action="store_true", help="更新服务并保留原有本地链接")
    parser.add_argument("--worker", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()
    if not args.thread:
        parser.error("缺少 CODEX_THREAD_ID，请明确指定 --thread。")
    thread_id = str(args.thread)

    runtime = Path(tempfile.gettempdir()) / f"boss-sim-{os.getuid()}"
    runtime.mkdir(mode=0o700, exist_ok=True)
    if runtime.is_symlink() or runtime.stat().st_uid != os.getuid() or runtime.stat().st_mode & 0o077:
        sys.exit("Boss-Sim 临时目录权限不安全。")
    os.chdir(runtime)  # Keep the Unix socket name below macOS's length limit.
    if args.worker:
        return serve(thread_id, urlsplit(sys.stdin.readline().strip()))

    with open("launch.lock", "a") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        url = query(thread_id, args.stop)
        if args.stop:
            return
        if not url or args.restart:
            if url:
                query(thread_id, True)
            Path(thread_id).unlink(missing_ok=True)  # A crashed worker can leave its socket behind.
            process = subprocess.Popen(
                [sys.executable, "-B", str(SCRIPT), "--thread", thread_id, "--worker"],
                stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
                start_new_session=True,
            )
            with process.stdin:
                process.stdin.write((url or "").encode())
            for _ in range(100):
                time.sleep(0.05)
                url = query(thread_id, False)
                if url or process.poll() is not None:
                    break
            if not url:
                sys.exit("Boss-Sim 未能启动，请检查本机回环网络与会话记录的读取权限。")
        print(url)


if __name__ == "__main__":
    main()
