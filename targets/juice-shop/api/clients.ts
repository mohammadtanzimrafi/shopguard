import { z } from 'zod';
import { ApiClient } from '@shopguard/core';
import {
  AddressSchema,
  AppVersionSchema,
  BasketItemSchema,
  BasketSchema,
  CaptchaSchema,
  CardSchema,
  CreatedCardSchema,
  DeliveryMethodSchema,
  LanguageSchema,
  LoginSchema,
  MemorySchema,
  OrderConfirmationSchema,
  OrderSchema,
  ProductSchema,
  ReviewSchema,
  SecurityAnswerSchema,
  SecurityQuestionSchema,
  StockSchema,
  UserEnvelopeSchema,
  UserSchema,
  WalletBalanceSchema,
  WhoAmISchema,
  success,
  type NewAddress,
} from '../schemas';

export type { NewAddress };

/** One client per resource. Every method checks the status and validates the body against its contract. */

export class AuthClient extends ApiClient {
  login(email: string, password: string) {
    return this.call('POST', '/rest/user/login', LoginSchema, { json: { email, password } });
  }

  /** Juice Shop changes passwords with a GET and query parameters (see docs/bugs/JS-007). */
  changePassword(change: { current?: string; next: string; repeat?: string }) {
    const params = {
      new: change.next,
      repeat: change.repeat ?? change.next,
      ...(change.current && { current: change.current }),
    };
    return this.call('GET', '/rest/user/change-password', UserEnvelopeSchema, { params });
  }

  securityQuestionFor(email: string) {
    return this.call('GET', '/rest/user/security-question', z.object({ question: SecurityQuestionSchema.optional() }), {
      params: { email },
    });
  }

  resetPassword(reset: { email: string; answer: string; next: string; repeat?: string }) {
    const json = { email: reset.email, answer: reset.answer, new: reset.next, repeat: reset.repeat ?? reset.next };
    return this.call('POST', '/rest/user/reset-password', UserEnvelopeSchema, { json });
  }

  /** Reads the user from the token cookie, as the frontend does. */
  whoami() {
    return this.call('GET', '/rest/user/whoami', WhoAmISchema);
  }
}

export interface Registration {
  email: string;
  password: string;
  passwordRepeat?: string;
  securityQuestionId: number;
  securityAnswer: string;
}

export class UsersClient extends ApiClient {
  async register(registration: Registration) {
    const { data: questions } = await this.securityQuestions();
    const question = questions.find((q) => q.id === registration.securityQuestionId);
    if (!question) throw new Error(`Juice Shop has no security question with id ${registration.securityQuestionId}`);
    const { data: user } = await this.create({
      email: registration.email,
      password: registration.password,
      passwordRepeat: registration.passwordRepeat ?? registration.password,
      securityQuestion: question,
      securityAnswer: registration.securityAnswer,
    });
    await this.setSecurityAnswer({
      UserId: user.id,
      answer: registration.securityAnswer,
      SecurityQuestionId: question.id,
    });
    return user;
  }

  /** Second step of registration. The app sends it without a token (docs/bugs/JS-025). */
  setSecurityAnswer(body: { UserId: number; answer: string; SecurityQuestionId?: number }) {
    return this.call('POST', '/api/SecurityAnswers', success(SecurityAnswerSchema), { status: 201, json: body });
  }

  /** Raw account creation, for validation tests that send what the registration form never would. */
  create(body: Record<string, unknown>) {
    return this.call('POST', '/api/Users', success(UserSchema), { status: 201, json: body });
  }

  securityQuestions() {
    return this.call('GET', '/api/SecurityQuestions', success(z.array(SecurityQuestionSchema).min(1)));
  }

  list() {
    return this.call('GET', '/api/Users', success(z.array(UserSchema)));
  }

  get(userId: number) {
    return this.call('GET', `/api/Users/${userId}`, success(UserSchema));
  }

  /** Every account with its last login, for the administration page (docs/bugs/JS-024). */
  authenticationDetails() {
    return this.call('GET', '/rest/user/authentication-details', success(z.array(UserSchema)));
  }
}

export class ProductsClient extends ApiClient {
  search(query: string) {
    return this.call('GET', '/rest/products/search', success(z.array(ProductSchema)), { params: { q: query } });
  }

  get(productId: number) {
    return this.call('GET', `/api/Products/${productId}`, success(ProductSchema));
  }

  update(productId: number, changes: { price?: number; description?: string }) {
    return this.call('PUT', `/api/Products/${productId}`, success(ProductSchema), { json: changes });
  }

  remove(productId: number) {
    return this.call('DELETE', `/api/Products/${productId}`, z.unknown());
  }

  stock() {
    return this.call('GET', '/api/Quantitys', success(z.array(StockSchema)));
  }

  reviews(productId: number) {
    return this.call('GET', `/rest/products/${productId}/reviews`, success(z.array(ReviewSchema)));
  }

