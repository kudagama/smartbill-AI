# Snowflake Database

The demo objects currently live in `SMARTBILL_DB`. Existing setup SQL is in the Snowflake worksheet, not yet checked in here. **Do not claim this repo is a complete database migration until all verified scripts are reviewed and added.**

Next:
1. Export reviewed schema-only SQL without data or secrets.
2. Add idempotent synthetic seed scripts.
3. Add validation queries for `ARREARS = BALANCE_BF - PAYMENT_RECEIVED`, `TOTAL_PAYABLE = ARREARS + CHARGES_FOR_PERIOD`, and invoice detail totals.
4. Complete CMS synthetic data and Customer 360 views.
