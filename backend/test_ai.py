
import os
from dotenv import load_dotenv
import snowflake.connector

load_dotenv()

try:
    with snowflake.connector.connect(
        account=os.environ["SNOWFLAKE_ACCOUNT"],
        user=os.environ["SNOWFLAKE_USER"],
        private_key_file=os.environ["SNOWFLAKE_PRIVATE_KEY_FILE"],
        authenticator="SNOWFLAKE_JWT",
        role="SMARTBILL_APP_ROLE",
        warehouse="SMARTBILL_WH",
        database="SMARTBILL_DB",
        login_timeout=15,
        network_timeout=90
    ) as conn:

        print("CONNECTION SUCCESSFUL")

        with conn.cursor() as cur:
            cur.execute("USE SECONDARY ROLES NONE")

            print("Testing SmartBill AI...")

            cur.execute("""
                CALL SMARTBILL_DB.AI.ASK_SMARTBILL(
                    'DEMO-ACC-000005',
                    'Why has my monthly bill increased?'
                )
            """)

            print("AI RESPONSE:")
            print(cur.fetchone()[0])

except Exception as e:
    print("ERROR TYPE:", type(e).__name__)
    print("ERROR:", str(e))
