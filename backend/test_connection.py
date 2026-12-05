
import os
from dotenv import load_dotenv
import snowflake.connector

load_dotenv()

try:
    print("Connecting to Snowflake...")

    with snowflake.connector.connect(
        account=os.environ["SNOWFLAKE_ACCOUNT"],
        user=os.environ["SNOWFLAKE_USER"],
        private_key_file=os.environ["SNOWFLAKE_PRIVATE_KEY_FILE"],
        authenticator="SNOWFLAKE_JWT",
        role="SMARTBILL_APP_ROLE",
        warehouse="SMARTBILL_WH",
        database="SMARTBILL_DB",
        login_timeout=15
    ) as conn:

        print("CONNECTION SUCCESSFUL")

        with conn.cursor() as cur:
            cur.execute("""
                SELECT CURRENT_USER(),
                       CURRENT_ROLE(),
                       CURRENT_WAREHOUSE()
            """)
            print(cur.fetchone())

            cur.execute("""
                SELECT COUNT(*)
                FROM SMARTBILL_DB.ANALYTICS.V_CUSTOMER_360
            """)
            print("Customer records:", cur.fetchone()[0])

except Exception as e:
    print("ERROR TYPE:", type(e).__name__)
    print("ERROR:", str(e))
