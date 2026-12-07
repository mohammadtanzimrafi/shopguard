# JS-022 The forgot-password form cannot find accounts whose e-mail contains '+'

| Field       | Value                                                                                                                                                               |
| ----------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                                                            |
| Priority    | P2                                                                                                                                                                  |
| Status      | Triaged: a genuine defect, not a planted training flaw; tracked as a known defect until fixed upstream                                                              |
| Story       | US-05                                                                                                                                                               |
| Category    | Functional defect: missing URL encoding                                                                                                                             |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b`; Chromium from `@playwright/test` 1.65.2 |
| Tracked by  | `targets/juice-shop/tests/e2e/account.spec.ts` (`DEFECTS.resetPlusEmail`)                                                                                           |

## Preconditions

A customer whose e-mail address contains `+` (valid per RFC 5322 and common for sub-addressing, e.g.
`name+shop@example.com`) and who has a security answer.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
# Give customer A a security answer ("Mother's maiden name?").
curl -s -o /dev/null -X POST "$BASE/api/SecurityAnswers" -H 'Content-Type: application/json' \
  -d "{\"UserId\":$ID_A,\"answer\":\"ShopGuard\",\"SecurityQuestionId\":2}"
# What the forgot-password page sends: the raw address, so '+' is read as a space.
curl -s "$BASE/rest/user/security-question?email=$EMAIL_A"; echo
# The same lookup with the address URL-encoded (%2B).
curl -s "$BASE/rest/user/security-question?email=$(node -p 'encodeURIComponent(process.argv[1])' "$EMAIL_A")"; echo
echo "Now open $BASE/#/forgot-password and enter $EMAIL_A"
```

In the browser: enter the address in **Email** and leave the field. Watch the network tab and the form.

## Expected

The page encodes the address (`sg%2Bforkc-14-a%40shopguard.test`), finds the account, shows "Mother's maiden
name?" and enables the answer and new-password fields.

## Actual

The page requests `security-question?email=sg+forkc-14-a@shopguard.test` unencoded. The server decodes `+` as a
space, finds no account and answers `{}`. The answer, new-password and repeat fields stay disabled, so the customer
cannot reset the password in the UI. The API itself works when the address is encoded, and an address without `+`
works in the UI.

## Evidence

```text
raw:     {}
encoded: {"question":{"id":2,"question":"Mother's maiden name?",...}}

browser (Chromium), address with '+':
  request: http://localhost:3000/rest/user/security-question?email=sg+forkc-14-a@shopguard.test
  answer field enabled: false | new password enabled: false
browser (Chromium), control address without '+':
  request: http://localhost:3000/rest/user/security-question?email=forkc14plain16810@shopguard.test
  answer field enabled: true | new password enabled: true | answer label: Mother's maiden name?
```

## Impact

Every customer with a `+` in the e-mail address is locked out of self-service password reset and must contact
support. ShopGuard's own test accounts use `+` addresses, which is how the defect surfaced; the e2e reset journey
tracks it.
