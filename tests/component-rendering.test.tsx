import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CategoryPills } from '@/components/catalog/category-pills';
import { ProductCard } from '@/components/catalog/product-card';
import { ProductDetail } from '@/components/catalog/product-detail';
import { ProductGrid } from '@/components/catalog/product-grid';
import { StoreDirectory } from '@/components/catalog/store-directory';
import { Footer } from '@/components/layout/footer';
import { Header } from '@/components/layout/header';
import { SignInPrompt } from '@/components/auth/sign-in-prompt';
import { StatusMessage } from '@/components/auth/status-message';
import { StoreHero } from '@/components/store-hero';
import { ThemeScript } from '@/components/theme-script';
import { PluginProvider } from '@/plugins/provider';
import type { StorefrontProduct } from '@/lib/types';

vi.mock('next/navigation', () => ({ useSearchParams: () => new URLSearchParams() }));

const product: StorefrontProduct = {
  id: 'prod_1', name: 'Coffee', description: 'Fresh coffee', price: 1000, sale_price: 800,
  currency: 'USD', is_on_sale: true, is_service: false, is_available: true,
  primary_image_url: 'https://api.fleetbase.io/coffee.jpg', images: ['https://api.fleetbase.io/coffee.jpg', 'https://api.fleetbase.io/side.jpg'],
  variants: [{ id: 'size', name: 'Size', required: true, options: [{ id: 'large', name: 'Large', price: 100 }] }],
  addon_categories: [{ id: 'milk', name: 'Milk', required: false, multi_select: false, addons: [{ id: 'oat', name: 'Oat', price: 50 }] }]
};

describe('presentational storefront components', () => {
  it('renders branded layout, theme bootstrapping, plugins, and auth states', () => {
    const about = { id: 'store_1', name: 'Coffee Shop', description: 'Great drinks', logo_url: 'https://api.fleetbase.io/logo.jpg', backdrop_url: 'https://api.fleetbase.io/hero.jpg', email: 'hello@example.com' };
    const html = renderToStaticMarkup(<PluginProvider><Header about={about} /><StoreHero about={about} /><Footer about={about} /></PluginProvider>);
    expect(html).toContain('Coffee Shop');
    expect(html).toContain('Great drinks');
    expect(html).toContain('Primary navigation');
    expect(renderToStaticMarkup(<ThemeScript />)).toContain('localStorage');
    expect(renderToStaticMarkup(<SignInPrompt title="Private" next="/orders" />)).toContain('Sign in');
    expect(renderToStaticMarkup(<StatusMessage message="Failed" tone="error" />)).toContain('Failed');
    expect(renderToStaticMarkup(<StatusMessage message="Saved" tone="success" />)).toContain('Saved');
    expect(renderToStaticMarkup(<StatusMessage message="Waiting" />)).toContain('Waiting');
    expect(renderToStaticMarkup(<StatusMessage message={null} />)).toBe('');
  });

  it('renders fallback brand and hero states', () => {
    const html = renderToStaticMarkup(<><Header /><StoreHero /><Footer /></>);
    expect(html).toContain('Storefront Web');
    expect(html).toContain('ready-to-customize');
  });

  it('renders categories, products, sale detail options, grids, and stores', () => {
    expect(renderToStaticMarkup(<CategoryPills categories={[{ id: 'cat_1', name: 'Drinks' }]} />)).toContain('Drinks');
    const productCard = renderToStaticMarkup(<ProductCard product={{ ...product, slug: 'coffee' }} />);
    expect(productCard).toContain('Coffee');
    expect(productCard).toContain('href="/products/prod_1"');
    expect(productCard).not.toContain('/products/coffee');
    expect(renderToStaticMarkup(<ProductDetail product={product} />)).toContain('Choose an option');
    expect(renderToStaticMarkup(<ProductGrid products={[product]} />)).toContain('Coffee');
    expect(renderToStaticMarkup(<ProductGrid products={[]} emptyMessage="Nothing here" />)).toContain('Nothing here');
    expect(renderToStaticMarkup(<StoreDirectory stores={[{ id: 'store_1', name: 'Merchant', description: 'Local', logo_url: 'https://api.fleetbase.io/logo.jpg' }]} />)).toContain('Merchant');
    expect(renderToStaticMarkup(<CategoryPills categories={[]} />)).toBe('');
  });

  it('renders no optional product or store media without broken elements', () => {
    const plain = { id: 'prod_2', name: 'Service', price: 0, is_service: true };
    const primaryOnly = { id: 'prod_3', name: 'Primary', price: 0, primary_image_url: 'https://api.fleetbase.io/primary.jpg' };
    const html = renderToStaticMarkup(<><ProductCard product={plain} /><ProductDetail product={plain} /><ProductDetail product={primaryOnly} /><StoreDirectory stores={[{ id: 'store_2', name: 'Plain store' }]} /></>);
    expect(html).toContain('Service');
    expect(html).toContain('Plain store');
    expect(html).not.toContain('undefined');
  });
});
