# Security policy

## Scope

This policy covers **ShopGuard itself**: the core, tools, dashboard, target packs, workflows and documentation in
this repository.

It does not cover the apps under test. OWASP Juice Shop is insecure on purpose; its planted flaws are documented in
[docs/bugs/](docs/bugs/README.md) as known defects, not vulnerabilities of this project. A genuine Juice Shop or
PrestaShop defect belongs with that project (Juice Shop: its GitHub repository; PrestaShop: its security policy).

In scope, for example:

- secrets, tokens or personal data leaking into reports, traces, HAR files, artifacts or the published dashboard;
- a way to aim k6, Lighthouse or ZAP at a host outside the allow-list;
- workflow injection, over-broad workflow permissions, or a dependency or action that is not pinned;
- test data or tooling that could reach a real person (e-mail, payment, messaging).

## Supported versions

| Version | Supported |
| ------- | --------- |
| 1.0.x   | Yes       |

## Reporting a vulnerability

Use GitHub's private vulnerability reporting on this repository (**Security → Report a vulnerability**; maintainers
enable it under Settings → Code security). Do not open a public issue. Include the affected file or workflow, steps
to reproduce and the impact you expect. Maintainers aim to acknowledge a report within five working days and to
fix it or explain their decision within 30 days.

## How the project protects itself

**Heavy tools stay on hosts we run.** `perf:k6`, `perf:lighthouse` and `security:zap` call `assertAllowedHost()`
before they start and refuse any host not in `SG_HEAVY_TOOL_HOSTS` (default `localhost`, `127.0.0.1`, `sut`).
Matching is exact, so `localhost.example.com` is refused. Widening the list is a reviewed change with a reason in
the PR. Never load-test or actively scan a system you do not own or have written permission to test.

**The app runs locally.** `npm run env:up` binds the app to `127.0.0.1` and pins its image by digest. CI starts the
same stack inside the job.

**Secrets.**

- `.env` is git-ignored; `.env.example` holds only names and public demo values.
- CI reads `SG_ADMIN_PASSWORD`, `SG_QASE_TOKEN` and `SG_CHAT_WEBHOOK` from GitHub secrets; steps that need an
  optional secret switch off when it is empty. Without an `SG_ADMIN_PASSWORD` secret, CI uses the target's public demo
  admin password (Juice Shop `admin123`, PrestaShop `prestashop_demo`): both apps run only inside the job, never
  exposed. Set the secret to override it, for example for a target whose admin password is not public.
- gitleaks runs in the pre-commit hook (when installed) and in the PR gate. `.gitleaks.toml` exempts exactly three
  public test values: the Juice Shop and PrestaShop demo admin passwords and the published Visa test card number.
- HAR files are masked before they are attached: authorization headers, cookies and secret-looking fields become
  `***`.

**Test data.** Accounts are created per run on the reserved `shopguard.test` domain with generated passwords. Card
data is the published test number. Seeded app accounts are used only to sign in.

**Evidence.** Traces, screenshots and videos can contain tokens of the throwaway test accounts of a run. They are
kept as CI artifacts; publish them only from runs against a local or CI-hosted app.

**Workflows.** Third-party actions are pinned to full commit SHAs. Every workflow defaults to read-only
`contents`; only the jobs that publish, release, update baselines or open issues get write access. Renovate
opens update PRs; only patch updates of dev dependencies merge themselves after a green PR gate, and app upgrades
always wait for review.
