# Agent Instructions

## Changelog (required)
After every code, config, UI, API, documentation, or agent-instruction change in any repository (`instrument`, `inst-care-fe`, or `inst-care-be`), update the changelog in the instrument repo:

- `C:\xampp\htdocs\instrument\CHANGELOG.txt` — insert the newest entry at the top of `TABLE OF CHANGES`.
- `C:\xampp\htdocs\instrument\application\controllers\Home.php` — insert the newest entry at the start of the `$data['changes']` array in `changelog()`.

Every entry must include the current date/time, a repo tag (`[instrument]`, `[inst-care-fe]`, or `[inst-care-be]`), affected file(s), a concise change description, and a final status such as `Status: APPLIED`. Keep the newest entry first.

Run `php -l application/controllers/Home.php` after editing the controller. If the changelog must be visible publicly, deploy `application/controllers/Home.php` with backups first and verify `https://nid.nsf.gov.lk/changelog`.

## Repositories and production layout
- `instrument`: CodeIgniter app deployed at `/var/www/html`; uploads are in `/var/www/html/catalogUploads`.
- `inst-care-fe`: Vite/React SPA; production dist is `/var/www/html/inst-care-fe/dist`; build with `npm run build -- --base=/technician/`.
- `inst-care-be`: PHP backend deployed at `/var/www/html/inst-care-be`.
- External HTTPS at `https://nid.nsf.gov.lk` is authoritative; internal localhost asset checks can return 404.
- FE bundle hashes change on every build; read `dist/index.html` for the current asset names instead of assuming a previous bundle.

## Deployment rules
- Secrets are provided per session; never store or echo them. Ask again if unavailable.
- Never migrate local database rows or local uploads to production; deploy code only unless schema changes are explicitly requested.
- Before any production deployment, dump the DB with `mysqldump --no-tablespaces --skip-lock-tables ...` and copy affected files or the whole dist directory to timestamped backups.
- Stage uploads under the SSH user's home directory, fix ownership/permissions after copying, and clean staging when done.
- Do not deploy `catalogUploads/` or other local upload data.
- Never add code comments unless asked.

## Verification
- `instrument`: run `php -l` on every changed PHP file.
- `inst-care-fe`: run targeted ESLint on changed JS/JSX files; full `npm run lint` has pre-existing unrelated errors; run the Vite build command above.
- `inst-care-be`: run `php -l` on every changed PHP file.
- Verify production over external HTTPS: asset 200 responses and rendered HTML where relevant.

## Front-end repository notes
- Admin technician eye-icon profile modal defaults to `View` and has a `View`/`Edit` switch; preserve this behavior.
- Do not add tabs or replace editable profile sections with read-only cards unless explicitly requested.
- Saved record sections should render label/value rows and document filename links while keeping edit controls.
- UI-only label changes must not alter DB schemas or API field names.
- Institute affiliation changes must immediately hide and uncheck the 4th term when `No` is selected; do not require save/reload.
