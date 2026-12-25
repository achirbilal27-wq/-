# Recovery DZ — backend phase 2 status

## Production hosting boundary

The production web application is a static React/Vite site hosted only on GitHub Pages:

- Site: https://achirbil27-wq.github.io/-/
- Repository branch: `main`
- Build/deploy workflow: `.github/workflows/deploy-pages.yml`

GitHub Pages does not execute Node.js or Express. The `server.ts` and `Dockerfile` files are retained as an optional local/API prototype and are not deployed by the production workflow. No Cloud Run, external API host, or other application hosting target is configured by this repository.

## Firebase services

The browser connects directly to Firebase Authentication and the named Firestore database using the user's Firebase ID token. Firestore Security Rules remain the authorization boundary. The production Firestore rules are deployed separately by the GitHub Actions workflow `.github/workflows/firebase-firestore-deploy.yml`; that workflow updates Firebase rules only and does not host the website or an API.

Recovery DZ shares the Firebase project and named database with App-of-rokaya. Existing collections are preserved. Recovery-specific records use isolated collection names:

- `recoveryCmsState` and `recoveryCmsAuditLogs`
- `recoveryAppointments`
- `recoverySpecialistRoles`

## API prototype status

The Express API in `server.ts` contains prototype endpoints for CMS administration, appointments, specialist assignment, and optional educational content generation. Those endpoints require a running Node.js server and are **not available from the production GitHub Pages site**.

The frontend API client can be configured for local development with `VITE_API_BASE_URL`, but this variable is intentionally not passed into the GitHub Pages build. Do not add a Cloud Run URL or another external hosting URL to the Pages workflow.

For local API development only:

```bash
bun install --frozen-lockfile
cp .env.example .env
bun run dev:api
```

Run the Vite frontend separately with `bun run dev`. If local API routes are being tested, configure `VITE_API_BASE_URL=http://localhost:8080` in a local-only Vite environment file; never commit a production API URL or server secret.

## Security and data boundaries

- Firebase ID tokens are verified by the API prototype before protected server operations.
- Firestore rules validate direct client access independently of UI role visibility.
- Recovery booking records use the dedicated `recoveryAppointments` namespace and do not overwrite App-of-rokaya's `appointments` collection.
- Journal text, mood notes, private reflections, and message histories are not uploaded by the Recovery DZ API prototype.
- Gemini keys and other server-only secrets must never be placed in `VITE_*` variables or browser bundles.
- Production GitHub Pages hosting does not imply that the API prototype's server-side features are active.

## Validation

```bash
bun run lint
bun run test
bun run build
```

CI also compiles the Firestore rules with the emulator and runs a local Docker smoke test for the retained API prototype. That smoke test validates the container only; it does not deploy or activate the API in production.
