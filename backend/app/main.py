import os
import base64
import re
import json
from contextlib import closing
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Depends, Request
from .auth import get_session, COOKIE_NAME
from .auth_routes import router, check_origin
from pydantic import BaseModel, Field
import snowflake.connector

load_dotenv()
app = FastAPI(title="SmartBill AI Demo")
app.include_router(router)

def authorize(request: Request):
    if request.method not in ("GET", "HEAD", "OPTIONS"):
        check_origin(request)
    try:
        officer = get_session(request.cookies.get(COOKIE_NAME, ""))
    except Exception:
        raise HTTPException(503, "Authentication service unavailable")
    if not officer or officer["ROLE"] not in ("ADMIN", "OFFICER"):
        raise HTTPException(401, "Authentication required")
    return officer

def snowflake_key_options():
    encoded = os.getenv("SNOWFLAKE_PRIVATE_KEY_B64")
    if encoded:
        return {"private_key": base64.b64decode(encoded, validate=True)}
    return {"private_key_file": os.environ["SNOWFLAKE_PRIVATE_KEY_FILE"]}

def query(sql, params=()):
    try:
        with closing(snowflake.connector.connect(
            account=os.environ["SNOWFLAKE_ACCOUNT"],
            user=os.environ["SNOWFLAKE_USER"],
            **snowflake_key_options(),
            authenticator="SNOWFLAKE_JWT",
            role=os.getenv("SNOWFLAKE_ROLE", "SMARTBILL_APP_ROLE"),
            warehouse="SMARTBILL_WH",
            database="SMARTBILL_DB",
            network_timeout=60,
            login_timeout=15,
        )) as conn:
            with closing(conn.cursor(snowflake.connector.DictCursor)) as cur:
                cur.execute(sql, params, timeout=60)
                return cur.fetchall()
    except Exception:
        raise HTTPException(503, "Database request failed")

def demo_account(account):
    if not account.startswith("DEMO-ACC-") or len(account) != 15 or not account[9:].isdigit():
        raise HTTPException(400, "Synthetic demo accounts only")
    return account

@app.get("/api/health")
def health():
    return {"status": "ok", "mode": "demo"}

@app.get("/api/customers/search", dependencies=[Depends(authorize)])
def search_customers(number: str, mode: str = "auto"):
    number = number.strip().upper()
    if mode not in ("auto", "account", "phone"):
        raise HTTPException(400, "Invalid search mode")
    pattern = r"0[0-9]{9}" if mode == "phone" else r"(?:[0-9]{10}|[0-9]{9}X)"
    if not re.fullmatch(pattern, number):
        raise HTTPException(400, "Invalid number format")
    sql = """SELECT DISTINCT INTERNAL_ACCOUNT_NUMBER, CUSTOMER_ID, SEARCH_TYPE, SEARCH_NUMBER
             FROM SMARTBILL_DB.ANALYTICS.V_CUSTOMER_SEARCH WHERE SEARCH_NUMBER=%s"""
    params = (number,)
    if mode != "auto":
        sql += " AND SEARCH_TYPE=%s"
        params += ("ACCOUNT_NUMBER" if mode == "account" else "TELEPHONE_NUMBER",)
    return query(sql + " ORDER BY INTERNAL_ACCOUNT_NUMBER, SEARCH_TYPE", params)

@app.get("/api/customers/{account}", dependencies=[Depends(authorize)])
def customer(account: str):
    rows = query("SELECT * FROM SMARTBILL_DB.ANALYTICS.V_CUSTOMER_360 WHERE ACCOUNT_NUMBER=%s", (demo_account(account),))
    if len(rows) != 1:
        raise HTTPException(404, "Account not found")
    return rows[0]

@app.get("/api/billing/{account}", dependencies=[Depends(authorize)])
def billing(account: str):
    return query("SELECT B.* FROM SMARTBILL_DB.ANALYTICS.V_BILLING_DIAGNOSIS B JOIN SMARTBILL_DB.ANALYTICS.V_CUSTOMER_360 C ON B.ACCOUNT_ID=C.ACCOUNT_ID WHERE C.ACCOUNT_NUMBER=%s ORDER BY B.BILL_MONTH DESC LIMIT 12", (demo_account(account),))

@app.get("/api/charges/{account}", dependencies=[Depends(authorize)])
def charges(account: str):
    return query("""SELECT D.* FROM SMARTBILL_DB.ANALYTICS.V_ENHANCED_BILL_CHARGES D
        WHERE D.ACCOUNT_NUMBER=%s AND D.INVOICE_ID IN (
        SELECT B.INVOICE_ID FROM SMARTBILL_DB.ANALYTICS.V_BILLING_DIAGNOSIS B
        JOIN SMARTBILL_DB.ANALYTICS.V_CUSTOMER_360 C ON B.ACCOUNT_ID=C.ACCOUNT_ID
        WHERE C.ACCOUNT_NUMBER=%s ORDER BY B.BILL_MONTH DESC LIMIT 12)
        ORDER BY D.BILL_MONTH DESC,D.CHARGE_CATEGORY,D.DETAIL_ID""", (demo_account(account),demo_account(account)))

@app.get("/api/complaints/{account}", dependencies=[Depends(authorize)])
def complaints(account: str):
    return query("SELECT R.* FROM SMARTBILL_DB.ANALYTICS.V_CRM_COMPLAINT_INTELLIGENCE R JOIN SMARTBILL_DB.ANALYTICS.V_CUSTOMER_360 C ON R.ACCOUNT_ID=C.ACCOUNT_ID WHERE C.ACCOUNT_NUMBER=%s ORDER BY R.CREATED_AT DESC LIMIT 100", (demo_account(account),))

@app.get("/api/services/{account}", dependencies=[Depends(authorize)])
def services(account: str):
    return query("SELECT S.* EXCLUDE SERVICE_NUMBER FROM SMARTBILL_DB.ANALYTICS.V_RECONNECTION_ELIGIBILITY S JOIN SMARTBILL_DB.ANALYTICS.V_CUSTOMER_360 C ON S.ACCOUNT_ID=C.ACCOUNT_ID WHERE C.ACCOUNT_NUMBER=%s", (demo_account(account),))

class AskRequest(BaseModel):
    account_number: str
    question: str = Field(min_length=1, max_length=500)

@app.post("/api/ai/ask", dependencies=[Depends(authorize)])
def ask(body: AskRequest):
    if not body.question.strip():
        raise HTTPException(400, "Question required")
    rows = query("CALL SMARTBILL_DB.AI.ASK_SMARTBILL(%s,%s)", (demo_account(body.account_number), body.question))
    if not rows:
        raise HTTPException(502, "Empty AI response")
    result = next(iter(rows[0].values()))
    return json.loads(result) if isinstance(result, str) else result
