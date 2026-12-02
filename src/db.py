"""Слой данных: SQLite, схема, сиды. Только стандартная библиотека."""
from __future__ import annotations

import hashlib
import json
import os
import secrets
import sqlite3
import time

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
ROOT_DIR = os.path.dirname(BASE_DIR)
DB_PATH = os.environ.get("PORTFOLIO_DB", os.path.join(ROOT_DIR, "data", "portfolio.db"))

SCHEMA = """
CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS projects (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    title       TEXT NOT NULL,
    role        TEXT NOT NULL DEFAULT '',
    year        TEXT NOT NULL DEFAULT '',
    description TEXT NOT NULL DEFAULT '',
    cover       TEXT NOT NULL DEFAULT '',
    url         TEXT NOT NULL DEFAULT '',
    tags        TEXT NOT NULL DEFAULT '[]',
    visible     INTEGER NOT NULL DEFAULT 1,
    sort        INTEGER NOT NULL DEFAULT 0,
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS gallery (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    title      TEXT NOT NULL DEFAULT '',
    caption    TEXT NOT NULL DEFAULT '',
    src        TEXT NOT NULL DEFAULT '',
    visible    INTEGER NOT NULL DEFAULT 1,
    sort       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS links (
    id      INTEGER PRIMARY KEY AUTOINCREMENT,
    label   TEXT NOT NULL,
    url     TEXT NOT NULL,
    icon    TEXT NOT NULL DEFAULT 'link',
    kind    TEXT NOT NULL DEFAULT 'social',
    visible INTEGER NOT NULL DEFAULT 1,
    sort    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS requests (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    email      TEXT NOT NULL,
    message    TEXT NOT NULL,
    budget     TEXT NOT NULL DEFAULT '',
    source     TEXT NOT NULL DEFAULT 'site',
    status     TEXT NOT NULL DEFAULT 'new',
    note       TEXT NOT NULL DEFAULT '',
    ip         TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
    token      TEXT PRIMARY KEY,
    created_at REAL NOT NULL,
    expires_at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_requests_status ON requests(status, created_at DESC);
"""

DEFAULT_SETTINGS = {
    "site_name": "Марина Орлова",
    "site_role": "Дизайнер интерфейсов и айдентики",
    "site_city": "Новосибирск · работаю удалённо",
    "portrait": "/static/assets/img/portrait.svg",
    "about_photo": "/static/assets/img/photo/workspace.jpg",
    "hero_kicker": "Портфолио · 2026",
    "hero_title": "Собираю интерфейсы,\nв которые верится с первого экрана",
    "hero_lead": (
        "Меня зовут Марина. Восемь лет проектирую цифровые продукты: от вывески "
        "маленькой кофейни до личных кабинетов банковских сервисов. Верю, что дизайн — "
        "это не украшение, а способ сделать сложное очевидным. Работаю на стыке "
        "исследований и вёрстки: рисую прототипы, собираю дизайн-систему и довожу "
        "продукт до рабочего релиза вместе с разработчиками."
    ),
    "about_title": "Дизайн как ремесло, а не как картинка",
    "about_text": (
        "Начинала с вёрстки лендингов в 2017 году, поэтому хорошо знаю, где заканчивается "
        "красивая картинка и начинается работающий продукт. Последние годы веду "
        "проекты целиком: беру интервью у пользователей, раскладываю сценарии, собираю "
        "прототип в Figma, проверяю его на людях и передаю в разработку с понятной "
        "дизайн-системой. Люблю сдержанную типографику, тёплые нейтральные оттенки "
        "и интерфейсы, в которых есть место тишине."
    ),
    "about_signature": "Марина Орлова",
    "stat_years": "8",
    "stat_projects": "47",
    "stat_clients": "23",
    "stat_awards": "4",
    "email": "hello@orlova.design",
    "phone": "+7 913 555-14-27",
    "telegram": "@orlova_design",
    "address": "Новосибирск, ул. Ленина, 12",
    "site_url": "http://localhost:8080",
    "footer_note": "Портфолио собрано вручную: HTML, CSS, JavaScript и Python на бэкенде.",
    "service_1_title": "Продуктовый дизайн",
    "service_1_text": "Исследование, сценарии, прототипы и дизайн-система для веб-сервисов и мобильных приложений.",
    "service_2_title": "Айдентика",
    "service_2_text": "Логотип, палитра, типографика и гайдлайн — цельный образ бренда на всех носителях.",
    "service_3_title": "Сайты и лендинги",
    "service_3_text": "Смысловая структура, дизайн и вёрстка. Отдаю готовый адаптивный сайт, а не только макет.",
}

