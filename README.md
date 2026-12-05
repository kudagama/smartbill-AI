# SmartBill AI

AI-powered telecom billing intelligence and agent-assist hackathon prototype.

> **Synthetic/demo data only.** This repository must never contain customer PII, internal telecom screenshots, Snowflake access tokens, OAuth secrets, credentials, or production connection strings.

## Scope
- iHub-like customer, account, invoice, payment, and charge explanations
- CRM-like billing service requests, investigations, and approvals
- CMS-like suspension and reconnection workflows (recommendation only)
- Future: Snowflake Cortex intelligence, FastAPI backend, React dashboard, 3CX/PEARL integration subject to authorization

## Development status
- Snowflake `SMARTBILL_DB` contains the demo data foundation and MCP read-only integration.
- CMS tables exist; demo CMS records and eligibility engine are **not complete**.
- Backend, frontend, AI engine and real-time integrations are **not implemented yet**.

## Team workflow
1. Branch from `develop` using `feature/database`, `feature/ai`, `feature/frontend`, or `feature/integration`.
2. Commit focused changes, open a pull request into `develop`, and have another teammate review.
3. Merge tested work to `main` for stable demos.
4. Keep `.env` local. Use `.env.example` only for placeholders.

## Proposed structure
- `database/`: Snowflake SQL, schema definitions, views, synthetic seed scripts
- `backend/`: FastAPI and Snowflake data-access layer
- `frontend/`: React-based agent dashboard
- `ai/`: AI prompts, diagnostics and agent code
- `integrations/`: authorized PEARL and 3CX adapters
- `docs/`: architecture, team responsibilities, demo guide
- `tests/`: reconciliation and API tests

## Security
- Each person uses their own GitHub and Snowflake identities with least-privilege roles.
- Never allow an AI agent to post credits, suspend, or reconnect a service without approved human-controlled workflows.
- Snowflake warehouse is shared and consumes the same trial credits.

## Next milestones
1. Complete CMS synthetic data and verify reconciliations.
2. Add Customer 360 read-only analytics views.
3. Implement backend APIs and frontend prototype.
4. Add carefully permissioned Snowflake Cortex assistance.
5. Test demo flows before integrating any real customer-contact systems.
