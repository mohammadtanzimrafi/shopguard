# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: targets/juice-shop/tests/api/products.spec.ts >> Catalogue API >> a review is attributed to the signed-in customer, whatever author it claims
- Location: targets/juice-shop/tests/api/products.spec.ts:87:3

# Error details

```
Error: expect(received).toBe(expected) // Object.is equality

Expected: "sg+20261227-002619-nightly-19-w2-1@shopguard.test"
Received: "someone-else@shopguard.test"
```

# Test source

```ts
  1   | import { expectApiError, knownDefect, meta, uniqueSuffix } from '@shopguard/core';
  2   | import { PRODUCTS } from '../../data/factories';
  3   | import { expect, test } from '../../fixtures';
  4   | import { DEFECTS } from '../../known-defects';
  5   | 
  6   | test.describe('Catalogue API', () => {
  7   |   test(
  8   |     'search matches product names regardless of case',
  9   |     meta({ story: 'US-06', tags: ['@api', '@smoke'] }),
  10  |     async ({ api }) => {
  11  |       const guest = await api('guest');
  12  | 
  13  |       const { data: products } = await guest.products.search('APPLE');
  14  | 
  15  |       expect(products.map((product) => product.name)).toContain(PRODUCTS.appleJuice.name);
  16  |       for (const product of products) expect(`${product.name} ${product.description}`.toLowerCase()).toContain('apple');
  17  |     },
  18  |   );
  19  | 
  20  |   test(
  21  |     'a search without matches returns an empty list',
  22  |     meta({ story: 'US-06', tags: ['@api', '@regression'] }),
  23  |     async ({ api }) => {
  24  |       const guest = await api('guest');
  25  | 
  26  |       const { data: products } = await guest.products.search(`no-such-product-${uniqueSuffix()}`);
  27  | 
  28  |       expect(products).toEqual([]);
  29  |     },
  30  |   );
  31  | 
  32  |   test('a product can be read by its id', meta({ story: 'US-07', tags: ['@api', '@regression'] }), async ({ api }) => {
  33  |     const guest = await api('guest');
  34  | 
  35  |     const { data: product } = await guest.products.get(PRODUCTS.appleJuice.id);
  36  | 
  37  |     expect(product).toMatchObject({ name: PRODUCTS.appleJuice.name, price: PRODUCTS.appleJuice.price });
  38  |   });
  39  | 
  40  |   test(
  41  |     'an unknown product id is not found',
  42  |     meta({ story: 'US-07', tags: ['@api', '@regression'] }),
  43  |     async ({ api }) => {
  44  |       const guest = await api('guest');
  45  | 
  46  |       await expectApiError(guest.products.get(999_999), 404);
  47  |     },
  48  |   );
  49  | 
  50  |   test(
  51  |     'the reviews of a product can be read',
  52  |     meta({ story: 'US-08', tags: ['@api', '@regression'] }),
  53  |     async ({ api }) => {
  54  |       const guest = await api('guest');
  55  | 
  56  |       const { data: reviews } = await guest.products.reviews(PRODUCTS.appleJuice.id);
  57  | 
  58  |       expect(reviews.length).toBeGreaterThan(0);
  59  |       for (const review of reviews) expect(review.product).toBe(PRODUCTS.appleJuice.id);
  60  |     },
  61  |   );
  62  | 
  63  |   test(
  64  |     'a customer review is published under their e-mail',
  65  |     meta({ story: 'US-09', tags: ['@api', '@regression'] }),
  66  |     async ({ api }) => {
  67  |       const customer = await api('customer');
  68  |       const message = `ShopGuard review ${uniqueSuffix()}`;
  69  | 
  70  |       await customer.products.addReview(PRODUCTS.bananaJuice.id, { message, author: customer.account.email });
  71  | 
  72  |       const { data: reviews } = await customer.products.reviews(PRODUCTS.bananaJuice.id);
  73  |       expect(reviews).toContainEqual(expect.objectContaining({ message, author: customer.account.email }));
  74  |     },
  75  |   );
  76  | 
  77  |   test('guests cannot post reviews', meta({ story: 'US-09', tags: ['@api', '@security'] }), async ({ api }) => {
  78  |     knownDefect(DEFECTS.guestReview);
  79  |     const guest = await api('guest');
  80  | 
  81  |     await expectApiError(
  82  |       guest.products.addReview(PRODUCTS.bananaJuice.id, { message: `guest ${uniqueSuffix()}`, author: 'anonymous' }),
  83  |       401,
  84  |     );
  85  |   });
  86  | 
  87  |   test(
  88  |     'a review is attributed to the signed-in customer, whatever author it claims',
  89  |     meta({ story: 'US-09', tags: ['@api', '@security'] }),
  90  |     async ({ api }) => {
  91  |       knownDefect(DEFECTS.guestReview);
  92  |       const customer = await api('customer');
  93  |       const message = `ShopGuard forged ${uniqueSuffix()}`;
  94  | 
  95  |       await customer.products.addReview(PRODUCTS.bananaJuice.id, { message, author: 'someone-else@shopguard.test' });
  96  | 
  97  |       const { data: reviews } = await customer.products.reviews(PRODUCTS.bananaJuice.id);
> 98  |       expect(reviews.find((review) => review.message === message)?.author).toBe(customer.account.email);
      |                                                                            ^ Error: expect(received).toBe(expected) // Object.is equality
  99  |     },
  100 |   );
  101 | });
  102 | 
```