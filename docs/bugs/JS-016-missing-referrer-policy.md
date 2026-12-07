# JS-016 No Referrer-Policy header

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S4 Trivial                                                                                                                 |
| Priority    | P3                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-39                                                                                                                      |
| OWASP       | A02:2025 Security Misconfiguration                                                                                         |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `suites/generic/headers/` via the `headers:referrer-policy` match key (`DEFECTS.missingReferrerPolicy`)                    |

## Preconditions

None.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
curl -s -D - -o /dev/null "$BASE/" | grep -i '^referrer-policy' || echo 'no Referrer-Policy header'
```

## Expected

`Referrer-Policy: strict-origin-when-cross-origin` (or stricter) on the document.

## Actual

No `Referrer-Policy` header. See the full header list in [JS-014](JS-014-missing-csp.md).

## Evidence

```text
no Referrer-Policy header
```

## Impact

Low. Current browsers already default to `strict-origin-when-cross-origin`, and the app keeps its page state in the
URL fragment (`/#/search?q=...`), which browsers never send in `Referer`. The header is still part of the baseline
the headers suite expects from every target, and older browsers fall back to sending full URLs.
