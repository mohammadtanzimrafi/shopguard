# JS-021 User listings include the deluxe membership tokens of other users

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                   |
| Priority    | P2                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-30                                                                                                                      |
| OWASP       | A01:2025 Broken Access Control · API3:2023 Broken Object Property Level Authorization                                      |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/data-exposure.spec.ts` (`DEFECTS.deluxeTokens`)                                              |

## Preconditions

One signed-in customer (A). Because of [JS-003](JS-003-user-list-exposed.md) a customer token is enough; the admin
sees the same tokens.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
# List the accounts that come back with a non-empty deluxeToken (first 8 characters only).
curl -s "$BASE/api/Users" -H "Authorization: Bearer $TOKEN_A" \
  | node -e 'let s="";process.stdin.on("data",(d)=>(s+=d)).on("end",()=>{for(const u of JSON.parse(s).data.filter((u)=>u.deluxeToken))console.log(u.email,u.role,u.deluxeToken.slice(0,8)+"…",u.deluxeToken.length+" chars")})'
```

## Expected

`deluxeToken` never appears in a user listing, for any caller. At most a boolean such as `isDeluxe` is needed to show
membership.

## Actual

Every seeded deluxe account comes back with its full 64-character token.

## Evidence

Tokens shortened here.

```text
ciso@juice-sh.op deluxe d715c2c7… 64 chars
bjoern@owasp.org deluxe efe2f159… 64 chars
stan@juice-sh.op deluxe 8f70e0f4… 64 chars
ethereum@juice-sh.op deluxe b49b30b2… 64 chars
```

## Impact

The token is what the app checks to grant deluxe membership (lower prices, extra features). Anyone who can list
users, which is any customer today, can copy a member's token. Lower severity than the password-hash leaks because it
grants a perk, not the account.
