import os
import re
from flask import Flask, request, jsonify
from flask_cors import CORS
from dotenv import load_dotenv
from supabase import create_client, Client

# --- Env ---
load_dotenv()  # loads .env for local dev; noop on Render
SUPABASE_URL = os.getenv("SUPABASE_URL")
SUPABASE_SERVICE_ROLE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")
ALLOWED_ORIGINS = [o.strip() for o in os.getenv("ALLOWED_ORIGINS", "*").split(",")]

if not SUPABASE_URL or not SUPABASE_SERVICE_ROLE_KEY:
    raise RuntimeError("Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY")

# --- App ---
app = Flask(__name__)

# CORS (allow your frontend origins)
CORS(app, resources={r"/api/*": {"origins": ALLOWED_ORIGINS}}, supports_credentials=False)

# Supabase client (uses Service Role key server-side; bypasses RLS)
supabase: Client = create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")

@app.get("/api/health")
def health():
    return jsonify({"ok": True})

@app.post("/api/subscribe")
def subscribe():
    """
    Body: { "email": "user@example.com" }
    Responses:
      200 { ok: true, status: "subscribed" }
      200 { ok: true, status: "already_subscribed" }
      400 { ok: false, error: "invalid_email" }
      500 { ok: false, error: "server_error" }
    """
    payload = request.get_json(silent=True) or {}
    email = (payload.get("email") or "").strip().lower()

    if not EMAIL_RE.match(email):
        return jsonify({"ok": False, "error": "invalid_email"}), 400

    try:
        # Atomic upsert avoids race conditions and extra reads
        res = supabase.table("newsletter_emails").upsert(
            {"email": email}, on_conflict="email", ignore_duplicates=False
        ).execute()

        # supabase-py returns inserted rows when upserted; if none, it was a no-op
        inserted_rows = getattr(res, "data", None) or []
        if inserted_rows:
            return jsonify({"ok": True, "status": "subscribed"}), 200
        else:
            # If unique index prevented insert, many backends return empty data;
            # treat as already subscribed.
            return jsonify({"ok": True, "status": "already_subscribed"}), 200

    except Exception as e:
        # Optional: log e for diagnostics
        return jsonify({"ok": False, "error": "server_error"}), 500

if __name__ == "__main__":
    # Local run: python app.py
    app.run(host="0.0.0.0", port=int(os.getenv("PORT", 5050)))
