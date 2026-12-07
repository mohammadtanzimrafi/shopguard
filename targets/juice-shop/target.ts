import { TARGET_CONTRACT_VERSION, defineTarget } from '@shopguard/core';
import { AdminClient } from './api/clients';
import { juiceShopAuth } from './auth';
import { KNOWN_DEFECTS } from './known-defects';
import sut from './sut.json';

export default defineTarget({
  id: 'juice-shop',
  name: 'OWASP Juice Shop',
  contractVersion: TARGET_CONTRACT_VERSION,
  baseURL: 'http://localhost:3000',
  sut: {
    ...sut,
    versionProbe: async (request) => (await new AdminClient(request).applicationVersion()).version,
  },
  roles: {
    guest: { description: 'Browses and searches the catalogue; keeps a guest basket in the browser.' },
    customer: { description: 'Registered shopper, created fresh per worker through the API.' },
    admin: { description: 'Seeded demo administrator, used read-only.', seeded: { email: 'admin@juice-sh.op' } },
  },
  auth: juiceShopAuth,
  // Stock ribbons ('Only 1 left', 'Sold out') change as checkout tests run, so visual snapshots mask them.
  pages: [
    {
      name: 'home',
      path: '/#/search',
      ready: 'mat-card',
      suites: ['a11y', 'visual', 'perf'],
      masks: ['.mat-mdc-paginator', '.ribbon'],
    },
    { name: 'search', path: '/#/search?q=juice', ready: 'mat-card', suites: ['a11y', 'visual'], masks: ['.ribbon'] },
    { name: 'login', path: '/#/login', ready: '#loginButton', suites: ['a11y', 'visual', 'perf'] },
    { name: 'register', path: '/#/register', ready: '#registerButton', suites: ['a11y', 'visual'] },
    { name: 'forgot-password', path: '/#/forgot-password', ready: '#resetButton', suites: ['a11y'] },
    { name: 'about', path: '/#/about', ready: 'mat-card', suites: ['a11y', 'perf'] },
    { name: 'contact', path: '/#/contact', ready: '#submitButton', suites: ['a11y', 'visual'] },
    { name: 'photo-wall', path: '/#/photo-wall', ready: 'mat-card' },
    {
      name: 'basket',
      path: '/#/basket',
      persona: 'customer',
      ready: '#checkoutButton',
      suites: ['a11y', 'visual'],
      // The heading shows the signed-in e-mail, which is unique per run and worker.
      masks: ['h1 > small'],
    },
    {
      name: 'address-book',
      path: '/#/address/saved',
      persona: 'customer',
      ready: 'app-saved-address',
      suites: ['a11y'],
    },
    { name: 'order-history', path: '/#/order-history', persona: 'customer', ready: 'app-order-history' },
    { name: 'administration', path: '/#/administration', persona: 'admin', ready: 'app-administration' },
  ],
  capabilities: {
    api: true,
    checkout: true,
    languages: ['en', 'de_DE'],
    a11y: true,
    visual: true,
    perf: true,
    zap: true,
  },
  ui: {
    // What the app stores when a visitor dismisses the welcome banner and cookie notice and keeps English.
    cookies: { welcomebanner_status: 'dismiss', cookieconsent_status: 'dismiss', language: 'en' },
    // Training-app toasts announce solved hacking challenges; they are not part of the shop under test.
    transientSelectors: [
      'app-challenge-solved-notification',
      'app-server-started-notification',
      '.mat-mdc-snack-bar-container',
      // canvas-confetti draws on a full-window canvas appended to <body> when a challenge is solved.
      'body > canvas',
    ],
  },
  perf: {
    lighthousePages: ['home', 'login', 'about'],
    search: { path: '/rest/products/search', queryParam: 'q', terms: ['apple', 'juice', 'banana', 'melon', 'lemon'] },
  },
  security: { zapContext: 'juice-shop.yaml', apiDefinition: 'security/zap/openapi/juice-shop.yaml' },
  knownDefects: KNOWN_DEFECTS,
});
