# Contributing to ShopGuard

Read [README.md](README.md) for setup and [docs/test-strategy.md](docs/test-strategy.md) for how we test. This file
covers how to change the code.

## Workflow

1. Branch from `main`: `feat/…`, `fix/…`, `test/…`, `docs/…`, `chore/…`.
2. Keep a PR to one purpose. A new pack, a framework change and new tests are three PRs.
3. Run the checks the PR gate runs before you push:

   ```bash
   npm run lint && npm run format:check && npm run typecheck && npm run test:unit
   npm run rtm -- --check
   npm run test:smoke
   ```

4. Open the PR with the template filled in. Merge only with a green PR workflow and an approving review; set the
   owners in `.github/CODEOWNERS` when you create the repository so safety-relevant files get the right reviewer.
5. Squash-merge with a Conventional Commit title.

## Commits

Commits follow [Conventional Commits](https://www.conventionalcommits.org/); commitlint checks them in the
`commit-msg` hook with `@commitlint/config-conventional`.

```text
feat(core): add requireCapability() for capability-gated tests
fix(juice-shop): wait for basket rows before the a11y scan
test(juice-shop): cover wallet top-up limits (US-18)
docs(bugs): add the JS-022 reset reproduction
```

Use the package or pack as the scope: `core`, `tools`, `dashboard`, `generic`, `juice-shop`, `prestashop`, plus
`ci`, `docs`, `bugs` and `deps`.

## Hooks

Husky installs two hooks on `npm ci`:

| Hook         | Runs                                                                                        |
| ------------ | ------------------------------------------------------------------------------------------- |
| `pre-commit` | lint-staged (ESLint `--fix` and Prettier on staged files), then gitleaks if it is installed |
| `commit-msg` | commitlint                                                                                  |

Install [gitleaks](https://github.com/gitleaks/gitleaks) locally; without it the secret scan runs only in CI. Never
bypass hooks with `--no-verify`.

## Rules ESLint enforces

| Rule                                                              | Where                               | Why                                                  |
| ----------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------- |
| `packages/core` imports no target, suite, tool or dashboard       | `packages/core/**`                  | The core knows no app                                |
| Generic suites import only `@shopguard/core`                      | `suites/**`                         | They reach an app through the target registry        |
| A pack imports only `@shopguard/core`, never another pack         | `targets/<id>/**`                   | Packs stay independent and removable                 |
| No `expect` import                                                | `pages/`, `components/`, core `ui/` | Page objects hold locators and actions; tests assert |
| No `waitForTimeout`                                               | tests, pages, components            | Hard waits are slow and still flaky                  |
| No `force: true`, element handles or `page.$eval`                 | pages, components                   | Bypass actionability checks and auto-waiting         |
| No `test.only`; `test.skip` only with a condition                 | tests                               | Focused or silent skips hide coverage                |
| No `if` in a test body; no `expect` inside a condition            | tests                               | A test has one path                                  |
| Every test asserts (`expect`, `expectApiError` or `expectSchema`) | tests                               | No test passes by doing nothing                      |
| `import type` for type-only imports; `===` only                   | everywhere                          | Consistency                                          |

## Writing tests

**Traceability.** Every test passes `meta()` as its details, with at least one story from
[docs/requirements.md](docs/requirements.md) and its tags:

```ts
test(
  "a customer cannot read another customer's basket",
  meta({ story: 'US-26', tags: ['@api', '@security'] }),
  async ({ api }) => {
    // …
  },
);
```

Tags come from the `TAGS` list in `packages/core/src/fixtures/meta.ts`. Add `qase` ids when the case exists in Qase.
A story whose risk score is 15 or more needs at least one API and one UI test; `npm run rtm -- --check` fails the PR
gate otherwise.

**Layers.** Tests arrange through typed API clients, act through page objects or clients, and assert in the test.
Clients validate status and schema on every call, so tests never use `request` directly. Locators prefer, in order:
role with name, label, text, test id. CSS that depends on framework-internal classes needs a comment saying why.

**Data.** Never rely on records another test created.

- `api('customer')` and `shopAs('customer')` use the worker's customer. Use them for reads and for changes that
  `seed` undoes.
- `seed.address()`, `seed.card()`, `seed.basketItem()` and `seed.order()` create records and register their removal.
- `freshCustomer()` gives a new account for tests that change account state (password, wallet, orders).
- Anything else you create: register its removal with `cleanup.add(label, () => …)`. Cleanup runs in reverse order
  after the test, and a failed cleanup is annotated on the test instead of hiding its result.
- Generated e-mail addresses use the `shopguard.test` domain (`uniqueEmail()`); passwords come from
  `strongPassword()`. Never use a real address or a seeded account's credentials beyond signing in.

**Known defects.** When the app is wrong, assert the correct behaviour and call `knownDefect()` first:

```ts
test('a customer cannot list all users', meta({ story: 'US-28', tags: ['@api', '@security'] }), async ({ api }) => {
  knownDefect(DEFECTS.userList);
  // assert the correct behaviour
});
```

The test is then an expected failure with a link to its report, and it turns red the day the app is fixed. Every
`DEFECTS` entry needs a report in `docs/bugs/` whose steps run as written; see
[docs/bugs/README.md](docs/bugs/README.md). Never skip a test to hide a defect.

**Capabilities.** Tests that need a feature not every pack has call `requireCapability(target, 'checkout')` (or
`api`, `a11y`, …) so they skip with a reason on packs that lack it.

**Flaky tests.** Fix the cause. If you cannot fix it today, tag it `@quarantine` and add an entry to
[docs/flaky-tests.md](docs/flaky-tests.md); it then runs only in the quarantine project. A quarantined test leaves
quarantine after 10 green repeats (`--repeat-each=10`).

**Baselines.** Visual baselines change only through the **Update visual baselines** workflow. Accessibility baselines
change with `SG_A11Y_UPDATE_BASELINE=1 npm run test:a11y`; explain every new violation in the PR.

## Changing the framework

- A decision that is hard to reverse (a tool, a contract, a layer) gets an ADR in [docs/adr/](docs/adr/README.md).
- Changes to the target contract bump `TARGET_CONTRACT_VERSION` and update both packs in the same PR.
- New tools, thresholds or ZAP rule decisions need a reason in the PR description.
- Add a line under `## [Unreleased]` in [CHANGELOG.md](CHANGELOG.md) for anything a user of the platform would notice.

## Pull request checklist

The [PR template](.github/pull_request_template.md) holds the checklist. In short:

- [ ] Lint, format, types and unit tests pass locally.
- [ ] New tests carry `meta({ story })` and tags, and follow the layers.
- [ ] Known defects use `knownDefect()` with a report in `docs/bugs/`.
- [ ] Baselines changed only through their workflows or flag.
- [ ] No secrets, tokens or unmasked HAR files in the diff.
- [ ] Docs, ADRs and CHANGELOG updated where behaviour changed.
