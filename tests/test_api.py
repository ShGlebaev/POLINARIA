"""Регрессионные проверки API портфолио.

Запуск (сервер уже поднят):
    python3 tests/test_api.py
    BASE_URL=http://localhost:8080 python3 tests/test_api.py

Создаёт тестовые заявки/записи и удаляет их за собой там, где это возможно.
"""
import json
import urllib.request
import urllib.error
import http.cookiejar
import uuid

import os

BASE = os.environ.get("BASE_URL", "http://localhost:8080").rstrip("/")
cj = http.cookiejar.CookieJar()
opener = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(cj))

def call(method, path, data=None, headers=None, raw=None):
    body = raw
    hdrs = headers or {}
    if data is not None:
        body = json.dumps(data).encode()
        hdrs["Content-Type"] = "application/json"
    req = urllib.request.Request(BASE + path, data=body, method=method, headers=hdrs)
    try:
        with opener.open(req) as r:
            text = r.read()
            ctype = r.headers.get("Content-Type", "")
            try:
                parsed = json.loads(text) if "json" in ctype else text[:200]
            except Exception:
                parsed = text[:200]
            return r.status, parsed, dict(r.headers)
    except urllib.error.HTTPError as e:
        text = e.read()
        try:
            parsed = json.loads(text)
        except Exception:
            parsed = text[:300]
        return e.code, parsed, dict(e.headers)

def check(name, cond, info=""):
    print(("PASS " if cond else "FAIL ") + name + ("" if cond else f"  -> {info}"))
    return cond

ok = True

# 0) anon must be blocked
st, body, _ = call("GET", "/api/admin/overview")
ok &= check("anon blocked", st == 401, (st, body))

# 1) login
st, body, hdrs = call("POST", "/api/login", {"password": os.environ.get("ADMIN_PASSWORD", "orlova2026")})
ok &= check("login", st == 200 and body.get("ok"), (st, body))
ok &= check("cookie set", any(c.name for c in cj), list(cj))

# 2) bad login
badj = http.cookiejar.CookieJar()
bad = urllib.request.build_opener(urllib.request.HTTPCookieProcessor(badj))
req = urllib.request.Request(BASE + "/api/login", data=json.dumps({"password": "nope-wrong"}).encode(),
                             headers={"Content-Type": "application/json"}, method="POST")
try:
    with bad.open(req) as r:
        st = r.status
except urllib.error.HTTPError as e:
    st = e.code
ok &= check("bad login 401", st == 401, st)

# 3) public site
st, body, _ = call("GET", "/api/site")
ok &= check("site payload", st == 200 and "projects" in body and "gallery" in body, st)

# 4) public request
uid = uuid.uuid4().hex[:6]
st, body, _ = call("POST", "/api/requests", {
    "name": "Тест Заявка",
    "email": f"test{uid}@example.com",
    "message": "Проверка сохранения заявки через API.",
    "company": "",
})
ok &= check("create request", st == 201 or (st == 200 and body.get("ok")), (st, body))
rid = body.get("id") or body.get("request", {}).get("id")

# 5) validation
st, body, _ = call("POST", "/api/requests", {"name": "", "email": "bad", "message": ""})
ok &= check("validation 400", bool(st == 400 and body.get("field")), (st, body))

# 6) honeypot
st, body, _ = call("POST", "/api/requests", {"name": "Bot", "email": "bot@x.ru",
                                            "message": "spam", "company": "ACME"})
ok &= check("honeypot silently ok", st < 400, (st, body))

# 7) admin list requests
st, body, _ = call("GET", "/api/admin/requests")
ok &= check("list requests", st == 200 and isinstance(body.get("items"), list), st)

# 8) patch request
if rid:
    st, body, _ = call("PATCH", f"/api/admin/requests/{rid}", {"status": "in_progress", "note": "взят в работу"})
    ok &= check("patch request", st == 200 and body.get("ok"), (st, body))
    st, body, _ = call("PATCH", f"/api/admin/requests/{rid}", {"status": "bogus"})
    ok &= check("bad status rejected", st == 400, (st, body))

# 9) projects CRUD
st, body, _ = call("GET", "/api/admin/projects")
ok &= check("list projects", st == 200 and len(body["items"]) >= 4, st)
st, body, _ = call("POST", "/api/admin/projects", {
    "title": "Тестовый проект", "category": "UI", "year": "2026",
    "summary": "Описание", "cover": "/static/assets/img/works/terra.svg",
    "link": "", "tags": "web, ui", "sort": 99,
})
ok &= check("create project", st == 200 and body.get("ok"), (st, body))
pid = body.get("id")
if pid:
    st, body, _ = call("PUT", f"/api/admin/projects/{pid}", {"title": "Тестовый 2", "category": "UI",
                                                             "year": "2026", "summary": "s", "tags": "web"})
    ok &= check("update project", st == 200 and body.get("ok"), (st, body))
    st, body, _ = call("DELETE", f"/api/admin/projects/{pid}")
    ok &= check("delete project", st == 200 and body.get("ok"), (st, body))

