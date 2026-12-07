# Labs

Five hands-on exercises for QA learners, run against a local, deliberately vulnerable shop. Each lab takes 45 to 90
minutes, builds on the previous one, and ends with a "done when" checklist a reviewer can grade.

| Lab                                                 | You learn                                                               | Time   | Points |
| --------------------------------------------------- | ----------------------------------------------------------------------- | ------ | ------ |
| [01 Run and read](01-run-and-read.md)               | Start the stack, run suites, read Playwright, Allure and JSON output    | 45 min | 10     |
| [02 API test](02-api-test.md)                       | Add a typed client method and a Zod schema, write API tests             | 60 min | 20     |
| [03 Page object and journey](03-page-object-e2e.md) | Write a page object and an e2e test with API-arranged data              | 90 min | 25     |
| [04 Known defect](04-known-defect.md)               | Reproduce a defect, write the bug report, track it with `knownDefect()` | 60 min | 20     |
| [05 New target](05-new-target.md)                   | Scaffold a target pack and run the generic suites against it            | 60 min | 25     |

## Before you start

- Node.js 24 (`node -v`), Git, and Docker (or a local Juice Shop 20.2.0 build on port 3000).
- `npm ci` and `npx playwright install --with-deps`.
- `.env` copied from `.env.example`.
- Read [test-strategy.md](../test-strategy.md) once; the labs refer to it.

## Rules

- Work on a branch (`git switch -c lab/<number>-<your-name>`), commit with Conventional Commits, and open a PR when
  the lab says so. The PR gate is part of the grade.
- Point tools only at the local stack. Never run a lab against a public site.
- Lint must pass: `npm run lint` catches hard waits, focused tests and `expect` inside page objects.
- Delete lab-only files before merging anything into `main`, unless your reviewer asks to keep them.

## Grading

| Points | Criterion                                                                    |
| ------ | ---------------------------------------------------------------------------- |
| 50%    | The "done when" checklist of the lab, item by item                           |
| 20%    | Tests pass 10 times in a row with 4 workers (`--repeat-each=10 --workers=4`) |
| 20%    | Readability: names, structure, no duplication, follows CONTRIBUTING.md       |
| 10%    | Traceability: story IDs and tags correct, the RTM shows the new tests        |
