import type { MetadataRoute } from 'next';
import { getCategories, getNetworkStores, getProducts } from '@/lib/fleetbase/storefront';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';
  const [products, categories, stores] = await Promise.all([
    getProducts({ limit: 100 }).catch(() => []),
    getCategories().catch(() => []),
    getNetworkStores().catch(() => [])
  ]);

  return [
    { url: siteUrl, lastModified: new Date() },
    { url: `${siteUrl}/search`, lastModified: new Date() },
    { url: `${siteUrl}/stores`, lastModified: new Date() },
    ...categories.map((category) => ({
      url: `${siteUrl}/categories/${category.slug ?? category.id}`,
      lastModified: new Date()
    })),
    ...stores.map((store) => ({
      url: `${siteUrl}/stores/${store.slug ?? store.id}`,
      lastModified: new Date()
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/products/${product.slug ?? product.id}`,
      lastModified: product.updated_at ? new Date(product.updated_at) : new Date()
    }))
  ];
}
