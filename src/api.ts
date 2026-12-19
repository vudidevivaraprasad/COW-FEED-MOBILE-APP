import { config } from './config';
import type { CartItem, Customer, OrderPage, Product, ProductInput, SavedOrder } from './models';
import { normalizeCustomer, validateOrder } from './validation';

export class ApiError extends Error {
  constructor(message: string, public readonly status: number) { super(message); }
}

export function createApi(baseUrl: string, transport: typeof fetch = fetch) {
  async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 25000);
    try {
      const response = await transport(`${baseUrl.replace(/\/$/, '')}${path}`, {
        ...options,
        headers: { 'Content-Type': 'application/json', ...options.headers },
        signal: controller.signal,
      });
      const body = await response.json().catch(() => ({}));
      if (!response.ok) throw new ApiError(body.message || (response.status === 401 ? 'Your session has expired. Please sign in again.' : 'The request could not be completed.'), response.status);
      return body as T;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      throw new Error(options.method === 'POST' && path === '/orders'
        ? 'No order confirmation was received. Your order may have been saved. Contact the store before trying again to avoid a duplicate.'
        : 'Could not connect. Check your connection and try again.');
    } finally { clearTimeout(timeout); }
  }
  const authorization = (token: string) => ({ Authorization: `Bearer ${token}` });
  return {
    listProducts: () => request<{ products: Product[] }>('/products'),
    placeOrder(customer: Customer, items: CartItem[]) {
      const normalized = normalizeCustomer(customer);
      const error = validateOrder(normalized, items);
      if (error) return Promise.reject(new Error(error));
      return request<SavedOrder>('/orders', { method: 'POST', body: JSON.stringify({ customer: normalized, items: items.map(({ productId, quantity }) => ({ productId, quantity })) }) });
    },
    sendOrderEmail: (id: string) => request<{ message: string }>(`/orders/${encodeURIComponent(id)}/email-fallback`, { method: 'POST' }),
    listAdminProducts: (token: string) => request<{ products: Product[] }>('/admin/products', { headers: authorization(token) }),
    saveProduct: (product: ProductInput, token: string, id?: string) => request<{ product: Product }>(id ? `/admin/products/${encodeURIComponent(id)}` : '/admin/products', {
      method: id ? 'PATCH' : 'POST', headers: authorization(token), body: JSON.stringify(product),
    }),
    listOrders(status: 'pending' | 'delivered', token: string, cursor?: string) {
      const query = `status=${status}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`;
      return request<OrderPage>(`/admin/orders?${query}`, { headers: authorization(token) });
    },
    markDelivered: (id: string, token: string) => request<unknown>(`/admin/orders/${encodeURIComponent(id)}/delivered`, { method: 'PATCH', headers: authorization(token) }),
  };
}

export const api = createApi(config.apiUrl);

export async function notifySavedOrder(id: string, send = api.sendOrderEmail): Promise<string | null> {
  try { await send(id); return null; }
  catch { return 'Your order is saved, but the store email could not be confirmed. Please keep your reference. Do not place the order again.'; }
}