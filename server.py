#!/usr/bin/env python3
"""Local static + CMS persistence server for SVVK website."""

import base64
import hmac
import hashlib
import json
import os
import re
import secrets
import shutil
import sys
import threading
import time
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT_DIR = os.path.dirname(os.path.abspath(__file__))
SEED_DATA_FILE = os.path.join(ROOT_DIR, "assets", "data", "site-content.json")
DATA_ROOT = os.path.abspath(os.environ.get("SVVK_DATA_DIR", ROOT_DIR))

DATA_FILE = os.path.join(DATA_ROOT, "assets", "data", "site-content.json")
AUTH_FILE = os.path.join(DATA_ROOT, "assets", "data", "admin-auth.json")
ENQUIRIES_FILE = os.path.join(DATA_ROOT, "assets", "data", "enquiries.json")
UPLOAD_DIR = os.path.join(DATA_ROOT, "assets", "images", "uploads")
DOC_UPLOAD_DIR = os.path.join(DATA_ROOT, "assets", "documents", "uploads")

ALLOWED_EXTS = {".jpg", ".jpeg", ".png", ".webp", ".gif"}
ALLOWED_DOC_EXTS = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}
MAX_UPLOAD_BYTES = 12 * 1024 * 1024  # 12 MB
MAX_DOC_BYTES = 15 * 1024 * 1024  # 15 MB
ACTIVE_TOKENS = {}  # token -> expiry_ts
DATA_LOCK = threading.Lock()


def _load_enquiries() -> list:
    if not os.path.exists(ENQUIRIES_FILE):
        return []
    with open(ENQUIRIES_FILE, "r", encoding="utf-8") as f:
        data = json.load(f)
    return data if isinstance(data, list) else []


def _save_enquiries(items: list):
    os.makedirs(os.path.dirname(ENQUIRIES_FILE), exist_ok=True)
    tmp_path = ENQUIRIES_FILE + ".tmp"
    with open(tmp_path, "w", encoding="utf-8") as f:
        json.dump(items, f, ensure_ascii=False, indent=2)
    os.replace(tmp_path, ENQUIRIES_FILE)


def _hash_passcode(passcode: str, salt: str) -> str:
    return hashlib.sha256(f"{salt}:{passcode}".encode("utf-8")).hexdigest()


def _ensure_data_seed():
    if not os.path.exists(DATA_FILE) and os.path.exists(SEED_DATA_FILE):
        os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
        shutil.copy2(SEED_DATA_FILE, DATA_FILE)


def _ensure_auth_file():
    os.makedirs(os.path.dirname(AUTH_FILE), exist_ok=True)
    if not os.path.exists(AUTH_FILE):
        salt = secrets.token_hex(16)
        default_code = os.environ.get("ADMIN_PASSCODE", "svvk2026")
        cfg = {"salt": salt, "hash": _hash_passcode(default_code, salt)}
        with open(AUTH_FILE, "w", encoding="utf-8") as f:
            json.dump(cfg, f, indent=2)


def _verify_passcode(passcode: str) -> bool:
    _ensure_auth_file()
    with open(AUTH_FILE, "r", encoding="utf-8") as f:
        cfg = json.load(f)
    candidate = _hash_passcode(passcode, cfg["salt"])
    return hmac.compare_digest(candidate, cfg["hash"])


def _update_passcode(new_passcode: str):
    salt = secrets.token_hex(16)
    cfg = {"salt": salt, "hash": _hash_passcode(new_passcode, salt)}
    with open(AUTH_FILE, "w", encoding="utf-8") as f:
        json.dump(cfg, f, indent=2)


def _is_authorized(headers) -> bool:
    token = headers.get("X-Admin-Token", "").strip()
    if not token:
        return False
    exp = ACTIVE_TOKENS.get(token)
    if not exp or exp < time.time():
        ACTIVE_TOKENS.pop(token, None)
        return False
    return True


class SVVKHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=ROOT_DIR, **kwargs)

    def translate_path(self, path):
        clean_path = path.split("?", 1)[0].split("#", 1)[0]
        if DATA_ROOT != ROOT_DIR and (
            clean_path.startswith("/assets/images/uploads/")
            or clean_path.startswith("/assets/documents/uploads/")
            or clean_path == "/assets/data/site-content.json"
        ):
            rel = clean_path.lstrip("/")
            candidate = os.path.abspath(os.path.join(DATA_ROOT, rel))
            if candidate.startswith(DATA_ROOT + os.sep) and os.path.exists(candidate):
                return candidate
        return super().translate_path(path)

    def end_headers(self):
        # Prevent stale caching on JSON CMS data, CSS, and JS assets
        if (
            self.path.startswith("/assets/data/")
            or self.path.startswith("/assets/css/")
            or self.path.startswith("/assets/js/")
            or self.path.startswith("/api/")
        ):
            self.send_header("Cache-Control", "no-store, no-cache, must-revalidate")
        super().end_headers()

    def _send_json(self, code: int, payload: dict):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0 or length > MAX_DOC_BYTES * 2:
            raise ValueError("Invalid request body length")
        raw = self.rfile.read(length)
        return json.loads(raw.decode("utf-8"))

    def do_GET(self):
        if self.path == "/api/content" or self.path.startswith("/api/content?"):
            try:
                with open(DATA_FILE, "r", encoding="utf-8") as f:
                    data = json.load(f)
                self._send_json(HTTPStatus.OK, data)
            except Exception as exc:
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"error": str(exc)})
            return
        if self.path == "/api/health":
            self._send_json(HTTPStatus.OK, {"ok": True, "mode": "cms-server"})
            return
        if self.path == "/api/enquiries" or self.path.startswith("/api/enquiries?"):
            if not _is_authorized(self.headers):
                self._send_json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "Unauthorized"})
                return
            try:
                with DATA_LOCK:
                    items = _load_enquiries()
                self._send_json(HTTPStatus.OK, {"ok": True, "enquiries": items})
            except Exception as exc:
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)})
            return
        super().do_GET()

    def do_POST(self):
        if self.path == "/api/enquiries":
            try:
                body = self._read_json_body()
                parent_name = str(body.get("parentName", "")).strip()
                phone = str(body.get("phone", "")).strip()
                child_name = str(body.get("childName", "")).strip()
                grade = str(body.get("grade", "")).strip()
                email = str(body.get("email", "")).strip()
                message = str(body.get("message", "")).strip()
                source = str(body.get("source", "website")).strip()

                if not parent_name or not phone or not child_name or not grade:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Please fill in all required fields."})
                    return

                digits = re.sub(r"\D", "", phone)
                if len(digits) < 7 or len(digits) > 15:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Please enter a valid phone number."})
                    return

                entry_id = f"enq-{int(time.time() * 1000)}-{secrets.token_hex(2)}"
                ref_code = f"SVVK-{secrets.token_hex(3).upper()}"
                record = {
                    "id": entry_id,
                    "refCode": ref_code,
                    "parentName": parent_name[:120],
                    "phone": phone[:30],
                    "childName": child_name[:120],
                    "grade": grade[:60],
                    "email": email[:120],
                    "message": message[:1000],
                    "source": source[:40],
                    "status": "new",
                    "notes": "",
                    "createdAt": datetime.now(timezone.utc).isoformat()
                }
                with DATA_LOCK:
                    items = _load_enquiries()
                    items.insert(0, record)
                    _save_enquiries(items)
                self._send_json(HTTPStatus.OK, {"ok": True, "enquiry": record})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if self.path == "/api/auth":
            try:
                body = self._read_json_body()
                passcode = str(body.get("passcode", ""))
                if not _verify_passcode(passcode):
                    self._send_json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "Invalid admin passcode"})
                    return
                token = secrets.token_urlsafe(32)
                ACTIVE_TOKENS[token] = time.time() + 12 * 3600
                self._send_json(HTTPStatus.OK, {"ok": True, "token": token})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if not _is_authorized(self.headers):
            self._send_json(HTTPStatus.UNAUTHORIZED, {"ok": False, "error": "Unauthorized. Please sign in to Admin."})
            return

        if self.path == "/api/change-passcode":
            try:
                body = self._read_json_body()
                new_code = str(body.get("newPasscode", "")).strip()
                if len(new_code) < 4:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Passcode must be at least 4 characters."})
                    return
                _update_passcode(new_code)
                self._send_json(HTTPStatus.OK, {"ok": True})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if self.path == "/api/content":
            try:
                body = self._read_json_body()
                if not isinstance(body, dict) or "site" not in body:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid content payload"})
                    return
                os.makedirs(os.path.dirname(DATA_FILE), exist_ok=True)
                tmp_path = DATA_FILE + ".tmp"
                with open(tmp_path, "w", encoding="utf-8") as f:
                    json.dump(body, f, ensure_ascii=False, indent=2)
                os.replace(tmp_path, DATA_FILE)
                self._send_json(HTTPStatus.OK, {"ok": True})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if self.path == "/api/upload-photo":
            try:
                body = self._read_json_body()
                filename = str(body.get("filename", "photo.jpg"))
                data_url = str(body.get("dataUrl", ""))
                if "," not in data_url or not data_url.startswith("data:image/"):
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid image data"})
                    return

                header, b64 = data_url.split(",", 1)
                raw = base64.b64decode(b64)
                if len(raw) > MAX_UPLOAD_BYTES:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "File exceeds 12 MB limit"})
                    return

                base_name = os.path.basename(filename)
                stem, ext = os.path.splitext(base_name)
                ext = ext.lower()
                if ext not in ALLOWED_EXTS:
                    if "png" in header:
                        ext = ".png"
                    elif "webp" in header:
                        ext = ".webp"
                    else:
                        ext = ".jpg"

                safe_stem = re.sub(r"[^a-zA-Z0-9_-]", "-", stem).strip("-") or "upload"
                final_name = f"{int(time.time())}-{safe_stem}{ext}"
                os.makedirs(UPLOAD_DIR, exist_ok=True)
                dest = os.path.join(UPLOAD_DIR, final_name)
                with open(dest, "wb") as f:
                    f.write(raw)

                rel_path = f"assets/images/uploads/{final_name}"
                self._send_json(HTTPStatus.OK, {"ok": True, "path": rel_path})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if self.path == "/api/upload-document":
            try:
                body = self._read_json_body()
                filename = str(body.get("filename", "document.pdf"))
                data_url = str(body.get("dataUrl", ""))
                if "," not in data_url or not (
                    data_url.startswith("data:application/pdf")
                    or data_url.startswith("data:image/")
                ):
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Please upload a PDF or image file."})
                    return

                header, b64 = data_url.split(",", 1)
                raw = base64.b64decode(b64)
                if len(raw) > MAX_DOC_BYTES:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Document exceeds 15 MB limit"})
                    return

                base_name = os.path.basename(filename)
                stem, ext = os.path.splitext(base_name)
                ext = ext.lower()
                if ext not in ALLOWED_DOC_EXTS:
                    ext = ".pdf" if "pdf" in header else ".jpg"

                safe_stem = re.sub(r"[^a-zA-Z0-9_-]", "-", stem).strip("-") or "document"
                final_name = f"{int(time.time())}-{safe_stem}{ext}"
                os.makedirs(DOC_UPLOAD_DIR, exist_ok=True)
                dest = os.path.join(DOC_UPLOAD_DIR, final_name)
                with open(dest, "wb") as f:
                    f.write(raw)

                rel_path = f"assets/documents/uploads/{final_name}"
                self._send_json(HTTPStatus.OK, {"ok": True, "path": rel_path})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if self.path == "/api/delete-photo":
            try:
                body = self._read_json_body()
                rel_path = str(body.get("path", "")).replace("\\", "/").lstrip("/")
                if not rel_path.startswith("assets/images/uploads/"):
                    # Built-in assets are removed from site-content.json without deleting original repo files
                    self._send_json(HTTPStatus.OK, {"ok": True, "removedFromDisk": False})
                    return
                target = os.path.abspath(os.path.join(ROOT_DIR, rel_path))
                if not target.startswith(os.path.abspath(UPLOAD_DIR) + os.sep):
                    self._send_json(HTTPStatus.FORBIDDEN, {"ok": False, "error": "Invalid path"})
                    return
                if os.path.exists(target) and os.path.isfile(target):
                    os.remove(target)
                self._send_json(HTTPStatus.OK, {"ok": True, "removedFromDisk": True})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if self.path == "/api/enquiries/update":
            try:
                body = self._read_json_body()
                entry_id = str(body.get("id", "")).strip()
                status = str(body.get("status", "")).strip()
                notes = body.get("notes")
                allowed_statuses = {"new", "contacted", "scheduled", "admitted", "archived"}
                if status and status not in allowed_statuses:
                    self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": "Invalid status"})
                    return
                with DATA_LOCK:
                    items = _load_enquiries()
                    found = None
                    for item in items:
                        if item.get("id") == entry_id:
                            if status:
                                item["status"] = status
                            if notes is not None:
                                item["notes"] = str(notes)[:500]
                            found = item
                            break
                    if not found:
                        self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Enquiry not found"})
                        return
                    _save_enquiries(items)
                self._send_json(HTTPStatus.OK, {"ok": True, "enquiry": found})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        if self.path == "/api/enquiries/delete":
            try:
                body = self._read_json_body()
                entry_id = str(body.get("id", "")).strip()
                with DATA_LOCK:
                    items = _load_enquiries()
                    new_items = [it for it in items if it.get("id") != entry_id]
                    if len(new_items) == len(items):
                        self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Enquiry not found"})
                        return
                    _save_enquiries(new_items)
                self._send_json(HTTPStatus.OK, {"ok": True})
            except Exception as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            return

        self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Unknown API endpoint"})


def main():
    port = int(sys.argv[1]) if len(sys.argv) > 1 else int(os.environ.get("PORT", "8000"))
    _ensure_data_seed()
    _ensure_auth_file()
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    os.makedirs(DOC_UPLOAD_DIR, exist_ok=True)
    server = ThreadingHTTPServer(("", port), SVVKHandler)
    print(f"SVVK CMS Server running on http://localhost:{port}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        server.server_close()


if __name__ == "__main__":
    main()
