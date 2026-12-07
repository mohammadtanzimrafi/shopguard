# JS-014 No Content-Security-Policy header

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                   |
| Priority    | P2                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-39                                                                                                                      |
| OWASP       | A02:2025 Security Misconfiguration                                                                                         |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `suites/generic/headers/` via the `headers:content-security-policy` match key (`DEFECTS.missingCsp`)                       |

## Preconditions

None.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
curl -s -D - -o /dev/null "$BASE/"
curl -s -D - -o /dev/null "$BASE/" | grep -i '^content-security-policy' || echo 'no Content-Security-Policy header'
```

## Expected

The HTML document is served with a `Content-Security-Policy` header that at least restricts `script-src`,
`object-src` and `frame-ancestors`.

## Actual

No `Content-Security-Policy` header on the document or on API responses.

## Evidence

```text
HTTP/1.1 200 OK
Access-Control-Allow-Origin: *
X-Content-Type-Options: nosniff
X-Frame-Options: SAMEORIGIN
Feature-Policy: payment 'self'
X-Recruiting: /#/jobs
Accept-Ranges: bytes
Cache-Control: public, max-age=0
Last-Modified: Mon, 07 Dec 2026 11:53:18 GMT
ETag: W/"24d2-1a25059e4bf"
Content-Type: text/html; charset=UTF-8
Content-Length: 9426
Vary: Accept-Encoding
Date: Mon, 07 Dec 2026 12:25:06 GMT
Connection: keep-alive
Keep-Alive: timeout=5

no Content-Security-Policy header
```

## Impact

Any injected script (Juice Shop has several XSS paths) runs with full access to the page and the token in
`localStorage`. A CSP is the main browser-side limit on that damage.
