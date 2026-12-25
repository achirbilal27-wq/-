# Recovery DZ — Phase 2 backend

This repository is split into two deployable parts:

- **Web app:** React/Vite on GitHub Pages. It remains static.
- **API:** Express service in `server.ts`, packaged by `Dockerfile` and suitable for Cloud Run or another Node 22 HTTPS host.

The API verifies every Firebase ID token with Firebase Identity Toolkit (`accounts:lookup`). All Firestore requests use the caller's ID token, so Firestore Security Rules remain in force; the API does not use a service-account key and does not trust a UID or role supplied in the request body. Recovery query results are sorted by creation timestamp in the API to avoid adding or overwriting composite indexes in the shared database.

## Shared Firebase database compatibility

Recovery DZ and `App-of-rokaya` use the same Firebase project and the same named Firestore database. The deployed rules file is therefore based on the complete `App-of-rokaya` ruleset, with Recovery DZ additions appended. Existing collections such as `appointments`, `specialists`, `cmsState`, `cmsMedia`, `journal`, and `messages` are preserved.

Recovery-specific records use isolated collection names:
- `recoveryCmsState` and `recoveryCmsAuditLogs` for this platform's compact content editor.
- `recoveryAppointments` for centre visit requests; it does not share the specialist-session `appointments` schema.
- `recoverySpecialistRoles` as the explicit admin-granted Recovery DZ specialist approval marker.

Specialist approval accepts an existing recovering/family account, or an App-of-rokaya specialist account with a verified `specialists/spec_<uid>` profile. A self-selected `specialist` profile without that verified record is not sufficient. Revocation restores the account's prior role and removes only the Recovery DZ approval marker.

## API configuration

Copy `.env.example` to `.env` for local development. Configure these server-side values in the API hosting environment:

- `FIREBASE_API_KEY`: Firebase Web API key for the same project as the client. The public project config is already supplied as a safe default; override only when switching projects. This is not a service-account secret.
- `FIREBASE_PROJECT_ID`: Firebase project ID.
- `FIREBASE_DATABASE_ID`: exact Firestore database ID used by the client.
- `ALLOWED_ORIGINS`: comma-separated origins, for example `https://achirbil27-wq.github.io,http://localhost:3000`.
- `GEMINI_API_KEY`: optional; required only for the assistant and calm-card routes.
- `GEMINI_MODEL`: supported model name selected in Google AI Studio.
- `PORT`: optional; defaults to 8080.

Set `VITE_API_BASE_URL` on the web build to the deployed API origin, without a trailing slash. Never place Gemini keys, service-account credentials, or server-only secrets in a `VITE_*` variable or the browser bundle.

## Run locally

```bash
bun install --frozen-lockfile
cp .env.example .env
bun run dev:api
```

The UI runs independently using `bun run dev`. In local development, add the web origin to `ALLOWED_ORIGINS`.

## Deploy the API

The container listens on `PORT` (default `8080`) and exposes `GET /api/health`.

For Google Cloud Run, enable Cloud Run and Cloud Build APIs and use an authorized Google Cloud identity with permission to deploy Cloud Run services and build source. From the repository root:

```bash
gcloud run deploy recovery-dz-api \
  --source . \
  --project gen-lang-client-0599184832 \
  --region [YOUR_REGION] \
  --allow-unauthenticated \
  --port 8080 \
  --set-env-vars "^@^FIREBASE_PROJECT_ID=gen-lang-client-0599184832@FIREBASE_DATABASE_ID=ai-studio-recoverydz-cd128ad0-41df-4647-804a-035aeeabbb64@ALLOWED_ORIGINS=https://achirbil27-wq.github.io@GEMINI_MODEL=gemini-2.5-flash"
```

The API itself verifies Firebase ID tokens for every protected route. Cloud Run must allow unauthenticated HTTP access so Firebase-authenticated browser requests can reach the API; do not expose any admin function without its Firebase role checks. No Firebase service-account private key is required at runtime because Firestore requests use the caller's ID token.

