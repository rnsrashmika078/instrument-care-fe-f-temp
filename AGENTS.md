# Agent Instructions

## Changelog (required)
After every code, config, UI, API, or documentation change in any repository (`instrument`, `inst-care-fe`, or `inst-care-be`), update the changelog in the instrument repo:

- `C:\xampp\htdocs\instrument\CHANGELOG.txt` — insert the newest entry at the top of `TABLE OF CHANGES`.
- `C:\xampp\htdocs\instrument\application\controllers\Home.php` — insert the newest entry at the start of the `$data['changes']` array in `changelog()`.

Every entry must include the current date/time, a repo tag (`[instrument]`, `[inst-care-fe]`, or `[inst-care-be]`), affected file(s), a concise change description, and a final status such as `Status: APPLIED`. Keep the newest entry first.

## Deployment rules
- Never migrate local database rows or local uploads to production; deploy code only unless schema changes are explicitly requested.
- Back up production `instrument.sql` before any production deployment.
- Do not deploy `catalogUploads/` or other local upload data.
- Never add code comments unless asked.

## Verification
- Run the relevant PHP lint, ESLint, and build checks after changes.
- For `inst-care-fe` production builds, use `npm run build -- --base=/technician/`.
