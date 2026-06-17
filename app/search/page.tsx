import { ProductGrid } from '@/components/catalog/product-grid';
import { getCategories, getProducts, searchProducts } from '@/lib/fleetbase/storefront';

export default async function SearchPage({ searchParams }: { searchParams: Promise<{ q?: string; tag?: string; category?: string; sort?: string; page?: string }> }) {
  const params = await searchParams;
  const query = params.q ?? params.tag ?? '';
  const page = Math.max(1, Number(params.page ?? 1) || 1);
  const limit = 24;
  const options = {
    category: params.category,
    tag: params.tag,
    sort: params.sort,
    page,
    limit
  };
  const [categories, products] = await Promise.all([
    getCategories().catch(() => []),
    query ? searchProducts(query, options).catch(() => []) : getProducts(options).catch(() => [])
  ]);
  const nextParams = new URLSearchParams();
  Object.entries({ ...params, page: String(page + 1) }).forEach(([key, value]) => {
    if (value) {
      nextParams.set(key, value);
    }
  });
  const previousParams = new URLSearchParams();
  Object.entries({ ...params, page: String(Math.max(1, page - 1)) }).forEach(([key, value]) => {
    if (value) {
      previousParams.set(key, value);
    }
  });

  return (
    <section className="container" style={{ padding: '32px 0 56px' }}>
      <div className="section-title">
        <div>
          <h1>Search</h1>
          <p className="muted">{query ? `Results for "${query}"` : 'Enter a search term to find products.'}</p>
        </div>
        <form action="/search" style={{ minWidth: 280 }}>
          <input className="field" name="q" defaultValue={query} placeholder="Search products" />
        </form>
      </div>
      <form action="/search" className="grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', marginBottom: 18 }}>
        <input type="hidden" name="q" value={query} />
        <label className="stack" style={{ gap: 8 }}>
          <strong>Category</strong>
          <select className="field" name="category" defaultValue={params.category ?? ''}>
            <option value="">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.slug ?? category.id}>{category.name}</option>
            ))}
          </select>
        </label>
        <label className="stack" style={{ gap: 8 }}>
          <strong>Sort</strong>
          <select className="field" name="sort" defaultValue={params.sort ?? ''}>
            <option value="">Recommended</option>
            <option value="name">Name</option>
            <option value="price">Price</option>
            <option value="-created_at">Newest</option>
          </select>
        </label>
        <button className="button" style={{ alignSelf: 'end' }}>Apply filters</button>
      </form>
      <ProductGrid products={products} emptyMessage={query ? 'No products matched this search.' : 'Search for products by name, tag, or category.'} />
      <nav style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginTop: 24 }}>
        <a className="button secondary" aria-disabled={page === 1} href={page === 1 ? undefined : `/search?${previousParams}`}>Previous</a>
        <span className="muted" style={{ alignSelf: 'center' }}>Page {page}</span>
        <a className="button secondary" href={`/search?${nextParams}`}>Next</a>
      </nav>
    </section>
  );
}