# 10) gallery CRUD
st, body, _ = call("GET", "/api/admin/gallery")
ok &= check("list gallery", st == 200 and len(body["items"]) >= 5, st)
st, body, _ = call("POST", "/api/admin/gallery", {
    "title": "Тест", "caption": "c", "src": "/static/assets/img/works/plakaty.svg", "visible": True,
})
ok &= check("create gallery", st == 200 and body.get("ok"), (st, body))
gid = body.get("id")
if gid:
    st, body, _ = call("DELETE", f"/api/admin/gallery/{gid}")
    ok &= check("delete gallery", st == 200 and body.get("ok"), (st, body))

# 11) links CRUD
st, body, _ = call("GET", "/api/admin/links")
ok &= check("list links", st == 200 and len(body["items"]) >= 5, st)
st, body, _ = call("POST", "/api/admin/links", {"label": "Тест", "url": "https://example.com",
                                                "icon": "link", "visible": 1, "sort": 99})
ok &= check("create link", st == 200 and body.get("ok"), (st, body))
lid = body.get("id")
if lid:
    st, body, _ = call("DELETE", f"/api/admin/links/{lid}")
    ok &= check("delete link", st == 200 and body.get("ok"), (st, body))
st, body, _ = call("POST", "/api/admin/links", {"label": "X", "url": "javascript:alert(1)"})
ok &= check("bad url rejected", st == 400, (st, body))

# 12) settings
st, body, _ = call("GET", "/api/admin/overview")
ok &= check("overview", st == 200 and "settings" in body, st)
settings = {k: v for k, v in body["settings"].items() if isinstance(v, str)}
st, body, _ = call("PUT", "/api/admin/settings", settings)
ok &= check("save settings", st == 200 and body.get("ok"), (st, body))
st, body, _ = call("PUT", "/api/admin/settings",
                   {"current_password": "wrong", "new_password": "12345678"})
ok &= check("password needs current", st == 400, (st, body))

# 13) export
for fmt, want in (("csv", "text/csv"), ("json", "application/json")):
    st, body, hdrs = call("GET", f"/api/admin/export?format={fmt}")
    ok &= check(f"export {fmt}", st == 200 and want in hdrs.get("Content-Type", ""), (st, hdrs.get("Content-Type")))

# 14) upload
boundary = "----test" + uuid.uuid4().hex
payload = (b"--" + boundary.encode() + b"\r\n"
           b'Content-Disposition: form-data; name="file"; filename="pixel.svg"\r\n'
           b"Content-Type: image/svg+xml\r\n\r\n"
           b'<svg xmlns="http://www.w3.org/2000/svg" width="8" height="8"></svg>\r\n'
           b"--" + boundary.encode() + b"--\r\n")
st, body, _ = call("POST", "/api/admin/upload", raw=payload,
                   headers={"Content-Type": "multipart/form-data; boundary=" + boundary})
ok &= check("upload svg", st == 200 and body.get("url", "").startswith("/uploads/"), (st, body))
if body.get("url"):
    req = urllib.request.Request(BASE + body["url"], method="GET")
    try:
        with urllib.request.urlopen(req) as r:
            check("uploaded file served", r.status == 200, r.status)
    except Exception as e:
        ok = False
        print("FAIL uploaded file served", e)
    # локальный прогон: убираем тестовый файл с диска (внешний сервер чистить не будем)
    up = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))),
                      "src", "static", "uploads", os.path.basename(body["url"]))
    try:
        os.remove(up)
    except OSError:
        pass

# 14b) уборка: удаляем заявки, созданные этим прогоном
st, body, _ = call("GET", "/api/admin/requests")
if st == 200:
    for item in body.get("items", []):
        if str(item.get("email", "")).startswith("test") and item["email"].endswith("@example.com"):
            call("DELETE", f"/api/admin/requests/{item['id']}")

# 15) logout
st, body, _ = call("POST", "/api/logout")
ok &= check("logout", st == 200, st)
st, body, _ = call("GET", "/api/admin/overview")
ok &= check("after logout blocked", st == 401, (st, body))

print("\nRESULT:", "ALL OK" if ok else "SOME FAILURES")
