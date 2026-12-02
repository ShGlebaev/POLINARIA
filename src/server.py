"""HTTP-сервер портфолио: публичный сайт, REST API, админ-панель.

Запуск:  python3 src/server.py  (по умолчанию http://localhost:8080)

Стек намеренно без внешних зависимостей: только стандартная библиотека Python
и SQLite. Это упрощает размещение на Timeweb / Reg.ru / любом VPS.
"""
from __future__ import annotations

import json
import mimetypes
import os
import re
import secrets
import shutil
import sqlite3
import time
import urllib.parse
from email.utils import formatdate
from http import HTTPStatus
from http.cookies import SimpleCookie
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

import db

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
UPLOAD_DIR = os.path.join(STATIC_DIR, "uploads")
HOST = os.environ.get("HOST", "0.0.0.0")
PORT = int(os.environ.get("PORT", "8080"))
MAX_BODY = 8 * 1024 * 1024
COOKIE_NAME = "portfolio_session"

mimetypes.add_type("font/woff2", ".woff2")
mimetypes.add_type("image/svg+xml", ".svg")
mimetypes.add_type("image/webp", ".webp")

ALLOWED_UPLOAD = {
    ".png": "image/png",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".svg": "image/svg+xml",
    ".pdf": "application/pdf",
}

EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]{2,}$")
PHONE_RE = re.compile(r"^[+\d][\d\s()\-]{6,19}$")

PUBLIC_SETTING_KEYS = {
    "site_name", "site_role", "site_city", "hero_kicker", "hero_title", "hero_lead",
    "about_title", "about_text", "about_signature", "stat_years", "stat_projects",
    "stat_clients", "stat_awards", "email", "phone", "telegram", "address",
    "footer_note", "service_1_title", "service_1_text", "service_2_title",
    "service_2_text", "service_3_title", "service_3_text",
    "portrait", "about_photo",
}


class ApiError(Exception):
    def __init__(self, status: int, message: str, field: str | None = None):
        super().__init__(message)
        self.status = status
        self.message = message
        self.field = field


def row_to_project(r: sqlite3.Row) -> dict:
    try:
        tags = json.loads(r["tags"] or "[]")
    except json.JSONDecodeError:
        tags = []
    return {
        "id": r["id"], "title": r["title"], "role": r["role"], "year": r["year"],
        "description": r["description"], "cover": r["cover"], "url": r["url"],
        "tags": tags, "visible": bool(r["visible"]), "sort": r["sort"],
        "created_at": r["created_at"],
    }


def row_to_request(r: sqlite3.Row) -> dict:
    return {
        "id": r["id"], "name": r["name"], "email": r["email"], "message": r["message"],
        "budget": r["budget"], "source": r["source"], "status": r["status"],
        "note": r["note"], "created_at": r["created_at"],
    }


