# Generic suites

Checks that run against any target pack, driven only by its manifest (`pages[]`, `ui`, `sut`, `knownDefects`).
They import nothing but `@shopguard/core`, so a new pack gets them as soon as its pages are declared.

| Folder     | Playwright project                  | What it checks                                                                                                                                               | Story        |
| ---------- | ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------ |
| `smoke/`   | every device project                | Each declared page opens as its persona, answers < 400 and logs no console errors; the document reaches the browser with the security headers the shop meets | US-33, US-39 |
| `links/`   | `links`                             | Same-origin links on each declared page answer < 400 (at most 50 per page)                                                                                   | US-33        |
| `headers/` | `api`                               | Baseline security headers on the document and, if the pack has an API, its health endpoint                                                                   | US-39        |
| `a11y/`    | `a11y`                              | axe WCAG 2.2 A/AA rules with a per-page baseline ratchet                                                                                                     | US-34        |
| `visual/`  | `visual-chromium`, `visual-pixel-7` | Masked full-page screenshots against per-target baselines                                                                                                    | US-36        |

`support/` holds the shared helpers; it contains no tests.

```powershell
npm run test:generic                                # smoke, links, headers and a11y for SG_TARGET
npm run test:a11y
npm run test:visual                                 # skipped outside Linux unless SG_VISUAL_ANY_OS=1
```

## Known defects

HSTS is checked only over HTTPS, and the API rules (CORS, MIME sniffing) only for packs that declare
`capabilities.api`. A header rule whose key (`headers:<header-name>`) matches a pack's known defect runs as an expected failure
(`test.fail`), so it stays visible and turns red the day the app is fixed. Accessibility rules accepted by the
baseline that match `a11y:<rule-id>` get an `issue` annotation linking the bug report.

## Accessibility baseline ratchet

`a11y/baselines/<target>.json` lists, per page, the violating node count accepted for each axe rule:

```json
{ "login": { "label": 1, "label-content-name-mismatch": 5 } }
```

A test fails when a rule is missing from its page's baseline or has more violating nodes than the baseline allows.
When a count drops, the test passes with an `a11y-improved` annotation: lower the baseline so it cannot creep back.

```powershell
$env:SG_A11Y_UPDATE_BASELINE = '1'; npm run test:a11y; Remove-Item Env:SG_A11Y_UPDATE_BASELINE
```

The update run scans the pages one after another (they share one file), rewrites the baseline from what it found and
drops pages that left the manifest. Review the diff before committing: the baseline should only ever shrink.

Every scan writes `reports/a11y/<target>-<page>.json` for the run collector:
`{ target, page, url, violations: [{ id, impact, help, nodes }], newViolations: string[], baselineViolations: number }`,
where `nodes` is a node count, `newViolations` lists rule ids over the baseline and `baselineViolations` counts the
rules still violating but accepted. The full axe result is attached to the test.

## Visual baselines

Screenshots differ between operating systems (fonts, anti-aliasing), so baselines live in
`visual/baselines/<target>/<project>/` and are produced only inside the Playwright Linux image by the snapshots
workflow. Elsewhere the visual tests skip; `SG_VISUAL_ANY_OS=1` compares anyway (for local experiments only, never
commit images made that way). Each page masks its declared `masks` and hides the pack's `ui.transientSelectors`, so a toast cannot shift the layout.

## Waiting for a page

Generic suites know nothing about an app's data, so after the page's `ready` selector they wait for network idle,
web fonts and eager images. This keeps late content (for example a CAPTCHA fetched after render) from making scans
flaky.
