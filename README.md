# Baseline climbing training

A mobile-friendly React app with Django REST Framework, Django session authentication, and PostgreSQL for Render. The visual design follows the provided OrderCalendarDashboard: warm whites, stone borders, condensed headings, monospaced metrics, dark selected days, and a day detail panel.

## Included

- Login and registration using Django users and password validation.
- Calendar with workout titles in day cells; full-width day details on phones.
- Workout library with editable exercises and targets.
- Scheduling, saved exercise results, completion, duration, effort, and notes.
- Training cycles and an overview of completion, training minutes, average effort, and session history.
- User-scoped API queries and immutable copies of template content when scheduling.

The five screens are login, calendar/detail, workout library, workout session, and training overview. Exercise metrics are free-text results in this first version; duration and perceived effort are numeric. There are no timers, numeric per-exercise trend charts, password-reset emails, offline sync, or notifications yet. Progress is saved explicitly with Save progress or Complete workout.

## Baseline brand and presets

The interface uses the original Baseline logo, a restrained orange navigation accent, and the Costco calendar layout. Copy is utilitarian: plain labels, compact preset rows, and no slogans or promotional sections. Login is a single form. Exercise instructions and a short manual-save notice remain.

Eight generic presets are available under Workouts. Select Use preset, adjust the targets and duration, and save to your personal library before scheduling. Strength-block durations are editorial planning estimates and visibly marked EST. Source exercise targets remain editable. No personal athlete records, contact details, individual loads, rehabilitation plans, or full reference documents are included in the app or archive.

Source decisions:

- `Send Ready Exercises.xlsx`, Exercises worksheet: perfect repeats A30:D30, intervals A31:D31, kettlebell A10:E11, antagonist A3:D7, and power pull-ups G6:J6.
- `Baseline Winter Training Program 2023.pdf`, page 5: limit bouldering and lead volume. Page 1 supplies the logo. Its cover says Winter 2022 despite the 2023 filename.
- `Send Ready Packet.pdf`, pages 2–3: brand language around progression, rest, consistency, community, and goals.
- The spreadsheet and PDF differ on several prescriptions, including IYT reps, interval boulder count, onsight volume, and pulling/deadlift targets. Preset source metadata is retained in the source code and this document; values were not averaged or merged.
- The finger-strength assessment was reviewed for context but maximal tests and individualized loading calculations are not included as general presets.

This is an initial reference-based collection, not a complete import of the historical archive. The three supplied local Dropbox folder paths were visible, and the Send Ready packet was successfully read from the local folder.

Verification for this update: frontend production build passed; browser verified preset customization, save, and scheduling; branding and preset library checked at 390px width. Existing API and Render service identifiers remain unchanged.

## Render deployment

Put the contents of this directory at the root of a new GitHub repository. The original Costco repository has not been modified. Import `render.yaml` through Render's New Blueprint flow.

The blueprint defines three resources:

| Resource | Configuration |
| --- | --- |
| React static site | `frontend`, `npm ci && npm run build`, publish `dist` |
| Django web service | `backend`, pip install + collectstatic, pre-deploy migrations, Gunicorn |
| PostgreSQL | Internal connection from `DATABASE_URL`, external IP access disabled |

The API uses the paid `starter` plan, and the database uses `basic-256mb`. Review current Render pricing before creating resources. Nothing has been deployed by this project generation step.

### Domains and session authentication

For reliable browser sessions, configure sibling HTTPS custom domains, for example `app.yourdomain.com` on the static site and `api.yourdomain.com` on the web service. Configure these in Render and add the DNS records Render provides.

Set these values when Render prompts:

| Service / variable | Example |
| --- | --- |
| Frontend `VITE_API_URL` | `https://api.yourdomain.com` (no `/api` suffix) |
| Backend `FRONTEND_ORIGIN` | `https://app.yourdomain.com` |
| Backend `ALLOWED_HOSTS` | `api.yourdomain.com` (hostname only) |

Render generates `SECRET_KEY` and supplies the database's internal URL automatically. The Render service hostname is also accepted automatically. Keep DEBUG unset in production. `COOKIE_SAMESITE=Lax` is correct for sibling custom domains with HTTPS. Cookies remain host-only and session cookies are HttpOnly. React sends credentials and obtains its CSRF token from `/api/auth/`; login, logout, and API writes are CSRF-protected.

Separate `*.onrender.com` defaults can behave as different sites. `COOKIE_SAMESITE=None` with secure cookies allows cross-site cookies where the browser permits them, but third-party cookie blocking can still break login. Use the sibling custom domains above for the intended production setup. Changing `VITE_API_URL` requires rebuilding the static site.

After deployment, verify `/api/health/`, register an account, create a workout and a cycle, select the cycle, schedule a workout, complete it, and confirm its results in Overview. Repeat a login test on your target phone browser. Add login/registration rate limiting at the host or application layer before opening registration broadly.

Render references: [Blueprint specification](https://render.com/docs/blueprint-spec), [Django deployment](https://render.com/docs/deploy-django).

## Local development (PowerShell)

From this project directory:

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r backend/requirements.txt
$env:DEBUG = 'true'
# Optional: use your local PostgreSQL instead of the local SQLite fallback.
# $env:DATABASE_URL = 'postgresql://user:password@localhost:5432/crux'
.\.venv\Scripts\python.exe backend/manage.py migrate
.\.venv\Scripts\python.exe backend/manage.py runserver 127.0.0.1:8000
```

In another terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://127.0.0.1:5173`. Vite proxies `/api` to Django so local cookies and CSRF work without cross-origin setup. Create your account through the login screen. Local SQLite is permitted only with DEBUG=true; production requires DATABASE_URL.

## Verification

```powershell
$env:DEBUG = 'true'
.\.venv\Scripts\python.exe backend/manage.py test training --verbosity 2
cd frontend
npm run build
```

Verified during generation: production frontend build; six Django tests covering authentication, CSRF, data isolation, template snapshots, completion validation, and cycle ownership/dates; local browser flow through login, template creation, scheduling, completion, and overview at a 390px phone viewport. Tests used SQLite. PostgreSQL and live Render deployment have not been exercised. The source archive excludes test accounts, databases, dependencies, and build output.

UI simplification verified: production build passed; mobile preset list and login visually checked at 390px. No backend behavior changed.

## Training archive reference

See [the training reference](docs/training-reference.md) for the November 26, 2026 archive review: planning models, exercise families, assessment distinctions, source conflicts, and implications for future app work. These are documented findings, not newly implemented features. The private file-by-file coverage record is stored outside this app directory in `../baseline-review/coverage.json`; it is not included in the source archive or app seed data.
