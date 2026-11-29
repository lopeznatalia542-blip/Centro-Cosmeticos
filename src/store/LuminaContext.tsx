import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  AppRoute,
  CartItem,
  Category,
  CustomerDetails,
  Order,
  OrderStatus,
  Product,
} from '../types';
import { INITIAL_CATEGORIES, INITIAL_PRODUCTS } from '../data/seedData';

export interface ToastState {
  id: number;
  message: string;
  tone?: 'success' | 'info' | 'warning';
}

export interface AdminStatus {
  requiresSetup: boolean;
  envConfigured: boolean;
}

export interface WholesaleBannerConfig {
  enabled: boolean;
  title: string;
  subtitle: string;
}

export interface HeroSlide {
  id: string;
  kicker: string;
  title: string;
  subtitle: string;
  coupon: string;
  cta: string;
  whatsapp?: string;
}

export interface WhatsappConfig {
  phoneNumber: string;
  orderMessageTemplate: string;
}

export interface OrderMessageVars {
  orderId: string;
  customerName: string;
  phone: string;
  city: string;
  address: string;
  notes?: string;
  itemsSummary: string;
  subtotal: string;
  discount: string;
  total: string;
  paymentMethod?: string;
}

export const DEFAULT_WHATSAPP_CONFIG: WhatsappConfig = {
  phoneNumber: '3102956275',
  orderMessageTemplate:
    '¡Hola Centro Cosmeticos! Acabo de realizar el pedido #{pedido}.\n\n' +
    '*Cliente:* {cliente}\n' +
    '*Teléfono:* {telefono}\n' +
    '*Destino:* {ciudad}\n' +
    '*Dirección:* {direccion}\n' +
    '*Notas:* {notas}\n\n' +
    '*PRODUCTOS SOLICITADOS:*\n{productos}\n\n' +
    '*Subtotal:* {subtotal}\n' +
    '*Descuento:* {descuento}\n' +
    '*Medio de pago:* {pago}\n' +
    '*TOTAL A CANCELAR:* {total}',
};

export function formatWhatsappDigits(phone: string): string {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '573102956275';
  if (trimmed.startsWith('+') || digits.length > 10) {
    return digits;
  }
  return digits.startsWith('57') ? digits : `57${digits}`;
}

export function buildWhatsappUrl(phone: string, text: string): string {
  return `https://wa.me/${formatWhatsappDigits(phone)}?text=${encodeURIComponent(text)}`;
}

export function buildOrderWhatsappMessage(
  template: string,
  vars: OrderMessageVars,
): string {
  const source = template.trim() || DEFAULT_WHATSAPP_CONFIG.orderMessageTemplate;
  const replacements: Record<string, string> = {
    '{pedido}': vars.orderId,
    '{cliente}': vars.customerName,
    '{telefono}': vars.phone,
    '{ciudad}': vars.city,
    '{direccion}': vars.address,
    '{notas}': vars.notes?.trim() || 'Ninguna',
    '{productos}': vars.itemsSummary,
    '{subtotal}': vars.subtotal,
    '{descuento}': vars.discount,
    '{total}': vars.total,
    '{pago}': vars.paymentMethod || 'Asesor Comercial WhatsApp',
  };

  let result = source;
  for (const [token, value] of Object.entries(replacements)) {
    result = result.split(token).join(value);
  }
  return result;
}

const DEFAULT_WHOLESALE_BANNER: WholesaleBannerConfig = {
  enabled: false,
  title: 'Escala Mayorista Activa',
  subtitle: '15% de descuento automático en pedidos desde $120.000 COP + envío gratis nacional',
};

