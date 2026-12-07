# JS-019 The login token carries the user's password hash

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S2 Major                                                                                                                   |
| Priority    | P1                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-30                                                                                                                      |
| OWASP       | A04:2025 Cryptographic Failures · API3:2023 Broken Object Property Level Authorization                                     |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/data-exposure.spec.ts` (`DEFECTS.tokenPasswordHash`)                                         |

## Preconditions

One registered customer (A).

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
# The JWT payload is the middle, base64url-encoded segment; it is signed, not encrypted.
echo "$TOKEN_A" | cut -d. -f2 \
  | node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>console.log(Buffer.from(s.trim(),"base64url").toString()))'
```

## Expected

The token holds only what authorisation needs, such as the user id, role and expiry.

## Actual

The payload holds the whole user row, including `password` (an unsalted MD5 hash of the password) and `totpSecret`.

## Evidence

```text
{"data":{"id":85,"username":"","email":"sg+forkc-8-a@shopguard.test","password":"df06af89cc20b52af24f0747572fd29d","role":"customer","deluxeToken":"","lastLoginIp":"0.0.0.0","profileImage":"/assets/public/images/uploads/default.svg","totpSecret":"","isActive":true,"createdAt":"2026-12-07 12:27:35.431 +00:00","updatedAt":"2026-12-07 12:27:35.431 +00:00","deletedAt":null},"bid":60,"iat":1796646459}
```

## Impact

The app keeps the token in `localStorage` and in a cookie, where any injected script can read it. Each copy gives an
attacker a crackable password hash, which stays useful after the token expires.