class Handler(BaseHTTPRequestHandler):
    server_version = "PortfolioBackend/1.0"
    protocol_version = "HTTP/1.1"

    # ------------------------------------------------------------------ утилиты

    def log_message(self, fmt: str, *args) -> None:
        print(f"[{time.strftime('%H:%M:%S')}] {self.address_string()} {fmt % args}")

    def send_body(self, status: int, body: bytes, ctype: str,
                  extra: dict[str, str] | None = None) -> None:
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("X-Content-Type-Options", "nosniff")
        if extra:
            for k, v in extra.items():
                if k.lower() == "content-type":
                    continue
                self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def send_json(self, data, status: int = 200, extra: dict[str, str] | None = None) -> None:
        body = json.dumps(data, ensure_ascii=False).encode()
        headers = {"Cache-Control": "no-store"}
        headers.update(extra or {})
        self.send_body(status, body, "application/json; charset=utf-8", headers)

    def read_body(self) -> bytes:
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            raise ApiError(400, "Некорректный Content-Length")
        if length > MAX_BODY:
            raise ApiError(413, "Файл слишком большой (максимум 8 МБ)")
        return self.rfile.read(length) if length else b""

    def json_body(self) -> dict:
        raw = self.read_body()
        if not raw:
            return {}
        try:
            data = json.loads(raw.decode())
        except (UnicodeDecodeError, json.JSONDecodeError):
            raise ApiError(400, "Ожидался JSON")
        if not isinstance(data, dict):
            raise ApiError(400, "Ожидался JSON-объект")
        return data

    # -------------------------------------------------------------- аутентификация

    def session_token(self) -> str | None:
        raw = self.headers.get("Cookie")
        if not raw:
            return None
        cookie = SimpleCookie()
        try:
            cookie.load(raw)
        except Exception:
            return None
        morsel = cookie.get(COOKIE_NAME)
        return morsel.value if morsel else None

    def is_admin(self) -> bool:
        return db.session_valid(self.session_token())

    def require_admin(self) -> None:
        if not self.is_admin():
            raise ApiError(401, "Нужен вход в админ-панель")

    def login(self) -> None:
        body = self.json_body()
        password = str(body.get("password", ""))
        if not password:
            raise ApiError(400, "Введите пароль", "password")
        if not db.check_admin_password(password):
            time.sleep(0.4)  # замедляем перебор
            raise ApiError(401, "Неверный пароль")
        token = db.create_session()
        cookie = (
            f"{COOKIE_NAME}={token}; Path=/; Max-Age={12 * 3600}; "
            "HttpOnly; SameSite=Lax"
        )
        self.send_json({"ok": True}, extra={"Set-Cookie": cookie})

    # ------------------------------------------------------------------- роутинг

    def do_GET(self) -> None:
        self.route("GET")

    def do_HEAD(self) -> None:
        self.route("GET")

    def do_POST(self) -> None:
        self.route("POST")

    def do_PUT(self) -> None:
        self.route("PUT")

    def do_PATCH(self) -> None:
        self.route("PATCH")

    def do_DELETE(self) -> None:
        self.route("DELETE")

    def route(self, method: str) -> None:
        parsed = urllib.parse.urlsplit(self.path)
        path = urllib.parse.unquote(parsed.path)
        query = urllib.parse.parse_qs(parsed.query)
        try:
            if path.startswith("/api/"):
                self.handle_api(method, path, query)
            elif path.startswith("/static/"):
                self.serve_file(path[len("/static/"):])
            elif path.startswith("/uploads/"):
                self.serve_file(path[len("/uploads/"):], subdir="uploads")
            elif path in ("/", "/index.html"):
                self.serve_page("index.html")
            elif path in ("/admin", "/admin/", "/admin.html"):
                self.serve_page("admin.html")
            elif path == "/favicon.ico":
                self.serve_file("assets/img/favicon.svg")
            elif path == "/health":
                self.send_json({"ok": True, "time": int(time.time())})
            elif path == "/robots.txt":
                self.send_body(200, b"User-agent: *\nAllow: /\nDisallow: /admin\n",
                               "text/plain; charset=utf-8")
            else:
                self.send_error_page(404, "Страница не найдена")
        except ApiError as err:
            payload: dict = {"error": err.message}
            if err.field:
                payload["field"] = err.field
            self.send_json(payload, err.status)
        except BrokenPipeError:
            pass
        except Exception as exc:  # noqa: BLE001 — не роняем сервер из-за одного запроса
            print("Ошибка обработки:", repr(exc))
            try:
                self.send_json({"error": "Внутренняя ошибка сервера"}, 500)
            except Exception:
                pass

    # -------------------------------------------------------------- статика/страницы

    def serve_page(self, name: str) -> None:
        full = os.path.join(STATIC_DIR, name)
        if not os.path.isfile(full):
            self.send_error_page(404, "Страница не найдена")
            return
        with open(full, "rb") as fh:
            body = fh.read()
        self.send_body(200, body, "text/html; charset=utf-8",
                       {"Cache-Control": "no-cache"})

    def serve_file(self, rel: str, subdir: str = "") -> None:
        rel = rel.split("?", 1)[0]
        normalized = os.path.normpath(rel).lstrip("/")
        if normalized.startswith("..") or os.path.isabs(normalized):
            self.send_error_page(403, "Доступ запрещён")
            return
        base = os.path.join(STATIC_DIR, subdir) if subdir else STATIC_DIR
        full = os.path.join(base, normalized)
        if not os.path.isfile(full):
            self.send_error_page(404, "Файл не найден")
            return
        ctype = mimetypes.guess_type(full)[0] or "application/octet-stream"
        with open(full, "rb") as fh:
            body = fh.read()
        cache = "public, max-age=604800" if subdir == "uploads" else "public, max-age=3600"
        self.send_body(200, body, ctype, {
            "Cache-Control": cache,
            "Last-Modified": formatdate(os.path.getmtime(full), usegmt=True),
        })

    def send_error_page(self, status: int, message: str) -> None:
        html = f"""<!doctype html><html lang="ru"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{status} — {message}</title>
<link rel="stylesheet" href="/static/assets/css/site.css"></head>
<body class="error-page"><main>
<p class="error-code">{status}</p><h1>{message}</h1>
<p><a class="btn btn-primary" href="/">На главную</a></p>
</main></body></html>"""
        self.send_body(status, html.encode(), "text/html; charset=utf-8")

    # ------------------------------------------------------------------- API

    def handle_api(self, method: str, path: str, query: dict) -> None:
        # --- публичное
        if path == "/api/site" and method == "GET":
            return self.send_json(self.site_payload())
        if path == "/api/requests" and method == "POST":
            return self.create_request()
        if path == "/api/login" and method == "POST":
            return self.login()
        if path == "/api/logout" and method == "POST":
            db.destroy_session(self.session_token())
            return self.send_json({"ok": True}, extra={
                "Set-Cookie": f"{COOKIE_NAME}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax"
            })
        if path == "/api/session" and method == "GET":
            return self.send_json({"authenticated": self.is_admin()})

        # --- админские
        if path.startswith("/api/admin/"):
            if method != "GET":
                self.require_admin()
            elif path not in ("/api/admin/export",):
                self.require_admin()

            if path == "/api/admin/overview" and method == "GET":
                return self.send_json(self.admin_overview())
            if path == "/api/admin/projects":
                if method == "GET":
                    return self.send_json({"items": self.list_projects(all_items=True)})
                if method == "POST":
                    return self.save_project(None)
                if method == "PATCH":
                    body = self.json_body()
                    for item in body.get("order", []):
                        conn = db.connect()
                        with conn:
                            conn.execute("UPDATE projects SET sort=? WHERE id=?",
                                         (item.get("sort", 0), item.get("id")))
                        conn.close()
                    return self.send_json({"ok": True})
            if path.startswith("/api/admin/projects/"):
                pid = self._int_id(path.rsplit("/", 1)[-1])
                if method in ("PUT", "PATCH"):
                    return self.save_project(pid)
                if method == "DELETE":
                    conn = db.connect()
                    with conn:
                        conn.execute("DELETE FROM projects WHERE id=?", (pid,))
                    conn.close()
                    return self.send_json({"ok": True})

            if path == "/api/admin/gallery":
                if method == "GET":
                    return self.send_json({"items": self.list_gallery(all_items=True)})
                if method == "POST":
                    return self.save_gallery(None)
                if method == "PATCH":
                    body = self.json_body()
                    for item in body.get("order", []):
                        conn = db.connect()
                        with conn:
                            conn.execute("UPDATE gallery SET sort=? WHERE id=?",
                                         (item.get("sort", 0), item.get("id")))
                        conn.close()
                    return self.send_json({"ok": True})
            if path.startswith("/api/admin/gallery/"):
                gid = self._int_id(path.rsplit("/", 1)[-1])
                if method in ("PUT", "PATCH"):
                    return self.save_gallery(gid)
                if method == "DELETE":
                    conn = db.connect()
                    with conn:
                        conn.execute("DELETE FROM gallery WHERE id=?", (gid,))
                    conn.close()
                    return self.send_json({"ok": True})

            if path == "/api/admin/links":
                if method == "GET":
                    return self.send_json({"items": self.list_links(all_items=True)})
                if method == "POST":
                    return self.save_link(None)
            if path.startswith("/api/admin/links/"):
                lid = self._int_id(path.rsplit("/", 1)[-1])
                if method in ("PUT", "PATCH"):
                    return self.save_link(lid)
                if method == "DELETE":
                    conn = db.connect()
                    with conn:
                        conn.execute("DELETE FROM links WHERE id=?", (lid,))
                    conn.close()
                    return self.send_json({"ok": True})

            if path == "/api/admin/settings" and method == "PUT":
                values = self.json_body()
                if values.get("new_password"):
                    pwd = str(values["new_password"])
                    if len(pwd) < 8:
                        raise ApiError(400, "Пароль короче 8 символов", "new_password")
                    if not db.check_admin_password(str(values.get("current_password", ""))):
                        raise ApiError(400, "Текущий пароль неверен", "current_password")
                    db.set_admin_password(pwd)
                db.save_settings(values)
                return self.send_json({"ok": True, "settings": db.get_settings()})

            if path == "/api/admin/requests" and method == "GET":
                status = (query.get("status") or ["all"])[0]
                return self.send_json({"items": self.list_requests(status)})
            if path.startswith("/api/admin/requests/"):
                rid = self._int_id(path.rsplit("/", 1)[-1])
                if method in ("PUT", "PATCH"):
                    body = self.json_body()
                    conn = db.connect()
                    with conn:
                        if "status" in body:
                            allowed = {"new", "in_progress", "done", "spam"}
                            if body["status"] not in allowed:
                                raise ApiError(400, "Неизвестный статус заявки")
                            conn.execute("UPDATE requests SET status=? WHERE id=?",
                                         (body["status"], rid))
                        if "note" in body:
                            conn.execute("UPDATE requests SET note=? WHERE id=?",
                                         (str(body["note"])[:2000], rid))
                    conn.close()
                    return self.send_json({"ok": True})
                if method == "DELETE":
                    conn = db.connect()
                    with conn:
                        conn.execute("DELETE FROM requests WHERE id=?", (rid,))
                    conn.close()
                    return self.send_json({"ok": True})

            if path == "/api/admin/upload" and method == "POST":
                return self.upload()
            if path == "/api/admin/export" and method == "GET":
                return self.export(query)

            raise ApiError(404, "Неизвестный метод API")

        raise ApiError(404, "Неизвестный метод API")

    @staticmethod
    def _int_id(raw: str) -> int:
        try:
            value = int(raw)
        except ValueError:
            raise ApiError(400, "Некорректный идентификатор")
        if value <= 0:
            raise ApiError(400, "Некорректный идентификатор")
        return value

    # ------------------------------------------------------------ данные сайта

    def site_payload(self) -> dict:
        settings = db.get_settings()
        public = {k: v for k, v in settings.items() if k in PUBLIC_SETTING_KEYS}
        public.setdefault("site_name", "Портфолио")
        return {
            "settings": public,
            "projects": self.list_projects(),
            "gallery": self.list_gallery(),
            "links": self.list_links(),
        }

    def admin_overview(self) -> dict:
        counts = {}
        conn = db.connect()
        for status in ("new", "in_progress", "done", "spam"):
            counts[status] = conn.execute(
                "SELECT COUNT(*) c FROM requests WHERE status=?", (status,)
            ).fetchone()["c"]
        counts["total"] = conn.execute("SELECT COUNT(*) c FROM requests").fetchone()["c"]
        unread = conn.execute(
            "SELECT COUNT(*) c FROM requests WHERE status='new'"
        ).fetchone()["c"]
        conn.close()
        return {
            "settings": db.get_settings(),
            "counts": counts,
            "unread": unread,
            "projects": self.list_projects(all_items=True),
            "gallery": self.list_gallery(all_items=True),
            "links": self.list_links(all_items=True),
            "requests": self.list_requests("all")[:50],
        }

    def list_projects(self, all_items: bool = False) -> list[dict]:
        sql = "SELECT * FROM projects"
        if not all_items:
            sql += " WHERE visible=1"
        sql += " ORDER BY sort ASC, id DESC"
        conn = db.connect()
        rows = conn.execute(sql).fetchall()
        conn.close()
        return [row_to_project(r) for r in rows]

    def list_gallery(self, all_items: bool = False) -> list[dict]:
        sql = "SELECT * FROM gallery"
        if not all_items:
            sql += " WHERE visible=1"
        sql += " ORDER BY sort ASC, id ASC"
        conn = db.connect()
        rows = conn.execute(sql).fetchall()
        conn.close()
        return [{**dict(r), "visible": bool(r["visible"])} for r in rows]

    def list_links(self, all_items: bool = False) -> list[dict]:
        sql = "SELECT * FROM links"
        if not all_items:
            sql += " WHERE visible=1"
        sql += " ORDER BY sort ASC, id ASC"
        conn = db.connect()
        rows = conn.execute(sql).fetchall()
        conn.close()
        return [{**dict(r), "visible": bool(r["visible"])} for r in rows]

    def list_requests(self, status: str) -> list[dict]:
        conn = db.connect()
        if status in ("new", "in_progress", "done", "spam"):
            rows = conn.execute(
                "SELECT * FROM requests WHERE status=? ORDER BY created_at DESC, id DESC",
                (status,),
            ).fetchall()
        else:
            rows = conn.execute(
                "SELECT * FROM requests ORDER BY created_at DESC, id DESC"
            ).fetchall()
        conn.close()
        return [row_to_request(r) for r in rows]

    # ---------------------------------------------------------------- запись

    def save_project(self, pid: int | None) -> None:
        body = self.json_body()
        title = str(body.get("title", "")).strip()
        if not title:
            raise ApiError(400, "Укажите название проекта", "title")
        tags = body.get("tags", [])
        if isinstance(tags, str):
            tags = [t.strip() for t in tags.split(",") if t.strip()]
        tags = [str(t)[:40] for t in tags][:8]
        values = (
            title[:160],
            str(body.get("role", ""))[:160],
            str(body.get("year", ""))[:16],
            str(body.get("description", ""))[:1200],
            str(body.get("cover", ""))[:500],
            str(body.get("url", ""))[:500],
            json.dumps(tags, ensure_ascii=False),
            1 if body.get("visible", True) else 0,
        )
        conn = db.connect()
        with conn:
            if pid:
                conn.execute(
                    """UPDATE projects SET title=?, role=?, year=?, description=?, cover=?,
                       url=?, tags=?, visible=? WHERE id=?""", values + (pid,))
            else:
                sort = conn.execute("SELECT COALESCE(MAX(sort), 0) + 1 s FROM projects").fetchone()["s"]
                conn.execute(
                    """INSERT INTO projects(title, role, year, description, cover, url,
                       tags, visible, sort) VALUES(?,?,?,?,?,?,?,?,?)""", values + (sort,))
                pid = conn.execute("SELECT last_insert_rowid() id").fetchone()["id"]
        conn.close()
        self.send_json({"ok": True, "id": pid})

    def save_gallery(self, gid: int | None) -> None:
        body = self.json_body()
        src = str(body.get("src", "")).strip()
        if not src:
            raise ApiError(400, "Загрузите изображение", "src")
        values = (
            str(body.get("title", ""))[:160],
            str(body.get("caption", ""))[:300],
            src[:500],
            1 if body.get("visible", True) else 0,
        )
        conn = db.connect()
        with conn:
            if gid:
                conn.execute(
                    "UPDATE gallery SET title=?, caption=?, src=?, visible=? WHERE id=?",
                    values + (gid,))
            else:
                sort = conn.execute("SELECT COALESCE(MAX(sort), 0) + 1 s FROM gallery").fetchone()["s"]
                conn.execute(
                    "INSERT INTO gallery(title, caption, src, visible, sort) VALUES(?,?,?,?,?)",
                    values + (sort,))
                gid = conn.execute("SELECT last_insert_rowid() id").fetchone()["id"]
        conn.close()
        self.send_json({"ok": True, "id": gid})

    def save_link(self, lid: int | None) -> None:
        body = self.json_body()
        label = str(body.get("label", "")).strip()
        url = str(body.get("url", "")).strip()
        if not label:
            raise ApiError(400, "Укажите название ссылки", "label")
        if not url:
            raise ApiError(400, "Укажите адрес ссылки", "url")
        if not re.match(r"^(https?://|mailto:|tel:)", url):
            raise ApiError(400, "Ссылка должна начинаться с https://, mailto: или tel:", "url")
        icon = str(body.get("icon", "link"))[:32]
        kind = str(body.get("kind", "social"))[:32]
        values = (label[:80], url[:500], icon, kind, 1 if body.get("visible", True) else 0)
        conn = db.connect()
        with conn:
            if lid:
                conn.execute(
                    "UPDATE links SET label=?, url=?, icon=?, kind=?, visible=? WHERE id=?",
                    values + (lid,))
            else:
                sort = conn.execute("SELECT COALESCE(MAX(sort), 0) + 1 s FROM links").fetchone()["s"]
                conn.execute(
                    "INSERT INTO links(label, url, icon, kind, visible, sort) VALUES(?,?,?,?,?,?)",
                    values + (sort,))
                lid = conn.execute("SELECT last_insert_rowid() id").fetchone()["id"]
        conn.close()
        self.send_json({"ok": True, "id": lid})

    # ---------------------------------------------------------------- заявки

    def client_ip(self) -> str:
        """IP посетителя. За обратным прокси (nginx) берём X-Real-IP,
        но только если соединение пришло с этого же сервера."""
        peer = self.client_address[0]
        if peer in ("127.0.0.1", "::1"):
            for header in ("X-Real-IP", "X-Forwarded-For"):
                value = (self.headers.get(header) or "").split(",")[0].strip()
                if value and re.fullmatch(r"[0-9a-fA-F.:]{2,45}", value):
                    return value
        return peer

    def create_request(self) -> None:
        body = self.json_body()
        name = " ".join(str(body.get("name", "")).split())[:80]
        email = str(body.get("email", "")).strip()[:160]
        message = str(body.get("message", "")).strip()[:4000]
        budget = str(body.get("budget", "")).strip()[:80]

        if body.get("company"):  # honeypot: боту отвечаем как будто всё сохранилось
            return self.send_json({
                "ok": True,
                "id": 0,
                "message": "Спасибо! Заявка сохранена — отвечу в течение рабочего дня.",
            }, 201)

        if len(name) < 2:
            raise ApiError(400, "Напишите, как к вам обращаться", "name")
        if not EMAIL_RE.match(email):
            raise ApiError(400, "Проверьте адрес почты: нужен символ @ и домен", "email")
        if len(message) < 10:
            raise ApiError(400, "Расскажите о задаче чуть подробнее (от 10 символов)", "message")

        ip = self.client_ip()
        conn = db.connect()
        # простая защита от спама: не более 5 заявок с одного IP за 10 минут
        recent = conn.execute(
            "SELECT COUNT(*) c FROM requests WHERE ip=? AND created_at > datetime('now','-10 minutes')",
            (ip,),
        ).fetchone()["c"]
        if recent >= 5:
            conn.close()
            raise ApiError(429, "Слишком много заявок. Попробуйте через несколько минут.")
        with conn:
            cur = conn.execute(
                """INSERT INTO requests(name, email, message, budget, source, ip)
                   VALUES(?,?,?,?,?,?)""",
                (name, email, message, budget, str(body.get("source", "site"))[:40], ip),
            )
            new_id = cur.lastrowid
        conn.close()
        self.send_json({
            "ok": True,
            "id": new_id,
            "message": f"Спасибо, {name.split()[0]}! Заявка №{new_id} сохранена — отвечу в течение рабочего дня.",
        }, 201)

    # -------------------------------------------------------------- файлы/экспорт

    def upload(self) -> None:
        ctype = self.headers.get("Content-Type", "")
        if "multipart/form-data" not in ctype or "boundary=" not in ctype:
            raise ApiError(400, "Ожидалась загрузка файла (multipart/form-data)")
        boundary = ctype.split("boundary=", 1)[1].strip().strip('"')
        raw = self.read_body()
        parts = parse_multipart(raw, boundary)
        if not parts:
            raise ApiError(400, "Файл не получен")
        part = parts[0]
        filename = part.get("filename") or "upload"
        ext = os.path.splitext(filename)[1].lower()
        if ext not in ALLOWED_UPLOAD:
            raise ApiError(400, "Допустимы PNG, JPG, WEBP, GIF, SVG и PDF")
        if len(part["data"]) > MAX_BODY:
            raise ApiError(413, "Файл больше 8 МБ")
        os.makedirs(UPLOAD_DIR, exist_ok=True)
        safe = re.sub(r"[^a-zA-Z0-9._-]", "-", os.path.splitext(filename)[0])[:40]
        fname = f"{int(time.time())}-{secrets.token_hex(4)}-{safe}{ext}"
        with open(os.path.join(UPLOAD_DIR, fname), "wb") as fh:
            fh.write(part["data"])
        self.send_json({"ok": True, "url": f"/uploads/{fname}", "name": filename})

    def export(self, query: dict) -> None:
        fmt = (query.get("format") or ["csv"])[0]
        rows = self.list_requests((query.get("status") or ["all"])[0])
        stamp = time.strftime("%Y-%m-%d")
        if fmt == "json":
            body = json.dumps(rows, ensure_ascii=False, indent=2).encode()
            self.send_body(200, body, "application/json; charset=utf-8", {
                "Content-Disposition": f'attachment; filename="requests-{stamp}.json"'
            })
            return
        labels = {
            "new": "новая", "in_progress": "в работе",
            "done": "завершена", "spam": "спам",
        }
        lines = ["ID;Дата;Имя;Email;Бюджет;Статус;Сообщение;Заметка"]
        for r in rows:
            cells = [
                str(r["id"]), r["created_at"], r["name"], r["email"], r["budget"],
                labels.get(r["status"], r["status"]), r["message"], r["note"],
            ]
            lines.append(";".join(
                '"' + c.replace('"', '""').replace("\n", " ") + '"' for c in cells
            ))
        body = ("\ufeff" + "\n".join(lines)).encode("utf-8")
        self.send_body(200, body, "text/csv; charset=utf-8", {
            "Content-Disposition": f'attachment; filename="requests-{stamp}.csv"'
        })


