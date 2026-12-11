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

The default `render.yaml` creates **one Docker web service and one managed PostgreSQL database**. React is built in a Node build stage and served by WhiteNoise alongside Django at the same origin. No separate static site, custom domain, CORS setup, or `VITE_API_URL` is needed for this configuration.

1. Push this directory to `mackmmo/BaselineTrainingApp` on `main`.
2. In Render, choose **New → Blueprint**, connect that repository, and use `render.yaml`.
3. Review the resources and charges, then deploy. The configuration selects a paid Starter web service and a `basic-256mb` PostgreSQL database in Oregon. The review screen provides current pricing.
4. Render generates `SECRET_KEY` and `SIGNUP_CODE`, supplies the internal `DATABASE_URL`, builds React and Django, and runs migrations before starting the web service.
5. When the service is live, open its `.onrender.com` URL. In the service's Environment settings, reveal `SIGNUP_CODE` and use it to create your account. Share that code only with friends you want to invite. Changing it later does not affect existing accounts. Do not commit it to GitHub.
6. Verify login, create a workout and cycle, schedule a session, save results, complete it, and check Overview on your phone.

Do not set DEBUG in production. Render's service hostname is accepted automatically. If you add a custom domain, put its hostname in `ALLOWED_HOSTS`. Session cookies are secure, HttpOnly and SameSite=Lax. Auth responses are not cached, and login, signup, logout and API writes require CSRF protection. Production signup fails closed when no signup code is configured.

The first draft saves workout progress explicitly with **Save** or **Complete**. Timers, autosave, structured set logs and previous-result prompts remain future work. Password recovery currently requires the service shell: `python manage.py changepassword USERNAME`. This is intended for personal use and a few friends, not public registration.

The prior three-resource setup is preserved in `render.separate.yaml`. Only use that alternative if you intentionally want a separate static site and API. It requires sibling HTTPS custom domains, frontend `VITE_API_URL`, backend `FRONTEND_ORIGIN` and `ALLOWED_HOSTS`, plus the signup code. Do not apply both Blueprints for the same app.

Render references: [Blueprint setup](https://render.com/docs/infrastructure-as-code), [Docker deployment](https://render.com/docs/docker), [Blueprint specification](https://render.com/docs/blueprint-spec).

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

See [frontend organization](frontend/README.md) for the feature folders and dedicated JavaScript test directory.

```powershell
$env:DEBUG = 'true'
.\.venv\Scripts\python.exe backend/manage.py test training --verbosity 2
cd frontend
npm test
npm run build
```

Verified during generation: production frontend build; six Django tests covering authentication, CSRF, data isolation, template snapshots, completion validation, and cycle ownership/dates; local browser flow through login, template creation, scheduling, completion, and overview at a 390px phone viewport. Tests used SQLite. PostgreSQL and live Render deployment have not been exercised. The source archive excludes test accounts, databases, dependencies, and build output.

UI simplification verified: production build passed; mobile preset list and login visually checked at 390px. No backend behavior changed.

## Training archive reference

See [the training reference](docs/training-reference.md) for the November 26, 2026 archive review: planning models, exercise families, assessment distinctions, source conflicts, and implications for future app work. These are documented findings, not newly implemented features. The private file-by-file coverage record is stored outside this app directory in `../baseline-review/coverage.json`; it is not included in the source archive or app seed data.

## Expanded presets

The library now includes 42 searchable library entries, including elbow, shoulder, knee, hangboard strength/endurance, and campus board options. Custom New workout remains available. See [preset sources and behavior](docs/preset-library.md).

## Workout buckets and assessments

Workouts now uses named exercise chips and multiple editable workout buckets. Save each bucket as a workout, then schedule it. Overview includes Assessment metrics for private finger-strength records. Deploy migration 0002_assessment with the existing Render pre-deploy command. Draft buckets are held in memory until Save workout; reload discards unsaved edits.
