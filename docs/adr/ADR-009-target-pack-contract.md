# ADR-009 Describe each app with a TargetPack contract with capability flags

- Status: Accepted
- Date: 2026-12-07

## Context

ShopGuard must test more than one shop (goal GL3) without forking the framework per app. Generic checks (page health,
links, headers, accessibility, visual, performance smoke) are the same for every shop; only URLs, login and data
differ. Apps also differ in what they offer: PrestaShop has no customer API, a new pack may not support checkout yet.

## Decision

- `packages/core/src/target/contract.ts` defines `TargetPack` (versioned by `TARGET_CONTRACT_VERSION`, SemVer).
  A pack declares its id, pinned version, roles, `AuthStrategy`, `pages[]`, `capabilities`, and optional UI
  settings, performance and security settings and known defects. Data factories stay inside the pack, next to the
  fixtures that use them.
- The registry loads a pack by package name (`@shopguard/target-<id>`) with a dynamic `require`, so the core never
  imports a target statically. It validates the pack against a Zod schema and refuses one whose contract major
  version differs from the core's.
- Generic suites read the selected pack (`currentTarget()`), generate one test per declared page, and call
  `requireCapability()` to skip, with a reason, what the pack does not support.
- Generic findings that are known for a pack are matched by key (`headers:<name>`, `a11y:<rule>`) through
  `findKnownDefect()`, so suites stay app-agnostic.

## Consequences

- A new app needs a pack folder and nothing else (`npm run new:target` creates one); PrestaShop was added with
  contract additions only.
- A breaking contract change bumps the major version and therefore every pack in the same PR
  ([ADR-002](ADR-002-npm-workspaces-monorepo.md)).
- The report shows skipped tests with reasons instead of silently running less on a weaker pack.
- The contract must stay small; anything only one app needs belongs in that pack, not in the core.

## Alternatives considered

- **One fork of the framework per app:** fastest start, then every fix is made N times.
- **Configuration files only (YAML of URLs):** not enough for login and data creation, which need code.
- **Plugins discovered at run time from any folder:** more flexible, but weaker typing and no lint boundaries.
