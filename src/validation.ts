import type { CartItem, Customer, ProductInput } from './models';

export function normalizeCustomer(customer: Customer): Customer {
  return {
    name: customer.name.trim(), mobile: customer.mobile.trim(),
    village: customer.village.trim(), mandal: customer.mandal.trim(),
  };
}

export function validateOrder(customer: Customer, items: CartItem[]): string | null {
  for (const field of ['name', 'village', 'mandal'] as const) {
    if (!customer[field].trim() || customer[field].trim().length > 100) {
      return `Please enter a ${field} between 1 and 100 characters.`;
    }
  }
  if (!/^[6-9][0-9]{9}$/.test(customer.mobile.trim())) return 'Enter a valid 10-digit Indian mobile number.';
  if (!items.length) return 'Please select at least one product.';
  if (new Set(items.map(item => item.productId)).size !== items.length) return 'Each product may only appear once.';
  if (items.some(item => !item.productId || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 999)) {
    return 'Quantities must be whole numbers between 1 and 999.';
  }
  return null;
}

export function validateProduct(product: ProductInput): string | null {
  if (!product.name.trim() || product.name.trim().length > 100) return 'Enter a product name (up to 100 characters).';
  if (product.description.trim().length > 500) return 'Description must be at most 500 characters.';
  if (!product.packageLabel.trim() || product.packageLabel.trim().length > 30) return 'Enter a package label (up to 30 characters).';
  if (!product.sizeUnit.trim() || product.sizeUnit.trim().length > 20) return 'Enter a size unit (up to 20 characters).';
  if (!Number.isFinite(product.size) || product.size <= 0 || product.size > 1_000_000) return 'Enter a valid positive package size.';
  if (!Number.isFinite(product.price) || product.price < 0.01 || product.price > 10_000_000 ||
      Math.abs(product.price - Math.round(product.price * 100) / 100) > 1e-8) return 'Enter an INR price with at most two decimal places.';
  if (!Number.isSafeInteger(product.stock) || product.stock < 0 || product.stock > 1_000_000_000) return 'Stock must be a whole number from 0 to 1,000,000,000.';
  if (!Array.isArray(product.images) || product.images.length > 2) return 'A product can have up to two images.';
  return null;
}

export const money = (paise: number) => `\u20b9${(paise / 100).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const messageOf = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Please try again.';