export const DEFAULT_HERO_SLIDES: HeroSlide[] = [
  {
    id: 'slide-1',
    kicker: 'Envíos Nacionales · Domicilios en Ibagué',
    title: 'Envíos Nacionales y Domicilios en Ibagué',
    subtitle:
      'Haz tu pedido en Centro Cosmeticos con despacho a toda Colombia, domicilios rápidos en Ibagué y atención directa por WhatsApp al 310 295 6275.',
    coupon: 'LUMINA15PRO',
    cta: 'Ver Catálogo',
    whatsapp: '',
  },
  {
    id: 'slide-2',
    kicker: 'Reposición Inteligente · Cuidado Capilar',
    title: 'Tratamientos Plex & Coloración',
    subtitle:
      'Descuento automático del 15% en pedidos superiores a $120.000 COP en líneas capilares profesionales.',
    coupon: 'LUMINA15PRO',
    cta: 'Explorar Línea Capilar',
    whatsapp: '',
  },
  {
    id: 'slide-3',
    kicker: 'Aparatología Certificada · Garantía 12 Meses',
    title: 'Equipamiento Técnico de Cabina',
    subtitle:
      'Lámparas Dual UV/LED 48W y herramientas térmicas listas para despacho inmediato en 24h.',
    coupon: 'VIPB2B',
    cta: 'Ver Equipos Pro',
    whatsapp: '',
  },
];

interface CatalogFilterIntent {
  category?: string;
  search?: string;
  onlyOffers?: boolean;
  onlyCombos?: boolean;
}

interface LuminaContextValue {
  route: AppRoute;
  navigate: (to: AppRoute, options?: { productId?: string; filter?: CatalogFilterIntent }) => void;
  selectedProductId: string;
  catalogFilterIntent: CatalogFilterIntent | null;
  clearCatalogFilterIntent: () => void;

  products: Product[];
  categories: Category[];
  orders: Order[];
  ordersLoading: boolean;
  cart: CartItem[];
  favorites: string[];
  stockAlerts: string[];
  storeOpen: boolean;
  wholesaleBanner: WholesaleBannerConfig;
  heroSlides: HeroSlide[];
  whatsappConfig: WhatsappConfig;
  appliedCoupon: string | null;
  customer: CustomerDetails;

  toast: ToastState | null;
  showToast: (message: string, tone?: 'success' | 'info' | 'warning') => void;

  // Admin Auth State (strictly in-memory)
  adminToken: string | null;
  adminUsername: string | null;
  adminStatus: AdminStatus | null;
  refreshAdminStatus: () => Promise<AdminStatus | null>;
  setupAdmin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  loginAdmin: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logoutAdmin: () => void;
  fetchAdminOrders: (tokenOverride?: string) => Promise<void>;

