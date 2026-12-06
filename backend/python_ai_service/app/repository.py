import hashlib
import json
from datetime import datetime, timezone
from typing import List
from pymongo import MongoClient
from app.config import BASE_DIR, DATA_PATH, MONGO_DB_NAME, MONGO_URI

USERS_META_PATH = BASE_DIR / "data" / "users_meta.json"
PASSWORD_RESETS_PATH = BASE_DIR / "data" / "password_resets.json"

_mongo_client = MongoClient(MONGO_URI, serverSelectionTimeoutMS=1500, connectTimeoutMS=1500)
_mongo_db = _mongo_client[MONGO_DB_NAME]
users_collection = _mongo_db["users"]
opportunities_collection = _mongo_db["opportunities"]
password_resets_collection = _mongo_db["password_resets"]


def _load_local_users() -> dict:
    if not USERS_META_PATH.exists():
        return {}
    try:
        with open(USERS_META_PATH, "r", encoding="utf-8") as f:
            return json.load(f)
    except Exception:
        return {}


def _save_local_users(users_map: dict) -> None:
    USERS_META_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(USERS_META_PATH, "w", encoding="utf-8") as f:
        json.dump(users_map, f, indent=2, ensure_ascii=False)


def load_opportunities() -> List[dict]:
    if not DATA_PATH.exists():
        return []
    with open(DATA_PATH, "r", encoding="utf-8") as f:
        return json.load(f)


def save_opportunities(opportunities: List[dict]) -> None:
    DATA_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(DATA_PATH, "w", encoding="utf-8") as f:
        json.dump(opportunities, f, indent=2, ensure_ascii=False)


def save_registered_user(spring_response: dict) -> str:
    """
    Upserts the Spring Boot registration response into MongoDB,
    falling back automatically to local JSON metadata if MongoDB is offline.
    """
    username = spring_response.get("username")
    user_doc = {
        "username": username,
        "email": spring_response.get("email"),
        "spring_message": spring_response.get("message", "User registered successfully!"),
        "auth_provider": "spring_boot_userservice",
        "registered_at": datetime.now(timezone.utc).isoformat(),
    }

    try:
        result = users_collection.update_one(
            {"username": username},
            {"$set": user_doc},
            upsert=True,
        )
        if result.upserted_id:
            return str(result.upserted_id)
        existing = users_collection.find_one({"username": username})
        return str(existing["_id"]) if existing else f"local-{username}"
    except Exception:
        users_map = _load_local_users()
        existing = users_map.get(username, {})
        existing.update(user_doc)
        users_map[username] = existing
        _save_local_users(users_map)
        return f"local-{username}"


def record_user_login(username: str) -> None:
    """
    Records the latest successful login timestamp in MongoDB or local fallback.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    try:
        users_collection.update_one(
            {"username": username},
            {"$set": {"username": username, "last_login_at": now_iso}},
            upsert=True,
        )
    except Exception:
        users_map = _load_local_users()
        existing = users_map.get(username, {"username": username})
        existing["last_login_at"] = now_iso
        users_map[username] = existing
        _save_local_users(users_map)


def sync_and_get_user_profile(username: str, email: str) -> dict:
    """
    Ensures metadata store has the latest email from Spring Boot and returns
    stored metadata (registered_at, last_login_at).
    """
    try:
        users_collection.update_one(
            {"username": username},
            {"$set": {"username": username, "email": email}},
            upsert=True,
        )
        doc = users_collection.find_one({"username": username}) or {}
        return {
            "registered_at": doc.get("registered_at"),
            "last_login_at": doc.get("last_login_at"),
        }
    except Exception:
        users_map = _load_local_users()
        existing = users_map.get(username, {"username": username})
        existing["email"] = email
        users_map[username] = existing
        _save_local_users(users_map)
        return {
            "registered_at": existing.get("registered_at"),
            "last_login_at": existing.get("last_login_at"),
        }


def record_user_logout(username: str) -> None:
    """
    Records the latest logout timestamp for the user in MongoDB or local fallback.
    """
    if not username:
        return
    now_iso = datetime.now(timezone.utc).isoformat()
    try:
        users_collection.update_one(
            {"username": username},
            {"$set": {"last_logout_at": now_iso}},
        )
    except Exception:
        users_map = _load_local_users()
        existing = users_map.get(username, {"username": username})
        existing["last_logout_at"] = now_iso
        users_map[username] = existing
        _save_local_users(users_map)


def _load_local_password_resets() -> List[dict]:
    if not PASSWORD_RESETS_PATH.exists():
        return []
    try:
        with open(PASSWORD_RESETS_PATH, "r", encoding="utf-8") as f:
            data = json.load(f)
            return data if isinstance(data, list) else []
    except Exception:
        return []


def _save_local_password_resets(events: List[dict]) -> None:
    PASSWORD_RESETS_PATH.parent.mkdir(parents=True, exist_ok=True)
    with open(PASSWORD_RESETS_PATH, "w", encoding="utf-8") as f:
        json.dump(events, f, indent=2, ensure_ascii=False)


def record_forgot_password_request(email: str, spring_message: str) -> str:
    """
    Persists a forgot-password request audit log in MongoDB `password_resets`
    (and updates the matching user's metadata), with local JSON fallback if offline.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    event_doc = {
        "event": "forgot_password_requested",
        "email": email,
        "spring_message": spring_message,
        "status": "email_sent",
        "requested_at": now_iso,
    }

    try:
        res = password_resets_collection.insert_one(dict(event_doc))
        users_collection.update_one(
            {"email": email},
            {"$set": {"last_password_reset_requested_at": now_iso}},
        )
        return str(res.inserted_id)
    except Exception:
        events = _load_local_password_resets()
        local_id = f"local-forgot-{len(events) + 1}"
        events.append({"id": local_id, **event_doc})
        _save_local_password_resets(events)

        users_map = _load_local_users()
        for user_data in users_map.values():
            if user_data.get("email") == email:
                user_data["last_password_reset_requested_at"] = now_iso
        _save_local_users(users_map)
        return local_id


def record_password_reset_success(token: str, spring_message: str) -> str:
    """
    Persists a completed password reset audit log in MongoDB `password_resets`
    without storing sensitive plaintext secrets, falling back to local JSON if offline.
    """
    now_iso = datetime.now(timezone.utc).isoformat()
    token_hash = hashlib.sha256(token.encode("utf-8")).hexdigest()
    token_preview = f"{token[:8]}..." if len(token) > 8 else "***"
    event_doc = {
        "event": "password_reset_completed",
        "token_hash": token_hash,
        "token_preview": token_preview,
        "spring_message": spring_message,
        "status": "completed",
        "reset_at": now_iso,
    }

    try:
        res = password_resets_collection.insert_one(dict(event_doc))
        return str(res.inserted_id)
    except Exception:
        events = _load_local_password_resets()
        local_id = f"local-reset-{len(events) + 1}"
        events.append({"id": local_id, **event_doc})
        _save_local_password_resets(events)
        return local_id


def upsert_opportunities_to_mongo(items: List[dict]) -> int:
    """
    Persists discovered opportunities into MongoDB `opportunities` collection
    deduplicated by `id`. Returns count of newly inserted documents.
    """
    inserted = 0
    for item in items:
        res = opportunities_collection.update_one(
            {"id": item["id"]},
            {"$set": item},
            upsert=True,
        )
        if res.upserted_id:
            inserted += 1
    return inserted