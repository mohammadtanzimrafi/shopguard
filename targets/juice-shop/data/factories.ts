import { defineFactory, strongPassword, uniqueEmail } from '@shopguard/core';
import type { NewAddress, NewCard, Registration } from '../api/clients';

/** Every account the framework creates uses this question and answer, so password reset can be tested. */
export const SECURITY_QUESTION = { id: 2, text: "Mother's maiden name?" } as const;
export const SECURITY_ANSWER = 'ShopGuard';

export const registrationFactory = defineFactory<Registration>(() => ({
  email: uniqueEmail('register'),
  password: strongPassword(),
  securityQuestionId: SECURITY_QUESTION.id,
  securityAnswer: SECURITY_ANSWER,
}));

/** Addresses that pass the app's form rules (ZIP up to 8 characters, street up to 160). */
export const addressFactory = defineFactory<NewAddress>((faker, n) => ({
  country: faker.location.country(),
  fullName: `${faker.person.fullName()} ${n}`,
  mobileNum: faker.number.int({ min: 1_000_000, max: 9_999_999_999 }),
  zipCode: faker.location.zipCode('#####'),
  streetAddress: faker.location.streetAddress().slice(0, 160),
  city: faker.location.city(),
  state: faker.location.state(),
}));

/** Test card numbers only: the published Visa test number, never a real card. The app accepts expiry years 2080-2099. */
export const cardFactory = defineFactory<NewCard>((faker) => ({
  fullName: faker.person.fullName(),
  cardNum: 4111111111111111,
  expMonth: faker.number.int({ min: 1, max: 12 }),
  expYear: faker.number.int({ min: 2080, max: 2099 }),
}));

/** Seeded products used by journeys; ids are stable in the pinned version. */
export const PRODUCTS = {
  appleJuice: { id: 1, name: 'Apple Juice (1000ml)', price: 1.99, limitPerUser: 5 },
  orangeJuice: { id: 2, name: 'Orange Juice (1000ml)', price: 2.99 },
  bananaJuice: { id: 6, name: 'Banana Juice (1000ml)', price: 1.99 },
} as const;

export const DELIVERY = { oneDay: 1, fast: 2, standard: 3 } as const;
