# SkillBarter-Next release audit — 2026-12-04

## Decision

**NOT RELEASE-READY.** This audit uses current repository, Actions, Render, and Atlas evidence. It does not treat code presence, mocked tests, route aliases, or a successful deployment as proof of a complete production-ready user journey.

Required architecture remains Next.js frontend + Express.js API + MongoDB. No production or legacy system was changed during this audit.

## Repository and production protection

- Repository: https://github.com/aithavignesh/SkillBarter-Next
- Default branch: `main`; current head observed: `e3c556fbc25df68ff129a3eeca447c8761c0470e`.
- Development head observed: `8a80660c53ab18dd1d03f7e7b8428ac0c06b223f`.
- Legacy repository `aithavignesh/SkillBarter` main observed at `e167793465ab638824d4fd066a70556ad9a1de41`.
- GitHub branch metadata reports new `main`, new `development`, and legacy `main` as unprotected. The branch-protection details endpoint returned 403 for this integration, so the exact required-check configuration could not be inspected. Treat the lack of branch protection as a release-control blocker; do not promote to production.
- Open PR #69 remains open and points at a November 18 documentation branch. It is stale relative to current development; do not merge as release evidence.
- No production branch, production deployment, legacy production database, or new-repository production database was modified.

## Architecture and current CI

The current tree and workflow configuration retain Next.js, Express and MongoDB. The `CI` workflow on development includes dependency installation, a moderate/high/critical npm audit gate, shared build, typecheck, lint, tests and production build.

