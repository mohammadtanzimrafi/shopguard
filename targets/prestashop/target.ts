import { TARGET_CONTRACT_VERSION, defineTarget } from '@shopguard/core';
import { prestaShopAuth } from './auth';
import sut from './sut.json';

/**
 * PrestaShop with the classic theme and the demo catalogue that PS_INSTALL_AUTO=1 installs.
 * Paths assume friendly URLs, which the installer turns on by default.
 */
export default defineTarget({
  id: 'prestashop',
  name: 'PrestaShop',
  contractVersion: TARGET_CONTRACT_VERSION,
  baseURL: 'http://localhost:8080',
  // The front office does not report its version, so the image digest is the only pin check.
  sut,
  roles: {
    guest: { description: 'Browses the demo catalogue and keeps a cart in the session cookie.' },
    customer: { description: 'Registered shopper, created fresh per worker through the registration form.' },
    admin: {
      description: 'Back-office employee created by the installer (ADMIN_MAIL), used read-only.',
      seeded: { email: 'admin@shopguard.test' },
    },
  },
  auth: prestaShopAuth,
  pages: [
    {
      name: 'home',
      path: '/',
      ready: '.featured-products .product-miniature',
      suites: ['a11y', 'visual', 'perf'],
      masks: ['#carousel'],
    },
    { name: 'search', path: '/search?s=mug', ready: '#js-product-list .product-miniature', suites: ['a11y'] },
    {
      name: 'product',
      path: '/index.php?controller=product&id_product=1',
      ready: 'button[data-button-action="add-to-cart"]',
      suites: ['a11y', 'visual', 'perf'],
    },
    { name: 'login', path: '/login', ready: '#login-form', suites: ['a11y', 'visual', 'perf'] },
    { name: 'registration', path: '/registration', ready: '#customer-form', suites: ['a11y', 'visual'] },
    { name: 'cart', path: '/cart?action=show', ready: '.cart-grid', suites: ['a11y'] },
    { name: 'contact', path: '/contact-us', ready: '.contact-form', suites: ['a11y'] },
    { name: 'my-account', path: '/my-account', persona: 'customer', ready: '#identity-link', suites: ['a11y'] },
    { name: 'order-history', path: '/order-history', persona: 'customer', ready: 'body#history #content' },
  ],
  capabilities: {
    api: false,
    checkout: true,
    languages: ['en'],
    a11y: true,
    visual: true,
    perf: true,
    zap: true,
  },
  perf: {
    lighthousePages: ['home', 'product', 'login'],
    search: { path: '/search', queryParam: 's', terms: ['mug', 'shirt', 'sweater', 'notebook', 'poster'] },
  },
  security: { zapContext: 'prestashop.yaml' },
  // None recorded yet: findings from the first run against a live shop go to docs/bugs/ as PS-xxx.
  knownDefects: [],
});
