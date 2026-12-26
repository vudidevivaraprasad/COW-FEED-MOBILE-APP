export interface Customer {
  name: string;
  mobile: string;
  village: string;
  mandal: string;
}

export type ProductStatus = 'active' | 'inactive';
export interface ProductImage { id: string; url: string }
export interface ProductImageInput { id?: string; data?: string; contentType?: string }

export interface Product {
  id: string;
  name: string;
  description: string;
  packageLabel: string;
  size: number;
  sizeUnit: string;
  pricePaise: number;
  stock: number;
  images: ProductImage[];
  status: ProductStatus;
}

export interface ProductInput {
  name: string;
  description: string;
  packageLabel: string;
  size: number;
  sizeUnit: string;
  price: number;
  stock: number;
  images: ProductImageInput[];
  status: ProductStatus;
}

export interface CartItem { productId: string; quantity: number }
export interface OrderItem extends CartItem {
  name: string;
  size?: number;
  sizeUnit?: string;
  packageLabel?: string;
  unitPricePaise?: number;
  lineTotalPaise?: number;
}

export interface SavedOrder { id: string; items: OrderItem[]; totalPaise: number }
export interface Order extends Omit<SavedOrder, 'totalPaise'> {
  customer: Customer;
  totalPaise?: number;
  status: 'pending' | 'delivered';
  createdAt: string;
  deliveredAt?: string;
}
export interface OrderPage { orders: Order[]; nextCursor: string | null }