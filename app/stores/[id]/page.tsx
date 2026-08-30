import { notFound } from 'next/navigation';
import { ProductGrid } from '@/components/catalog/product-grid';
import { StoreHero } from '@/components/store-hero';
import { getNetworkStores, getProducts } from '@/lib/fleetbase/storefront';
import config from '@/storefront.config';

export default async function StoreProfilePage({ params }: { params: Promise<{ id: string }> }) {
  if (!config.features.marketplace) notFound();
  const { id } = await params;
  const stores = await getNetworkStores().catch(() => []);
  const store = stores.find((candidate) => candidate.slug === id || candidate.id === id);

  if (!store) {
    notFound();
  }

  const products = await getProducts({ store: store.slug ?? store.id, limit: 24 }).catch(() => []);

  return (
    <>
      <StoreHero about={store} />
      <section className="container" style={{ padding: '28px 0 56px' }}>
        <div className="section-title">
          <div>
            <h1>Products from {store.name}</h1>
            <p className="muted">{store.email ?? store.phone ?? store.website ?? 'Browse this store catalog.'}</p>
          </div>
        </div>
        <ProductGrid products={products} emptyMessage="This store does not have public products yet." />
      </section>
    </>
  );
}
