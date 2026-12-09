# SkillBarter-Next Testing Guide

## 1. Test Architecture

The testing strategy validates the system at multiple layers:
1. **Unit Tests**: Password hashing (Argon2id), JWT creation/verification, matching rules, Zod contract validation.
2. **API Integration Tests**: Supertest HTTP integration tests against Express with real MongoDB persistence via an isolated `mongodb-memory-server` instance.
3. **End-to-End Multi-User Journey**: Complete two-user reciprocal skill exchange flow from independent registration to final reviews and safety moderation.

---

## 2. Running Automated Tests

Run the full test suite across backend and frontend workspaces:

```bash
npm test
```

Or run tests per workspace:

```bash
# Run backend integration & unit tests
npm test -w backend

# Run frontend schema & client tests
npm test -w frontend
```

---

## 3. Test Suites & Coverage

### Backend Tests (`backend/tests/` and `backend/src/`)
1. **`src/app.test.ts`** (23 tests)
   - Health and readiness routes, secure headers, protected-route authorization, auth refresh/logout behavior, email verification-link safety, and shared session-time validation.
2. **`src/config/database.test.ts`** (1 test)
   - Verifies environment configuration and local development database URI.
3. **`src/config/env.test.ts`** (5 tests)
   - Validates distinct production JWT/admin secrets, minimum secret lengths, and rejects secret reuse.
4. **`tests/security.test.ts`** (4 tests)
   - Argon2id password hashing and verification.
   - Rejecting invalid passwords.
   - JWT access token signing, decoding, and expiration validation.
   - Cryptographic random token generation.
5. **`tests/integration.test.ts`** (13 tests)
   - **Step 1**: Independent registration of User A (Alice) and User B (Bob) with email verification.
   - **Step 2**: Login validation and credential rejection for incorrect credentials.
   - **Step 3**: Onboarding for User A (offering TypeScript, wanting Python) and User B (offering Python, wanting TypeScript).
   - **Step 4**: Discover matching engine computing 95% reciprocal compatibility.
   - **Step 5**: User A creating exchange proposal with User B.
   - **Step 6**: User B accepting exchange proposal.
   - **Step 7**: Proposing session times, conflict check, and session confirmation.
   - **Step 8**: Two-party authenticated private messaging thread.
   - **Step 9**: Mutual exchange completion confirmation and completed counts incrementation.
   - **Step 10**: Star review submission and reputation score recomputation.
   - **Step 11**: Community connections and public feed posts.
   - **Step 12**: Two-way blocking and moderation reporting.
   - **Step 13**: Secure admin bootstrapping, platform stats inspection, user moderation, and audit logs.

6. **`src/modules/users/users.service.test.ts`** (1 test)
   - Verifies onboarding preserves zero years of experience for offered and wanted skills.
7. **`src/modules/admin/admin.service.test.ts`** (3 tests)
   - Verifies literal search, oversized-search rejection, and safe pagination bounds.
8. **`src/modules/safety/block-enforcement.test.ts`** (1 test)
   - Verifies blocks prevent starting conversations and requesting connections.

### Frontend Tests (`frontend/tests/`)
1. **`tests/client.test.ts`** (5 tests)
   - Verifies API client exports and registration/onboarding schemas.
   - Verifies reserved search characters are URL-encoded for skills, matches, and admin search.
   - Verifies expired access tokens refresh once and retry the request.
2. **`tests/pwa.test.ts`** (6 tests)
   - Verifies Web App Manifest structure, icons, maskable icons, and standalone config.
   - Verifies iOS/Android/Desktop platform install detection, Safari-on-iOS checks, standalone mode detection, and Install App route visibility (`/` + app pages vs auth routes).
3. **`tests/pwa-ui-visibility.mjs`** (Playwright E2E PWA & UI Visibility suite)
   - Verifies manifest/icons/headers, Install App visibility on `/` before login and on `/dashboard`, `/discover`, `/exchanges`, `/messages`, `/community`, `/admin`, `/profile/[id]`, `/settings`, Install App absence on `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, Android `beforeinstallprompt` + installed badge, iOS Safari sheet, offline fallback, and `v1` -> `v2` SW update.
4. **`tests/a11y-smoke.mjs`** (Playwright + axe-core browser suite)
   - Verifies route status, zero horizontal overflow, form label/keyboard focus order, guest/unverified/onboarding access gates, and zero blocking WCAG 2.0/2.1/2.2 A/AA axe violations across mobile, tablet, and desktop viewports.

---

## 4. Current Test Verification Evidence

Verified locally on `feature/ui-migration-pwa`:
- Backend (`npm test -w backend`): **22 test files, 102 passed tests, 0 failures**.
- Frontend (`npm test -w frontend`): **2 test files, 11 passed tests, 0 failures**.
- Typecheck (`npm run typecheck`): **PASS** (0 errors across `shared`, `backend`, `frontend`).
- Lint (`npm run lint`): **PASS** (0 errors across `shared`, `backend`, `frontend`).
- Browser A11y & Route Smoke (`frontend/tests/a11y-smoke.mjs`): **PASS** (`A11Y_EXIT=0` across mobile, tablet, desktop).
- Browser PWA & Migrated UI E2E: **PASS** (manifest, icons, `sw.js` headers, migrated UI/dark mode, `beforeinstallprompt`, iOS Safari prompt sheet, offline fallback, and `v1` -> `v2` SW update).

CI also runs workspace type checking, linting, dependency audit, backend/frontend Vitest suites, a11y smoke, and the full production build (`npm run build`).
