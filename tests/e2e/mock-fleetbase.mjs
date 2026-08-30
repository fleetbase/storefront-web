import { createServer } from 'node:http';

const product = {
  id: 'prod_fixture', name: 'Trail Mix', description: 'A deterministic test product.',
  price: 1299, currency: 'USD', is_available: true,
  variants: [{ id: 'size', name: 'Size', required: true, options: [{ id: 'regular', name: 'Regular', price: 0 }] }],
  addon_categories: [{ id: 'extras', name: 'Extras', required: true, multi_select: true, addons: [{ id: 'nuts', name: 'More nuts', price: 100 }] }]
};
let cart = { id: 'cart_fixture', items: [], subtotal: 0, currency: 'USD' };

function json(response, status, body) {
  response.writeHead(status, { 'Content-Type': 'application/json' });
  response.end(JSON.stringify(body));
}

createServer((request, response) => {
  // Drain request bodies so keep-alive sockets can be reused deterministically
  // across the many API mutations exercised by the browser suite.
  request.resume();
  const url = new URL(request.url ?? '/', 'http://127.0.0.1:4010');
  const path = url.pathname.replace('/storefront/v1/', '');
  if (url.pathname === '/health') return json(response, 200, { ok: true });
  if (path === 'about') return json(response, 200, { id: 'store_fixture', name: 'Fixture Store', currency: 'USD', is_store: true, is_network: false, online: true });
  if (path === 'categories') return json(response, 200, [{ id: 'cat_fixture', name: 'Snacks', slug: 'snacks' }]);
  if (path === 'products' || path === 'search') return json(response, 200, [product]);
  if (path === 'products/prod_fixture') return json(response, 200, product);
  if (path === 'stores') return json(response, 200, []);
  if (path === 'gateways') return json(response, 200, [{ id: 'gateway_cash', code: 'cash', name: 'Cash on delivery' }]);
  if (path === 'store-locations') return json(response, 200, [{ id: 'sl_fixture', name: 'Main store', place: { id: 'place_store', name: 'Main store', address: '1 Store Street' } }]);
  if (path === 'customers/places') return json(response, 200, [{ id: 'place_home', name: 'Home', address: '10 Test Street' }]);
  if (path === 'customers/orders') return json(response, 200, [{ id: 'order_fixture', public_id: 'order_fixture', status: 'created', currency: 'USD', total: 1399, items: cart.items }]);
  if (path === 'customers/login' && request.method === 'POST') return json(response, 200, { id: 'customer_fixture', name: 'Test Customer', email: 'test@example.com', token: 'customer_token_fixture' });
  if (path === 'customers/login-with-sms' && request.method === 'POST') return json(response, 200, { status: 'OK' });
  if (path === 'customers/verify-code' && request.method === 'POST') return json(response, 200, { id: 'customer_fixture', name: 'Test Customer', token: 'customer_token_fixture' });
  if (path === 'customers/request-creation-code' && request.method === 'POST') return json(response, 200, { status: 'OK' });
  if (path === 'customers' && request.method === 'POST') return json(response, 200, { id: 'customer_fixture', name: 'Test Customer', token: 'customer_token_fixture' });
  if (path === 'customers/customer_fixture' && request.method === 'PUT') return json(response, 200, { id: 'customer_fixture', name: 'Updated Customer', email: 'updated@example.com', phone: '+15555550100' });
  if (path === 'carts' || path === 'carts/cart_fixture') return json(response, 200, cart);
  if (path === 'carts/cart_fixture/prod_fixture' && request.method === 'POST') {
    cart = { ...cart, items: [{ id: 'line_fixture', product_id: product.id, name: product.name, quantity: 1, subtotal: 1399 }], subtotal: 1399 };
    return json(response, 200, cart);
  }
  if (path === 'carts/cart_fixture/line_fixture' && request.method === 'PUT') return json(response, 200, cart);
  if (path === 'carts/cart_fixture/line_fixture' && request.method === 'DELETE') {
    cart = { ...cart, items: [], subtotal: 0 };
    return json(response, 200, cart);
  }
  if (path === 'carts/cart_fixture/empty' && request.method === 'PUT') {
    cart = { ...cart, items: [], subtotal: 0 };
    return json(response, 200, cart);
  }
  if (path.startsWith('service-quotes/from-cart')) return json(response, 200, { id: 'quote_fixture', amount: 500, currency: 'USD' });
  if (path.startsWith('checkouts/before')) return json(response, 200, { checkout: 'chkt_fixture', token: 'checkout_fixture' });
  if (path === 'checkouts/capture' && request.method === 'POST') return json(response, 200, { id: 'order_fixture', public_id: 'order_fixture', status: 'created' });
  return json(response, 404, { message: `Unhandled fixture route: ${request.method} ${path}` });
}).listen(4010, '127.0.0.1');
