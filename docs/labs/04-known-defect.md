# Lab 04 — Reproduce a defect, report it and track it

**Goal:** turn an observation into a reproducible bug report and a test that tracks it without blocking the
pipeline. **Time:** 60 minutes. **Points:** 20.

## The observation

The shop publishes operational metrics in the Prometheus text format, for a monitoring system to collect:

```bash
source docs/bugs/repro-env.sh
curl -s -o /dev/null -w 'HTTP %{http_code}\n' "$BASE/metrics"
curl -s "$BASE/metrics" | grep -v '^#' | head -20
```

Nobody signed in to make those requests. Read through the full response: what does it tell a visitor about the
server and the shop?

## 1. Reproduce and decide

1. Call the endpoint as a guest and as customer A (`-H "Authorization: Bearer $TOKEN_A"`), twice each. Is the
   behaviour stable? Does the token change anything?
2. Write the expected behaviour in one sentence: who may read the metrics, and what does everybody else get?
3. Score it: severity (S1 to S4, from the table in [test-plan.md](../test-plan.md#14-defect-management)) and priority
   (P1 to P3). No customer data is in it, so weigh what it reveals about the server (runtime versions, uptime, memory,
   traffic, uploads) and how an attacker would use that. Justify each in one line.
4. Map it to OWASP Top 10:2025 and API Security Top 10:2023 categories.

## 2. Write the bug report

Copy any report in [docs/bugs/](../bugs/README.md) as a template and create `docs/bugs/JS-1NN-metrics-exposed.md`
(use the next free number above 100 for lab work, so it never clashes with the real reports). Fill every field:
environment with the pinned digest from `targets/juice-shop/sut.json`, preconditions, copy-pasteable steps that start
with `source docs/bugs/repro-env.sh`, expected, actual, evidence (a short excerpt of the response you saw, not all of
it), impact, and "tracked by".

Run your steps in a fresh terminal. A report whose steps do not run as written fails this lab.

## 3. Register the defect

Add an entry to `DEFECTS` in `targets/juice-shop/known-defects.ts`:

```ts
metricsExposed: bug('JS-1NN', 'metrics-exposed', 'Operational metrics are public', 'S?'),
```

The id and slug must match the file name: the `link` the helper builds must point at your report.

## 4. Track it with a test

Add an API client method for `/metrics` first, as in lab 02. The body is plain text, not JSON: the client hands it
over as a string, so its schema is `z.string()`. Then add the test to `tests/api/access-control.spec.ts`:

```ts
test(
  'a guest cannot read the operational metrics',
  meta({ story: 'US-29', tags: ['@api', '@security'] }),
  async ({ api }) => {
    knownDefect(DEFECTS.metricsExposed);
    // Act: fetch the metrics as a guest. Assert the CORRECT behaviour: the call is refused
    // (expectApiError with 401, 403 or 404).
  },
);
```

Run it. The test fails, but the run is green and the report shows it as an expected failure with your bug link.
Now remove the `knownDefect()` line, run again, and see the run turn red. Put the line back.

**Question:** what tells you, months later, that Juice Shop fixed the defect? What do you do then?

## Done when

- [ ] The report's steps run as written in a fresh shell (6 points).
- [ ] Severity, priority and OWASP mapping justified (4 points).
- [ ] `DEFECTS` entry with matching id and slug (3 points).
- [ ] The test asserts the correct behaviour and calls `knownDefect()`; the run is green with an expected failure
      (5 points).
- [ ] Answer to the question (2 points).
