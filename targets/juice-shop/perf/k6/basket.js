/**
 * Juice Shop basket under load: every virtual user is its own customer (registered on its first
 * iteration) and repeats add product → read basket → remove item, so baskets never grow and no two
 * users share one.
 *
 *   npm run perf:k6 -- --scenario basket --profile load
 */
import { check, fail, sleep } from 'k6';
import http from 'k6/http';
import { scenarios, profileName } from '../../../../perf/k6/lib/profiles.js';
import { allowedBaseUrl } from '../../../../perf/k6/lib/safety.js';
import { SUMMARY_TREND_STATS, thresholdsFor } from '../../../../perf/k6/thresholds.js';
import { authHeaders, k6Account, login, register } from './lib/session.js';

const BASE_URL = allowedBaseUrl();
/** Seeded juices (stable ids in the pinned version), rotated per iteration. */
const PRODUCT_IDS = [1, 2, 6];

export const options = {
  scenarios: scenarios(),
  thresholds: thresholdsFor(profileName(), ['basket-add', 'basket-read', 'basket-remove']),
  summaryTrendStats: SUMMARY_TREND_STATS,
  tags: { run: __ENV.SG_RUN_ID || 'local' },
};

export function setup() {
  return { nonce: Date.now().toString(36) };
}

// Module state is per virtual user in k6: each VU keeps its own account and session.
let account;
let session;

function ensureSession(nonce) {
  if (session) return session;
  if (!account) {
    const candidate = k6Account('basket', nonce, __VU);
    register(BASE_URL, candidate);
    account = candidate;
  }
  session = login(BASE_URL, account);
  if (!session) fail(`VU ${__VU} could not sign in`);
  return session;
}

export default function ({ nonce }) {
  const { token, basketId } = ensureSession(nonce);
  const headers = authHeaders(token);
  const productId = PRODUCT_IDS[__ITER % PRODUCT_IDS.length];

  const added = http.post(
    `${BASE_URL}/api/BasketItems`,
    JSON.stringify({ BasketId: String(basketId), ProductId: productId, quantity: 1 }),
    { headers, tags: { name: 'basket-add' } },
  );
  const itemId = added.status === 200 ? added.json('data.id') : undefined;
  check(added, { 'add item answers 200': () => itemId !== undefined });

  const basket = http.get(`${BASE_URL}/rest/basket/${basketId}`, { headers, tags: { name: 'basket-read' } });
  check(basket, { 'basket lists the product': (r) => itemsOf(r, productId).length > 0 });

  // Always leave the basket empty: Juice Shop 20.2.0 answers 500 to a second add of the same product
  // (JS-006), so a failed add removes whatever is left of that product instead.
  const toRemove = itemId !== undefined ? [itemId] : itemsOf(basket, productId);
  for (const id of toRemove) {
    const removed = http.del(`${BASE_URL}/api/BasketItems/${id}`, null, { headers, tags: { name: 'basket-remove' } });
    check(removed, { 'remove item answers 200': (r) => r.status === 200 });
  }
  sleep(1);
}

/** Basket item ids of one product in a GET /rest/basket/:id response. */
function itemsOf(res, productId) {
  if (res.status !== 200) return [];
  const products = res.json('data.Products') || [];
  return products.filter((p) => p.id === productId && p.BasketItem).map((p) => p.BasketItem.id);
}
