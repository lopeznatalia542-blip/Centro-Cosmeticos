export type AppRoute = 'inicio' | 'catalogo' | 'producto' | 'carrito' | 'panel-admin';

export type OrderStatus = 'pendiente' | 'confirmado' | 'preparado' | 'enviado' | 'entregado';

export interface ProductVariant {
  id: string;
  label: string;
  subtitle: string;
  price: number;
  retailPrice: number;
  stock: number;
}

export interface Product {
  id: string;
  sku: string;
  name: string;
  brand: string;
  category: string;
  subcategory: string;
  price: number;
  retailPrice?: number;
  stock: number;
  packInfo: string;
  image: string;
  gallery?: string[];
  isFlashDeal?: boolean;
  flashBadge?: string;
  flashSoldPercent?: number;
  isFeatured?: boolean;
  isNew?: boolean;
  isWholesaleTag?: boolean;
  isSalonPack?: boolean;
  enabled: boolean;
  visible: boolean;
  description: string;
  benefits: { title: string; detail: string }[];
  usageSteps: string[];
  activeIngredients: string[];
  variants?: ProductVariant[];
  complementaryIds?: string[];
}

export interface Category {
  id: string;
  name: string;
  shortName: string;
  iconName: string;
  image: string;
}

export interface CartItem {
  productId: string;
  variantId?: string;
  variantLabel?: string;
  name: string;
  brand: string;
  category: string;
  sku: string;
  price: number;
  stock: number;
  qty: number;
  image: string;
}

export interface CustomerDetails {
  name: string;
  phone: string;
  city: string;
  dept: string;
  address: string;
  email: string;
  notes: string;
}

export interface Order {
  id: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  itemCount: number;
  total: number;
  paymentMethod: string;
  status: OrderStatus;
  createdAtLabel: string;
  items: {
    name: string;
    qty: number;
    price: number;
  }[];
}
