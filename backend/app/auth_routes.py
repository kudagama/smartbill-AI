"""Officer authentication routes; mount only after integration testing."""
import os
import re
from contextlib import closing
from fastapi import APIRouter, HTTPException, Request, Response
from pydantic import BaseModel, Field
import snowflake.connector
import bcrypt
from .auth import (auth_connection, verify_password, new_session_token,
                   token_hash, get_session, COOKIE_NAME, SESSION_SECONDS)

router = APIRouter(prefix="/api/auth")
DUMMY_HASH = bcrypt.hashpw(b"invalid-placeholder", bcrypt.gensalt(rounds=12)).decode()

class LoginBody(BaseModel):
    username: str = Field(min_length=1, max_length=100)
    password: str = Field(min_length=1, max_length=72)

def check_origin(request: Request):
    allowed = os.getenv("SMARTBILL_FRONTEND_ORIGIN", "http://localhost:5173")
    if request.headers.get("origin") != allowed:
        raise HTTPException(403, "Origin not allowed")

def audit(cur, officer_id, event, status):
    cur.execute("""INSERT INTO SMARTBILL_DB.AUTH.LOGIN_AUDIT
        (OFFICER_ID, EVENT_TYPE, EVENT_STATUS) VALUES (%s,%s,%s)""",
        (officer_id, event, status))

@router.post("/login")
def login(body: LoginBody, request: Request, response: Response):
    check_origin(request)
    username = body.username.strip().lower()
    with auth_connection() as conn:
        with closing(conn.cursor(snowflake.connector.DictCursor)) as cur:
            cur.execute("""SELECT OFFICER_ID, PASSWORD_HASH, IS_ACTIVE,
                (LOCKED_UNTIL > CURRENT_TIMESTAMP()) AS IS_LOCKED
                FROM SMARTBILL_DB.AUTH.OFFICERS
                WHERE LOWER(USERNAME) = %s LIMIT 2""", (username,))
            rows = cur.fetchall()
            officer = rows[0] if len(rows) == 1 else None
            valid = verify_password(body.password, officer["PASSWORD_HASH"] if officer else DUMMY_HASH)
            if not officer or not officer["IS_ACTIVE"] or officer["IS_LOCKED"] or not valid:
                if officer and officer["IS_ACTIVE"] and not officer["IS_LOCKED"]:
                    cur.execute("CALL SMARTBILL_DB.AUTH.RECORD_LOGIN_ATTEMPT(%s, FALSE)", (officer["OFFICER_ID"],))
                audit(cur, officer["OFFICER_ID"] if officer else None, "LOGIN", "FAILED")
                raise HTTPException(401, "Invalid credentials or account unavailable")
            oid = officer["OFFICER_ID"]
            cur.execute("CALL SMARTBILL_DB.AUTH.RECORD_LOGIN_ATTEMPT(%s, TRUE)", (oid,))
            token = new_session_token()
            cur.execute("""INSERT INTO SMARTBILL_DB.AUTH.OFFICER_SESSIONS
                (OFFICER_ID, SESSION_TOKEN_HASH, EXPIRES_AT)
                SELECT OFFICER_ID, %s, DATEADD(SECOND, %s, CURRENT_TIMESTAMP())
                FROM SMARTBILL_DB.AUTH.OFFICERS
                WHERE OFFICER_ID = %s AND IS_ACTIVE = TRUE
                AND (LOCKED_UNTIL IS NULL OR LOCKED_UNTIL <= CURRENT_TIMESTAMP())""",
                (token_hash(token), SESSION_SECONDS, oid))
            if cur.rowcount != 1:
                raise HTTPException(401, "Account unavailable")
            audit(cur, oid, "LOGIN", "SUCCESS")
    response.set_cookie(COOKIE_NAME, token, httponly=True, secure=True,
                        samesite="strict", max_age=SESSION_SECONDS, path="/")
    response.headers["Cache-Control"] = "no-store"
    return {"status": "authenticated"}

@router.get("/me")
def me(request: Request, response: Response):
    officer = get_session(request.cookies.get(COOKIE_NAME, ""))
    if not officer:
        raise HTTPException(401, "Authentication required")
    response.headers["Cache-Control"] = "no-store"
    return officer

@router.post("/logout")
def logout(request: Request, response: Response):
    check_origin(request)
    token = request.cookies.get(COOKIE_NAME, "")
    if re.fullmatch(r"[A-Za-z0-9_-]{43}", token):
        officer = get_session(token)
        with auth_connection() as conn:
            with closing(conn.cursor()) as cur:
                cur.execute("""UPDATE SMARTBILL_DB.AUTH.OFFICER_SESSIONS
                    SET REVOKED_AT = CURRENT_TIMESTAMP()
                    WHERE SESSION_TOKEN_HASH = %s AND REVOKED_AT IS NULL""",
                    (token_hash(token),))
                if officer:
                    audit(cur, officer["OFFICER_ID"], "LOGOUT", "SUCCESS")
    response.delete_cookie(COOKIE_NAME, path="/", secure=True,
                           httponly=True, samesite="strict")
    response.headers["Cache-Control"] = "no-store"
    return {"status": "logged_out"}
