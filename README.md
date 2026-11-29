# Sweety — Blood Glucose Tracker

Sweety is a full-stack web application for recording and reviewing personal blood glucose readings. It provides cookie-based authentication, reading history, date and slot filters, summaries, reports, and a responsive dashboard. Sweety is a tracking tool; it does not diagnose or recommend treatment.

## Features

- Sign up, log in, log out, and restore an authenticated session with an HTTP-only cookie.
- Manage profile details and change a password.
- Create, view, edit, and delete glucose readings.
- Filter and paginate reading history by date and reading slot.
- Review daily, month-to-date, and previous-month reports, plus dashboard summaries and trends.
- Seed a local database with a demo account and sample readings.

## Technology

- **Frontend:** React 19, TypeScript, Vite 8, React Router, Zustand, Axios, React Hook Form, Zod.
- **Backend:** Node.js, Express 5, TypeScript (ESM/NodeNext), bcrypt, jsonwebtoken, cookie-parser, CORS.
- **Database:** PostgreSQL with Prisma 7 and the Prisma PostgreSQL adapter.

## Project structure

```text
client/
  src/components/       Shared layout, navigation, feedback, and error components
  src/features/         Authentication, dashboard, readings, settings, and errors
  src/lib/              Shared Axios client
server/
  prisma/               Prisma schema and SQL migrations
  src/config/           Prisma client configuration
  src/controllers/      HTTP request handlers
  src/middleware/       Authentication, validation, and error handling
  src/routes/           Express API routes
  src/services/         Database and business logic
  src/validators/       Zod request schemas
  src/utils/            Shared errors, JWT, and cookie utilities
  src/tests/            Existing manual Prisma smoke script
  prisma7.config.ts     Prisma CLI configuration
```

There is no root `package.json`; install and run the client and server separately.

## Prerequisites

- Node.js `^20.19.0 || >=22.12.0` and npm, matching the installed Vite 8 and Prisma 7 engine requirements.
- PostgreSQL, with a local database created for this project.

## Installation and environment

Install dependencies in each application directory:

```sh
cd server
npm install
cd ../client
npm install
```

Create local environment files from the checked-in examples:

```sh
# From the repository root
cp server/.env.example server/.env
cp client/.env.example client/.env
```

On Windows PowerShell, use `Copy-Item server/.env.example server/.env` and `Copy-Item client/.env.example client/.env` instead. Edit `server/.env` with your local PostgreSQL connection and a private `JWT_SECRET`. `.env` files are ignored by Git; the example files contain placeholders only.

| Variable | Application | Required | Purpose / default |
| --- | --- | --- | --- |
| `DATABASE_URL` | Server / Prisma | Yes | PostgreSQL connection string. |
| `JWT_SECRET` | Server | Yes | Secret for signing and verifying session JWTs. Use a private random value. |
| `JWT_EXPIRES_IN` | Server | No | Token and cookie lifetime; defaults to `1d`. Accepted format is a positive integer followed by `s`, `m`, `h`, or `d`. |
| `CLIENT_URL` | Server | No | Credentialed CORS origin; defaults to `http://localhost:5173`. |
| `PORT` | Server | No | HTTP listen port; defaults to `5000`. |
| `NODE_ENV` | Server | No | Set to `production` in production; controls secure cookies and production error responses. |
| `COOKIE_SAME_SITE` | Server | No | Cookie `sameSite` setting; defaults to `lax`. `none` also enables `secure` cookies and requires HTTPS. |
| `VITE_API_URL` | Client | No | Backend origin. The client code falls back to `http://localhost:3000` only in Vite development; the backend defaults to port `5000`, so the supplied client example is set to `http://localhost:5000`. |

Keep the frontend and backend origins aligned: `CLIENT_URL` must match the browser origin, and `VITE_API_URL` must point to the server. The API uses credentialed requests because authentication is held in an HTTP-only cookie; production deployments also need an appropriate HTTPS and CSRF strategy.

## Database setup

From `server/`, with `DATABASE_URL` set in `server/.env`, generate the Prisma client and apply the checked-in migrations:

```sh
npx prisma generate --config prisma7.config.ts
npx prisma migrate dev --config prisma7.config.ts
```

