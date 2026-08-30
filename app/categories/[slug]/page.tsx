import { notFound } from 'next/navigation';
import { ProductGrid } from '@/components/catalog/product-grid';
import { getCategories, getProducts } from '@/lib/fleetbase/storefront';

export default async function CategoryPage({ params, searchParams }: { params: Promise<{ slug: string }>; searchParams: Promise<{ page?: string; sort?: string }> }) {
  const [{ slug }, query] = await Promise.all([params, searchParams]);
  const categories = await getCategories().catch(() => []);
  const category = categories.find((candidate) => candidate.slug === slug || candidate.id === slug);

  if (!category) {
    notFound();
  }

  const page = Math.max(1, Number(query.page ?? 1) || 1);
  const products = await getProducts({ category: category.slug ?? category.id, page, limit: 24, sort: query.sort }).catch(() => category.products ?? []);

  return (
    <section className="container" style={{ padding: '32px 0 56px' }}>
      <div className="section-title">
        <div>
          <h1>{category.name}</h1>
          {category.description && <p className="muted">{category.description}</p>}
        </div>
      </div>
      <ProductGrid products={products} emptyMessage="No products are available in this category yet." />
    </section>
  );
}
