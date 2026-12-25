# Recovery DZ — backend phase 1

## Included in this phase

- Firebase Authentication with email and password.
- Mandatory email verification before a user can enter the dashboard.
- Password-reset email flow.
- A per-user Firestore profile created with the fixed role `recovering`.
- Cloud persistence for completed programme modules under `users/{uid}/moduleProgress/{moduleId}`.
- UID-scoped browser preferences and mood-note cache. Mood entries and their text are **not** uploaded in this phase.
- Administrator dashboard entry is hidden unless the signed-in UID has an administrator record or an administrator CMS role in Firestore.

## Firebase project configuration

The client currently uses the public web configuration from the reference `App-of-rokaya` project: project ID `gen-lang-client-0599184832` and named database `ai-studio-recoverydz-cd128ad0-41df-4647-804a-035aeeabbb64`. It may be overridden at build time with:

```dotenv
VITE_FIREBASE_API_KEY=your-firebase-web-api-key
VITE_FIREBASE_PROJECT_ID=your-firebase-project-id
VITE_FIREBASE_DATABASE_ID=(default)
```

These are browser configuration values, not server secrets. Never put a Firebase Admin SDK service-account key in `VITE_*` variables or in the client repository.

In Firebase Console for the selected project:

1. Enable **Authentication → Sign-in method → Email/Password**.
2. Add the GitHub Pages host `achirbilal27-wq.github.io` to the authorized domains.
3. Ensure the email-verification and password-reset templates are configured.
4. Deploy the included Firestore rules to the same database ID configured above.
5. To enable the admin panel, create `admins/{firebase-auth-uid}` from Firebase Console for the trusted administrator. The browser cannot create or promote administrator records.

The reference configuration uses the named Firestore database `ai-studio-recoverydz-cd128ad0-41df-4647-804a-035aeeabbb64`. The `firebase.json` file binds the rules to that exact database. Deploy only that database's rules:

```bash
npx firebase-tools deploy --only firestore:ai-studio-recoverydz-cd128ad0-41df-4647-804a-035aeeabbb64 --project YOUR_FIREBASE_PROJECT_ID
```

The repository intentionally does not contain a `.firebaserc` selection: deployment must name the target project explicitly to avoid pushing rules to the wrong Firebase project.

## Data boundary

The cloud stores only the authentication account, a pseudonym, the fixed role, consent flags, and completed module IDs in this phase. Personal journal content, mood notes, specialist messages, profile/medical details, and family reflections remain outside Firestore because their consent flows, access model, and dedicated screens have not yet been integrated.

The legacy CMS editor and its content collections still use browser storage. Administrator authentication is now checked, but CMS publishing is **not** yet a cloud operation.

## Hosting boundary

GitHub Pages serves the static React/Vite application. It cannot run the Express `server.ts` in the reference project. The assistant and CMS server endpoints require a separately hosted backend and must be added in a later phase. Do not point the frontend at non-existent `/api/*` routes on GitHub Pages.