`migrate dev` is intended for local development. For a deployed environment, apply committed migrations with `npx prisma migrate deploy --config prisma7.config.ts`; do not use development migration commands against production.

## Seed data

After applying migrations, run from `server/`:

```sh
npm run seed
```

The seed uses the existing Prisma client and bcrypt with 12 rounds. It refuses to run when `NODE_ENV=production`, upserts the reserved demo account without changing an existing account's password or profile, then inserts 22 sample readings across the current UTC calendar day and the prior six days. Reading dates are calculated at UTC midnight. The `(userId, date, slot)` unique constraint and `skipDuplicates` make repeated runs safe; existing users and readings are not deleted or overwritten.

**Local demonstration credentials** (created if the account does not already exist):

- Email: `demo@sweety.example.com`
- Password: `SweetyDemo123!`

These credentials are for local demonstration only. Never use them in production. If this email already exists in your database, the seed deliberately leaves its password unchanged; use a fresh local database if you need the documented demo login.

## Run the application

Start the backend from `server/`:

```sh
npm run dev
```

The server listens on `PORT` or `5000` by default. A production build and start are available with:

```sh
npm run build
npm start
```

Start the frontend in a second terminal from `client/`:

```sh
npm run dev
```

Vite prints the development URL (normally `http://localhost:5173`). The client example points to the backend's default `http://localhost:5000` origin.

## Tests and checks

The server's current `npm test` script is a placeholder that exits with “no test specified”; there is no configured automated test suite. The client has no test script. Available frontend checks are:

```sh
cd client
npm run build
npm run lint
```

The repository also contains `server/src/tests/prisma.test.ts`, a manual database smoke script. It connects to the configured database, creates a uniquely named test user, reads it, and deletes that user. It is not run by `npm test`. If you choose to run it, use only a disposable local development database:

```sh
cd server
npx tsx src/tests/prisma.test.ts
```

Do not run that script against production or an unknown database.

## API overview

All routes are mounted under `/api`:

| Area | Endpoints |
| --- | --- |
| Authentication | `POST /auth/signup`, `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`, `PATCH /auth/me`, `PATCH /auth/password` |
| Readings | `POST /readings`, `GET /readings`, `GET /readings/daily`, `PATCH /readings/:id`, `DELETE /readings/:id` |
| Reports | `GET /readings/summary`, `GET /readings/reports` |

Reading list supports pagination (`page`, `limit`) and optional inclusive calendar-date filters (`startDate`, `endDate`). User-specific endpoints require the authentication cookie. The server also exposes `GET /api/health` for a basic health response.

## Screenshots

The current repository screenshots are below. Login and Add Reading screenshots have not been captured yet.

### Signup

![Sweety signup screen](docs/screenshot/01-signup.png)

### Dashboard

![Sweety dashboard](docs/screenshot/02-dashboard.png)

### Reading history

![Sweety reading history reports overview](docs/screenshot/03-reading-history-reports.png)

### Monthly glucose trend

![Sweety monthly glucose trend with individual readings](docs/screenshot/04-monthly-glucose-trend.png)

### Settings

![Sweety account settings](docs/screenshot/05-settings.png)

## Notes

### Assumptions

- PostgreSQL is available and the configured database is a local development database for the setup steps above.
- Reading dates represent calendar dates (`YYYY-MM-DD` / PostgreSQL `DATE`), and the seed uses UTC calendar days to avoid timezone shifts.
- The fixed demo email is reserved for local demonstration. A pre-existing account with that email is preserved by the seed.

### Current limitations

- Automated unit, integration, and browser test suites are not configured. The server `npm test` command is still a placeholder.
- Production deployment requires environment-specific CORS, cookie, HTTPS, and CSRF configuration; CORS alone is not CSRF protection.
- The demo seed creates sample readings for one user and is intended only for local demonstration.

### Possible improvements

- Add automated service, API, and frontend tests with isolated test databases.
- Add a deployment guide and environment validation at startup.
- Add an explicit CSRF defense and operational guidance for production cookie settings.
- Add supported data export/backup guidance and more controlled demo-data selection.

## Medical disclaimer

Sweety is intended only to record and track glucose readings. It is not a medical device, does not provide diagnosis or treatment recommendations, and does not replace professional medical advice. Consult a qualified healthcare professional about your readings and care.
