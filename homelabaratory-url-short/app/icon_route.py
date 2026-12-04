"""
Иконка приложения для Python-сервисов (aiohttp и Flask).

Контракт совпадает с icon-route.js:
  GET    /api/app-icon          — текущая иконка (своя или стандартная)
  POST   /api/app-icon          — загрузка {"data": "data:image/png;base64,..."}
  DELETE /api/app-icon          — вернуть стандартную
  GET    /manifest.webmanifest  — манифест PWA
"""
import base64
import json
from pathlib import Path

PNG_PREFIX = "data:image/png;base64,"
PNG_SIG = b"\x89PNG"
MAX_BYTES = 2 * 1024 * 1024


def _mime(data: bytes) -> str:
    if data[:4] == PNG_SIG:
        return "image/png"
    if data[:2] == b"\xff\xd8":
        return "image/jpeg"
    if data[:4] == b"RIFF":
        return "image/webp"
    return "application/octet-stream"


class IconStore:
    def __init__(self, data_dir, static_dir, app_name, short_name=None,
                 theme_color="#1f2937", background_color="#12161c"):
        self.data_dir = Path(data_dir)
        self.data_dir.mkdir(parents=True, exist_ok=True)
        self.custom = self.data_dir / "app-icon.png"
        self.default = Path(static_dir) / "default-icon.png"
        self.app_name = app_name
        self.short_name = short_name or app_name
        self.theme_color = theme_color
        self.background_color = background_color

    def current(self):
        path = self.custom if self.custom.exists() else self.default
        data = path.read_bytes()
        return data, _mime(data)

    def save_from_data_url(self, data):
        if not isinstance(data, str) or not data.startswith(PNG_PREFIX):
            raise ValueError("Нужна картинка в формате PNG")
        raw = base64.b64decode(data[len(PNG_PREFIX):])
        if raw[:4] != PNG_SIG:
            raise ValueError("Файл повреждён")
        if len(raw) > MAX_BYTES:
            raise ValueError("Картинка больше 2 МБ")
        tmp = self.custom.with_suffix(".tmp")
        tmp.write_bytes(raw)
        tmp.replace(self.custom)

    def reset(self):
        self.custom.unlink(missing_ok=True)

    def manifest(self):
        return {
            "name": self.app_name,
            "short_name": self.short_name,
            "start_url": "/",
            "scope": "/",
            "display": "standalone",
            "background_color": self.background_color,
            "theme_color": self.theme_color,
            "icons": [{"src": "/api/app-icon", "sizes": "512x512"}],
        }


def register_aiohttp(app, store: IconStore, static_dir):
    """Добавляет маршруты в aiohttp-приложение. Application должен быть создан с client_max_size >= 4 МБ."""
    from aiohttp import web

    async def get_icon(request):
        data, mime = store.current()
        return web.Response(body=data, content_type=mime, headers={"Cache-Control": "no-cache"})

    async def post_icon(request):
        try:
            body = await request.json()
            store.save_from_data_url(body.get("data"))
        except ValueError as e:
            return web.json_response({"error": str(e)}, status=400)
        return web.json_response({"ok": True})

    async def delete_icon(request):
        store.reset()
        return web.json_response({"ok": True})

    async def manifest(request):
        return web.Response(text=json.dumps(store.manifest(), ensure_ascii=False),
                            content_type="application/manifest+json", charset="utf-8",
                            headers={"Cache-Control": "no-cache"})

    app.router.add_get("/api/app-icon", get_icon)
    app.router.add_post("/api/app-icon", post_icon)
    app.router.add_delete("/api/app-icon", delete_icon)
    app.router.add_get("/manifest.webmanifest", manifest)
    app.router.add_static("/static/", path=str(static_dir))


def register_flask(app, store: IconStore):
    """Добавляет маршруты во Flask-приложение."""
    from flask import Response, jsonify, request

    @app.get("/api/app-icon")
    def get_icon():
        data, mime = store.current()
        return Response(data, mimetype=mime, headers={"Cache-Control": "no-cache"})

    @app.post("/api/app-icon")
    def post_icon():
        try:
            store.save_from_data_url((request.get_json(silent=True) or {}).get("data"))
        except ValueError as e:
            return jsonify(error=str(e)), 400
        return jsonify(ok=True)

    @app.delete("/api/app-icon")
    def delete_icon():
        store.reset()
        return jsonify(ok=True)

    @app.get("/manifest.webmanifest")
    def manifest():
        return Response(json.dumps(store.manifest(), ensure_ascii=False),
                        mimetype="application/manifest+json", headers={"Cache-Control": "no-cache"})
