# ADR-004 Create users per worker through the API, one session per persona per worker

- Status: Accepted
- Date: 2026-12-07

## Context

The original plan reused one logged-in user (`.auth/user.json`) for all parallel tests (gap G1). With
`fullyParallel` on, basket and order tests overwrite each other and fail at random, which looks like flakiness but is
shared state. Logging in through the UI in every test would fix isolation but cost seconds per test and test the
login form hundreds of times.

## Decision

- Each Playwright worker creates its own customers through the app's API on first use: `customer` (sequence 1) and
  `customerB` (sequence 2, for cross-user tests). E-mail pattern: `sg+<runId>-w<worker>-<n>@shopguard.test`.
- The pack's `AuthStrategy.signIn` turns an account into a session: headers for API clients, storage state (and an
  init script for `sessionStorage`) for browsers. `SessionPool` keeps one session per persona per worker and writes
  it to `.auth/<persona>-w<worker>.json` for debugging.
- The seeded admin signs in once per run in global setup (`.auth/admin.json`, tagged with the run id) and is used
  read-only.
- Tests that change the account itself use `freshCustomer()`, a throwaway account for that test alone.

No two workers ever share a mutable account.

## Consequences

- Tests are independent of order and worker; a 4-worker run logs 4 distinct customers (gate G1).
- Sign-in happens once per worker and persona, not per test, so the suite stays fast.
- Every record traces back to its run and worker by e-mail, which helps debugging on a shared environment.
- Accounts accumulate in a long-lived local app; `npm run env:reset` clears them, and CI uses a fresh container per
  job.
- Each pack must implement `createAccount` and `signIn`; for apps without an API this means HTTP form submission
  (see the PrestaShop pack).

## Alternatives considered

- **One shared login:** the cause of G1.
- **UI login in every test:** isolated but slow, and it tests the login form instead of the behaviour under test.
- **A pool of pre-seeded users:** needs a seeding step per app and a locking scheme between workers; per-worker
  creation is simpler and works for any app with registration.