  addReview(productId: number, review: { message: string; author: string }) {
    return this.call('PUT', `/rest/products/${productId}/reviews`, z.object({ status: z.literal('success') }), {
      status: 201,
      json: review,
    });
  }
}

export interface OrderDetails {
  paymentId: number | 'wallet';
  addressId: number;
  deliveryMethodId: number;
}

export class BasketClient extends ApiClient {
  get(basketId: number) {
    return this.call('GET', `/rest/basket/${basketId}`, success(BasketSchema));
  }

  addItem(item: { basketId: number; productId: number; quantity: number }) {
    return this.call('POST', '/api/BasketItems', success(BasketItemSchema), {
      json: { BasketId: String(item.basketId), ProductId: item.productId, quantity: item.quantity },
    });
  }

  updateItem(itemId: number, quantity: number) {
    return this.call('PUT', `/api/BasketItems/${itemId}`, success(BasketItemSchema), { json: { quantity } });
  }

  removeItem(itemId: number) {
    return this.call('DELETE', `/api/BasketItems/${itemId}`, z.object({ status: z.literal('success') }).loose());
  }

  checkout(basketId: number, orderDetails: OrderDetails) {
    // couponData is base64 of the JSON literal null: no coupon applied.
    return this.call('POST', `/rest/basket/${basketId}/checkout`, OrderConfirmationSchema, {
      json: { couponData: Buffer.from('null').toString('base64'), orderDetails },
    });
  }
}

export class AddressesClient extends ApiClient {
  list() {
    return this.call('GET', '/api/Addresss', success(z.array(AddressSchema)));
  }

  create(address: NewAddress) {
    return this.call('POST', '/api/Addresss', success(AddressSchema), { status: 201, json: address });
  }

  get(addressId: number) {
    return this.call('GET', `/api/Addresss/${addressId}`, success(AddressSchema));
  }

  update(addressId: number, changes: Partial<NewAddress>) {
    return this.call('PUT', `/api/Addresss/${addressId}`, success(AddressSchema), { json: changes });
  }

  remove(addressId: number) {
    return this.call('DELETE', `/api/Addresss/${addressId}`, z.object({ status: z.literal('success') }).loose());
  }
}

export interface NewCard {
  fullName: string;
  cardNum: number;
  expMonth: number;
  expYear: number;
}

export class CardsClient extends ApiClient {
  list() {
    return this.call('GET', '/api/Cards', success(z.array(CardSchema)));
  }

  create(card: NewCard) {
    return this.call('POST', '/api/Cards', success(CreatedCardSchema), { status: 201, json: card });
  }

  get(cardId: number) {
    return this.call('GET', `/api/Cards/${cardId}`, success(CardSchema));
  }

  remove(cardId: number) {
    return this.call('DELETE', `/api/Cards/${cardId}`, z.object({ status: z.literal('success') }).loose());
  }
}

export class DeliveryClient extends ApiClient {
  list() {
    return this.call('GET', '/api/Deliverys', success(z.array(DeliveryMethodSchema).min(1)));
  }

  /** What this customer pays for a delivery method (deluxe members pay less), by its id or its name in the shop. */
  async price(method: number | string): Promise<number> {
    const { data: methods } = await this.list();
    const found = methods.find((candidate) => candidate.id === method || candidate.name === method);
    if (!found) throw new Error(`Delivery method "${method}" is not offered`);
    return found.price;
  }
}

export class OrdersClient extends ApiClient {
  history() {
    return this.call('GET', '/rest/order-history', success(z.array(OrderSchema)));
  }

  /** All customers' orders: the accounting role only (the seeded admin gets 403 too). */
  all() {
    return this.call('GET', '/rest/order-history/orders', success(z.array(OrderSchema)));
  }

  track(orderId: string) {
    return this.call('GET', `/rest/track-order/${encodeURIComponent(orderId)}`, success(z.array(OrderSchema)));
  }

  walletBalance() {
    return this.call('GET', '/rest/wallet/balance', WalletBalanceSchema);
  }

  /** Moves money from one of the customer's saved cards into the wallet. */
  topUpWallet(amount: number, cardId: number) {
    return this.call('PUT', '/rest/wallet/balance', WalletBalanceSchema, {
      json: { balance: amount, paymentId: cardId },
    });
  }
}

export class PhotoWallClient extends ApiClient {
  memories() {
    return this.call('GET', '/rest/memories', success(z.array(MemorySchema)));
  }
}

/** The contact form: a public arithmetic CAPTCHA guards the feedback it posts. */
export class ContactClient extends ApiClient {
  captcha() {
    return this.call('GET', '/rest/captcha', CaptchaSchema);
  }
}

export class AdminClient extends ApiClient {
  applicationVersion() {
    return this.call('GET', '/rest/admin/application-version', AppVersionSchema);
  }

  languages() {
    return this.call('GET', '/rest/languages', z.array(LanguageSchema).min(1));
  }
}
