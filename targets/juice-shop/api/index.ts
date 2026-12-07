import type { APIRequestContext } from '@playwright/test';
import type { Account, RoleSession } from '@shopguard/core';
import {
  AddressesClient,
  AdminClient,
  AuthClient,
  BasketClient,
  CardsClient,
  ContactClient,
  DeliveryClient,
  OrdersClient,
  PhotoWallClient,
  ProductsClient,
  UsersClient,
} from './clients';

/** All Juice Shop clients for one persona. Tests call typed methods, never request.get() directly. */
export class JuiceShopApi {
  readonly auth: AuthClient;
  readonly users: UsersClient;
  readonly products: ProductsClient;
  readonly basket: BasketClient;
  readonly addresses: AddressesClient;
  readonly cards: CardsClient;
  readonly delivery: DeliveryClient;
  readonly orders: OrdersClient;
  readonly photoWall: PhotoWallClient;
  readonly contact: ContactClient;
  readonly admin: AdminClient;

  constructor(
    request: APIRequestContext,
    readonly session: RoleSession,
  ) {
    this.auth = new AuthClient(request);
    this.users = new UsersClient(request);
    this.products = new ProductsClient(request);
    this.basket = new BasketClient(request);
    this.addresses = new AddressesClient(request);
    this.cards = new CardsClient(request);
    this.delivery = new DeliveryClient(request);
    this.orders = new OrdersClient(request);
    this.photoWall = new PhotoWallClient(request);
    this.contact = new ContactClient(request);
    this.admin = new AdminClient(request);
  }

  get account(): Account {
    if (!this.session.account) throw new Error(`${this.session.persona} has no account`);
    return this.session.account;
  }

  get basketId(): number {
    const id = this.session.data.basketId;
    if (typeof id !== 'number') throw new Error(`${this.session.persona} has no basket`);
    return id;
  }
}

export * from './clients';