  addToCart: (item: Omit<CartItem, 'qty'>, qty?: number) => void;
  updateCartQty: (productId: string, variantId: string | undefined, delta: number) => void;
  removeFromCart: (productId: string, variantId?: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  requestStockAlert: (productId: string) => void;
  applyCoupon: (code: string) => boolean;
  updateCustomer: (patch: Partial<CustomerDetails>) => void;
  placeOrder: (paymentMethod: string) => Promise<Order | null>;

  // Admin actions
  setStoreOpen: (open: boolean) => void;
  updateWholesaleBanner: (patch: Partial<WholesaleBannerConfig>) => void;
  updateHeroSlide: (id: string, patch: Partial<HeroSlide>) => void;
  addHeroSlide: () => void;
  deleteHeroSlide: (id: string) => void;
  updateWhatsappConfig: (patch: Partial<WhatsappConfig>) => void;
  resetWhatsappConfig: () => void;
  updateProductStock: (productId: string, delta: number) => void;
  updateProductPrice: (productId: string, newPrice: number) => void;
  toggleProductEnabled: (productId: string) => void;
  toggleProductVisible: (productId: string) => void;
  createProduct: (input: {
    name: string;
    sku: string;
    brand: string;
    category: string;
    price: number;
    retailPrice?: number;
    stock: number;
    enabled: boolean;
    image: string;
  }) => void;
  updateProductCategory: (productId: string, categoryName: string) => void;
  createCategory: (input: string | { name: string; shortName?: string; image?: string }) => void;
  updateCategory: (
    id: string,
    patch: string | { name: string; shortName?: string; image?: string },
  ) => void;
  moveCategory: (id: string, direction: -1 | 1) => void;
  deleteCategory: (id: string) => void;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
}

const DEFAULT_CUSTOMER: CustomerDetails = {
  name: 'Estudio Sofía Martínez',
  phone: '+57 312 849 2011',
  city: 'Medellín',
  dept: 'Antioquia',
  address: 'Cra 43A # 18 Sur - 45, Local 202',
  email: 'contacto@sofiamartinezbeauty.com',
  notes: 'Timbrar en portería de la torre médica. Preguntar por Sofía.',
};

const INITIAL_CART: CartItem[] = [
  {
    productId: 'plex-pro',
    variantId: '500ml',
    variantLabel: '500ml',
    name: 'Tratamiento Plex Pro 500ml',
    brand: 'Lumina Pro Labs',
    category: 'Cuidado Capilar',
    sku: 'LUM-CAP-0482',
    price: 38500,
    stock: 18,
    qty: 2,
    image: INITIAL_PRODUCTS[0].image,
  },
  {
    productId: 'uv-lamp-48w',
    name: 'Lámpara UV/LED Dual Pro 48W',
    brand: 'Lumina Tech',
    category: 'Accesorios & Tech',
    sku: 'LUM-UV-480',
    price: 64500,
    stock: 4,
    qty: 1,
    image: INITIAL_PRODUCTS[8].image,
  },
  {
    productId: 'lash-serum',
    name: 'Sérum Crecimiento Pestañas',
    brand: 'Lash Architect',
    category: 'Pestañas y Cejas',
    sku: 'LSH-ARC-114',
    price: 18700,
    stock: 12,
    qty: 1,
    image: INITIAL_PRODUCTS[10].image,
  },
];

const LuminaContext = createContext<LuminaContextValue | null>(null);

const STORAGE_KEY = 'lumina_pro_beauty_state_v2';

function isAdminEntryUrl(): boolean {
  if (typeof window === 'undefined') return false;
  const hash = window.location.hash.toLowerCase();
  const params = new URLSearchParams(window.location.search);
  return hash === '#admin' || hash === '#/admin' || params.get('admin') === '1';
}

export function formatCOP(value: number): string {
  return `$${Math.round(value).toLocaleString('es-CO')} COP`;
}

export function formatCompactCOP(value: number): string {
  return `$${Math.round(value).toLocaleString('es-CO')}`;
}

export function LuminaProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<AppRoute>(() =>
    isAdminEntryUrl() ? 'panel-admin' : 'inicio',
  );
  const [selectedProductId, setSelectedProductId] = useState<string>('plex-pro');
  const [catalogFilterIntent, setCatalogFilterIntent] = useState<CatalogFilterIntent | null>(null);

