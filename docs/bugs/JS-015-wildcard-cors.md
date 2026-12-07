# JS-015 Every response allows any origin (Access-Control-Allow-Origin: \*)

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                   |
| Priority    | P2                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-39                                                                                                                      |
| OWASP       | A02:2025 Security Misconfiguration · API8:2023 Security Misconfiguration                                                   |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `suites/generic/headers/` via the `headers:access-control-allow-origin` match key (`DEFECTS.wildcardCors`)                 |

## Preconditions

None.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
# A request that claims to come from a foreign site.
curl -s -D - -o /dev/null "$BASE/rest/products/search?q=apple" -H 'Origin: https://evil.example' | grep -i '^access-control'
curl -s -D - -o /dev/null "$BASE/" -H 'Origin: https://evil.example' | grep -i '^access-control'
```

## Expected

Either no `Access-Control-Allow-Origin` header (same-origin only), or an explicit allow-list of the shop's own
origins.

## Actual

`Access-Control-Allow-Origin: *` on the document and on API responses, for any `Origin`.

## Evidence

```text
Access-Control-Allow-Origin: *
Access-Control-Allow-Origin: *
```

## Impact

Any website a customer visits can read the shop's API responses from the customer's browser. The wildcard does not
send cookies, but the app's bearer token sits in `localStorage`, so a script injected elsewhere in the shop can use it
cross-origin. The wildcard also hides real CORS mistakes, because nothing is ever refused.
