export function formatMoney(value?: number | null, currency = 'USD') {
  const amount = Number(value ?? 0) / 100;

  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency
  }).format(amount);
}

export function effectiveProductPrice(product: { price?: number; sale_price?: number | null; is_on_sale?: boolean }) {
  return product.is_on_sale === true && product.sale_price != null ? product.sale_price : product.price ?? 0;
}

export function productPrice(product: { price?: number; sale_price?: number | null; is_on_sale?: boolean; currency?: string }) {
  return formatMoney(effectiveProductPrice(product), product.currency ?? 'USD');
}

export function compact<T>(items: Array<T | null | undefined>): T[] {
  return items.filter(Boolean) as T[];
}