When the service is deployed, copy its HTTPS service URL into the GitHub repository variable `VITE_API_BASE_URL` (Actions → Variables), without a trailing slash, then run the Pages deployment workflow again. Set `GEMINI_API_KEY` as a server-side Cloud Run secret only if the educational assistant and calm-card generator should be enabled. Never put this key in a `VITE_*` variable.

The container can also be run locally with `docker build -t recovery-dz-api .` followed by `docker run --rm -p 8080:8080 --env-file .env recovery-dz-api`.

## Implemented endpoints

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Liveness |
| GET | `/api/me` | Verified account | Server-derived role |
| GET | `/api/cms/published` | Verified account | Published platform content |
| GET/PUT | `/api/admin/cms/draft` | Admin | Read/save draft CMS content |
| POST | `/api/admin/cms/publish` | Admin | Publish draft and write audit record |
| PUT/DELETE | `/api/admin/specialists/:uid` | Admin | Provision/remove specialist role |
| POST | `/api/appointments` | Verified recovering account + consent | Create a minimal centre visit request |
| GET | `/api/appointments/mine` | Verified account | List own requests |
| POST | `/api/appointments/:id/cancel` | Request owner | Cancel a request before it is accepted |
| GET | `/api/admin/appointments` | Admin | List requests for assignment |
| GET | `/api/specialist/appointments` | Verified specialist | List assigned requests |
| PATCH | `/api/specialist/appointments/:id` | Assigned specialist | Accept, decline, or complete a request |
| PUT | `/api/admin/appointments/:id/assign` | Admin | Assign a verified specialist |
| POST | `/api/assistant` | Verified account | Non-clinical educational assistant |
| POST | `/api/calm-card` | Verified account | Non-clinical supportive card content |

## Data boundaries

- Journal text, mood notes, personal reflections, and message histories are **not** uploaded by the Recovery DZ API. Existing App-of-rokaya journal, chat, and specialist appointment records remain under their original collections and rules.
- Appointment records contain only a centre identifier/name, a contact alias, a phone number, consent state, status, timestamps, and role assignment. The published CMS document stores a rules-readable `centerIds` array; API validation checks the localized centre name, and Firestore rules independently require the requested ID to exist in that published list.
- Users can read only their own appointment records. Specialists can read only records assigned to their UID. Admins may manage all records.
- New accounts remain `recovering`. A trusted administrator provisions a specialist role through the admin workflow; users cannot self-assign it. The administrator enters the target account UID from Firebase Authentication and then assigns each request to an active specialist.
- The assistant is educational only. It must not diagnose, prescribe, provide treatment instructions, or replace human support.

## First deployment checklist

1. Enable Firebase Email/Password Authentication.
2. Authorize the GitHub Pages origin in Firebase Authentication.
3. Deploy the merged `firestore.rules` to the exact database in `FIREBASE_DATABASE_ID` using `firebase deploy --only firestore:rules --project gen-lang-client-0599184832`. The deploy config intentionally does not manage composite indexes, so existing App-of-rokaya indexes are not replaced. Recovery request queries use equality filters and sort results in the API.
4. Deploy the API container and configure server-side environment variables.
5. Set `VITE_API_BASE_URL` in the Pages build environment.
6. Verify `/api/health`, sign in with a verified account, and test the admin, user, and specialist permissions.
7. Preserve the existing trusted administrator identity/rules in the shared database. If a new administrator is needed, provision the appropriate admin record from Firebase Console; never create admin records from the browser.
8. Keep production publication and merge subject to human review.

## Tests

```bash
bun run test
bun run lint
bun run build
```

The automated unit tests cover booking consent/input validation, allowed appointment state transitions, CMS content validation, preservation of App-of-rokaya collection rules, namespaced Recovery collections, and specialist-role authorization guards. CI also builds the Docker image and starts it for a health-endpoint smoke test. End-to-end Firebase permission checks and a production sign-in/role smoke test still require access to the configured Firebase project and deployment credentials.
