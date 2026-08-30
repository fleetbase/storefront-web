import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function addFixtureProduct(page: Page) {
  await page.goto('/products/prod_fixture');
  await page.getByLabel('Size').selectOption('regular');
  await page.getByLabel(/More nuts/).check();
  await page.getByRole('button', { name: /Add/ }).click();
  await expect(page.getByRole('status')).toHaveText('Added to cart.', { timeout: 20_000 });
}

async function passwordLogin(page: Page) {
  await page.goto('/login');
  await page.getByLabel(/Email or phone/).fill('test@example.com');
  await page.getByLabel('Password').fill('valid-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/account');
}

test('browses a product, validates options, and mutates the cart', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Shop products' })).toBeVisible();
  await page.getByRole('link', { name: 'Trail Mix' }).click();
  await page.getByLabel('Size').selectOption('regular');
  await page.getByRole('button', { name: /Add/ }).click();
  await expect(page.getByRole('status')).toContainText('Choose an option for Extras');
  await page.getByLabel(/More nuts/).check();
  await page.getByRole('button', { name: /Add/ }).click();
  await expect(page.getByRole('status')).toHaveText('Added to cart.');
  await page.goto('/cart');
  await expect(page.getByText('Trail Mix')).toBeVisible();
  await page.getByLabel('Qty').fill('2');
  await page.getByLabel('Qty').blur();
  await expect(page.getByLabel('Qty')).toHaveValue('2');
  await page.getByRole('button', { name: 'Remove Trail Mix' }).click();
  await expect(page.getByText('Your cart is empty.')).toBeVisible();
});

test('searches, filters, sorts, and paginates the catalog', async ({ page }) => {
  await page.goto('/search?q=Trail');
  await expect(page.getByRole('heading', { name: 'Search' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Trail Mix' })).toBeVisible();
  await page.getByLabel('Category').selectOption('snacks');
  await page.getByLabel('Sort').selectOption('name');
  await page.getByRole('button', { name: 'Apply filters' }).click();
  await expect(page).toHaveURL(/q=Trail/);
  await expect(page).toHaveURL(/category=snacks/);
  await expect(page).toHaveURL(/sort=name/);
  await page.getByRole('link', { name: 'Next' }).click();
  await expect(page).toHaveURL(/page=2/);
});

test('registers a customer and establishes an account session', async ({ page }) => {
  await page.goto('/register');
  await page.getByLabel(/Email or phone/).fill('new@example.com');
  await page.getByRole('button', { name: 'Send verification code' }).click();
  await page.getByLabel('Verification code').fill('123456');
  await page.getByLabel('Name').fill('New Customer');
  await page.getByLabel('Password').fill('valid-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page).toHaveURL('/account');
  await expect(page.getByText('Test Customer')).toBeVisible();
});

test('requests and verifies an SMS login code', async ({ page }) => {
  await page.goto('/login/sms');
  await page.getByLabel('Phone number').fill('+15555550100');
  await page.getByRole('button', { name: 'Send code' }).click();
  await page.getByLabel('Verification code').fill('123456');
  await page.getByRole('button', { name: 'Verify code' }).click();
  await expect(page).toHaveURL('/account');
  await expect(page.getByText('Test Customer')).toBeVisible();
});

test('calculates delivery, completes cash checkout, and opens order history', async ({ page }) => {
  await passwordLogin(page);
  await addFixtureProduct(page);
  await page.goto('/checkout');
  await expect(page.getByLabel('Pickup location')).toHaveValue('place_store');
  await expect(page.getByLabel('Delivery address')).toHaveValue('place_home');
  await page.getByRole('button', { name: 'Calculate delivery' }).click();
  await expect(page.getByText('$5.00')).toBeVisible();
  await page.getByLabel('Order notes').fill('Leave at the door');
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible();
  await page.getByRole('link', { name: 'View order' }).click();
  await expect(page.getByRole('heading', { name: 'Order order_fixture' })).toBeVisible();
  await page.goto('/orders');
  await expect(page.getByText('order_fixture')).toBeVisible();
});

test('completes cash pickup without requesting a delivery quote', async ({ page }) => {
  await passwordLogin(page);
  await addFixtureProduct(page);
  await page.goto('/checkout');
  await page.getByLabel('Pickup order').check();
  await expect(page.getByRole('button', { name: 'Place order' })).toBeEnabled();
  await page.getByRole('button', { name: 'Place order' }).click();
  await expect(page.getByRole('heading', { name: 'Order placed' })).toBeVisible();
});

test('updates the authenticated customer profile', async ({ page }) => {
  await passwordLogin(page);
  await expect(page.getByText('Recent order history is available.')).toBeVisible();
  await page.getByRole('button', { name: 'Profile' }).click();
  await page.getByLabel('Name').fill('Updated Customer');
  await page.getByLabel('Email').fill('updated@example.com');
  await page.getByLabel('Phone').fill('+15555550100');
  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect(page.getByRole('status')).toHaveText('Profile updated.');
});

test('expires the local session and requires reauthentication', async ({ page, context }) => {
  await passwordLogin(page);
  await context.clearCookies();
  await page.goto('/account');
  await expect(page.getByRole('heading', { name: 'Sign in to view your account' })).toBeVisible();
  await page.getByRole('link', { name: 'Sign in' }).click();
  await expect(page).toHaveURL('/login?next=%2Faccount');
});

test('keeps incomplete marketplace routes disabled', async ({ page }) => {
  await page.goto('/stores');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('shows an upstream cart failure and recovers on retry', async ({ page }) => {
  await page.route('**/api/storefront/cart', (route) => route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ error: 'Storefront is temporarily unavailable.', cart: null }) }));
  await page.goto('/cart');
  await expect(page.getByText('Storefront is temporarily unavailable.')).toBeVisible();
  await page.unroute('**/api/storefront/cart');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
});

test('logs in and rejects an unsafe return path', async ({ page }) => {
  await page.goto('/login?next=https://example.com/phish');
  await page.getByLabel(/Email or phone/).fill('test@example.com');
  await page.getByLabel('Password').fill('valid-password');
  const [loginResponse] = await Promise.all([
    page.waitForResponse((response) => response.url().endsWith('/api/storefront/auth/login')),
    page.getByRole('button', { name: 'Sign in' }).click()
  ]);
  expect(loginResponse.status()).toBe(200);
  await expect(page).toHaveURL('/account');
  await expect(page.getByText('Test Customer')).toBeVisible();
});

test('critical pages have no automatically detectable accessibility violations', async ({ page }) => {
  for (const path of ['/', '/search', '/login', '/register', '/cart']) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).analyze();
    expect(results.violations, `${path}: ${results.violations.map((violation) => violation.id).join(', ')}`).toEqual([]);
  }
});
