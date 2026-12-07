# JS-007 Password change uses GET with passwords in the URL and returns the password hash

| Field       | Value                                                                                                                                           |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S2 Major                                                                                                                                        |
| Priority    | P1                                                                                                                                              |
| Status      | Known (by design)                                                                                                                               |
| Story       | US-04, US-30                                                                                                                                    |
| OWASP       | A04:2025 Cryptographic Failures · API3:2023 Broken Object Property Level Authorization                                                          |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b`                      |
| Tracked by  | `targets/juice-shop/tests/api/data-exposure.spec.ts` (`DEFECTS.passwordChangeGet`); the request shape is wrapped by `AuthClient.changePassword` |

## Preconditions

One signed-in customer (A).

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
NEW='Sg-new-Pass9x'
curl -s -w '\nHTTP %{http_code}\n' \
  "$BASE/rest/user/change-password?current=$PASSWORD&new=$NEW&repeat=$NEW" -H "Authorization: Bearer $TOKEN_A"
```

## Expected

A `POST` (or `PUT`) with the passwords in the body, and a response without credential material, for example
HTTP 204.

## Actual

The change is a `GET` whose query string carries the current and the new password, so both end up in server access
logs, proxy logs and browser history. The HTTP 200 response contains the full user row, including the new password's
unsalted MD5 hash and the `totpSecret` field.

## Evidence

```text
{"user":{"id":58,"username":"","email":"sg+forkc-3-a@shopguard.test","password":"774d2c5377d7dbbb415512efd763f57d","role":"customer","deluxeToken":"","lastLoginIp":"0.0.0.0","profileImage":"/assets/public/images/uploads/default.svg","totpSecret":"","isActive":true,...}}
HTTP 200
```

## Impact

Passwords leak into every log that records URLs, and the hash in the response can be cracked offline (MD5, no salt).
GET requests can also be triggered cross-site, which makes [JS-008](JS-008-password-change-no-current.md) worse.