On development commit `8a80660c53ab18dd1d03f7e7b8428ac0c06b223f`:
- CI run [46857299621](https://github.com/aithavignesh/SkillBarter-Next/actions/runs/46857299621) passed. Its job steps confirm dependency audit gate, shared build, typecheck, lint, test suite and production build.
- Browser accessibility run [46857299606](https://github.com/aithavignesh/SkillBarter-Next/actions/runs/46857299606) passed, including browser route checks and staging smoke.
- The staging-smoke workflow is designed to require the API readiness response to report status ready, database connected, exact commit SHA and development branch. This is useful exact-commit evidence for the commit above, but does not prove all authenticated business workflows.

## Dependency security finding — 2026-12-04

A fresh pull-request CI run on the audit change found that the root lockfile resolved Mongoose 8.24.7. The dependency audit reported one high-severity advisory (GHSA-xfcm-rmv3-crmq, CVE-2026-142596) and one moderate advisory (GHSA-25v4-hrwm-qj9f), both affecting the resolved 8.24.7 release. The patched release for the existing Mongoose 8.x major line is 8.24.10.

A separate development-targeted security PR, [#96](https://github.com/aithavignesh/SkillBarter-Next/pull/96), updates the backend manifest and root lockfile to Mongoose 8.24.10. On its current head, the dependency audit, shared build, typecheck, lint, tests and production build have passed; the browser accessibility smoke is still running. Do not merge until both required workflows have completed successfully. This dependency change has not yet been deployed to staging or production.

The Render staging service is currently on a Free plan in Singapore. Render's documentation states that regional outbound IP ranges are shared with other services in the same region; exclusive dedicated outbound IPs require a Pro workspace or higher and incur an additional monthly fee. The service's exact outbound ranges must be copied from its Render Dashboard Connect → Outbound tab before an Atlas allow-list decision. Do not substitute Render's inbound allow-list or assume that shared regional ranges provide exclusive isolation.

## Deployment and infrastructure

Render service `skillbarter-next-api-staging` is on branch `development`. The latest deploy observed is live on commit `8a80660c53ab18dd1d03f7e7b8428ac0c06b223f`, completed 2026-12-02.

Current live Render service settings still show:
- `healthCheckPath` is empty, despite repository `render.yaml` specifying `/api/v1/ready`.
- `autoDeployTrigger` is `commit`, while `render.yaml` specifies `checksPass`.
- Render inbound IP allow-list is open to everyone; this is not the same as the service's outbound egress address and cannot be used to derive Atlas allow-list values.

The readiness endpoint could not be independently fetched through the current external web inspection path in this audit. Do not infer a fresh live readiness response from the prior workflow run. A Render Blueprint plan should be generated and reviewed before applying any configuration sync. No service configuration was changed.

## MongoDB Atlas network security

Atlas project `SkillBarter-Next-Development` was inspected directly. Its network access list contains one entry: `0.0.0.0/0`. This permits connections from all IPv4 addresses and is a release security blocker.

Do not replace it with guessed IPs. Determine the actual Render staging outbound egress CIDRs or a supported private networking path first, validate connectivity from the service, then narrow the allow-list. No Atlas network change was made, to avoid locking out staging. Do not alter production database access.

## UI parity and accessibility

- The previous UI parity audit recorded 19 unchecked checklist items; this remains the latest evidence available in this audit.
- The current `frontend/src/app/[...legacy]/page.tsx` still redirects legacy `groups` and `group-details` screens to the generic `/community` feed. The current tree contains no dedicated group model, module, API route or group page, so these are not distinct migrated group workflows. Other legacy screens also intentionally map to shared feature destinations; verify each interaction against the original before treating it as page parity.
- Workshop create/publish/member-workshop routes were not demonstrated as distinct complete workflows; workshop publishing was previously gated on premium entitlement.
- A route count or passing automated browser smoke does not establish page-by-page parity. Matched screenshots, real interaction comparison, keyboard-only checks and screen-reader acceptance remain outstanding.
- The current automated browser suite tests configured routes at mobile, tablet and desktop viewports using Playwright/axe, but does not constitute manual WCAG 2.2 AA sign-off.

## Authentication, email/OTP and authorization

Automated tests and implementation exist for authentication/session behavior, but this audit does not contain fresh staging evidence for:
- an unverified member completing onboarding while remaining blocked from protected features until verification;
- successful real inbox email verification and OTP delivery to a real handset;
- admin versus non-admin authorization on live staging;
- block enforcement, report submission/moderation, and profile privacy behavior under real staging accounts.

Do not treat provider configuration or unit tests as proof of delivery to recipients.

## Existing automated lifecycle coverage

`backend/tests/integration.test.ts` contains an HTTP-level two-user journey through registration, unverified onboarding, verification, reciprocal matching, request/acceptance, session scheduling/confirmation, private messaging, mutual completion, one participant's review, safety reporting/blocking, and admin checks. The backend Vitest setup starts an isolated `MongoMemoryServer` for the suite. This is meaningful automated integration coverage, but it is **not** a run against the deployed Render staging service or the staging MongoDB database. The separate two-sided review service test covers both participants' reviews in isolation; live two-account staging persistence remains unverified.

## End-to-end marketplace journey

No current evidence was found for a real two-account staging journey covering:
1. two separate registrations and onboarding;
2. reciprocal skills and a genuine match;
3. request and acceptance;
4. scheduling;
5. participant-only messaging;
6. completion;
7. reviews from both participants.

Isolated automated tests or mocked users do not satisfy this criterion. The full lifecycle must be run on staging with controlled test accounts and verified persisted records.

## Required next work

1. Resolve UI parity gaps with distinct implementations for any missing screens; keep changes on feature branches and verify them against the legacy UI without modifying the legacy app.
2. Run staging onboarding/verification-gate tests with verified and unverified test accounts.
3. Capture actual inbox email and handset OTP delivery evidence.
4. Test live admin authorization, blocks, reports and privacy controls with separate roles/accounts.
5. Reconcile Render Blueprint settings after reviewing the exact proposed plan; ensure deployment checks gate release.
6. Establish verified Render outbound egress or private networking, then restrict Atlas staging access from `0.0.0.0/0`.
7. Complete a real two-user staging lifecycle and verify the corresponding MongoDB records.
8. Add branch protections/required checks for new `main` before production promotion, while preserving the current production and legacy branch heads.

## Safety statement

No data migration is claimed. No production branch, production deployment, legacy repository, or production database was modified. Keep the architecture fixed and continue reversible development on feature branches and `development`. Do not promote until every release gate has current, direct evidence.
