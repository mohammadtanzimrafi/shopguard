import type { Page } from '@playwright/test';
import { ErrorPage } from '../components/error-page';
import { Header } from '../components/header';
import { Notifications } from '../components/notifications';
import { ChangePasswordPage, ForgotPasswordPage, LoginPage, RegisterPage } from './account';
import { AdministrationPage } from './administration';
import { BasketPage } from './basket';
import { SearchPage } from './catalogue';
import {
  AddressFormPage,
  AddressSelectPage,
  DeliveryMethodPage,
  OrderCompletionPage,
  OrderSummaryPage,
  PaymentPage,
} from './checkout';
import { OrderHistoryPage, TrackResultPage } from './orders';
import { SavedAddressesPage, SavedCardsPage } from './saved';

/** Every page object of the shop for one browser page, so tests read as `shop.basket.checkout()`. */
export class JuiceShop {
  readonly header: Header;
  readonly notifications: Notifications;
  readonly errorPage: ErrorPage;
  readonly login: LoginPage;
  readonly register: RegisterPage;
  readonly forgotPassword: ForgotPasswordPage;
  readonly changePassword: ChangePasswordPage;
  readonly search: SearchPage;
  readonly basket: BasketPage;
  readonly addressSelect: AddressSelectPage;
  readonly addressForm: AddressFormPage;
  readonly delivery: DeliveryMethodPage;
  readonly payment: PaymentPage;
  readonly orderSummary: OrderSummaryPage;
  readonly orderCompletion: OrderCompletionPage;
  readonly orderHistory: OrderHistoryPage;
  readonly trackResult: TrackResultPage;
  readonly savedAddresses: SavedAddressesPage;
  readonly savedCards: SavedCardsPage;
  readonly administration: AdministrationPage;

  constructor(readonly page: Page) {
    this.header = new Header(page);
    this.notifications = new Notifications(page);
    this.errorPage = new ErrorPage(page);
    this.login = new LoginPage(page);
    this.register = new RegisterPage(page);
    this.forgotPassword = new ForgotPasswordPage(page);
    this.changePassword = new ChangePasswordPage(page);
    this.search = new SearchPage(page);
    this.basket = new BasketPage(page);
    this.addressSelect = new AddressSelectPage(page);
    this.addressForm = new AddressFormPage(page);
    this.delivery = new DeliveryMethodPage(page);
    this.payment = new PaymentPage(page);
    this.orderSummary = new OrderSummaryPage(page);
    this.orderCompletion = new OrderCompletionPage(page);
    this.orderHistory = new OrderHistoryPage(page);
    this.trackResult = new TrackResultPage(page);
    this.savedAddresses = new SavedAddressesPage(page);
    this.savedCards = new SavedCardsPage(page);
    this.administration = new AdministrationPage(page);
  }
}

export * from './account';
export * from './administration';
export * from './basket';
export * from './catalogue';
export * from './checkout';
export * from './orders';
export * from './saved';
