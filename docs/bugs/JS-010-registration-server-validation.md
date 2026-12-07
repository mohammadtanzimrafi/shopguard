# JS-010 The API registers accounts with invalid e-mail addresses and 2-character passwords

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S2 Major                                                                                                                   |
| Priority    | P2                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-03                                                                                                                      |
| OWASP       | A07:2025 Authentication Failures · API6:2023 Unrestricted Access to Sensitive Business Flows                               |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/registration.spec.ts` (`DEFECTS.registrationValidation`)                                     |

## Preconditions

None.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
J=(-H 'Content-Type: application/json')
# Not an e-mail address, and a 2-character password.
curl -s -w '\nHTTP %{http_code}\n' -X POST "$BASE/api/Users" "${J[@]}" \
  -d "{\"email\":\"not-an-email-$PREFIX\",\"password\":\"ab\",\"passwordRepeat\":\"ab\"}"
# Password and repeat do not match.
curl -s -w '\nHTTP %{http_code}\n' -X POST "$BASE/api/Users" "${J[@]}" \
  -d "{\"email\":\"sg+$PREFIX-mismatch@shopguard.test\",\"password\":\"Abcdef-123x\",\"passwordRepeat\":\"other\"}"
```

## Expected

HTTP 400 with a validation message for each request. The registration form enforces a valid e-mail address,
5 to 40 characters for the password and a matching repeat; the API must apply the same rules, because the form is
only one client.

## Actual

Both accounts are created (HTTP 201). Only duplicate e-mail addresses are refused (HTTP 400, "email must be unique").

## Evidence

```text
{"status":"success","data":{"username":"","role":"customer",...,"id":60,"email":"not-an-email-forkc-3",...}}
HTTP 201
{"status":"success","data":{"username":"","role":"customer",...}}
HTTP 201
```

## Impact

Accounts that can never receive mail, and passwords trivially guessed by brute force. Validation done only in the
browser is bypassed by any script.
