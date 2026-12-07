import { TARGET_CONTRACT_VERSION, defineTarget } from '@shopguard/core';
import { auth } from './auth';
import sut from './sut.json';

/**
 * The __TARGET_NAME__ pack: what the generic suites need to know about the app.
 * Start with guest pages; turn on api, checkout, perf and zap as the pack gains clients and settings.
 */
export default defineTarget({
  id: '__TARGET_ID__',
  name: '__TARGET_NAME__',
  contractVersion: TARGET_CONTRACT_VERSION,
  baseURL: '__BASE_URL__',
  sut,
  roles: {
    guest: { description: 'Browses the catalogue without an account.' },
    customer: { description: 'Registered shopper, created fresh per worker by auth.createAccount.' },
    admin: { description: 'Back-office user. Add `seeded: { email }` to sign in with the demo account.' },
  },
  auth,
  pages: [{ name: 'home', path: '/', suites: ['a11y', 'visual'] }],
  capabilities: {
    api: false,
    checkout: false,
    languages: ['en'],
    a11y: true,
    visual: true,
    perf: false,
    zap: false,
  },
});
