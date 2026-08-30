import Link from 'next/link';
import { ArrowRight, Search } from 'lucide-react';
import { ProductGrid } from '@/components/catalog/product-grid';
import { StoreHero } from '@/components/store-hero';
import { CategoryPills } from '@/components/catalog/category-pills';
import { StoreDirectory } from '@/components/catalog/store-directory';
import { getCategories, getNetworkStores, getProducts, getStorefrontAbout } from '@/lib/fleetbase/storefront';
import config from '@/storefront.config';

export default async function HomePage() {
  const [about, categories, products, networkStores] = await Promise.all([
    getStorefrontAbout(),
    getCategories(),
    getProducts({ limit: 16 }),
    config.features.marketplace ? getNetworkStores() : Promise.resolve([])
  ]);

  return (
    <>
      <StoreHero about={about} />
      <section className="container" style={{ padding: '28px 0 12px' }}>
        <form action="/search" className="section-title" style={{ alignItems: 'center' }}>
          <div>
            <h1>{about?.is_network ? 'Network storefront' : 'Shop products'}</h1>
            <p className="muted">Browse products, services, and local delivery options.</p>
          </div>
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, minWidth: 280 }}>
            <Search size={18} />
            <input className="field" name="q" placeholder="Search products" />
          </label>
        </form>
        <CategoryPills categories={categories} />
        {about?.is_network && !config.features.marketplace && (
          <p role="alert" style={{ color: 'var(--error)' }}>Marketplace ordering is not enabled in this release. Configure this deployment with a single-store Storefront key.</p>
        )}
      </section>
      {networkStores.length > 0 && (
        <section className="container" style={{ padding: '16px 0 28px' }}>
          <div className="section-title">
            <h2>Stores</h2>
            <Link className="button secondary" href="/stores">
              View stores <ArrowRight size={16} />
            </Link>
          </div>
          <StoreDirectory stores={networkStores.slice(0, 8)} />
        </section>
      )}
      <section className="container" style={{ padding: '16px 0 48px' }}>
        <div className="section-title">
          <h2>Featured products</h2>
          <Link className="button secondary" href="/search">
            Browse all <ArrowRight size={16} />
          </Link>
        </div>
        <ProductGrid products={products} />
      </section>
    </>
  );
}
