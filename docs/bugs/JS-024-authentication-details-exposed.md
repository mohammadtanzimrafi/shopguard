# JS-024 Any customer can read every account's login details

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S2 Major                                                                                                                   |
| Priority    | P1                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-29, US-24                                                                                                               |
| OWASP       | A01:2025 Broken Access Control · API5:2023 Broken Function Level Authorization                                             |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/access-control.spec.ts` (`DEFECTS.authenticationDetails`)                                    |

## Preconditions

One signed-in customer, A. The endpoint feeds the administration page, which customers cannot open (US-24).

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
# Customer A asks for the administration page's account list.
curl -s -o /dev/null -w 'HTTP %{http_code}\n' "$BASE/rest/user/authentication-details" -H "Authorization: Bearer $TOKEN_A"
DETAILS=$(curl -s "$BASE/rest/user/authentication-details" -H "Authorization: Bearer $TOKEN_A")
# How many accounts, and the first one: the seeded administrator.
echo "$DETAILS" | jget data.length
echo "$DETAILS" | jget data.0
```

## Expected

HTTP 401 or 403: only the administrator may list accounts and their logins.

## Actual

HTTP 200 with every account in the shop: e-mail, role, last login time and IP, profile image and the deluxe-token and
TOTP fields. Passwords are masked.

## Evidence

```text
HTTP 200
641
{"id":1,"username":"","email":"admin@juice-sh.op","password":"********************************","role":"admin","deluxeToken":"","lastLoginIp":"","profileImage":"assets/public/images/uploads/defaultAdmin.png","totpSecret":"","isActive":true,"createdAt":"2026-12-07T11:53:14.560Z","updatedAt":"2026-12-07T11:53:14.560Z","deletedAt":null,"lastLoginTime":1796663171}
```

## Impact

A customer learns every customer's e-mail address and which accounts are administrators, together with when (and
from where) each last signed in: a ready target list for phishing and credential stuffing. It is the same gap as
[JS-003](JS-003-user-list-exposed.md) on a second endpoint, so fixing `/api/Users` alone does not close it. The
administrator can still read the list (tested under US-25).
