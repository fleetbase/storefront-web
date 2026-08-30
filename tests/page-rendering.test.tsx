import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import config from '@/storefront.config';

const cookieValues = new Map<string, string>();
const notFound = vi.hoisted(() => vi.fn(() => { throw new Error('NEXT_NOT_FOUND'); }));
const api = vi.hoisted(() => ({
  getStorefrontAbout: vi.fn(), getCategories: vi.fn(), getProducts: vi.fn(), getProduct: vi.fn(),
  getNetworkStores: vi.fn(), searchProducts: vi.fn(), getCustomerOrder: vi.fn()
}));

vi.mock('next/headers', () => ({ cookies: vi.fn(async () => ({ get: (name: string) => cookieValues.has(name) ? { value: cookieValues.get(name) } : undefined })) }));
vi.mock('next/navigation', () => ({ notFound }));
vi.mock('@/lib/fleetbase/storefront', () => api);

const about = { id: 'store_1', name: 'Test Store', description: 'Store description', is_store: true, is_network: false };
const category = { id: 'cat_1', name: 'Snacks', slug: 'snacks', description: 'Snack category' };
const product = { id: 'prod_1', name: 'Trail Mix', description: 'Good food', price: 1000, currency: 'USD', updated_at: '2026-01-01T00:00:00Z' };
const order = { id: 'order_1', public_id: 'order_public', status: 'dispatched', tracking_number: 'TRACK1', created_at: '2026-01-01T00:00:00Z', subtotal: 1000, total: 1200, currency: 'USD', items: [{ id: 'line_1', product_id: 'prod_1', name: 'Trail Mix', quantity: 1, subtotal: 1000 }] };

const html = (node: React.ReactNode) => renderToStaticMarkup(node);

