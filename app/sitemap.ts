import type { MetadataRoute } from 'next';
import { getCategories, getNetworkStores, getProducts } from '@/lib/fleetbase/storefront';
import config from '@/storefront.config';

async function getSitemapProducts() {
  const products = [];
  for (let page = 1; page <= 100; page += 1) {
    const result = await getProducts({ page, limit: 100 });
    products.push(...result);
    if (result.length < 100) break;
  }
  return products;
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const [products, categories, stores] = await Promise.all([
    getSitemapProducts(),
    getCategories(),
    config.features.marketplace ? getNetworkStores() : Promise.resolve([])
  ]);

  return [
    { url: siteUrl, lastModified: new Date() },
    { url: `${siteUrl}/search`, lastModified: new Date() },
    ...(config.features.marketplace ? [{ url: `${siteUrl}/stores`, lastModified: new Date() }] : []),
    ...categories.map((category) => ({
      url: `${siteUrl}/categories/${category.slug ?? category.id}`,
      lastModified: new Date()
    })),
    ...stores.map((store) => ({
      url: `${siteUrl}/stores/${store.slug ?? store.id}`,
      lastModified: new Date()
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/products/${product.id}`,
      lastModified: product.updated_at ? new Date(product.updated_at) : new Date()
    }))
  ];
}