SEED_PROJECTS = [
    {
        "title": "Terra — банк для фрилансеров",
        "role": "Продуктовый дизайн · дизайн-система",
        "year": "2025",
        "description": "Личный кабинет и мобильное приложение: счета, налоги, выплаты по договорам. Собрала 62 экрана и библиотеку компонентов на 140 токенов.",
        "cover": "/static/assets/img/works/terra.svg",
        "url": "https://example.com/terra",
        "tags": ["Fintech", "Design System", "Mobile"],
    },
    {
        "title": "Кофейня «Полдень»",
        "role": "Айдентика · упаковка · сайт",
        "year": "2025",
        "description": "Айдентика городской кофейни: знак, палитра, стаканы, вывеска и одностраничный сайт с меню и картой.",
        "cover": "/static/assets/img/works/polden.svg",
        "url": "https://example.com/polden",
        "tags": ["Branding", "Web", "Print"],
    },
    {
        "title": "Atlas — аналитика для агентств",
        "role": "UX/UI · исследование",
        "year": "2024",
        "description": "Дашборд, который читают без обучения. Пять глубинных интервью, две итерации прототипа, рост удержания на 19%.",
        "cover": "/static/assets/img/works/atlas.svg",
        "url": "https://example.com/atlas",
        "tags": ["SaaS", "Dashboard", "UX"],
    },
    {
        "title": "Тихий дом — книжная серия",
        "role": "Типографика · вёрстка",
        "year": "2024",
        "description": "Обложки и внутренние блоки для серии нон-фикшн о медленной жизни. Модульная сетка, два шрифта, три цвета.",
        "cover": "/static/assets/img/works/tihiy-dom.svg",
        "url": "",
        "tags": ["Editorial", "Type"],
    },
]

SEED_GALLERY = [
    {"title": "Terra / экраны", "caption": "Дизайн-система и ключевые сценарии личного кабинета", "src": "/static/assets/img/works/terra.svg"},
    {"title": "Полдень / знак", "caption": "Логотип кофейни: солнце в чашке, собранное из двух дуг", "src": "/static/assets/img/works/polden.svg"},
    {"title": "Atlas / дашборд", "caption": "Плотный экран аналитики с акцентом на одном действии", "src": "/static/assets/img/works/atlas.svg"},
    {"title": "Тихий дом / обложки", "caption": "Серия из четырёх книг в единой модульной сетке", "src": "/static/assets/img/works/tihiy-dom.svg"},
    {"title": "Плакаты / серия «Форма и шум»", "caption": "Эксперимент с сеткой, зерном и типографикой", "src": "/static/assets/img/works/plakaty.svg"},
]

SEED_LINKS = [
    {"label": "GitHub", "url": "https://github.com/orlova-design", "icon": "github", "kind": "code"},
    {"label": "Behance", "url": "https://behance.net/orlovadesign", "icon": "behance", "kind": "social"},
    {"label": "Telegram", "url": "https://t.me/orlova_design", "icon": "telegram", "kind": "social"},
    {"label": "Dribbble", "url": "https://dribbble.com/orlova", "icon": "dribbble", "kind": "social"},
    {"label": "Почта", "url": "mailto:hello@orlova.design", "icon": "mail", "kind": "contact"},
]


def connect() -> sqlite3.Connection:
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    conn = sqlite3.connect(DB_PATH, timeout=15)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    conn.execute("PRAGMA foreign_keys=ON")
    return conn


def hash_password(password: str, salt: str | None = None) -> str:
    salt = salt or secrets.token_hex(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), 240_000)
    return f"pbkdf2_sha256$240000${salt}${dk.hex()}"