describe('App Router page behavior', () => {
  beforeEach(() => {
    cookieValues.clear(); notFound.mockClear(); config.features.marketplace = false;
    api.getStorefrontAbout.mockResolvedValue(about);
    api.getCategories.mockResolvedValue([category]);
    api.getProducts.mockResolvedValue([product]);
    api.getProduct.mockResolvedValue(product);
    api.getNetworkStores.mockResolvedValue([{ id: 'merchant_1', name: 'Merchant' }]);
    api.searchProducts.mockResolvedValue([product]);
    api.getCustomerOrder.mockResolvedValue(order);
  });
  afterEach(() => { vi.clearAllMocks(); config.features.marketplace = false; });

  it('renders metadata, root layout, loading, errors, not-found, and robots', async () => {
    const layout = await import('@/app/layout');
    expect((await layout.generateMetadata()).title).toBeTruthy();
    expect(html(await layout.default({ children: <p>Page child</p> }))).toContain('Page child');
    api.getStorefrontAbout.mockRejectedValueOnce(new Error('offline'));
    expect((await layout.generateMetadata()).description).toContain('Fleetbase');
    const Loading = (await import('@/app/loading')).default;
    const NotFound = (await import('@/app/not-found')).default;
    const ErrorPage = (await import('@/app/error')).default;
    expect(html(<Loading />)).toContain('Loading storefront');
    expect(html(<NotFound />)).toContain('Page not found');
    expect(html(<ErrorPage error={Object.assign(new Error('secret'), { digest: 'digest' })} reset={vi.fn()} />)).toContain('Try again');
    const robots = (await import('@/app/robots')).default();
    expect(robots.rules).toMatchObject({ disallow: expect.arrayContaining(['/checkout']) });
  });

  it('renders the single-store home and the disabled network warning', async () => {
    const Home = (await import('@/app/page')).default;
    expect(html(await Home())).toContain('Shop products');
    api.getStorefrontAbout.mockResolvedValueOnce({ ...about, is_network: true, is_store: false });
    expect(html(await Home())).toContain('Marketplace ordering is not enabled');
  });

  it('renders marketplace directory branches only when explicitly enabled', async () => {
    config.features.marketplace = true;
    const Home = (await import('@/app/page')).default;
    expect(html(await Home())).toContain('Merchant');
    const Stores = (await import('@/app/stores/page')).default;
    api.getStorefrontAbout.mockResolvedValueOnce({ ...about, is_network: true, is_store: false });
    expect(html(await Stores())).toContain('Marketplace stores');
    expect(html(await Stores())).toContain('Browse storefronts');
    const Store = (await import('@/app/stores/[id]/page')).default;
    expect(html(await Store({ params: Promise.resolve({ id: 'merchant_1' }) }))).toContain('Products from Merchant');
    api.getNetworkStores.mockResolvedValueOnce([]);
    await expect(Store({ params: Promise.resolve({ id: 'missing' }) })).rejects.toThrow('NEXT_NOT_FOUND');
    config.features.marketplace = false;
    await expect(Stores()).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('renders category, search, and product metadata/detail paths', async () => {
    const Category = (await import('@/app/categories/[slug]/page')).default;
    expect(html(await Category({ params: Promise.resolve({ slug: 'snacks' }), searchParams: Promise.resolve({ page: '2', sort: 'name' }) }))).toContain('Snack category');
    api.getCategories.mockResolvedValueOnce([]);
    await expect(Category({ params: Promise.resolve({ slug: 'missing' }), searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_NOT_FOUND');
    const Search = (await import('@/app/search/page')).default;
    expect(html(await Search({ searchParams: Promise.resolve({ q: 'trail', page: '2', category: 'snacks', sort: 'name' }) }))).toContain('Results for');
    expect(html(await Search({ searchParams: Promise.resolve({ tag: 'healthy', page: 'bad' }) }))).toContain('Page 1');
    const Product = await import('@/app/products/[id]/page');
    expect(await Product.generateMetadata({ params: Promise.resolve({ id: 'prod_1' }) })).toMatchObject({
      title: 'Trail Mix',
      alternates: { canonical: '/products/prod_1' }
    });
    expect(html(await Product.default({ params: Promise.resolve({ id: 'prod_1' }) }))).toContain('Trail Mix');
    api.getProduct.mockRejectedValue(new Error('missing'));
    expect((await Product.generateMetadata({ params: Promise.resolve({ id: 'missing' }) })).title).toBe('Product not found');
    await expect(Product.default({ params: Promise.resolve({ id: 'missing' }) })).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('renders auth wrappers, cart, and checkout pages', async () => {
    const modules = await Promise.all([
      import('@/app/login/page'), import('@/app/login/sms/page'), import('@/app/register/page'), import('@/app/cart/page'), import('@/app/checkout/page')
    ]);
    for (const pageModule of modules) {
      const Page = pageModule.default;
      expect(() => html(<Page />)).not.toThrow();
    }
  });

  it('protects account and orders then renders authenticated order details and tracking', async () => {
    const Account = (await import('@/app/account/page')).default;
    const Orders = (await import('@/app/orders/page')).default;
    const Detail = (await import('@/app/orders/[id]/page')).default;
    const Tracking = (await import('@/app/orders/[id]/tracking/page')).default;
    expect(html(await Account())).toContain('Sign in to view your account');
    expect(html(await Orders())).toContain('Sign in to view your orders');
    expect(html(await Detail({ params: Promise.resolve({ id: 'order_1' }) }))).toContain('Sign in to view this order');
    expect(html(await Tracking({ params: Promise.resolve({ id: 'order_1' }) }))).toContain('Sign in to track');
    cookieValues.set('customer_token', 'token'); cookieValues.set('customer_id', 'customer_1'); cookieValues.set('customer_name', 'Ada');
    expect(html(await Account())).toContain('Ada');
    expect(html(await Orders())).toContain('Orders');
    expect(html(await Detail({ params: Promise.resolve({ id: 'order_1' }) }))).toContain('Track order');
    expect(html(await Tracking({ params: Promise.resolve({ id: 'order_1' }) }))).toContain('TRACK1');
    api.getCustomerOrder.mockResolvedValueOnce({ id: 'order_empty' });
    expect(html(await Detail({ params: Promise.resolve({ id: 'order_empty' }) }))).toContain('Order details');
    api.getCustomerOrder.mockResolvedValueOnce({ id: 'order_empty' });
    expect(html(await Tracking({ params: Promise.resolve({ id: 'order_empty' }) }))).toContain('Tracking will appear here');
    api.getCustomerOrder.mockRejectedValue(new Error('missing'));
    await expect(Detail({ params: Promise.resolve({ id: 'missing' }) })).rejects.toThrow('NEXT_NOT_FOUND');
    await expect(Tracking({ params: Promise.resolve({ id: 'missing' }) })).rejects.toThrow('NEXT_NOT_FOUND');
  });

  it('paginates sitemap products and conditionally includes stores', async () => {
    const sitemap = (await import('@/app/sitemap')).default;
    api.getProducts.mockResolvedValueOnce(Array.from({ length: 100 }, (_, index) => ({ ...product, id: `prod_${index}` }))).mockResolvedValueOnce([{ ...product, slug: 'trail-mix' }]);
    const productEntries = (await sitemap()).filter((entry) => entry.url.includes('/products/'));
    expect(productEntries.some((entry) => entry.url.includes('/products/prod_1'))).toBe(true);
    expect(productEntries.some((entry) => entry.url.includes('/products/trail-mix'))).toBe(false);
    config.features.marketplace = true;
    api.getProducts.mockResolvedValueOnce([]);
    expect((await sitemap()).some((entry) => entry.url.includes('/stores/merchant_1'))).toBe(true);
    config.features.marketplace = false;
    api.getProducts.mockResolvedValueOnce([{ ...product, updated_at: undefined }]);
    api.getCategories.mockResolvedValueOnce([{ id: 'category_without_slug', name: 'Fallback' }]);
    expect((await sitemap()).some((entry) => entry.url.includes('/categories/category_without_slug'))).toBe(true);
  });

  it('renders metadata, catalog, account, search, and marketplace fallback branches', async () => {
    const layout = await import('@/app/layout');
    api.getStorefrontAbout.mockResolvedValueOnce({ ...about, backdrop_url: 'https://images.test/backdrop.jpg' });
    expect((await layout.generateMetadata()).openGraph).toMatchObject({ images: ['https://images.test/backdrop.jpg'] });

    const Product = await import('@/app/products/[id]/page');
    api.getProduct.mockResolvedValueOnce({ ...product, primary_image_url: 'https://images.test/product.jpg' });
    expect((await Product.generateMetadata({ params: Promise.resolve({ id: 'prod_1' }) })).openGraph).toMatchObject({ images: ['https://images.test/product.jpg'] });

    const Search = (await import('@/app/search/page')).default;
    api.getCategories.mockResolvedValueOnce([{ id: 'category_without_slug', name: 'Fallback' }]);
    expect(html(await Search({ searchParams: Promise.resolve({}) }))).toContain('category_without_slug');

    const Category = (await import('@/app/categories/[slug]/page')).default;
    api.getCategories.mockResolvedValueOnce([{ id: 'cat-id', name: 'Fallback category', products: [product] }]);
    api.getProducts.mockRejectedValueOnce(new Error('offline'));
    expect(html(await Category({ params: Promise.resolve({ slug: 'cat-id' }), searchParams: Promise.resolve({ page: 'bad' }) }))).toContain('Trail Mix');
    api.getCategories.mockResolvedValueOnce([{ id: 'cat-empty', name: 'Empty fallback category' }]);
    api.getProducts.mockRejectedValueOnce(new Error('offline'));
    expect(html(await Category({ params: Promise.resolve({ slug: 'cat-empty' }), searchParams: Promise.resolve({}) }))).toContain('No products are available');
    api.getCategories.mockRejectedValueOnce(new Error('offline'));
    await expect(Category({ params: Promise.resolve({ slug: 'missing' }), searchParams: Promise.resolve({}) })).rejects.toThrow('NEXT_NOT_FOUND');

    config.features.marketplace = true;
    const Stores = (await import('@/app/stores/page')).default;
    api.getStorefrontAbout.mockResolvedValueOnce({ ...about, is_network: false });
    api.getNetworkStores.mockResolvedValueOnce([]);
    expect(html(await Stores())).toContain('No stores are available yet');
    api.getStorefrontAbout.mockRejectedValueOnce(new Error('offline'));
    api.getNetworkStores.mockResolvedValueOnce([]);
    expect(html(await Stores())).toContain('<h1>Stores</h1>');
    const Store = (await import('@/app/stores/[id]/page')).default;
    api.getNetworkStores.mockResolvedValueOnce([{ id: 'merchant_2', slug: 'merchant', name: 'Fallback merchant', phone: '123' }]);
    api.getProducts.mockRejectedValueOnce(new Error('offline'));
    expect(html(await Store({ params: Promise.resolve({ id: 'merchant' }) }))).toContain('123');
    config.features.marketplace = false;
    await expect(Store({ params: Promise.resolve({ id: 'merchant' }) })).rejects.toThrow('NEXT_NOT_FOUND');

    cookieValues.set('customer_token', 'token');
    cookieValues.set('customer_name', 'Ada');
    cookieValues.set('customer_email', 'ada@example.com');
    cookieValues.set('customer_phone', '123');
    cookieValues.delete('customer_id');
    const Account = (await import('@/app/account/page')).default;
    expect(html(await Account())).toContain('Your account');
  });
});
