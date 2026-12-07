import { defineFactory, strongPassword, uniqueEmail } from '@shopguard/core';

export interface Customer {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
}

export interface Address {
  address1: string;
  postcode: string;
  city: string;
  phone: string;
}

/** Faker's English names hold letters, spaces, hyphens and apostrophes, all accepted by PrestaShop's name rule. */
export const customerFactory = defineFactory<Customer>((faker) => ({
  firstName: faker.person.firstName(),
  lastName: faker.person.lastName(),
  email: uniqueEmail('prestashop'),
  password: strongPassword(),
}));

/**
 * Addresses in the shop's default country (United Kingdom, PS_COUNTRY=GB): a valid-format postcode
 * and a number from Ofcom's range reserved for drama, so nothing reaches a real line.
 */
export const addressFactory = defineFactory<Address>((faker) => ({
  address1: faker.location.streetAddress(),
  postcode: 'SW11 1AA',
  city: faker.location.city(),
  phone: '020 7946 0000',
}));
