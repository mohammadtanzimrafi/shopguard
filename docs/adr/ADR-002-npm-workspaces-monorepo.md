# ADR-002 Organise ShopGuard as an npm workspaces monorepo

- Status: Accepted
- Date: 2026-12-07

## Context

ShopGuard has an app-agnostic core, one pack per tested app, generic suites, CLI tools and a dashboard. A change to
the TargetPack contract must land together with the packs that implement it. The core must never depend on an app,
and a pack must never depend on another pack (goal GL3: a second app with zero core changes).

## Decision

One repository with npm workspaces:

| Workspace            | Package                     |
| -------------------- | --------------------------- |
| `packages/core`      | `@shopguard/core`           |
| `packages/tools`     | `@shopguard/tools`          |
| `packages/dashboard` | `@shopguard/dashboard`      |
| `targets/<id>`       | `@shopguard/target-<id>`    |
| `suites/generic`     | `@shopguard/suites-generic` |

Boundaries are enforced by `no-restricted-imports` rules in `eslint.config.mjs`, generated per target folder:

- `packages/core` imports nothing from `targets/`, `suites/` or other `@shopguard/*` packages.
- A target pack imports only `@shopguard/core`, never another pack, `suites/` or `packages/`.
- Generic suites import only `@shopguard/core` and reach the app through the registry.

## Consequences

- A contract change and its packs ship in one PR and one CI run.
- One lockfile, one `npm ci`, one TypeScript config and one lint config for everything.
- The registry loads packs by package name (`require('@shopguard/target-<id>')`), so a new pack needs `npm install`
  once to be linked.
- Lint, not convention, keeps the layers apart; a boundary violation fails the PR gate.

## Alternatives considered

- **Separate repositories per pack:** independent versioning, but every contract change needs coordinated releases
  across repositories, and CI cannot test a pack against an unreleased core.
- **One flat package:** simplest, but nothing stops app code leaking into the core, which defeats the platform goal.
- **pnpm or Nx/Turborepo:** faster installs and task caching, but another tool to learn for a repository this size;
  npm workspaces ship with Node.
