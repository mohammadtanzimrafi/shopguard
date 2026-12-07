# JS-026 The contact form CAPTCHA endpoint returns its own answer

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                   |
| Priority    | P3                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-30                                                                                                                      |
| OWASP       | A06:2025 Insecure Design · API6:2023 Unrestricted Access to Sensitive Business Flows                                       |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/data-exposure.spec.ts` (`DEFECTS.captchaAnswer`)                                             |

## Preconditions

None: the endpoint is public.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
# Three challenges in a row, as a guest.
for i in 1 2 3; do curl -s "$BASE/rest/captcha"; echo; done
```

## Expected

Each challenge carries an id and the question only. The server keeps the answer and checks it when the contact form
is posted.

## Actual

Every challenge includes an `answer` field with the solution, on every call.

## Evidence

```text
{"captchaId":84,"captcha":"3+4-7","answer":"0"}
{"captchaId":85,"captcha":"9*9*6","answer":"486"}
{"captchaId":86,"captcha":"10+8-10","answer":"8"}
```

## Impact

The CAPTCHA stops nobody: a script reads the answer and posts feedback in a loop, so the contact form and the
customer feedback shown on the About page can be flooded. Severity stays minor because no account or payment data is
involved; the contact form is outside the shop journeys (see [requirements](../requirements.md)), and US-30's rule
that responses carry no secrets is what the tracking test checks.
