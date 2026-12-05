# Team Workflow

| Member | Suggested ownership | Branch |
| --- | --- | --- |
| 01 — Team lead | Integration, API design and review | `feature/integration` |
| 02 — Data engineer | Snowflake schema, seeds and analytics | `feature/database` |
| 03 — AI engineer | Safe billing diagnosis and Cortex | `feature/ai` |
| 04 — Frontend engineer | React dashboard | `feature/frontend` |

All feature branches start from `develop`, not `main`. Use pull requests for review. Team member account names are intentionally not stored here.

## Initial delivery contracts
- Database: deliver read-only Customer 360 and billing views, with synthetic seed scripts.
- Backend: expose health, customer lookup and invoice endpoint interfaces; keep DB credentials on server.
- AI: emit explanations with invoice evidence and uncertain/approval-required outcomes.
- Frontend: customer search, bill detail breakdown, service request history, suspension status. Use mock API until backend is ready.

## Git usage
```bash
git clone https://github.com/kudagama/smartbill-AI.git
cd smartbill-AI
git fetch origin
git switch develop
git switch -c feature/your-module
# make changes
git add .
git commit -m "feat: describe changes"
git push -u origin feature/your-module
```
Open a PR into `develop`; do not commit secrets or real customer records.
