## What and why

<!-- One or two sentences. Link the issue or user story (US-xx) this change serves. -->

## Type

- [ ] Tests (new or changed coverage)
- [ ] Framework (core, tools, dashboard)
- [ ] Target pack (new target, app upgrade, page objects)
- [ ] CI, environments, performance or security tooling
- [ ] Documentation

## Checklist

- [ ] `npm run lint`, `npm run typecheck` and `npm run test:unit` pass locally
- [ ] New tests carry `meta({ story })` tags and follow the layers (no assertions in pages or components)
- [ ] Known app defects use `knownDefect()` with a bug report in `docs/bugs/`, not a skipped test
- [ ] Visual baselines changed only through the **Update visual baselines** workflow
- [ ] Thresholds, the host allow-list or ZAP rules changed only with a reason in this description
- [ ] No secrets, tokens or unmasked HAR files in the diff
- [ ] Docs, ADRs and CHANGELOG updated where behaviour changed
