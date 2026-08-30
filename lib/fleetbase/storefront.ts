import type {
  Cart,
  Customer,
  CustomerPlace,
  NetworkStore,
  Order,
  PaymentGateway,
  ServiceQuote,
  StoreLocation,
  PreparedCheckout,
  StorefrontAbout,
  StorefrontCategory,
  StorefrontProduct
} from '@/lib/types';
import { storefrontRequest } from './server';
import {
  authCustomerSchema,
  cartSchema,
  customerSchema,
  customerPlaceSchema,
  orderSchema,
  paymentGatewaySchema,
  preparedCheckoutSchema,
  serviceQuoteSchema,
  statusResponseSchema,
  storeLocationSchema,
  storefrontAboutSchema,
  storefrontCategorySchema,
  storefrontProductSchema,
  type CheckoutCaptureInput,
  type CheckoutPrepareInput,
  type CustomerUpdateInput,
  type LoginInput,
  type RegistrationInput
} from '@/lib/contracts';

export async function getStorefrontAbout() {
  return storefrontRequest<StorefrontAbout>('about', { next: { revalidate: 120, tags: ['storefront-about'] }, schema: storefrontAboutSchema });
}

export async function getProducts(query: Record<string, unknown> = {}) {
  return storefrontRequest<StorefrontProduct[]>('products', { query, next: { revalidate: 60, tags: ['storefront-products'] }, schema: storefrontProductSchema.array() });
}

export async function getProduct(id: string) {
  return storefrontRequest<StorefrontProduct>(`products/${id}`, { next: { revalidate: 60, tags: [`storefront-product-${id}`] }, schema: storefrontProductSchema });
}

export async function getCategories(query: Record<string, unknown> = {}) {
  return storefrontRequest<StorefrontCategory[]>('categories', { query, next: { revalidate: 120, tags: ['storefront-categories'] }, schema: storefrontCategorySchema.array() });
}

export async function searchProducts(query: string, options: Record<string, unknown> = {}) {
  return storefrontRequest<StorefrontProduct[]>('search', { query: { query, ...options }, cache: 'no-store', schema: storefrontProductSchema.array() });
}

export async function getNetworkStores() {
  return storefrontRequest<NetworkStore[]>('stores', { next: { revalidate: 120, tags: ['storefront-network-stores'] }, schema: storefrontAboutSchema.array() });
}

export async function getGateways() {
  return storefrontRequest<PaymentGateway[]>('gateways', { cache: 'no-store', schema: paymentGatewaySchema.array() });
}

export async function getStoreLocations(query: Record<string, unknown> = {}) {
  return storefrontRequest<StoreLocation[]>('store-locations', { query, cache: 'no-store', schema: storeLocationSchema.array() });
}

export async function getCart(cartId?: string | null) {
  return storefrontRequest<Cart>(cartId ? `carts/${cartId}` : 'carts', { cache: 'no-store', schema: cartSchema });
}

export async function addCartItem(cartId: string, productId: string, body: unknown) {
  return storefrontRequest<Cart>(`carts/${cartId}/${productId}`, { method: 'POST', body, schema: cartSchema });
}

export async function updateCartItem(cartId: string, lineItemId: string, body: unknown) {
  return storefrontRequest<Cart>(`carts/${cartId}/${lineItemId}`, { method: 'PUT', body, schema: cartSchema });
}

export async function removeCartItem(cartId: string, lineItemId: string) {
  return storefrontRequest<Cart>(`carts/${cartId}/${lineItemId}`, { method: 'DELETE', schema: cartSchema });
}

export async function emptyCart(cartId: string) {
  return storefrontRequest<Cart>(`carts/${cartId}/empty`, { method: 'PUT', body: {}, schema: cartSchema });
}

export async function loginCustomer(body: LoginInput) {
  return storefrontRequest<Customer & { token: string }>('customers/login', { method: 'POST', body, customerToken: null, schema: authCustomerSchema });
}

export async function requestSmsLogin(phone: string) {
  return storefrontRequest<Record<string, unknown>>('customers/login-with-sms', { method: 'POST', body: { phone }, customerToken: null, schema: statusResponseSchema });
}

export async function verifyCustomerCode(identity: string, code: string) {
  return storefrontRequest<Customer & { token: string }>('customers/verify-code', { method: 'POST', body: { identity, code }, customerToken: null, schema: authCustomerSchema });
}

export async function requestCustomerCreationCode(identity: string, mode: 'email' | 'sms') {
  return storefrontRequest<Record<string, unknown>>('customers/request-creation-code', { method: 'POST', body: { identity, mode }, customerToken: null, schema: statusResponseSchema });
}

export async function createCustomer(body: Extract<RegistrationInput, { code: string }>) {
  return storefrontRequest<Customer & { token: string }>('customers', { method: 'POST', body, customerToken: null, schema: authCustomerSchema });
}

export async function getCustomer(id: string) {
  return storefrontRequest<Customer>(`customers/${id}`, { authenticated: true, cache: 'no-store', schema: customerSchema });
}

export async function updateCustomer(id: string, body: CustomerUpdateInput) {
  return storefrontRequest<Customer>(`customers/${id}`, { method: 'PUT', body, authenticated: true, schema: customerSchema });
}

export async function getCustomerPlaces() {
  return storefrontRequest<CustomerPlace[]>('customers/places', { authenticated: true, cache: 'no-store', schema: customerPlaceSchema.array() });
}

export async function getCustomerOrders(query: Record<string, unknown> = {}) {
  return storefrontRequest<Order[]>('customers/orders', { query, authenticated: true, cache: 'no-store', schema: orderSchema.array() });
}

export async function getCustomerOrder(id: string) {
  const orders = await getCustomerOrders({ query: id, limit: 100 });
  const order = orders.find((candidate) => candidate.id === id || candidate.public_id === id);
  if (!order) {
    throw new Error('Order not found.');
  }
  return order;
}

export async function getServiceQuoteFromCart(query: Record<string, unknown>) {
  return storefrontRequest<ServiceQuote>('service-quotes/from-cart', { query, cache: 'no-store', schema: serviceQuoteSchema });
}

export async function beforeCheckout(query: CheckoutPrepareInput & { customer: string }) {
  return storefrontRequest<PreparedCheckout>('checkouts/before', { query, authenticated: true, cache: 'no-store', schema: preparedCheckoutSchema });
}

export async function updateStripePaymentIntent(body: unknown) {
  return storefrontRequest<Record<string, unknown>>('checkouts/stripe-update-payment-intent', { method: 'PUT', body });
}

export async function captureCheckout(body: CheckoutCaptureInput) {
  return storefrontRequest<Order>('checkouts/capture', { method: 'POST', body, authenticated: true, schema: orderSchema });
}
