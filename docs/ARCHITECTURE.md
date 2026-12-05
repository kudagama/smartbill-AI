# Proposed Architecture

```text
React dashboard  ->  FastAPI backend  ->  Snowflake SMARTBILL_DB
                                      ->  Snowflake Cortex (future)
Authorized 3CX / PEARL integration -> backend (future, permission-gated)
```

## Existing synthetic data foundation
- `CRM.CUSTOMERS`
- `IHUB.ACCOUNTS`, `IHUB.SERVICES`, `IHUB.INVOICES`, `IHUB.PAYMENTS`, `IHUB.BILL_DETAILS`
- `CRM.BILL_SR`, `CRM.SR_HISTORY`, `CRM.BILL_ADJUSTMENTS`
- `CMS.SERVICE_STATUS`, `CMS.RECONNECTION_HISTORY`, `CMS.RECONNECTION_POLICIES`

Customer and billing demonstrations use synthetic data; actual production Oracle and CMS interfaces are not connected. Business policy values such as cooldowns must remain configurable and unverified until approved.

## Security rules
- Read-only analytics/query role for the application; no `ACCOUNTADMIN` in runtime.
- Human approval and audit logging for credits, reconnections and suspension actions.
- Backend never sends Snowflake credentials to frontend.
- Protect personal information; avoid copying internal screenshots or actual customer records into Git.
