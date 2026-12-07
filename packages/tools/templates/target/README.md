# **TARGET_NAME** target pack

ShopGuard pack for **TARGET_NAME**, created by `npm run new:target`. The core and the generic suites reach the
app only through `target.ts`; everything specific to **TARGET_NAME** lives in this folder.

## Get it running

1. Pin the release under test in `sut.json` (image, tag, version, digest) and set `healthPath` to a URL that
   answers 200 once the app is ready.
2. Run `npm install` so the workspace links `@shopguard/target-__TARGET_ID__`.
3. Check the ports in `docker/compose.__TARGET_ID__.yml`, then start the stack:
   `npm run env:up -- --target __TARGET_ID__` (local base URL: **BASE_URL**).
4. Run the generic suites: `SG_TARGET=__TARGET_ID__ npm run test:generic`.

## Grow the pack

| File                                  | Purpose                                                                         |
| ------------------------------------- | ------------------------------------------------------------------------------- |
| `target.ts`                           | Identity, pinned version, roles, pages for the generic suites, capability flags |
| `auth.ts`                             | `createAccount` and `signIn` for customers (API first, UI login as fallback)    |
| `tests/api/`                          | API tests; add `api/` clients and `schemas/` as they grow                       |
| `tests/e2e/`, `pages/`, `components/` | Journeys and their page objects                                                 |

Every test carries `meta({ story })` so the RTM can trace it. Switch on `api`, `checkout`, `perf` and `zap`
in `capabilities` once the pack supports them, and add the target to the CI matrix.
