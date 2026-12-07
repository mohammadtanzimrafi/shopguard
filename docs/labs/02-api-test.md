# Lab 02 — Write an API test with a typed client and a schema

**Goal:** check that a typed client method uses the right contract, then test the endpoint's rules with boundary
values. **Time:** 60 minutes. **Points:** 20. **Story:** US-15 (manage my address book).

Customers can edit a saved address with `PUT /api/Addresss/:id` (the spelling is Sequelize's). `AddressesClient.update`
wraps it, but only the access-control suite uses it so far ([JS-023](../bugs/JS-023-address-takeover.md)): what the
owner may change is untested.

## 1. Explore the endpoint

Create an address on a throwaway account, then change it:

```bash
source docs/bugs/repro-env.sh
ADDR='{"fullName":"Lab","mobileNum":5551234567,"zipCode":"12345","streetAddress":"1 Lab Street","city":"Labtown","state":"LB","country":"Labland"}'
AID=$(curl -s -X POST "$BASE/api/Addresss" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN_A" -d "$ADDR" | jget data.id)
curl -s -X PUT "$BASE/api/Addresss/$AID" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN_A" -d '{"city":"Newtown"}'; echo
curl -s -X PUT "$BASE/api/Addresss/$AID" -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN_A" -d '{"zipCode":"123456789"}'; echo
```

Write down: the success envelope and status, the error body and status, and which fields the server validates. Try
the edges of `zipCode` (length) and `mobileNum` (range) until you know each limit exactly. Delete the address when you
are done (`curl -X DELETE …/api/Addresss/$AID` with the same token).

## 2. Choose the contract

Read `AddressSchema` in `targets/juice-shop/schemas/index.ts` and compare it with the update response. Does the
update need its own schema, or does the existing one describe the response? Write two sentences on why reusing a
schema is safer than copying it. Then type the request body: `Partial<NewAddress>` is the obvious choice; say whether
it is precise enough.

## 3. Review the client method

Open `AddressesClient.update` in `targets/juice-shop/api/clients.ts`. It calls
`this.call('PUT', …, success(AddressSchema), { json: changes })`, like its neighbours. Check it against your notes:
which status does `call` expect when none is given, and is that what you observed? Tests never call `request`
directly: the client is where status and schema are checked.

## 4. Write the tests

Create `targets/juice-shop/tests/api/lab-addresses.spec.ts`:

```ts
import { expectApiError, meta } from '@shopguard/core';
import { expect, test } from '../../fixtures';

test.describe('Lab 02: editing an address', () => {
  test(
    'a customer can change a saved address',
    meta({ story: 'US-15', tags: ['@api', '@regression'] }),
    async ({ api, seed }) => {
      // Arrange: const customer = await api('customer'); const address = await seed.address(customer);
      // Act: update the city. Assert: the response and a fresh read both show the new city, other fields unchanged.
    },
  );

  test(
    'the post code is limited to 8 characters',
    meta({ story: 'US-15', tags: ['@api', '@regression'] }),
    async ({ api, seed }) => {
      // 8 characters is accepted; 9 is refused (expectApiError with the status you observed).
    },
  );

  test(
    'the mobile number must be within the accepted range',
    meta({ story: 'US-15', tags: ['@api', '@regression'] }),
    async ({ api, seed }) => {
      // Both edges and one value outside each edge. Name the limits as constants at the top of the file.
    },
  );
});
```

`seed.address()` removes the address after the test, so the tests leave nothing behind. For the range test, consider
a `for` loop over a table of cases that generates one `test()` per case (see `checkout.spec.ts`): failures then name
the value that broke.

## 5. Prove it

```bash
npx playwright test targets/juice-shop/tests/api/lab-addresses.spec.ts --project=api --repeat-each=10 --workers=4
npm run lint && npm run typecheck
```

Then break the contract on purpose (make `city` a number in `NewAddressSchema`), run again, read the
`SchemaMismatchError` message, and restore it.

## Going further

Write a fourth test: a second customer (`api('customerB')`) tries to update the first customer's address. Decide the
correct outcome before you run it, assert that, and tell your reviewer what you saw. The story is US-27. Then compare
your result with [JS-023](../bugs/JS-023-address-takeover.md) and its tracking test.

## Done when

- [ ] Your notes say why `AddressesClient.update` reuses `AddressSchema` and whether `Partial<NewAddress>` is precise
      enough (4 points).
- [ ] The limits you found are written down and match the tests (4 points).
- [ ] Three tests pass 10 times in a row with 4 workers (6 points).
- [ ] Boundary tests cover both sides of each limit (3 points).
- [ ] Lint and typecheck pass; tests carry story IDs and tags (3 points).
