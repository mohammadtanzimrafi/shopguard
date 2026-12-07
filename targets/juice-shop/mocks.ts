import type { Page, Route } from '@playwright/test';
import type { Product } from './schemas';

/**
 * Network stand-ins for component and resilience tests. Each helper routes one Juice Shop
 * endpoint on a page; call it before the page navigates. Payloads use the shop's own
 * envelope, { status: 'success', data }.
 */

const API = {
  products: '**/rest/products/search*',
  basket: '**/rest/basket/*',
  login: '**/rest/user/login',
} as const;

export type Endpoint = keyof typeof API;

/** A catalogue entry with an image the shop ships, so tiles render like real ones. */
export function productFixture(id: number, overrides: Partial<Product> = {}): Product {
  return {
    id,
    name: `Mock Juice ${id}`,
    description: `Mocked product number ${id}.`,
    price: id + 0.99,
    deluxePrice: id + 0.49,
    image: 'apple_juice.jpg',
    ...overrides,
  };
}

export function productFixtures(count: number): Product[] {
  return Array.from({ length: count }, (_, index) => productFixture(index + 1));
}

/** Answers the catalogue search with these products. */
export async function mockProducts(page: Page, products: readonly Product[]): Promise<void> {
  await page.route(API.products, (route) => route.fulfill({ json: { status: 'success', data: products } }));
}

/** Answers basket reads with these products and quantities; other basket calls go through. */
export async function mockBasket(page: Page, items: readonly { product: Product; quantity: number }[]): Promise<void> {
  await page.route(API.basket, (route) => {
    if (route.request().method() !== 'GET') return route.fallback();
    const Products = items.map(({ product, quantity }, index) => ({
      ...product,
      BasketItem: { id: index + 1, ProductId: product.id, BasketId: 1, quantity },
    }));
    return route.fulfill({ json: { status: 'success', data: { id: 1, UserId: 1, coupon: null, Products } } });
  });
}

export type Failure = { kind: 'status'; status: number } | { kind: 'abort' } | { kind: 'delay'; ms: number };

/** Makes an endpoint fail with an HTTP status, drop the connection, or answer late. */
export async function failEndpoint(page: Page, endpoint: Endpoint, failure: Failure): Promise<void> {
  await page.route(API[endpoint], (route) => fail(route, failure));
}

async function fail(route: Route, failure: Failure): Promise<void> {
  switch (failure.kind) {
    case 'status':
      return route.fulfill({ status: failure.status, json: { status: 'error', error: 'ShopGuard injected failure' } });
    case 'abort':
      return route.abort('connectionreset');
    case 'delay':
      await new Promise((resolve) => setTimeout(resolve, failure.ms));
      return route.fallback();
  }
}
