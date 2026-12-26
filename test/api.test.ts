import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ApiError, createApi, notifySavedOrder } from '../src/api';
import { validateOrder, validateProduct } from '../src/validation';

const customer = { name: ' Sita ', mobile: '9876543210', village: 'Palem', mandal: 'Nellore' };
function mockApi(response: unknown = {}, status = 200) {
  const calls: { url: string; options: RequestInit }[] = [];
  const transport: typeof fetch = async (input, options) => {
    calls.push({ url: String(input), options: options || {} });
    return new Response(JSON.stringify(response), { status });
  };
  return { api: createApi('https://example.com/', transport), calls };
}

test('order uses normalized details, only IDs and quantities, and the server total', async () => {
  const { api, calls } = mockApi({ id: 'order-1', items: [], totalPaise: 12345 });
  const saved = await api.placeOrder(customer, [{ productId: 'p1', quantity: 2, pricePaise: 1 } as never]);
  assert.equal(saved.totalPaise, 12345);
  assert.equal(calls[0].url, 'https://example.com/orders');
  assert.deepEqual(JSON.parse(calls[0].options.body as string), {
    customer: { ...customer, name: 'Sita' }, items: [{ productId: 'p1', quantity: 2 }],
  });
});

test('notification calls the existing backend endpoint without EmailJS credentials', async () => {
  const { api, calls } = mockApi({ message: 'sent' });
  await api.sendOrderEmail('order/1');
  assert.equal(calls[0].url, 'https://example.com/orders/order%2F1/email-fallback');
  assert.equal(calls[0].options.method, 'POST');
  assert.equal(calls[0].options.body, undefined);
});

test('email failure leaves the order saved and warns against resubmission', async () => {
  const warning = await notifySavedOrder('saved', async () => { throw new Error('provider failed'); });
  assert.match(warning!, /order is saved/);
  assert.match(warning!, /Do not place the order again/);
  assert.equal(await notifySavedOrder('saved', async () => ({ message: 'sent' })), null);
});

test('admin requests use bearer access tokens and encode cursors', async () => {
  const { api, calls } = mockApi({ orders: [], nextCursor: null });
  await api.listOrders('delivered', 'access-token', 'a+/=');
  assert.equal(calls[0].url, 'https://example.com/admin/orders?status=delivered&cursor=a%2B%2F%3D');
  assert.equal((calls[0].options.headers as Record<string, string>).Authorization, 'Bearer access-token');
});

test('surfaces backend errors including expired sessions', async () => {
  const { api } = mockApi({ message: 'Expired token' }, 401);
  await assert.rejects(api.listAdminProducts('old'), (error: unknown) => error instanceof ApiError && error.status === 401 && error.message === 'Expired token');
});

test('uncertain order submission is never retried automatically', async () => {
  let attempts = 0;
  const api = createApi('https://example.com', async () => { attempts++; throw new TypeError('Network failed'); });
  await assert.rejects(api.placeOrder(customer, [{ productId: 'p1', quantity: 1 }]), /may have been saved/);
  assert.equal(attempts, 1);
});

test('order validation matches mobile and quantity boundaries', () => {
  assert.equal(validateOrder(customer, [{ productId: 'p1', quantity: 999 }]), null);
  for (const quantity of [0, -1, 1.5, 1000, NaN]) assert.ok(validateOrder(customer, [{ productId: 'p1', quantity }]));
  assert.ok(validateOrder({ ...customer, mobile: '1234567890' }, [{ productId: 'p1', quantity: 1 }]));
  assert.ok(validateOrder(customer, []));
  assert.ok(validateOrder(customer, [{ productId: 'p1', quantity: 1 }, { productId: 'p1', quantity: 1 }]));
});

test('product validation uses INR input rather than paise', () => {
  const product = { name: 'Feed', description: '', packageLabel: 'bag', size: 25, sizeUnit: 'kg', price: 799.5, stock: 10, images: [], status: 'active' as const };
  assert.equal(validateProduct(product), null);
  for (const price of [0, -1, 0.001, 1.234, Infinity, NaN]) assert.ok(validateProduct({ ...product, price }));
  for (const stock of [-1, 1.5, 1_000_000_001]) assert.ok(validateProduct({ ...product, stock }));
  assert.ok(validateProduct({ ...product, images: [{}, {}, {}] }));
});