  const [products, setProducts] = useState<Product[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.products) && parsed.products.length > 0) return parsed.products;
      }
    } catch {
      // ignore storage errors
    }
    return INITIAL_PRODUCTS;
  });

  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.categories) && parsed.categories.length > 0) return parsed.categories;
      }
    } catch {
      // ignore
    }
    return INITIAL_CATEGORIES;
  });

  // Orders are private and fetched strictly from authenticated admin API
  const [orders, setOrders] = useState<Order[]>([]);
  const [ordersLoading, setOrdersLoading] = useState<boolean>(false);

  // Admin auth tokens kept strictly in React memory (never persisted to localStorage/sessionStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);
  const [adminStatus, setAdminStatus] = useState<AdminStatus | null>(null);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.cart)) return parsed.cart;
      }
    } catch {
      // ignore
    }
    return INITIAL_CART;
  });

  const [favorites, setFavorites] = useState<string[]>(['plex-pro']);
  const [stockAlerts, setStockAlerts] = useState<string[]>([]);
  const [storeOpen, setStoreOpenState] = useState<boolean>(true);
  const [wholesaleBanner, setWholesaleBanner] = useState<WholesaleBannerConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.wholesaleBanner && typeof parsed.wholesaleBanner.enabled === 'boolean') {
          return {
            enabled: parsed.wholesaleBanner.enabled,
            title:
              typeof parsed.wholesaleBanner.title === 'string' && parsed.wholesaleBanner.title.trim()
                ? parsed.wholesaleBanner.title
                : DEFAULT_WHOLESALE_BANNER.title,
            subtitle:
              typeof parsed.wholesaleBanner.subtitle === 'string' && parsed.wholesaleBanner.subtitle.trim()
                ? parsed.wholesaleBanner.subtitle
                : DEFAULT_WHOLESALE_BANNER.subtitle,
          };
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_WHOLESALE_BANNER;
  });
  const [heroSlides, setHeroSlides] = useState<HeroSlide[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed.heroSlides) && parsed.heroSlides.length > 0) {
          return parsed.heroSlides;
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_HERO_SLIDES;
  });
  const [whatsappConfig, setWhatsappConfig] = useState<WhatsappConfig>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.whatsappConfig && typeof parsed.whatsappConfig === 'object') {
          return {
            phoneNumber:
              typeof parsed.whatsappConfig.phoneNumber === 'string' &&
              parsed.whatsappConfig.phoneNumber.trim()
                ? parsed.whatsappConfig.phoneNumber.trim()
                : DEFAULT_WHATSAPP_CONFIG.phoneNumber,
            orderMessageTemplate:
              typeof parsed.whatsappConfig.orderMessageTemplate === 'string' &&
              parsed.whatsappConfig.orderMessageTemplate.trim()
                ? parsed.whatsappConfig.orderMessageTemplate
                : DEFAULT_WHATSAPP_CONFIG.orderMessageTemplate,
          };
        }
      }
    } catch {
      // ignore
    }
    return DEFAULT_WHATSAPP_CONFIG;
  });
  const [appliedCoupon, setAppliedCoupon] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerDetails>(DEFAULT_CUSTOMER);
  const [toast, setToast] = useState<ToastState | null>(null);

  // Persist only public storefront catalog, banner config, hero slides, WhatsApp config & shopper cart in localStorage (never orders or auth)
  useEffect(() => {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          products,
          categories,
          cart,
          wholesaleBanner,
          heroSlides,
          whatsappConfig,
        }),
      );
    } catch {
      // ignore quota errors
    }
  }, [products, categories, cart, wholesaleBanner, heroSlides, whatsappConfig]);

  // Listen to #admin hash navigation
  useEffect(() => {
    const onHashChange = () => {
      if (isAdminEntryUrl()) {
        setRoute('panel-admin');
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const showToast = useCallback(
    (message: string, tone: 'success' | 'info' | 'warning' = 'success') => {
      const id = Date.now();
      setToast({ id, message, tone });
      window.setTimeout(() => {
        setToast((prev) => (prev?.id === id ? null : prev));
      }, 2600);
    },
    [],
  );

  const navigate = useCallback(
    (to: AppRoute, options?: { productId?: string; filter?: CatalogFilterIntent }) => {
      if (options?.productId) {
        setSelectedProductId(options.productId);
      }
      if (options?.filter) {
        setCatalogFilterIntent(options.filter);
      }
      if (to !== 'panel-admin' && window.location.hash.toLowerCase().includes('admin')) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      setRoute(to);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [],
  );

  const clearCatalogFilterIntent = () => setCatalogFilterIntent(null);

  const refreshAdminStatus = useCallback(async (): Promise<AdminStatus | null> => {
    try {
      const res = await fetch('/api/admin/status');
      if (!res.ok) return null;
      const data = (await res.json()) as AdminStatus;
      setAdminStatus(data);
      return data;
    } catch {
      return null;
    }
  }, []);

  const fetchAdminOrders = useCallback(
    async (tokenOverride?: string) => {
      const token = tokenOverride ?? adminToken;
      if (!token) {
        setOrders([]);
        return;
      }
      setOrdersLoading(true);
      try {
        const res = await fetch('/api/orders', {
          headers: {
            Authorization: `Bearer ${token}`,
          },
        });
        if (res.status === 401) {
          setAdminToken(null);
          setAdminUsername(null);
          setOrders([]);
          showToast('Tu sesión administrativa expiró. Vuelve a iniciar sesión.', 'warning');
          return;
        }
        if (res.ok) {
          const data = (await res.json()) as { orders?: Order[] };
          if (Array.isArray(data.orders)) {
            setOrders(data.orders);
          }
        }
      } catch {
        showToast('No fue posible cargar los pedidos del servidor.', 'warning');
      } finally {
        setOrdersLoading(false);
      }
    },
    [adminToken, showToast],
  );

  const setupAdmin = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json()) as { token?: string; username?: string; error?: string };
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'No se pudo configurar el acceso.' };
        }
        setAdminToken(data.token);
        setAdminUsername(data.username || username.trim());
        setAdminStatus({ requiresSetup: false, envConfigured: false });
        showToast('Cuenta de administrador configurada y activa');
        await fetchAdminOrders(data.token);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Error de conexión con el servidor.' };
      }
    },
    [fetchAdminOrders, showToast],
  );

  const loginAdmin = useCallback(
    async (username: string, password: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch('/api/admin/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ username, password }),
        });
        const data = (await res.json()) as {
          token?: string;
          username?: string;
          error?: string;
          requiresSetup?: boolean;
        };
        if (data.requiresSetup) {
          await refreshAdminStatus();
        }
        if (!res.ok || !data.token) {
          return { ok: false, error: data.error || 'Credenciales inválidas.' };
        }
        setAdminToken(data.token);
        setAdminUsername(data.username || username.trim());
        showToast(`Bienvenido, ${data.username || username.trim()}`);
        await fetchAdminOrders(data.token);
        return { ok: true };
      } catch {
        return { ok: false, error: 'Error de conexión con el servidor.' };
      }
    },
    [fetchAdminOrders, refreshAdminStatus, showToast],
  );

  const logoutAdmin = useCallback(() => {
    setAdminToken(null);
    setAdminUsername(null);
    setOrders([]);
    showToast('Sesión administrativa cerrada', 'info');
    navigate('inicio');
  }, [navigate, showToast]);

  const addToCart = (item: Omit<CartItem, 'qty'>, qty = 1) => {
    if (item.stock <= 0) {
      showToast('Producto sin stock disponible actualmente', 'warning');
      return;
    }

    setCart((prev) => {
      const existing = prev.find(
        (c) => c.productId === item.productId && c.variantId === item.variantId,
      );
      if (existing) {
        const nextQty = Math.min(item.stock, existing.qty + qty);
        if (nextQty === existing.qty) {
          showToast(`Máximo disponible alcanzado (${item.stock} u.)`, 'warning');
          return prev;
        }
        showToast(`${item.name} actualizado (${nextQty} u.)`);
        return prev.map((c) =>
          c.productId === item.productId && c.variantId === item.variantId
            ? { ...c, qty: nextQty }
            : c,
        );
      }
      const initialQty = Math.min(item.stock, Math.max(1, qty));
      showToast(`${item.name} agregado al pedido`);
      return [...prev, { ...item, qty: initialQty }];
    });
  };

  const updateCartQty = (productId: string, variantId: string | undefined, delta: number) => {
    setCart((prev) =>
      prev.map((item) => {
        if (item.productId !== productId || item.variantId !== variantId) return item;
        const nextQty = item.qty + delta;
        if (nextQty < 1) return item;
        if (nextQty > item.stock) {
          showToast(`Stock máximo en bodega: ${item.stock} unidades`, 'warning');
          return item;
        }
        return { ...item, qty: nextQty };
      }),
    );
  };

  const removeFromCart = (productId: string, variantId?: string) => {
    setCart((prev) => prev.filter((item) => !(item.productId === productId && item.variantId === variantId)));
    showToast('Producto eliminado del pedido', 'info');
  };

  const clearCart = () => setCart([]);

  const toggleFavorite = (productId: string) => {
    setFavorites((prev) => {
      const exists = prev.includes(productId);
      showToast(exists ? 'Eliminado de favoritos B2B' : 'Guardado en tus favoritos B2B', exists ? 'info' : 'success');
      return exists ? prev.filter((id) => id !== productId) : [...prev, productId];
    });
  };

  const requestStockAlert = (productId: string) => {
    setStockAlerts((prev) => {
      if (prev.includes(productId)) {
        showToast('Ya tienes una alerta activa para este SKU', 'info');
        return prev;
      }
      showToast('Te avisaremos por WhatsApp y correo cuando ingrese stock');
      return [...prev, productId];
    });
  };

  const applyCoupon = (code: string) => {
    const clean = code.trim().toUpperCase();
    if (clean === 'LUMINA15PRO' || clean === 'VIPB2B') {
      setAppliedCoupon(clean);
      showToast(`Cupón ${clean} aplicado al pedido`);
      return true;
    }
    showToast('Código promocional inválido (prueba LUMINA15PRO)', 'warning');
    return false;
  };

  const updateCustomer = (patch: Partial<CustomerDetails>) => {
    setCustomer((prev) => ({ ...prev, ...patch }));
  };

  const placeOrder = async (paymentMethod: string): Promise<Order | null> => {
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customer.name || 'Cliente Profesional B2B',
          phone: customer.phone,
          city: `${customer.city}, ${customer.dept}`,
          address: customer.address,
          paymentMethod,
          couponCode: appliedCoupon,
          items: cart.map((c) => ({ name: c.name, qty: c.qty, price: c.price })),
        }),
      });

      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        showToast(data.error || 'No fue posible registrar el pedido.', 'warning');
        return null;
      }

      const createdOrder = data.order;

      // Deduct stock across all matching cart lines and variants cleanly
      const cartSnapshot = [...cart];
      setProducts((prev) =>
        prev.map((p) => {
          const matchingLines = cartSnapshot.filter((c) => c.productId === p.id);
          if (matchingLines.length === 0) return p;

          const totalDeduct = matchingLines.reduce((sum, line) => sum + line.qty, 0);
          const updatedVariants = p.variants?.map((variant) => {
            const varDeduct = matchingLines
              .filter((line) => line.variantId === variant.id)
              .reduce((sum, line) => sum + line.qty, 0);
            return varDeduct > 0
              ? { ...variant, stock: Math.max(0, variant.stock - varDeduct) }
              : variant;
          });

          return {
            ...p,
            stock: Math.max(0, p.stock - totalDeduct),
            ...(updatedVariants ? { variants: updatedVariants } : {}),
          };
        }),
      );

      setCart([]);
      setAppliedCoupon(null);
      showToast(`¡Pedido #${createdOrder.id} registrado con éxito!`);
      return createdOrder;
    } catch {
      showToast('Error de red al confirmar tu pedido.', 'warning');
      return null;
    }
  };

  const setStoreOpen = (open: boolean) => {
    setStoreOpenState(open);
    showToast(open ? 'Tienda abierta y recibiendo pedidos' : 'Tienda pausada en modo catálogo', open ? 'success' : 'warning');
  };

  const updateWholesaleBanner = (patch: Partial<WholesaleBannerConfig>) => {
    setWholesaleBanner((prev) => {
      const next = { ...prev, ...patch };
      if (typeof patch.enabled === 'boolean' && Object.keys(patch).length === 1) {
        showToast(
          next.enabled
            ? 'Aviso de catálogo activado para clientes'
            : 'Aviso de catálogo desactivado',
          next.enabled ? 'success' : 'info',
        );
      } else {
        showToast('Aviso del catálogo actualizado');
      }
      return next;
    });
  };

  const updateHeroSlide = (id: string, patch: Partial<HeroSlide>) => {
    setHeroSlides((prev) =>
      prev.map((slide) => (slide.id === id ? { ...slide, ...patch } : slide)),
    );
    showToast('Banner del carrusel actualizado');
  };

  const addHeroSlide = () => {
    const nextIndex = heroSlides.length + 1;
    const created: HeroSlide = {
      id: `slide-${Date.now()}`,
      kicker: 'Promoción Especial · Centro Cosmeticos',
      title: `Nueva Campaña ${nextIndex}`,
      subtitle: 'Descubre nuestras líneas profesionales con envíos nacionales y domicilios en Ibagué.',
      coupon: '',
      cta: 'Ver Catálogo',
      whatsapp: '',
    };
    setHeroSlides((prev) => [...prev, created]);
    showToast('Nueva diapositiva agregada al carrusel');
  };

  const deleteHeroSlide = (id: string) => {
    if (heroSlides.length <= 1) {
      showToast('El carrusel debe tener al menos un banner activo', 'warning');
      return;
    }
    setHeroSlides((prev) => prev.filter((slide) => slide.id !== id));
    showToast('Diapositiva eliminada del carrusel', 'info');
  };

  const updateWhatsappConfig = (patch: Partial<WhatsappConfig>) => {
    setWhatsappConfig((prev) => ({
      phoneNumber:
        patch.phoneNumber !== undefined
          ? patch.phoneNumber.trim() || prev.phoneNumber
          : prev.phoneNumber,
      orderMessageTemplate:
        patch.orderMessageTemplate !== undefined
          ? patch.orderMessageTemplate
          : prev.orderMessageTemplate,
    }));
    showToast('Configuración de WhatsApp actualizada');
  };

  const resetWhatsappConfig = () => {
    setWhatsappConfig(DEFAULT_WHATSAPP_CONFIG);
    showToast('Mensaje y número de WhatsApp restaurados', 'info');
  };

  const updateProductStock = (productId: string, delta: number) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const next = Math.max(0, p.stock + delta);
        showToast(`Stock de ${p.sku} actualizado a ${next} u.`);
        return { ...p, stock: next };
      }),
    );
  };

  const updateProductPrice = (productId: string, newPrice: number) => {
    if (!Number.isFinite(newPrice) || newPrice <= 0) return;
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, price: Math.round(newPrice) } : p)),
    );
    showToast('Precio mayorista actualizado con éxito');
  };

  const toggleProductEnabled = (productId: string) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const next = !p.enabled;
        showToast(next ? 'Producto habilitado para ventas' : 'Producto pausado temporalmente', next ? 'success' : 'info');
        return { ...p, enabled: next };
      }),
    );
  };

  const toggleProductVisible = (productId: string) => {
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id !== productId) return p;
        const next = !p.visible;
        showToast(next ? 'Producto visible en catálogo' : 'Producto oculto del catálogo', 'info');
        return { ...p, visible: next };
      }),
    );
  };

  const createProduct = (input: {
    name: string;
    sku: string;
    brand: string;
    category: string;
    price: number;
    retailPrice?: number;
    stock: number;
    enabled: boolean;
    image: string;
  }) => {
    const newProd: Product = {
      id: `prod-${Date.now()}`,
      sku: input.sku.trim().toUpperCase(),
      name: input.name.trim(),
      brand: input.brand.trim() || 'Centro Cosmeticos',
      category: input.category,
      subcategory: 'Línea Profesional',
      price: input.price,
      retailPrice: input.retailPrice && input.retailPrice > input.price ? input.retailPrice : undefined,
      stock: Math.max(0, input.stock),
      packInfo: 'Unidad Pro',
      image: input.image,
      isFeatured: true,
      isNew: true,
      enabled: input.enabled,
      visible: true,
      description: 'Producto profesional incorporado al catálogo de Centro Cosmeticos.',
      benefits: [{ title: 'Grado Salón', detail: 'Formulación certificada para uso en cabina.' }],
      usageSteps: ['Seguir protocolo técnico del fabricante según diagnóstico profesional.'],
      activeIngredients: ['Complejo Activo Profesional'],
    };
    setProducts((prev) => [newProd, ...prev]);
    showToast('¡Nuevo producto añadido al catálogo de Centro Cosmeticos!');
  };

  const updateProductCategory = (productId: string, categoryName: string) => {
    const targetCategory = categories.find(
      (c) => c.name.toLowerCase() === categoryName.trim().toLowerCase(),
    );
    if (!targetCategory) return;
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, category: targetCategory.name } : p)),
    );
    showToast(`Producto asignado a "${targetCategory.name}"`);
  };

  const createCategory = (
    input: string | { name: string; shortName?: string; image?: string },
  ) => {
    const rawName = typeof input === 'string' ? input : input.name;
    const trimmed = rawName.trim();
    if (!trimmed) return;
    if (categories.some((c) => c.name.toLowerCase() === trimmed.toLowerCase())) {
      showToast('Esta categoría ya existe', 'warning');
      return;
    }
    const rawShort = typeof input === 'string' ? '' : input.shortName?.trim() ?? '';
    const rawImage = typeof input === 'string' ? '' : input.image?.trim() ?? '';
    const newCat: Category = {
      id: `cat-${Date.now()}`,
      name: trimmed,
      shortName: rawShort || trimmed.split(' ')[0],
      iconName: 'sparkles',
      image: rawImage || INITIAL_PRODUCTS[0].image,
    };
    setCategories((prev) => [...prev, newCat]);
    showToast(`Categoría "${trimmed}" creada exitosamente`);
  };

  const updateCategory = (
    id: string,
    patch: string | { name: string; shortName?: string; image?: string },
  ) => {
    const targetCat = categories.find((c) => c.id === id);
    if (!targetCat) return;

    const rawName = typeof patch === 'string' ? patch : patch.name;
    const trimmed = rawName.trim();
    if (!trimmed) return;

    const duplicate = categories.some(
      (c) => c.id !== id && c.name.toLowerCase() === trimmed.toLowerCase(),
    );
    if (duplicate) {
      showToast('Ya existe otra categoría con ese nombre', 'warning');
      return;
    }

    const nextShort =
      typeof patch === 'string'
        ? trimmed.split(' ')[0]
        : patch.shortName?.trim() || trimmed.split(' ')[0];
    const nextImage =
      typeof patch === 'string'
        ? targetCat.image
        : patch.image?.trim() || targetCat.image;

    setCategories((prev) =>
      prev.map((c) =>
        c.id === id
          ? {
              ...c,
              name: trimmed,
              shortName: nextShort,
              image: nextImage,
            }
          : c,
      ),
    );

    if (targetCat.name !== trimmed) {
      setProducts((prev) =>
        prev.map((p) => (p.category === targetCat.name ? { ...p, category: trimmed } : p)),
      );
    }

    showToast(`Categoría "${trimmed}" actualizada`);
  };

  const moveCategory = (id: string, direction: -1 | 1) => {
    setCategories((prev) => {
      const idx = prev.findIndex((c) => c.id === id);
      if (idx === -1) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return next;
    });
  };

  const deleteCategory = (id: string) => {
    if (categories.length <= 1) {
      showToast('Debe existir al menos una categoría en el catálogo', 'warning');
      return;
    }
    const targetCat = categories.find((c) => c.id === id);
    if (!targetCat) return;

    const remaining = categories.filter((c) => c.id !== id);
    const fallback = remaining[0];
    const affectedCount = products.filter((p) => p.category === targetCat.name).length;

    setCategories(remaining);
    if (affectedCount > 0 && fallback) {
      setProducts((prev) =>
        prev.map((p) => (p.category === targetCat.name ? { ...p, category: fallback.name } : p)),
      );
      showToast(
        `Categoría eliminada. ${affectedCount} ${affectedCount === 1 ? 'producto movido' : 'productos movidos'} a "${fallback.name}"`,
        'info',
      );
      return;
    }

    showToast('Categoría eliminada', 'info');
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    if (!adminToken) return;
    try {
      const res = await fetch(`/api/orders/${encodeURIComponent(orderId)}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${adminToken}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.status === 401) {
        setAdminToken(null);
        setAdminUsername(null);
        setOrders([]);
        showToast('Sesión expirada. Inicia sesión nuevamente.', 'warning');
        return;
      }
      if (!res.ok) {
        showToast('No se pudo actualizar el estado del pedido.', 'warning');
        return;
      }
      const data = (await res.json()) as { order: Order };
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
      showToast(`Pedido #${orderId} actualizado a ${status.toUpperCase()}`);
    } catch {
      showToast('Error de conexión al actualizar el pedido.', 'warning');
    }
  };

  return (
    <LuminaContext.Provider
      value={{
        route,
        navigate,
        selectedProductId,
        catalogFilterIntent,
        clearCatalogFilterIntent,
        products,
        categories,
        orders,
        ordersLoading,
        cart,
        favorites,
        stockAlerts,
        storeOpen,
        wholesaleBanner,
        heroSlides,
        whatsappConfig,
        appliedCoupon,
        customer,
        toast,
        showToast,
        adminToken,
        adminUsername,
        adminStatus,
        refreshAdminStatus,
        setupAdmin,
        loginAdmin,
        logoutAdmin,
        fetchAdminOrders,
        addToCart,
        updateCartQty,
        removeFromCart,
        clearCart,
        toggleFavorite,
        requestStockAlert,
        applyCoupon,
        updateCustomer,
        placeOrder,
        setStoreOpen,
        updateWholesaleBanner,
        updateHeroSlide,
        addHeroSlide,
        deleteHeroSlide,
        updateWhatsappConfig,
        resetWhatsappConfig,
        updateProductStock,
        updateProductPrice,
        toggleProductEnabled,
        toggleProductVisible,
        createProduct,
        updateProductCategory,
        createCategory,
        updateCategory,
        moveCategory,
        deleteCategory,
        updateOrderStatus,
      }}
    >
      {children}
    </LuminaContext.Provider>
  );
}

export function useLumina() {
  const ctx = useContext(LuminaContext);
  if (!ctx) throw new Error('useLumina must be used inside LuminaProvider');
  return ctx;
}