def parse_multipart(raw: bytes, boundary: str) -> list[dict]:
    """Минимальный разбор multipart/form-data без внешних библиотек."""
    marker = ("--" + boundary).encode()
    parts: list[dict] = []
    for chunk in raw.split(marker):
        chunk = chunk.strip(b"\r\n")
        if not chunk or chunk == b"--":
            continue
        if b"\r\n\r\n" not in chunk:
            continue
        head, data = chunk.split(b"\r\n\r\n", 1)
        data = data.rstrip(b"\r\n")
        try:
            head_text = head.decode("utf-8", "replace")
        except Exception:
            continue
        if 'name="file"' not in head_text and "filename=" not in head_text:
            continue
        m = re.search(r'filename="([^"]*)"', head_text)
        ctype_m = re.search(r"Content-Type:\s*([^\r\n;]+)", head_text)
        parts.append({
            "filename": m.group(1) if m else "",
            "content_type": ctype_m.group(1).strip() if ctype_m else "",
            "data": data,
        })
    return parts


def main() -> None:
    db.init_db()
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    server = ThreadingHTTPServer((HOST, PORT), Handler)
    server.daemon_threads = True
    print(f"Сайт:      http://localhost:{PORT}/")
    print(f"Админка:   http://localhost:{PORT}/admin")
    print(f"База:      {db.DB_PATH}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nОстановлено.")
    finally:
        server.server_close()


if __name__ == "__main__":
    main()
