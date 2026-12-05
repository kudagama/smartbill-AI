
from pathlib import Path
from contextlib import closing
import snowflake.connector

key_path = (
    Path.home()
    / ".smartbill"
    / "auth_keys"
    / "auth_private.p8"
)

try:
    with closing(snowflake.connector.connect(
        account="agwntuj-rc13430",
        user="SMARTBILL_AUTH_USER",
        private_key=key_path.read_bytes(),
        authenticator="SNOWFLAKE_JWT",
        role="SMARTBILL_AUTH_ROLE",
        warehouse="SMARTBILL_WH",
        database="SMARTBILL_DB",
        schema="AUTH",
        login_timeout=15
    )) as conn:

        with closing(conn.cursor()) as cur:
            cur.execute("""
                SELECT CURRENT_USER(), CURRENT_ROLE()
            """)

            print("Connection successful!")
            print(cur.fetchone())

            cur.execute("""
                SELECT COUNT(*)
                FROM SMARTBILL_DB.AUTH.OFFICERS
                WHERE IS_ACTIVE = TRUE
            """)

            print("Active officers:", cur.fetchone()[0])

except Exception as e:
    print("Connection failed:", str(e))