def verify_password(password: str, stored: str) -> bool:
    try:
        algo, iters, salt, digest = stored.split("$")
    except ValueError:
        return False
    if algo != "pbkdf2_sha256":
        return False
    dk = hashlib.pbkdf2_hmac("sha256", password.encode(), bytes.fromhex(salt), int(iters))
    return secrets.compare_digest(dk.hex(), digest)


def init_db() -> None:
    conn = connect()
    with conn:
        conn.executescript(SCHEMA)
        # Пароль администратора: из окружения или дефолтный (см. README).
        if not conn.execute("SELECT 1 FROM settings WHERE key='admin_password'").fetchone():
            pwd = os.environ.get("ADMIN_PASSWORD", "orlova2026")
            conn.execute(
                "INSERT INTO settings(key, value) VALUES('admin_password', ?)",
                (hash_password(pwd),),
            )
        for key, value in DEFAULT_SETTINGS.items():
            conn.execute(
                "INSERT OR IGNORE INTO settings(key, value) VALUES(?, ?)", (key, value)
            )
        if not conn.execute("SELECT 1 FROM projects").fetchone():
            for i, p in enumerate(SEED_PROJECTS):
                conn.execute(
                    """INSERT INTO projects(title, role, year, description, cover, url, tags, sort)
                       VALUES(?,?,?,?,?,?,?,?)""",
                    (p["title"], p["role"], p["year"], p["description"], p["cover"],
                     p["url"], json.dumps(p["tags"], ensure_ascii=False), i),
                )
        if not conn.execute("SELECT 1 FROM gallery").fetchone():
            for i, g in enumerate(SEED_GALLERY):
                conn.execute(
                    "INSERT INTO gallery(title, caption, src, sort) VALUES(?,?,?,?)",
                    (g["title"], g["caption"], g["src"], i),
                )
        if not conn.execute("SELECT 1 FROM links").fetchone():
            for i, l in enumerate(SEED_LINKS):
                conn.execute(
                    "INSERT INTO links(label, url, icon, kind, sort) VALUES(?,?,?,?,?)",
                    (l["label"], l["url"], l["icon"], l["kind"], i),
                )
    conn.close()


# ---------- настройки ----------

def get_settings() -> dict:
    conn = connect()
    rows = conn.execute("SELECT key, value FROM settings").fetchall()
    conn.close()
    data = {r["key"]: r["value"] for r in rows}
    data.pop("admin_password", None)
    return data


def save_settings(values: dict) -> None:
    conn = connect()
    with conn:
        for key, value in values.items():
            if key in ("admin_password", "id"):
                continue
            conn.execute(
                "INSERT INTO settings(key, value) VALUES(?, ?) "
                "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
                (str(key), str(value)),
            )
    conn.close()


def set_admin_password(password: str) -> None:
    conn = connect()
    with conn:
        conn.execute(
            "INSERT INTO settings(key, value) VALUES('admin_password', ?) "
            "ON CONFLICT(key) DO UPDATE SET value=excluded.value",
            (hash_password(password),),
        )
    conn.close()


def check_admin_password(password: str) -> bool:
    conn = connect()
    row = conn.execute("SELECT value FROM settings WHERE key='admin_password'").fetchone()
    conn.close()
    return bool(row) and verify_password(password, row["value"])


# ---------- сессии ----------

def create_session(ttl: int = 60 * 60 * 12) -> str:
    token = secrets.token_urlsafe(32)
    now = time.time()
    conn = connect()
    with conn:
        conn.execute("DELETE FROM sessions WHERE expires_at < ?", (now,))
        conn.execute(
            "INSERT INTO sessions(token, created_at, expires_at) VALUES(?,?,?)",
            (token, now, now + ttl),
        )
    conn.close()
    return token


def session_valid(token: str | None) -> bool:
    if not token:
        return False
    conn = connect()
    row = conn.execute(
        "SELECT expires_at FROM sessions WHERE token=?", (token,)
    ).fetchone()
    conn.close()
    return bool(row) and row["expires_at"] > time.time()


def destroy_session(token: str | None) -> None:
    if not token:
        return
    conn = connect()
    with conn:
        conn.execute("DELETE FROM sessions WHERE token=?", (token,))
    conn.close()
