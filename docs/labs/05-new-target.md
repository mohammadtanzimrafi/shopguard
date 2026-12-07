# Lab 05 — Add a target with the scaffolder

**Goal:** prove the platform claim yourself: a new app gets smoke, links, headers, accessibility and visual checks
from a manifest alone, with no change to the core or the generic suites. **Time:** 60 minutes. **Points:** 25.

To keep the lab self-contained, the "new app" is the Juice Shop you already run, treated as if ShopGuard knew nothing
about it. Read [adding-a-target.md](../adding-a-target.md) first.

## 1. Scaffold

```bash
npm run new:target -- --name lab-shop --display-name "Lab Shop" --base-url http://localhost:3000
npm install
git status
```

List every file the scaffolder created and say in one line what each is for.

## 2. Pin the app

Fill `targets/lab-shop/sut.json` with the Juice Shop image, tag, version and digest (copy them from
`targets/juice-shop/sut.json`) and set `healthPath` to `/rest/admin/application-version`.

**Question 1:** what would happen at start-up if the digest were wrong but the tag right? What if the running app
reported another version and the pack had a `versionProbe`?

## 3. Describe the pages

In `targets/lab-shop/target.ts`, replace the single `home` page with four guest pages of your choice. For each, find
a `ready` selector that proves the page has rendered its content (not just its frame; see FT-004 in
[flaky-tests.md](../flaky-tests.md)). Add a `ui: { cookies: { … } }` entry that dismisses the welcome banner and the cookie
notice (find the cookie names in the browser's storage after dismissing both once).

Leave `auth.ts` as generated: guest pages need no accounts.

## 4. Run the generic suites

```bash
SG_TARGET=lab-shop npm run test:generic
```

Read the report:

- Which tests ran, which were skipped, and what reasons do the skips give?
- Which header checks fail, and why are they **not** expected failures here, when the same checks are expected
  failures for `juice-shop`? (Hint: `findKnownDefect` and the `matches` keys.)
- Which accessibility violations appear? `SG_A11Y_UPDATE_BASELINE=1` records a baseline; why must a reviewer
  approve that file?

## 5. Check the boundary

```bash
git diff --stat packages/core suites
npm run lint
```

The diff must be empty and lint must pass.

## 6. Clean up

Delete `targets/lab-shop/` and `docker/compose.lab-shop.yml`, then run `npm install` again.

## Done when

- [ ] Scaffolded files listed and explained (4 points).
- [ ] `sut.json` pinned correctly; answer to question 1 (5 points).
- [ ] Four pages with ready selectors that wait for content (6 points).
- [ ] Generic suites ran; skips and failures explained (6 points).
- [ ] Empty diff in `packages/core` and `suites/`; lint passes (4 points).
