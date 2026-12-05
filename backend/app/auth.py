"""Authentication primitives for the synthetic SmartBill demo."""
import os
import base64
import hashlib
import secrets
from contextlib import contextmanager, closing
from pathlib import Path

import bcrypt
import snowflake.connector

SESSION_SECONDS = 8 * 60 * 60
COOKIE_NAME = "smartbill_session"

@contextmanager
def auth_connection():
    encoded = os.getenv("SMARTBILL_AUTH_PRIVATE_KEY_B64")
    key = (base64.b64decode(encoded, validate=True) if encoded else
           Path(os.environ["SMARTBILL_AUTH_PRIVATE_KEY_FILE"]).read_bytes())
    with closing(snowflake.connector.connect(
        account=os.environ["SNOWFLAKE_ACCOUNT"],
        user="SMARTBILL_AUTH_USER",
        private_key=key,
        authenticator="SNOWFLAKE_JWT",
        role="SMARTBILL_AUTH_ROLE",
        warehouse="SMARTBILL_WH",
        database="SMARTBILL_DB",
        schema="AUTH",
        login_timeout=15,
        network_timeout=30,
    )) as conn:
        yield conn

def verify_password(password: str, stored_hash: str) -> bool:
    try:
        raw = password.encode("utf-8")
        if not raw or len(raw) > 72:
            return False
        return bcrypt.checkpw(raw, stored_hash.encode("ascii"))
    except (ValueError, TypeError, UnicodeError, AttributeError):
        return False

def new_session_token() -> str:
    return secrets.token_urlsafe(32)

def token_hash(token: str) -> str:
    return hashlib.sha256(token.encode("ascii")).hexdigest()

def get_session(token: str):
    if not token or len(token) != 43 or not token.isascii():
        return None
    with auth_connection() as conn:
        with closing(conn.cursor(snowflake.connector.DictCursor)) as cur:
            cur.execute("""
                SELECT O.OFFICER_ID, O.OFFICER_CODE, O.FULL_NAME,
                       O.USERNAME, O.ROLE, O.DEPARTMENT
                FROM SMARTBILL_DB.AUTH.OFFICER_SESSIONS S
                JOIN SMARTBILL_DB.AUTH.OFFICERS O
                  ON S.OFFICER_ID = O.OFFICER_ID
                WHERE S.SESSION_TOKEN_HASH = %s
                  AND S.REVOKED_AT IS NULL
                  AND S.EXPIRES_AT > CURRENT_TIMESTAMP()
                  AND O.IS_ACTIVE = TRUE
                LIMIT 2
            """, (token_hash(token),))
            rows = cur.fetchall()
            return rows[0] if len(rows) == 1 else None
