# Backend

Proposed: FastAPI with server-side Snowflake connection and least-privilege role.

Initial endpoints (not implemented):
- `GET /health`
- `GET /api/customers/search?q=...`
- `GET /api/accounts/{account_id}/overview`
- `GET /api/accounts/{account_id}/invoices`
- `GET /api/invoices/{invoice_id}/details`
- `GET /api/accounts/{account_id}/service-requests`

Use mock responses only with explicitly synthetic data. Do not deploy with hardcoded credentials.
