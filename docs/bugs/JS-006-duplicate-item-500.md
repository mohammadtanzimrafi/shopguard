# JS-006 Adding a product already in the basket returns HTTP 500 with an HTML error page

| Field       | Value                                                                                                                      |
| ----------- | -------------------------------------------------------------------------------------------------------------------------- |
| Severity    | S3 Minor                                                                                                                   |
| Priority    | P2                                                                                                                         |
| Status      | Known (by design)                                                                                                          |
| Story       | US-10, US-14                                                                                                               |
| OWASP       | A10:2025 Mishandling of Exceptional Conditions                                                                             |
| Environment | Juice Shop 20.2.0, `bkimminich/juice-shop:v20.2.0@sha256:8739101ade29358abb5469ee66ae78e582c97ed0a5543a4ad102e5fa5193526b` |
| Tracked by  | `targets/juice-shop/tests/api/basket.spec.ts` (`DEFECTS.duplicateItem500`)                                                 |

## Preconditions

One signed-in customer (A) with product 1 already in the basket.

## Steps to reproduce

```bash
source docs/bugs/repro-env.sh
H=(-H "Authorization: Bearer $TOKEN_A" -H 'Content-Type: application/json')
ADD="{\"BasketId\":\"$BID_A\",\"ProductId\":1,\"quantity\":1}"
curl -s -o /dev/null -w 'first:  HTTP %{http_code} %{content_type}\n' -X POST "$BASE/api/BasketItems" "${H[@]}" -d "$ADD"
curl -s -o /dev/null -w 'second: HTTP %{http_code} %{content_type}\n' -X POST "$BASE/api/BasketItems" "${H[@]}" -d "$ADD"
curl -s -X POST "$BASE/api/BasketItems" "${H[@]}" -d "$ADD" | grep -E '<h2>|<li>' | head -3
```

## Expected

Either the existing line's quantity goes up (HTTP 200), or the request is refused with a JSON 4xx error such as 409.
The web UI never sends this request because it updates the existing line instead.

## Actual

HTTP 500 with Express's default HTML error page, including a stack trace from Sequelize (a unique-constraint
violation on basket and product).

## Evidence

```text
first:  HTTP 200 application/json; charset=utf-8
second: HTTP 500 text/html; charset=utf-8
      <h2><em>500</em> Error</h2>
      <ul id="stacktrace"><li> &nbsp; &nbsp;at Database.&lt;anonymous&gt; (<install-dir>\node_modules\sequelize\lib\dialects\sqlite\query.js:185:27)</li>...
      <li> &nbsp; &nbsp;at async <install-dir>\build\routes\basketItems.js:79:41</li></ul>
```

## Impact

API clients get a server error for a normal user action, and the stack trace discloses the database engine, ORM and
install path to anyone.
