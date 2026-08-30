import { z } from 'zod';

const identifier = z.string().trim().min(1).max(191);
const optionalText = z.string().trim().max(10_000).nullish();
const money = z.coerce.number().finite();
const nullableString = z.string().nullish();

const variantOptionSchema = z.object({ id: identifier, name: z.string(), price: money.nullish(), description: nullableString }).passthrough();
const variantSchema = z.object({ id: identifier, name: z.string(), description: nullableString, required: z.boolean().optional(), options: z.array(variantOptionSchema).optional() }).passthrough();
const addonSchema = z.object({ id: identifier, name: z.string(), price: money.nullish(), description: nullableString }).passthrough();
const addonCategorySchema = z.object({ id: identifier, name: z.string(), required: z.boolean().optional(), multi_select: z.boolean().optional(), addons: z.array(addonSchema).optional() }).passthrough();

export const storefrontProductSchema = z.object({
  id: identifier,
  name: z.string(),
  description: nullableString,
  price: money,
  sale_price: money.nullish(),
  currency: nullableString,
  primary_image_url: nullableString,
  is_on_sale: z.boolean().optional(),
  is_available: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  addon_categories: z.array(addonCategorySchema).optional(),
  variants: z.array(variantSchema).optional(),
  images: z.array(z.string().url()).optional(),
  videos: z.array(z.string().url()).optional()
}).passthrough();

export const storefrontAboutSchema = z.object({
  id: identifier,
  name: z.string(),
  description: nullableString,
  logo_url: nullableString,
  backdrop_url: nullableString,
  is_network: z.boolean().optional(),
  is_store: z.boolean().optional(),
  online: z.boolean().optional()
}).passthrough();

export const storefrontCategorySchema = z.object({
  id: identifier,
  name: z.string(),
  description: nullableString,
  slug: nullableString,
  products: z.array(storefrontProductSchema).optional()
}).passthrough();

export const cartItemSchema = z.object({
  id: identifier, product_id: identifier, name: z.string(), quantity: z.coerce.number().int().positive(), subtotal: money
}).passthrough();

export const cartSchema = z.object({
  id: identifier,
  currency: nullableString,
  subtotal: money.nullish(),
  total_items: z.coerce.number().int().nonnegative().optional(),
  total_unique_items: z.coerce.number().int().nonnegative().optional(),
  items: z.array(cartItemSchema),
  expires_at: nullableString
}).passthrough();

export const customerPlaceSchema = z.object({ id: identifier, name: nullableString, address: nullableString }).passthrough();
export const storeLocationSchema = z.object({ id: identifier, name: z.string(), store: nullableString, place: customerPlaceSchema.nullish(), hours: z.array(z.record(z.string(), z.unknown())).optional() }).passthrough();
export const paymentGatewaySchema = z.object({ id: identifier, code: nullableString, name: nullableString, type: nullableString, sandbox: z.boolean().optional() }).passthrough();
export const serviceQuoteSchema = z.object({ id: identifier, amount: money, currency: nullableString, distance: money.optional(), time: money.optional() }).passthrough();
export const preparedCheckoutSchema = z.object({ checkout: identifier, token: z.string().min(1), paymentIntent: z.string().optional(), clientSecret: z.string().optional(), customerId: z.string().optional() }).passthrough();
export const orderSchema = z.object({ id: identifier, public_id: z.string().optional(), status: z.string().optional(), items: z.array(cartItemSchema).optional(), total: money.optional(), subtotal: money.optional(), currency: z.string().optional() }).passthrough();

export const customerSchema = z.object({
  id: identifier,
  name: z.string().max(191).nullish(),
  email: z.string().email().max(254).nullish(),
  phone: z.string().max(64).nullish(),
  token: z.string().min(1).max(4096).optional()
}).passthrough();

export const authCustomerSchema = customerSchema.extend({
  token: z.string().min(1).max(4096)
});

export const loginInputSchema = z.object({
  identity: z.string().trim().min(1).max(254),
  password: z.string().min(1).max(1024)
}).strict();

export const smsInputSchema = z.union([
  z.object({ phone: z.string().trim().min(3).max(64) }).strict(),
  z.object({ phone: z.string().trim().min(3).max(64), code: z.string().trim().min(1).max(32) }).strict()
]);

export const registrationInputSchema = z.union([
  z.object({
    identity: z.string().trim().min(1).max(254),
    mode: z.enum(['email', 'sms']).default('email')
  }).strict(),
  z.object({
    identity: z.string().trim().min(1).max(254),
    code: z.string().trim().min(1).max(32),
    name: z.string().trim().max(191).optional(),
    password: z.string().max(1024).optional()
  }).strict()
]);

export const customerUpdateInputSchema = z.object({
  name: z.string().trim().min(1).max(191),
  email: z.string().trim().email().max(254),
  phone: z.string().trim().max(64)
}).strict();

export const cartItemInputSchema = z.object({
  productId: identifier,
  quantity: z.coerce.number().int().min(1).max(999).default(1),
  variants: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
  addons: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
  store_location: identifier.optional(),
  store: identifier.optional()
}).strict();

export const cartItemUpdateSchema = z.object({
  lineItemId: identifier,
  quantity: z.coerce.number().int().min(1).max(999),
  variants: z.array(z.record(z.string(), z.unknown())).max(100).optional(),
  addons: z.array(z.record(z.string(), z.unknown())).max(100).optional()
}).strict();

export const cartItemDeleteSchema = z.object({ lineItemId: identifier }).strict();

export const serviceQuoteInputSchema = z.object({
  origin: z.union([identifier, z.object({ latitude: z.number(), longitude: z.number() }).strict()]),
  destination: z.union([identifier, z.object({ latitude: z.number(), longitude: z.number() }).strict()]),
  cart: identifier
}).strict();

export const checkoutPrepareInputSchema = z.object({
  gateway: identifier,
  cart: identifier,
  service_quote: identifier.optional(),
  pickup: z.boolean().default(false),
  tip: z.union([money, z.string().regex(/^\d+(?:\.\d+)?%$/)]).optional(),
  delivery_tip: z.union([money, z.string().regex(/^\d+(?:\.\d+)?%$/)]).optional(),
  cash: z.boolean().optional()
}).strict().superRefine((value, context) => {
  if (!value.pickup && !value.service_quote) {
    context.addIssue({ code: 'custom', path: ['service_quote'], message: 'A delivery quote is required.' });
  }
});

export const checkoutCaptureInputSchema = z.object({
  token: z.string().trim().min(1).max(4096),
  notes: optionalText,
  transactionDetails: z.record(z.string(), z.unknown()).optional(),
  idempotencyKey: z.string().uuid().optional()
}).strict();

export const statusResponseSchema = z.object({
  status: z.string().optional(),
  method: z.string().optional(),
  ok: z.boolean().optional()
}).passthrough();

export const paginationMetaSchema = z.object({
  current_page: z.coerce.number().int().positive().optional(),
  last_page: z.coerce.number().int().positive().optional(),
  per_page: z.coerce.number().int().positive().optional(),
  total: z.coerce.number().int().nonnegative().optional()
}).passthrough();

export type AuthCustomer = z.infer<typeof authCustomerSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type SmsInput = z.infer<typeof smsInputSchema>;
export type RegistrationInput = z.infer<typeof registrationInputSchema>;
export type CustomerUpdateInput = z.infer<typeof customerUpdateInputSchema>;
export type CheckoutPrepareInput = z.infer<typeof checkoutPrepareInputSchema>;
export type CheckoutCaptureInput = z.infer<typeof checkoutCaptureInputSchema>;
