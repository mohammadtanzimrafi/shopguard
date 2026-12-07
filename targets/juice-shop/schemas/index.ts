import { z } from 'zod';

/**
 * Zod contracts for the Juice Shop REST API, recorded from v20.2.0 (see docs/api-notes.md).
 * Objects are loose (extra fields allowed) unless a field must never appear, such as a password hash.
 */

const id = z.number().int().positive();

/** Juice Shop wraps most resources in { status: 'success', data }. */
export const success = <T extends z.ZodType>(data: T) => z.object({ status: z.literal('success'), data });

// ---- Users and authentication ---------------------------------------------------------------------------

/**
 * Fields no API response may carry. Contracts describe the shape; the data-exposure suite
 * asserts these stay out, so a leak shows up as a security finding, not a broken journey.
 */
export const SECRET_USER_FIELDS = ['password', 'totpSecret', 'deluxeToken'] as const;

export const UserSchema = z
  .object({
    id,
    // The API accepts any string here (docs/bugs/JS-010), so the contract cannot demand an e-mail format.
    email: z.string(),
    role: z.enum(['customer', 'deluxe', 'accounting', 'admin']),
    username: z.string(),
    isActive: z.boolean(),
    profileImage: z.string(),
  })
  .loose();

export const LoginSchema = z.object({
  authentication: z.object({ token: z.string().min(20), bid: id, umail: z.string() }),
});

export const SecurityQuestionSchema = z.object({ id, question: z.string().min(1) }).loose();

export const SecurityAnswerSchema = z.object({ id, UserId: id, SecurityQuestionId: id }).loose();

/** Password change and reset answer with the updated user, which must not leak the hash. */
export const UserEnvelopeSchema = z.object({ user: UserSchema });

/** The signed-in user as the frontend reads it (from the token cookie). */
export const WhoAmISchema = z.object({ user: z.object({ id, email: z.string() }).loose() });

// ---- Catalogue -------------------------------------------------------------------------------------------

export const ProductSchema = z
  .object({
    id,
    name: z.string().min(1),
    description: z.string(),
    price: z.number().nonnegative(),
    deluxePrice: z.number().nonnegative(),
    image: z.string(),
  })
  .loose();
export type Product = z.infer<typeof ProductSchema>;

export const ReviewSchema = z
  .object({
    _id: z.string().min(1),
    message: z.string(),
    author: z.string(),
    // Seeded reviews hold the product id as a number, reviews written through the API as a string.
    product: z.coerce.number().int().positive(),
    likesCount: z.number().int().nonnegative(),
    likedBy: z.array(z.string()),
  })
  .loose();

/** Stock per product. limitPerUser caps how many one customer may order. */
export const StockSchema = z
  .object({
    ProductId: id,
    quantity: z.number().int().nonnegative(),
    limitPerUser: z.number().int().positive().nullable(),
  })
  .loose();

// ---- Basket and checkout ---------------------------------------------------------------------------------

export const BasketItemSchema = z
  .object({
    id,
    ProductId: id,
    // The API echoes BasketId as sent (string on create, number on update).
    BasketId: z.coerce.number().int().positive(),
    quantity: z.number().int(),
  })
  .loose();

export const BasketSchema = z
  .object({
    id,
    UserId: id.nullable(),
    coupon: z.string().nullable(),
    Products: z.array(ProductSchema.and(z.object({ BasketItem: BasketItemSchema }))),
  })
  .loose();

/** What a customer enters in the address form. */
export const NewAddressSchema = z.object({
  fullName: z.string().min(1),
  mobileNum: z.number().int(),
  zipCode: z.string().min(1),
  streetAddress: z.string().min(1),
  city: z.string().min(1),
  state: z.string().nullable(),
  country: z.string().min(1),
});
export type NewAddress = z.infer<typeof NewAddressSchema>;

export const AddressSchema = NewAddressSchema.extend({ id, UserId: id }).loose();

/** Stored cards come back masked: only the last four digits are readable. */
export const CardSchema = z
  .object({
    id,
    UserId: id,
    fullName: z.string().min(1),
    cardNum: z.string().regex(/^\*{12}\d{4}$/, 'card number must be masked'),
    expMonth: z.number().int().min(1).max(12),
    expYear: z.number().int().min(2000),
  })
  .loose();

/** The create response echoes the full number once, as the client sent it. */
export const CreatedCardSchema = CardSchema.extend({ cardNum: z.number().int() });

export const DeliveryMethodSchema = z
  .object({ id, name: z.string().min(1), price: z.number().nonnegative(), eta: z.number().int().positive() })
  .loose();

export const OrderConfirmationSchema = z.object({ orderConfirmation: z.string().regex(/^[a-f0-9]{4}-[a-f0-9]{16}$/) });

export const OrderSchema = z
  .object({
    orderId: z.string().min(1),
    email: z.string(),
    totalPrice: z.number().nonnegative(),
    deliveryPrice: z.number().nonnegative(),
    /** Bonus points, credited 1:1 to the wallet. */
    bonus: z.number().int().nonnegative(),
    delivered: z.boolean(),
    eta: z.string(),
    products: z.array(
      z
        .object({
          id,
          name: z.string(),
          quantity: z.number().int().positive(),
          price: z.number().nonnegative(),
          total: z.number().nonnegative(),
        })
        .loose(),
    ),
  })
  .loose();

export const WalletBalanceSchema = success(z.number().nonnegative());

/** A photo-wall post. The API embeds the posting user, which must not carry secrets (docs/bugs/JS-009). */
export const MemorySchema = z
  .object({ id, caption: z.string(), imagePath: z.string(), User: z.record(z.string(), z.unknown()).optional() })
  .loose();

// ---- Contact ---------------------------------------------------------------------------------------------

/** A contact-form challenge such as "2*1-4". The contract leaves `answer` out: it must not be sent (JS-026). */
export const CaptchaSchema = z
  .object({ captchaId: z.number().int().nonnegative(), captcha: z.string().min(1) })
  .loose();

// ---- Administration --------------------------------------------------------------------------------------

export const AppVersionSchema = z.object({ version: z.string().regex(/^\d+\.\d+\.\d+/) });

export const LanguageSchema = z.object({ key: z.string(), lang: z.string(), percentage: z.number() }).loose();
