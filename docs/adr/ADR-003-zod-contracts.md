# ADR-003 Use Zod for configuration and API contracts

- Status: Accepted
- Date: 2026-12-07

## Context

Two kinds of untrusted input reach the framework: configuration (defaults, target manifest, profile, `SG_*`
environment variables, `.env`) and API responses from the app under test. A wrong setting should stop the run before
the first test with a message that names the field. A changed response should fail the test that received it with a
readable diff, not three steps later with `undefined`. Both need TypeScript types as well.

## Decision

Use Zod 4 as the single source of runtime checks and static types:

- `packages/core/src/config/schema.ts` defines `ConfigSchema`; `loadConfig()` merges the layers, validates, freezes
  the result and throws `ConfigError` with `z.prettifyError` output on failure.
- The registry validates every target pack against `PackSchema` when it loads it.
- Each pack defines response schemas (`targets/<id>/schemas/`); every `ApiClient.call()` validates the status code and
  the body, and `expectSchema()` reports each mismatch as `✗ path: message` with the received value.
- Report files (`FunctionalReport`, `RunSummary`) have schemas too, so tools reject malformed input.

## Consequences

- Types are inferred (`z.infer`), so a schema change updates every caller's types.
- API schemas are `.loose()` by default: extra fields are allowed and new fields do not break tests. Fields that must
  never appear (password hashes) are checked by dedicated data-exposure tests instead, so a leak shows as a security
  finding rather than a broken journey.
- Validation costs a little time per response; negligible against network time.

## Alternatives considered

- **JSON Schema with Ajv:** language-neutral and fast, but types need a generator step and error messages need
  formatting work.
- **TypeScript types only:** no runtime check, so a changed response or a typo in an environment variable passes
  silently.
- **io-ts or Valibot:** comparable; Zod has the larger ecosystem and the clearest error output.
