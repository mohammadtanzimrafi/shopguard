import type { KnownDefect } from '@shopguard/core';

/**
 * Defects found in Juice Shop 20.2.0 during exploration (docs/bugs/). Most are planted on purpose.
 * Tests that hit one assert the correct behaviour and call knownDefect(), so they stay visible
 * as "Known (by design)" without blocking the pipeline, and turn red if the behaviour changes.
 */
const bug = (id: string, slug: string, title: string, severity: KnownDefect['severity'], matches?: string[]) =>
  ({ id, title, severity, link: `docs/bugs/${id}-${slug}.md`, ...(matches && { matches }) }) satisfies KnownDefect;

export const DEFECTS = {
  basketRead: bug('JS-001', 'basket-idor-read', "A customer can read another customer's basket", 'S1'),
  basketItemWrite: bug(
    'JS-002',
    'basket-item-idor-write',
    "A customer can change another customer's basket item",
    'S1',
  ),
  userList: bug('JS-003', 'user-list-exposed', 'Any customer can list every user account, admin included', 'S2'),
  userRead: bug('JS-004', 'user-profile-idor', "A customer can read another customer's profile", 'S2'),
  quantityRules: bug('JS-005', 'quantity-not-validated', 'Basket item quantity accepts zero and negative values', 'S2'),
  duplicateItem500: bug(
    'JS-006',
    'duplicate-item-500',
    'Adding a product already in the basket returns HTTP 500 with an HTML error page',
    'S3',
  ),
  passwordChangeGet: bug(
    'JS-007',
    'password-change-get',
    'Password change uses GET with passwords in the URL and returns the password hash',
    'S2',
  ),
  passwordChangeNoCurrent: bug(
    'JS-008',
    'password-change-no-current',
    'Password change succeeds without the current password',
    'S1',
  ),
  memoriesLeak: bug(
    'JS-009',
    'memories-leak-hashes',
    'The photo wall API exposes password hashes and deluxe tokens',
    'S1',
  ),
  registrationValidation: bug(
    'JS-010',
    'registration-server-validation',
    'The API registers accounts with invalid e-mail addresses and 2-character passwords',
    'S2',
  ),
  guestReview: bug('JS-011', 'guest-review-forgery', 'Guests can post reviews under any author name', 'S2'),
  emptyCheckout: bug('JS-012', 'empty-basket-checkout', 'Checking out an empty basket creates an order', 'S3'),
  iconButtonNames: bug(
    'JS-013',
    'icon-buttons-without-names',
    'Basket and address icon buttons have no accessible name',
    'S3',
    ['a11y:button-name'],
  ),
  missingCsp: bug('JS-014', 'missing-csp', 'No Content-Security-Policy header', 'S3', [
    'headers:content-security-policy',
  ]),
  wildcardCors: bug(
    'JS-015',
    'wildcard-cors',
    'Every response allows any origin (Access-Control-Allow-Origin: *)',
    'S3',
    ['headers:access-control-allow-origin'],
  ),
  missingReferrerPolicy: bug('JS-016', 'missing-referrer-policy', 'No Referrer-Policy header', 'S4', [
    'headers:referrer-policy',
  ]),
  productTampering: bug('JS-017', 'product-tampering', 'Any customer can change product prices', 'S1'),
  roleAssignment: bug(
    'JS-018',
    'registration-role-assignment',
    'Registration accepts a role, so anyone can sign up as admin',
    'S1',
  ),
  tokenPasswordHash: bug('JS-019', 'token-password-hash', "The login token carries the user's password hash", 'S2'),
  walletOverdraw500: bug(
    'JS-020',
    'wallet-overdraw-500',
    'Paying more than the wallet balance returns HTTP 500 with an HTML error page',
    'S3',
  ),
  deluxeTokens: bug(
    'JS-021',
    'user-list-deluxe-tokens',
    'User listings include the deluxe membership tokens of other users',
    'S3',
  ),
  resetPlusEmail: bug(
    'JS-022',
    'reset-plus-email',
    "The forgot-password form cannot find accounts whose e-mail contains '+'",
    'S3',
  ),
  addressTakeover: bug(
    'JS-023',
    'address-takeover',
    "A customer can change another customer's address and take it over",
    'S1',
  ),
  authenticationDetails: bug(
    'JS-024',
    'authentication-details-exposed',
    "Any customer can read every account's login details",
    'S2',
  ),
  securityAnswerTakeover: bug(
    'JS-025',
    'security-answer-takeover',
    'A guest can set the security answer of any account that has none, then reset its password',
    'S1',
  ),
  captchaAnswer: bug(
    'JS-026',
    'captcha-answer-exposed',
    'The contact form CAPTCHA endpoint returns its own answer',
    'S3',
  ),
  carouselImageAlt: bug(
    'JS-027',
    'carousel-images-without-alt',
    'About-page carousel images have no text alternative',
    'S3',
    ['a11y:image-alt'],
  ),
  mobileTrackOrder: bug(
    'JS-028',
    'mobile-track-order-covered',
    'On phones the order history covers the "Track Your Order" button',
    'S2',
  ),
} as const;

export const KNOWN_DEFECTS: KnownDefect[] = Object.values(DEFECTS);
