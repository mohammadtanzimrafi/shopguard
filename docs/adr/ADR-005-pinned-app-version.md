# ADR-005 Pin the app under test by tag and digest; upgrade only through Renovate PRs

- Status: Accepted
- Date: 2026-12-07

## Context

The original plan ran `bkimminich/juice-shop:latest` (gap G2). Juice Shop 20.0.0 moved to Angular 21 and Material
M3, added guest baskets and retired the old chatbot; an unpinned image would have broken locators overnight with no
code change. Tags can also be re-pushed, so a tag alone does not guarantee the same bytes.

## Decision

- Each pack pins its app in `targets/<id>/sut.json`: `image`, `tag`, `digest` (`sha256:`) and
  `healthPath`, plus `version` only when the tag does not name it. That file is the only place the version lives.
- `npm run env:up` and the CI workflows start the app as `<image>:<tag>@<digest>`.
- Global setup reads the version the app reports (`versionProbe`) and stops the run when it differs from the pin.
  `SG_CHECK_VERSION=false` turns the check off for a deliberate comparison run.
- Renovate's regex manager watches `targets/*/sut.json` and `docker/images.json` and opens an upgrade PR (label
  `app-upgrade`, never merged automatically). The PR changes the pin, so its gate runs against the candidate
  version, and `compare.yml` runs the same suite on the pinned and the candidate version and diffs every result (it
  stays red until a reviewer has dealt with each regression). The version follows the tag, so the PR needs no hand
  edit; the full suite can also run on the branch with the manual trigger of `main.yml` or `nightly.yml`.
- The same rule applies to tools: Playwright by exact npm version, k6, ZAP and gitleaks images in
  `docker/images.json`, GitHub Actions by commit SHA.

## Consequences

- Every run is reproducible; a red build always has a code or test cause, never a silent upstream release.
- Upgrades become planned work with a visible diff (risk R1).
- Someone must review and merge upgrade PRs, or the pin ages.

## Alternatives considered

- **`latest` tag:** zero maintenance, unreproducible results.
- **Tag only:** readable, but tags can move; the digest is what the registry actually serves.
- **Vendoring the app image into a private registry:** stronger guarantee, but hosting cost and no benefit for a
  public, open-source app.
