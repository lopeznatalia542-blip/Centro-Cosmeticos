import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Boxes,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Edit3,
  Eye,
  EyeOff,
  FolderPlus,
  Hourglass,
  ImagePlus,
  KeyRound,
  Layers,
  Lock,
  LogOut,
  MapPin,
  Megaphone,
  MessageCircle,
  Minus,
  Package,
  Pencil,
  Phone,
  Plus,
  PlusCircle,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  TrendingUp,
  Truck,
  Upload,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import { PRODUCT_IMAGES } from '../data/seedData';
import {
  buildOrderWhatsappMessage,
  formatCOP,
  formatCompactCOP,
  formatWhatsappDigits,
  HeroSlide,
  useLumina,
} from '../store/LuminaContext';
import { OrderStatus } from '../types';
import { ProductImage } from '../components/ProductImage';

type AdminTab = 'catalogo' | 'categorias' | 'pedidos' | 'carrusel' | 'whatsapp';

const STATUS_META: Record<
  OrderStatus,
  { label: string; colorClass: string; stepIndex: number }
> = {
  pendiente: { label: 'Pendiente', colorClass: 'text-tertiary bg-tertiary-fixed/50', stepIndex: 0 },
  confirmado: { label: 'Confirmado', colorClass: 'text-primary bg-primary-fixed', stepIndex: 1 },
  preparado: { label: 'Preparado', colorClass: 'text-secondary bg-secondary-container/70', stepIndex: 2 },
  enviado: { label: 'Enviado', colorClass: 'text-on-surface bg-surface-container-high', stepIndex: 3 },
  entregado: { label: 'Entregado', colorClass: 'text-on-secondary-container bg-secondary-container', stepIndex: 4 },
};

const ORDER_STEPS = ['Pendiente', 'Confirmado', 'Preparado', 'Enviado', 'Entregado'];

const ALLOWED_IMAGE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

async function resizeUploadedImage(file: File): Promise<string> {
  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Formato no compatible. Sube una imagen JPG, PNG, WEBP o GIF.');
  }
  if (file.size > 10 * 1024 * 1024) {
    throw new Error('La imagen supera el límite de 10 MB.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('No se pudo leer el archivo de imagen.'));
      }
    };
    reader.onerror = () => reject(new Error('Error al leer la imagen seleccionada.'));
    reader.readAsDataURL(file);
  });

  // Downscale via canvas so uploaded images remain crisp and lightweight for storage
  return await new Promise<string>((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 900;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg';
      resolve(canvas.toDataURL(outputType, 0.84));
    };
    img.onerror = () => resolve(rawDataUrl);
    img.src = rawDataUrl;
  });
}

function AdminAuthGate() {
  const {
    adminStatus,
    refreshAdminStatus,
    setupAdmin,
    loginAdmin,
    navigate,
  } = useLumina();

  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(true);

  useEffect(() => {
    let mounted = true;
    (async () => {
      await refreshAdminStatus();
      if (mounted) setCheckingStatus(false);
    })();
    return () => {
      mounted = false;
    };
  }, [refreshAdminStatus]);

  const isSetupMode = adminStatus?.requiresSetup === true;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (isSetupMode) {
      if (username.trim().length < 3) {
        setErrorMsg('El usuario debe tener al menos 3 caracteres.');
        return;
      }
      if (password.length < 6) {
        setErrorMsg('La contraseña debe tener al menos 6 caracteres.');
        return;
      }
      if (password !== confirmPassword) {
        setErrorMsg('Las contraseñas no coinciden.');
        return;
      }
      setSubmitting(true);
      const res = await setupAdmin(username.trim(), password);
      setSubmitting(false);
      if (!res.ok) {
        setErrorMsg(res.error || 'No fue posible registrar las credenciales.');
      }
      return;
    }

    if (!username.trim() || !password) {
      setErrorMsg('Ingresa usuario y contraseña.');
      return;
    }

    setSubmitting(true);
    const res = await loginAdmin(username.trim(), password);
    setSubmitting(false);
    if (!res.ok) {
      setErrorMsg(res.error || 'Usuario o contraseña incorrectos.');
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 pt-10 pb-16">
      <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 border border-outline-variant/25 shadow-md space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full overflow-hidden mx-auto shadow-xs">
            <img
              src="/assets/aistudio/LOGO_CC___cono_para_tienda_de_Etsy___1__b2bcc86d.png"
              alt="Logo Centro Cosmeticos"
              className="w-full h-full object-cover"
            />
          </div>
          <p className="text-[11px] font-bold uppercase tracking-wider text-primary flex items-center justify-center gap-1">
            {isSetupMode ? <KeyRound className="w-3.5 h-3.5" /> : <Lock className="w-3.5 h-3.5" />}
            <span>Zona Privada · Centro Cosmeticos</span>
          </p>
          <h1 className="font-display text-2xl font-bold text-on-surface">
            {checkingStatus
              ? 'Verificando acceso...'
              : isSetupMode
                ? 'Configurar Administrador'
                : 'Acceso Administrador'}
          </h1>
          <p className="text-xs text-on-surface-variant leading-relaxed">
            {checkingStatus
              ? 'Comprobando configuración del servidor.'
              : isSetupMode
                ? 'Crea el usuario y contraseña iniciales para proteger el panel administrativo y la gestión de pedidos.'
                : 'Ingresa tus credenciales de administrador para gestionar inventario, precios y pedidos recibidos.'}
          </p>
        </div>

        {checkingStatus ? (
          <div className="py-8 flex justify-center">
            <RefreshCw className="w-6 h-6 text-primary animate-spin" />
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {errorMsg && (
              <div
                role="alert"
                className="rounded-xl bg-error-container text-on-error-container px-3.5 py-2.5 text-xs font-semibold flex items-start gap-2"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div>
              <label
                htmlFor="admin-username"
                className="block text-xs font-bold text-on-surface-variant mb-1.5"
              >
                Usuario
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                required
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder={isSetupMode ? 'Ej. admin_cc' : 'Tu usuario administrador'}
                className="w-full bg-surface-container-low rounded-xl px-3.5 py-2.5 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-bold text-on-surface-variant mb-1.5"
              >
                Contraseña
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={isSetupMode ? 'Mínimo 6 caracteres' : '••••••••'}
                  className="w-full bg-surface-container-low rounded-xl pl-3.5 pr-10 py-2.5 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-outline hover:text-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSetupMode && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-bold text-on-surface-variant mb-1.5"
                >
                  Confirmar contraseña
                </label>
                <input
                  id="admin-password-confirm"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repite la contraseña"
                  className="w-full bg-surface-container-low rounded-xl px-3.5 py-2.5 text-sm text-on-surface focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full min-h-[46px] rounded-xl bg-primary hover:bg-primary-container text-on-primary text-sm font-bold flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition-colors"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {submitting
                  ? 'Validando...'
                  : isSetupMode
                    ? 'Guardar Credenciales y Entrar'
                    : 'Ingresar al Panel'}
              </span>
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-outline-variant/20 flex items-center justify-between">
          <button
            type="button"
            onClick={() => navigate('inicio')}
            className="text-xs font-semibold text-on-surface-variant hover:text-primary inline-flex items-center gap-1.5"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Volver a la Tienda</span>
          </button>
          <span className="text-[11px] text-outline">Sesión protegida</span>
        </div>
      </div>
    </div>
  );
}

function HeroSlideEditorCard({
  slide,
  index,
  canDelete,
  onSave,
  onDelete,
}: {
  slide: HeroSlide;
  index: number;
  canDelete: boolean;
  onSave: (id: string, patch: Partial<HeroSlide>) => void;
  onDelete: (id: string) => void;
}) {
  const [kicker, setKicker] = useState(slide.kicker);
  const [title, setTitle] = useState(slide.title);
  const [subtitle, setSubtitle] = useState(slide.subtitle);
  const [cta, setCta] = useState(slide.cta);
  const [coupon, setCoupon] = useState(slide.coupon);
  const [whatsapp, setWhatsapp] = useState(slide.whatsapp ?? '');

  useEffect(() => {
    setKicker(slide.kicker);
    setTitle(slide.title);
    setSubtitle(slide.subtitle);
    setCta(slide.cta);
    setCoupon(slide.coupon);
    setWhatsapp(slide.whatsapp ?? '');
  }, [slide]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave(slide.id, {
      kicker: kicker.trim(),
      title: title.trim(),
      subtitle: subtitle.trim(),
      cta: cta.trim() || 'Ver Catálogo',
      coupon: coupon.trim().toUpperCase(),
      whatsapp: whatsapp.trim(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 border border-outline-variant/20 shadow-xs space-y-3.5"
    >
      <div className="flex items-center justify-between gap-3 pb-2 border-b border-outline-variant/15">
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-1 rounded-lg bg-primary-fixed text-on-primary-fixed text-xs font-bold">
            Banner #{index + 1}
          </span>
          {index === 0 && (
            <span className="text-[11px] font-semibold text-secondary">
              Principal (portada)
            </span>
          )}
        </div>

        <button
          type="button"
          disabled={!canDelete}
          onClick={() => onDelete(slide.id)}
          aria-label={`Eliminar banner ${index + 1}`}
          className="p-2 rounded-lg text-error hover:bg-error-container/40 disabled:opacity-30 disabled:pointer-events-none transition-colors"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
            Texto superior (etiqueta)
          </label>
          <input
            type="text"
            value={kicker}
            onChange={(e) => setKicker(e.target.value)}
            placeholder="Ej. Envíos Nacionales · Domicilios en Ibagué"
            className="w-full bg-surface-container-low rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
            Título principal
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ej. Envíos Nacionales y Domicilios en Ibagué"
            className="w-full bg-surface-container-low rounded-xl px-3 py-2 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div>
        <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
          Descripción
        </label>
        <textarea
          rows={2}
          value={subtitle}
          onChange={(e) => setSubtitle(e.target.value)}
          placeholder="Mensaje descriptivo del banner..."
          className="w-full bg-surface-container-low rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary resize-none"
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div>
          <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
            Texto del botón
          </label>
          <input
            type="text"
            value={cta}
            onChange={(e) => setCta(e.target.value)}
            placeholder="Ver Catálogo"
            className="w-full bg-surface-container-low rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
            WhatsApp del banner (opcional)
          </label>
          <input
            type="text"
            value={whatsapp}
            onChange={(e) => setWhatsapp(e.target.value)}
            placeholder="Vacío = usa el global"
            className="w-full bg-surface-container-low rounded-xl px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>

        <div>
          <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
            Cupón (opcional)
          </label>
          <input
            type="text"
            value={coupon}
            onChange={(e) => setCoupon(e.target.value)}
            placeholder="Ej. LUMINA15PRO"
            className="w-full bg-surface-container-low rounded-xl px-3 py-2 text-xs font-mono text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
        </div>
      </div>

      <div className="flex justify-end pt-1">
        <button
          type="submit"
          className="min-h-[38px] px-4 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-bold inline-flex items-center gap-1.5 shadow-xs transition-colors"
        >
          <Check className="w-3.5 h-3.5" />
          <span>Guardar cambios</span>
        </button>
      </div>
    </form>
  );
}

export function AdminView() {
  const {
    adminToken,
    adminUsername,
    logoutAdmin,
    fetchAdminOrders,
    ordersLoading,
    products,
    categories,
    orders,
    storeOpen,
    setStoreOpen,
    wholesaleBanner,
    updateWholesaleBanner,
    heroSlides,
    updateHeroSlide,
    addHeroSlide,
    deleteHeroSlide,
    whatsappConfig,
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
    navigate,
    showToast,
  } = useLumina();

  const [activeTab, setActiveTab] = useState<AdminTab>('catalogo');
  const [orderFilterStatus, setOrderFilterStatus] = useState<'all' | OrderStatus>('all');
  const [showNewProductModal, setShowNewProductModal] = useState(false);
  const [showNewCategoryModal, setShowNewCategoryModal] = useState(false);
  const [editingPriceId, setEditingPriceId] = useState<string | null>(null);
  const [priceDraft, setPriceDraft] = useState('');

  // Category Management State
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catNameDraft, setCatNameDraft] = useState('');
  const [catShortDraft, setCatShortDraft] = useState('');
  const [catImageDraft, setCatImageDraft] = useState(PRODUCT_IMAGES.plexPro);
  const [catEditUploading, setCatEditUploading] = useState(false);
  const catEditFileRef = useRef<HTMLInputElement | null>(null);
  const [expandedCatId, setExpandedCatId] = useState<string | null>(null);
  const [assignProductByCat, setAssignProductByCat] = useState<Record<string, string>>({});

  const [bannerTitleDraft, setBannerTitleDraft] = useState(wholesaleBanner.title);
  const [bannerSubtitleDraft, setBannerSubtitleDraft] = useState(wholesaleBanner.subtitle);

  // WhatsApp & Order Message Config State
  const [waPhoneDraft, setWaPhoneDraft] = useState(whatsappConfig.phoneNumber);
  const [waTemplateDraft, setWaTemplateDraft] = useState(whatsappConfig.orderMessageTemplate);
  const waTemplateRef = useRef<HTMLTextAreaElement | null>(null);

  // New Product Form State
  const [newName, setNewName] = useState('');
  const [newSku, setNewSku] = useState('');
  const [newBrand, setNewBrand] = useState('Centro Cosmeticos');
  const [newCat, setNewCat] = useState(categories[0]?.name ?? 'Cuidado Capilar');
  const [newPrice, setNewPrice] = useState('');
  const [newRetail, setNewRetail] = useState('');
  const [newStock, setNewStock] = useState('24');
  const [newEnabled, setNewEnabled] = useState(true);
  const [newImage, setNewImage] = useState(PRODUCT_IMAGES.plexPro);
  const [uploadedFileName, setUploadedFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [isDraggingImage, setIsDraggingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // New Category Form State
  const [newCatName, setNewCatName] = useState('');
  const [newCatShortName, setNewCatShortName] = useState('');
  const [newCatImage, setNewCatImage] = useState(PRODUCT_IMAGES.plexPro);
  const [newCatUploading, setNewCatUploading] = useState(false);
  const newCatFileRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setBannerTitleDraft(wholesaleBanner.title);
    setBannerSubtitleDraft(wholesaleBanner.subtitle);
  }, [wholesaleBanner.title, wholesaleBanner.subtitle]);

  useEffect(() => {
    setWaPhoneDraft(whatsappConfig.phoneNumber);
    setWaTemplateDraft(whatsappConfig.orderMessageTemplate);
  }, [whatsappConfig.phoneNumber, whatsappConfig.orderMessageTemplate]);

  useEffect(() => {
    if (categories.length > 0 && !categories.some((c) => c.name === newCat)) {
      setNewCat(categories[0].name);
    }
  }, [categories, newCat]);

  useEffect(() => {
    if (adminToken) {
      fetchAdminOrders();
    }
  }, [adminToken, fetchAdminOrders]);

  // Gate entire AdminView (and Pedidos tab) behind authentication
  if (!adminToken) {
    return <AdminAuthGate />;
  }

  const pendingOrdersCount = orders.filter((o) => o.status !== 'entregado').length;
  const preparedCount = orders.filter((o) => o.status === 'preparado').length;
  const outOfStockCount = products.filter((p) => p.stock === 0).length;
  const salesToday = orders.reduce((acc, o) => acc + o.total, 0);

  const filteredOrders =
    orderFilterStatus === 'all'
      ? orders
      : orders.filter((o) => o.status === orderFilterStatus);

  const handleOpenPriceEdit = (id: string, currentPrice: number) => {
    setEditingPriceId(id);
    setPriceDraft(String(currentPrice));
  };

  const handleSavePrice = (id: string) => {
    const parsed = Number(priceDraft.replace(/[^0-9]/g, ''));
    if (parsed > 0) {
      updateProductPrice(id, parsed);
    }
    setEditingPriceId(null);
  };

  const handleImageFile = async (file: File | undefined) => {
    if (!file) return;
    setUploadError(null);
    setUploadingImage(true);
    try {
      const dataUrl = await resizeUploadedImage(file);
      setNewImage(dataUrl);
      setUploadedFileName(file.name);
      showToast('Foto cargada desde tu ordenador');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la imagen.';
      setUploadError(msg);
      showToast(msg, 'warning');
    } finally {
      setUploadingImage(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleCreateProductSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newSku.trim() || !newPrice) return;
    createProduct({
      name: newName,
      sku: newSku,
      brand: newBrand,
      category: newCat,
      price: Number(newPrice),
      retailPrice: newRetail ? Number(newRetail) : undefined,
      stock: Number(newStock) || 0,
      enabled: newEnabled,
      image: newImage,
    });
    setNewName('');
    setNewSku('');
    setNewPrice('');
    setNewRetail('');
    setNewStock('24');
    setNewImage(PRODUCT_IMAGES.plexPro);
    setUploadedFileName(null);
    setUploadError(null);
    setShowNewProductModal(false);
  };

  const handleCatImageUpload = async (
    file: File | undefined,
    mode: 'edit' | 'create',
  ) => {
    if (!file) return;
    if (mode === 'edit') setCatEditUploading(true);
    else setNewCatUploading(true);
    try {
      const dataUrl = await resizeUploadedImage(file);
      if (mode === 'edit') {
        setCatImageDraft(dataUrl);
      } else {
        setNewCatImage(dataUrl);
      }
      showToast('Imagen de categoría cargada');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'No se pudo cargar la imagen.';
      showToast(msg, 'warning');
    } finally {
      if (mode === 'edit') {
        setCatEditUploading(false);
        if (catEditFileRef.current) catEditFileRef.current.value = '';
      } else {
        setNewCatUploading(false);
        if (newCatFileRef.current) newCatFileRef.current.value = '';
      }
    }
  };

  const handleCreateCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;
    createCategory({
      name: newCatName,
      shortName: newCatShortName,
      image: newCatImage,
    });
    setNewCatName('');
    setNewCatShortName('');
    setNewCatImage(PRODUCT_IMAGES.plexPro);
    setShowNewCategoryModal(false);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-6">
      {/* Admin Header & Store Status Toggle */}
      <section className="bg-surface-container rounded-2xl p-4 sm:p-5 border border-outline-variant/25 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs font-bold uppercase tracking-wider text-primary">
                Panel de Administración · B2B Pro
              </span>
              {adminUsername && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-primary-fixed text-on-primary-fixed text-[11px] font-semibold">
                  <UserCheck className="w-3 h-3" />
                  <span>{adminUsername}</span>
                </span>
              )}
            </div>
            <h1 className="font-display text-xl sm:text-2xl font-bold text-on-surface mt-0.5">
              Control Operativo de Tienda
            </h1>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => navigate('inicio')}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-surface-container-lowest text-xs font-semibold text-on-surface hover:text-primary border border-outline-variant/25 whitespace-nowrap"
            >
              Ver Tienda
            </button>
            <button
              type="button"
              onClick={logoutAdmin}
              className="min-h-[38px] px-3.5 py-1.5 rounded-xl bg-error-container/70 hover:bg-error-container text-on-error-container text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Cerrar sesión</span>
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between pt-3 border-t border-outline-variant/25">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-surface-container-lowest flex items-center justify-center text-secondary">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm font-bold text-on-surface">Tienda en Línea</p>
              <p
                className={`text-xs font-semibold ${
                  storeOpen ? 'text-secondary' : 'text-error'
                }`}
              >
                {storeOpen
                  ? 'Recepción abierta a clientes mayoristas'
                  : 'Tienda en pausa / modo catálogo'}
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={storeOpen}
            aria-label="Alternar estado de tienda en línea"
            onClick={() => setStoreOpen(!storeOpen)}
            className={`relative w-12 h-7 rounded-full transition-colors ${
              storeOpen ? 'bg-secondary-container' : 'bg-surface-variant'
            }`}
          >
            <span
              className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                storeOpen ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* Editable & Toggleable Catalog Wholesale Banner */}
        <div className="pt-3 border-t border-outline-variant/25 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-10 h-10 rounded-xl bg-surface-container-lowest flex items-center justify-center text-primary shrink-0">
                <Megaphone className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="text-sm font-bold text-on-surface">
                    Aviso Promocional en Catálogo
                  </p>
                  <span
                    className={`px-2 py-0.5 rounded-md text-[10px] font-bold uppercase ${
                      wholesaleBanner.enabled
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-surface-container-high text-outline'
                    }`}
                  >
                    {wholesaleBanner.enabled ? 'Activo' : 'Desactivado'}
                  </span>
                </div>
                <p className="text-xs text-outline">
                  {wholesaleBanner.enabled
                    ? 'Visible actualmente en la parte superior del catálogo'
                    : 'Oculto en el catálogo hasta que decidas activarlo'}
                </p>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={wholesaleBanner.enabled}
              aria-label="Activar o desactivar aviso en catálogo"
              onClick={() => updateWholesaleBanner({ enabled: !wholesaleBanner.enabled })}
              className={`relative w-12 h-7 rounded-full transition-colors shrink-0 ${
                wholesaleBanner.enabled ? 'bg-secondary-container' : 'bg-surface-variant'
              }`}
            >
              <span
                className={`absolute top-1 left-1 w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  wholesaleBanner.enabled ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!bannerTitleDraft.trim()) return;
              updateWholesaleBanner({
                title: bannerTitleDraft.trim(),
                subtitle: bannerSubtitleDraft.trim(),
              });
            }}
            className="bg-surface-container-lowest rounded-xl p-3.5 border border-outline-variant/20 grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end"
          >
            <div className="sm:col-span-4">
              <label
                htmlFor="banner-title-input"
                className="block text-[11px] font-bold text-on-surface-variant mb-1"
              >
                Título del aviso
              </label>
              <input
                id="banner-title-input"
                type="text"
                required
                value={bannerTitleDraft}
                onChange={(e) => setBannerTitleDraft(e.target.value)}
                placeholder="Ej. Escala Mayorista Activa"
                className="w-full bg-surface-container-low rounded-lg px-3 py-2 text-xs font-semibold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="sm:col-span-6">
              <label
                htmlFor="banner-subtitle-input"
                className="block text-[11px] font-bold text-on-surface-variant mb-1"
              >
                Descripción del aviso
              </label>
              <input
                id="banner-subtitle-input"
                type="text"
                value={bannerSubtitleDraft}
                onChange={(e) => setBannerSubtitleDraft(e.target.value)}
                placeholder="Ej. 15% de descuento en pedidos..."
                className="w-full bg-surface-container-low rounded-lg px-3 py-2 text-xs text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
              />
            </div>

            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full min-h-[34px] px-3 py-2 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold whitespace-nowrap transition-colors"
              >
                Guardar
              </button>
            </div>
          </form>
        </div>
      </section>

      {/* Operational KPI Strip (2 cols mobile, 4 cols desktop) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-base sm:text-lg font-semibold text-on-surface">
            Resumen Operativo
          </h2>
          <span className="text-xs font-semibold text-outline">Hoy · B2B Pro</span>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 tabular-nums">
          <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/20 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                Volumen Órdenes
              </span>
              <span className="w-8 h-8 rounded-full bg-secondary-container/40 text-on-secondary-container flex items-center justify-center">
                <Wallet className="w-4 h-4" />
              </span>
            </div>
            <p className="font-display text-xl sm:text-2xl font-bold text-on-surface">
              {formatCompactCOP(salesToday)}
            </p>
            <p className="text-xs font-semibold text-secondary flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>{orders.length} órdenes totales</span>
            </p>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/20 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                Pedidos Activos
              </span>
              <span className="w-8 h-8 rounded-full bg-primary-fixed text-primary flex items-center justify-center">
                <Hourglass className="w-4 h-4" />
              </span>
            </div>
            <p className="font-display text-xl sm:text-2xl font-bold text-on-surface">
              {pendingOrdersCount} Órdenes
            </p>
            <p className="text-xs font-semibold text-primary flex items-center gap-1">
              <Truck className="w-3.5 h-3.5" />
              <span>{preparedCount} preparadas</span>
            </p>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/20 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                Agotados
              </span>
              <span className="w-8 h-8 rounded-full bg-error-container text-on-error-container flex items-center justify-center">
                <AlertTriangle className="w-4 h-4" />
              </span>
            </div>
            <p className="font-display text-xl sm:text-2xl font-bold text-error">
              {outOfStockCount} SKUs
            </p>
            <p className="text-xs font-semibold text-error">
              {outOfStockCount > 0 ? 'Reponer prioritario' : 'Inventario saludable'}
            </p>
          </div>

          <div className="bg-surface-container-lowest p-4 rounded-2xl border border-outline-variant/20 shadow-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase text-on-surface-variant">
                Ref. Activas
              </span>
              <span className="w-8 h-8 rounded-full bg-surface-container-high text-on-surface flex items-center justify-center">
                <Boxes className="w-4 h-4" />
              </span>
            </div>
            <p className="font-display text-xl sm:text-2xl font-bold text-on-surface">
              {products.length} Prod.
            </p>
            <p className="text-xs font-semibold text-outline">
              {products.filter((p) => p.visible).length} visibles en tienda
            </p>
          </div>
        </div>
      </section>

      {/* Admin Tabs */}
      <div className="flex overflow-x-auto gap-2 no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setActiveTab('catalogo')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'catalogo'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Catálogo & Stock ({products.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('categorias')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
            activeTab === 'categorias'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
          }`}
        >
          Categorías ({categories.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('pedidos')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-2 ${
            activeTab === 'pedidos'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <span>Pedidos</span>
          <span className="px-1.5 py-0.5 rounded-md bg-primary-container text-on-primary-container text-[11px] tabular-nums">
            {orders.length}
          </span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('carrusel')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
            activeTab === 'carrusel'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5" />
          <span>Carrusel Principal ({heroSlides.length})</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('whatsapp')}
          className={`min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors flex items-center gap-1.5 ${
            activeTab === 'whatsapp'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'bg-surface-container-high text-on-surface-variant hover:text-on-surface'
          }`}
        >
          <MessageCircle className="w-3.5 h-3.5" />
          <span>WhatsApp & Pedidos</span>
        </button>
      </div>

      {/* TAB 1: CATALOGO & STOCK */}
      {activeTab === 'catalogo' && (
        <section className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-on-surface">
                Gestión de Catálogo
              </h3>
              <p className="text-xs sm:text-sm text-outline">
                Modifica precios y disponibilidad en tiempo real
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewProductModal(true)}
              className="min-h-[42px] bg-primary hover:bg-primary-container text-on-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nuevo Producto</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {products.map((prod) => {
              const isOut = prod.stock === 0;
              const isLow = prod.stock > 0 && prod.stock <= 5;
              const isEditingPrice = editingPriceId === prod.id;

              return (
                <div
                  key={prod.id}
                  className={`bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/20 shadow-xs flex flex-col justify-between gap-3 transition-opacity ${
                    !prod.enabled || !prod.visible ? 'opacity-60' : ''
                  }`}
                >
                  <div className="flex gap-3.5">
                    <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface-container shrink-0">
                      <ProductImage
                        src={prod.image}
                        alt={prod.name}
                        className={`w-full h-full object-cover ${isOut ? 'grayscale-[40%]' : ''}`}
                      />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[11px] font-bold px-2 py-0.5 rounded-md ${
                            isOut
                              ? 'bg-error-container text-on-error-container'
                              : isLow
                                ? 'bg-tertiary-fixed text-on-tertiary-fixed'
                                : 'bg-secondary-container text-on-secondary-container'
                          }`}
                        >
                          {isOut ? 'Agotado' : isLow ? 'Pocas existencias' : 'Disponible'}
                        </span>

                        <button
                          type="button"
                          role="switch"
                          aria-checked={prod.enabled}
                          aria-label={`Habilitar ${prod.name}`}
                          onClick={() => toggleProductEnabled(prod.id)}
                          className={`relative w-9 h-5 rounded-full transition-colors ${
                            prod.enabled ? 'bg-secondary-container' : 'bg-surface-variant'
                          }`}
                        >
                          <span
                            className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow-xs transition-transform ${
                              prod.enabled ? 'translate-x-4' : 'translate-x-0'
                            }`}
                          />
                        </button>
                      </div>

                      <h4 className="text-sm font-bold text-on-surface truncate mt-1.5">
                        {prod.name}
                      </h4>
                      <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span className="text-xs text-outline">REF: {prod.sku} ·</span>
                        <select
                          aria-label={`Categoría de ${prod.name}`}
                          value={prod.category}
                          onChange={(e) => updateProductCategory(prod.id, e.target.value)}
                          className="bg-surface-container-low text-on-surface-variant hover:text-primary text-[11px] font-semibold px-2 py-0.5 rounded-md border border-outline-variant/20 focus:outline-none focus:ring-1 focus:ring-primary max-w-[165px] truncate"
                        >
                          {!categories.some((c) => c.name === prod.category) && (
                            <option value={prod.category}>{prod.category}</option>
                          )}
                          {categories.map((c) => (
                            <option key={c.id} value={c.name}>
                              {c.name}
                            </option>
                          ))}
                        </select>
                      </div>

                      {isEditingPrice ? (
                        <div className="flex items-center gap-1.5 mt-2">
                          <input
                            type="number"
                            value={priceDraft}
                            onChange={(e) => setPriceDraft(e.target.value)}
                            className="w-28 bg-surface-container-low px-2.5 py-1 rounded-lg text-xs font-bold text-on-surface focus:outline-none focus:ring-2 focus:ring-primary tabular-nums"
                          />
                          <button
                            type="button"
                            onClick={() => handleSavePrice(prod.id)}
                            aria-label="Guardar precio"
                            className="p-1.5 rounded-lg bg-primary text-on-primary"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingPriceId(null)}
                            aria-label="Cancelar"
                            className="p-1.5 rounded-lg bg-surface-container text-on-surface-variant"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-baseline gap-2 mt-1.5 tabular-nums">
                          <span className="text-sm font-bold text-primary">
                            {formatCompactCOP(prod.price)}
                          </span>
                          {prod.retailPrice && (
                            <span className="text-xs line-through text-outline">
                              {formatCompactCOP(prod.retailPrice)}
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Quick Stock & Action Bar */}
                  <div className="flex items-center justify-between bg-surface-container-low p-2.5 rounded-xl">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold text-on-surface-variant">Stock:</span>
                      <div className="flex items-center bg-surface-container-lowest rounded-lg border border-outline-variant/20">
                        <button
                          type="button"
                          aria-label="Reducir stock"
                          onClick={() => updateProductStock(prod.id, -1)}
                          className="w-7 h-7 flex items-center justify-center text-on-surface hover:text-primary"
                        >
                          <Minus className="w-3.5 h-3.5" />
                        </button>
                        <span
                          className={`w-8 text-center text-xs font-bold tabular-nums ${
                            isOut ? 'text-error' : isLow ? 'text-tertiary' : 'text-on-surface'
                          }`}
                        >
                          {prod.stock}
                        </span>
                        <button
                          type="button"
                          aria-label="Aumentar stock"
                          onClick={() => updateProductStock(prod.id, 1)}
                          className="w-7 h-7 flex items-center justify-center text-on-surface hover:text-primary"
                        >
                          <Plus className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleOpenPriceEdit(prod.id, prod.price)}
                        className="bg-surface-container-lowest hover:bg-surface text-on-surface px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 border border-outline-variant/20"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                        <span>Precio</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => toggleProductVisible(prod.id)}
                        title={prod.visible ? 'Ocultar de catálogo' : 'Mostrar en catálogo'}
                        aria-label={prod.visible ? 'Ocultar de catálogo' : 'Mostrar en catálogo'}
                        className="bg-surface-container-lowest hover:bg-surface text-on-surface-variant px-2 py-1.5 rounded-lg border border-outline-variant/20"
                      >
                        {prod.visible ? <Eye className="w-4 h-4" /> : <EyeOff className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 2: CATEGORÍAS */}
      {activeTab === 'categorias' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-on-surface">
                Gestión y Organización de Categorías
              </h3>
              <p className="text-xs sm:text-sm text-outline">
                Ordena las categorías de inicio, edita su nombre e imagen, y organiza los productos asignados.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowNewCategoryModal(true)}
              className="min-h-[42px] bg-primary hover:bg-primary-container text-on-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0"
            >
              <FolderPlus className="w-4 h-4" />
              <span>Nueva Categoría</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            {categories.map((cat, idx) => {
              const catProducts = products.filter((p) => p.category === cat.name);
              const otherProducts = products.filter((p) => p.category !== cat.name);
              const isEditing = editingCatId === cat.id;
              const isExpanded = expandedCatId === cat.id;
              const selectedAssignProd =
                assignProductByCat[cat.id] && otherProducts.some((p) => p.id === assignProductByCat[cat.id])
                  ? assignProductByCat[cat.id]
                  : otherProducts[0]?.id ?? '';

              return (
                <div
                  key={cat.id}
                  className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/20 shadow-xs space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Reorder Controls */}
                      <div className="flex flex-col items-center gap-0.5 shrink-0 bg-surface-container-low rounded-xl p-1 border border-outline-variant/15">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveCategory(cat.id, -1)}
                          aria-label={`Subir ${cat.name}`}
                          title="Subir orden"
                          className="w-6 h-6 rounded-md flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-primary disabled:opacity-25 disabled:pointer-events-none"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <span className="text-[10px] font-mono font-bold text-primary tabular-nums px-1">
                          #{idx + 1}
                        </span>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1}
                          onClick={() => moveCategory(cat.id, 1)}
                          aria-label={`Bajar ${cat.name}`}
                          title="Bajar orden"
                          className="w-6 h-6 rounded-md flex items-center justify-center text-on-surface-variant hover:bg-surface-container hover:text-primary disabled:opacity-25 disabled:pointer-events-none"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <div className="w-12 h-12 rounded-xl overflow-hidden bg-surface-container shrink-0 border border-outline-variant/15">
                        <ProductImage
                          src={isEditing ? catImageDraft : cat.image}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                        />
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="text-sm sm:text-base font-bold text-on-surface truncate">
                            {cat.name}
                          </h4>
                          <span className="px-2 py-0.5 rounded-md bg-primary-fixed text-on-primary-fixed text-[11px] font-semibold">
                            Carrusel: {cat.shortName}
                          </span>
                        </div>
                        <p className="text-xs text-outline tabular-nums mt-0.5">
                          {catProducts.length}{' '}
                          {catProducts.length === 1 ? 'referencia asignada' : 'referencias asignadas'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 self-end sm:self-auto shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedCatId(isExpanded ? null : cat.id)}
                        className={`min-h-[36px] px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-colors ${
                          isExpanded
                            ? 'bg-primary-fixed text-on-primary-fixed border-primary/30'
                            : 'bg-surface-container-low hover:bg-surface-container text-on-surface border-outline-variant/20'
                        }`}
                      >
                        <Layers className="w-3.5 h-3.5" />
                        <span>Productos ({catProducts.length})</span>
                        {isExpanded ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>

                      <button
                        type="button"
                        aria-label={`Editar ${cat.name}`}
                        onClick={() => {
                          if (isEditing) {
                            setEditingCatId(null);
                          } else {
                            setEditingCatId(cat.id);
                            setCatNameDraft(cat.name);
                            setCatShortDraft(cat.shortName);
                            setCatImageDraft(cat.image);
                          }
                        }}
                        className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                          isEditing
                            ? 'bg-primary text-on-primary'
                            : 'bg-surface-container-low hover:bg-surface-container text-on-surface-variant'
                        }`}
                      >
                        <Pencil className="w-4 h-4" />
                      </button>

                      <button
                        type="button"
                        disabled={categories.length <= 1}
                        aria-label={`Eliminar ${cat.name}`}
                        title={
                          categories.length <= 1
                            ? 'Debe quedar al menos una categoría'
                            : 'Eliminar categoría'
                        }
                        onClick={() => deleteCategory(cat.id)}
                        className="w-9 h-9 rounded-xl bg-surface-container-low hover:bg-error-container/50 flex items-center justify-center text-error disabled:opacity-30 disabled:pointer-events-none"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Full Inline Edit Form */}
                  {isEditing && (
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        if (!catNameDraft.trim()) return;
                        updateCategory(cat.id, {
                          name: catNameDraft,
                          shortName: catShortDraft,
                          image: catImageDraft,
                        });
                        setEditingCatId(null);
                      }}
                      className="bg-surface-container-low rounded-xl p-3.5 border border-outline-variant/20 space-y-3"
                    >
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                            Nombre completo de categoría
                          </label>
                          <input
                            type="text"
                            required
                            value={catNameDraft}
                            onChange={(e) => setCatNameDraft(e.target.value)}
                            className="w-full bg-surface-container-lowest px-3 py-2 rounded-xl text-xs font-semibold text-on-surface border border-outline-variant/25 focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-bold text-on-surface-variant mb-1">
                            Nombre corto (carrusel de inicio)
                          </label>
                          <input
                            type="text"
                            value={catShortDraft}
                            onChange={(e) => setCatShortDraft(e.target.value)}
                            placeholder="Ej. Capilar"
                            className="w-full bg-surface-container-lowest px-3 py-2 rounded-xl text-xs text-on-surface border border-outline-variant/25 focus:outline-none focus:ring-2 focus:ring-primary"
                          />
                        </div>
                      </div>

                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <label className="text-[11px] font-bold text-on-surface-variant">
                            Imagen de categoría
                          </label>
                          <input
                            ref={catEditFileRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp,image/gif"
                            className="hidden"
                            onChange={(e) => handleCatImageUpload(e.target.files?.[0], 'edit')}
                          />
                          <button
                            type="button"
                            disabled={catEditUploading}
                            onClick={() => catEditFileRef.current?.click()}
                            className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                          >
                            <Upload className="w-3.5 h-3.5" />
                            <span>{catEditUploading ? 'Cargando...' : 'Subir foto del ordenador'}</span>
                          </button>
                        </div>

                        <div className="grid grid-cols-5 sm:grid-cols-8 gap-2">
                          {Object.entries(PRODUCT_IMAGES).map(([key, imgUrl]) => (
                            <button
                              key={key}
                              type="button"
                              onClick={() => setCatImageDraft(imgUrl)}
                              className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                                catImageDraft === imgUrl
                                  ? 'border-primary ring-2 ring-primary/25'
                                  : 'border-transparent opacity-70 hover:opacity-100'
                              }`}
                            >
                              <ProductImage src={imgUrl} alt={key} className="w-full h-full object-cover" />
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="flex items-center justify-end gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => setEditingCatId(null)}
                          className="min-h-[36px] px-3.5 py-1.5 rounded-xl bg-surface-container text-on-surface text-xs font-bold"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          className="min-h-[36px] px-4 py-1.5 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-bold inline-flex items-center gap-1.5 shadow-xs"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Guardar cambios</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Expandable Product Organizer per Category */}
                  {isExpanded && (
                    <div className="bg-surface-container-low rounded-xl p-3.5 border border-outline-variant/20 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-on-surface">
                          Productos en {cat.name}
                        </p>
                        {otherProducts.length > 0 && (
                          <div className="flex items-center gap-1.5 w-full sm:w-auto">
                            <select
                              aria-label={`Seleccionar producto para agregar a ${cat.name}`}
                              value={selectedAssignProd}
                              onChange={(e) =>
                                setAssignProductByCat((prev) => ({
                                  ...prev,
                                  [cat.id]: e.target.value,
                                }))
                              }
                              className="flex-1 sm:w-56 bg-surface-container-lowest px-2.5 py-1.5 rounded-lg text-xs text-on-surface border border-outline-variant/25 focus:outline-none focus:ring-1 focus:ring-primary"
                            >
                              {otherProducts.map((p) => (
                                <option key={p.id} value={p.id}>
                                  {p.name} ({p.category})
                                </option>
                              ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                if (selectedAssignProd) {
                                  updateProductCategory(selectedAssignProd, cat.name);
                                }
                              }}
                              className="px-2.5 py-1.5 rounded-lg bg-primary text-on-primary text-xs font-bold whitespace-nowrap inline-flex items-center gap-1"
                            >
                              <Plus className="w-3.5 h-3.5" />
                              <span>Mover aquí</span>
                            </button>
                          </div>
                        )}
                      </div>

                      {catProducts.length === 0 ? (
                        <p className="text-xs text-outline italic py-2">
                          No hay productos en esta categoría aún. Usa el selector de arriba para asignar referencias existentes.
                        </p>
                      ) : (
                        <div className="divide-y divide-outline-variant/15 bg-surface-container-lowest rounded-xl border border-outline-variant/15">
                          {catProducts.map((prod) => (
                            <div
                              key={prod.id}
                              className="p-2.5 flex flex-wrap items-center justify-between gap-2"
                            >
                              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                                <div className="w-9 h-9 rounded-lg overflow-hidden bg-surface-container shrink-0">
                                  <ProductImage
                                    src={prod.image}
                                    alt={prod.name}
                                    className="w-full h-full object-cover"
                                  />
                                </div>
                                <div className="min-w-0">
                                  <p className="text-xs font-bold text-on-surface truncate">
                                    {prod.name}
                                  </p>
                                  <p className="text-[11px] text-outline tabular-nums">
                                    REF: {prod.sku} · Stock: {prod.stock}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                <span className="text-[11px] text-on-surface-variant hidden sm:inline">
                                  Categoría:
                                </span>
                                <select
                                  aria-label={`Cambiar categoría de ${prod.name}`}
                                  value={prod.category}
                                  onChange={(e) => updateProductCategory(prod.id, e.target.value)}
                                  className="bg-surface-container-low px-2.5 py-1 rounded-lg text-xs font-semibold text-on-surface border border-outline-variant/25 focus:outline-none focus:ring-1 focus:ring-primary"
                                >
                                  {categories.map((c) => (
                                    <option key={c.id} value={c.name}>
                                      {c.name}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* TAB 3: PEDIDOS (Privado dentro del Panel Administrador) */}
      {activeTab === 'pedidos' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-on-surface">
                Pedidos Recibidos y Seguimiento
              </h3>
              <p className="text-xs sm:text-sm text-outline">
                Gestión privada de órdenes mayoristas, detalle de productos y despacho
              </p>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold px-3 py-1.5 rounded-lg bg-secondary-container text-on-secondary-container tabular-nums">
                {pendingOrdersCount} Activos
              </span>
              <button
                type="button"
                onClick={() => fetchAdminOrders()}
                disabled={ordersLoading}
                className="min-h-[34px] px-3 py-1.5 rounded-lg bg-surface-container-high hover:bg-surface-variant text-xs font-semibold text-on-surface inline-flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${ordersLoading ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
            </div>
          </div>

          {/* Status Filter Tabs */}
          <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
            {(
              [
                { id: 'all', label: `Todos (${orders.length})` },
                { id: 'pendiente', label: 'Pendiente' },
                { id: 'confirmado', label: 'Confirmado' },
                { id: 'preparado', label: 'Preparado' },
                { id: 'enviado', label: 'Enviado' },
                { id: 'entregado', label: 'Entregado' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setOrderFilterStatus(tab.id)}
                className={`min-h-[36px] px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-colors ${
                  orderFilterStatus === tab.id
                    ? 'bg-primary text-on-primary'
                    : 'bg-surface-container-low text-on-surface-variant hover:text-on-surface'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {ordersLoading && orders.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-8 text-center border border-outline-variant/20">
              <RefreshCw className="w-6 h-6 text-primary animate-spin mx-auto" />
              <p className="text-xs text-outline mt-2">Cargando pedidos...</p>
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="bg-surface-container-lowest rounded-2xl p-8 text-center border border-outline-variant/20 space-y-2">
              <Package className="w-8 h-8 text-outline mx-auto" />
              <p className="text-sm font-semibold text-on-surface">
                No hay pedidos en esta categoría
              </p>
              <p className="text-xs text-outline">
                Las nuevas órdenes registradas en la tienda aparecerán aquí automáticamente.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredOrders.map((order) => {
                const meta = STATUS_META[order.status];
                return (
                  <div
                    key={order.id}
                    className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 border border-outline-variant/20 shadow-xs space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 text-xs">
                          <span className="font-mono font-bold text-primary">#{order.id}</span>
                          <span className="text-outline">·</span>
                          <span className="text-outline flex items-center gap-1">
                            <Clock className="w-3.5 h-3.5" />
                            {order.createdAtLabel}
                          </span>
                        </div>
                        <h4 className="text-base font-bold text-on-surface mt-1">
                          {order.customerName}
                        </h4>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant mt-1">
                          <span>{order.city}</span>
                          <span>·</span>
                          <span>{order.paymentMethod}</span>
                          {order.phone && (
                            <>
                              <span>·</span>
                              <span className="inline-flex items-center gap-1">
                                <Phone className="w-3 h-3" />
                                {order.phone}
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-lg text-xs font-bold ${meta.colorClass}`}
                        >
                          {meta.label}
                        </span>
                        <p className="text-base font-bold text-on-surface tabular-nums mt-1.5">
                          {formatCOP(order.total)}
                        </p>
                      </div>
                    </div>

                    {/* 5-Stage Progress Strip */}
                    <div className="grid grid-cols-5 gap-1.5 pt-1">
                      {ORDER_STEPS.map((label, idx) => {
                        const done = idx <= meta.stepIndex;
                        return (
                          <div key={label} className="space-y-1">
                            <div
                              className={`h-1.5 rounded-full ${
                                done ? 'bg-primary' : 'bg-surface-container-high'
                              }`}
                            />
                            <span
                              className={`block text-[10px] sm:text-[11px] truncate ${
                                done ? 'font-bold text-primary' : 'text-outline'
                              }`}
                            >
                              {label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    {/* Line Items Breakdown */}
                    <div className="bg-surface-container-low rounded-xl p-3 space-y-1.5 text-xs">
                      {order.items.map((line, idx) => (
                        <div key={idx} className="flex items-center justify-between gap-2 tabular-nums">
                          <span className="text-on-surface truncate">
                            <strong className="font-semibold">{line.qty}x</strong> {line.name}
                          </span>
                          <span className="font-semibold text-on-surface-variant shrink-0">
                            {formatCOP(line.price * line.qty)}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-outline flex items-center gap-1.5">
                        {order.status === 'enviado' ? (
                          <Truck className="w-4 h-4 text-primary shrink-0" />
                        ) : order.status === 'entregado' ? (
                          <CheckCircle2 className="w-4 h-4 text-secondary shrink-0" />
                        ) : (
                          <MapPin className="w-4 h-4 text-primary shrink-0" />
                        )}
                        <span>Entrega: {order.address}</span>
                      </span>

                      <div className="flex items-center gap-2 self-end sm:self-auto">
                        <span className="text-xs font-semibold text-on-surface-variant">
                          Actualizar estado:
                        </span>
                        <select
                          aria-label={`Estado del pedido ${order.id}`}
                          value={order.status}
                          onChange={(e) =>
                            updateOrderStatus(order.id, e.target.value as OrderStatus)
                          }
                          className="bg-surface-container-low text-on-surface text-xs font-bold px-3 py-1.5 rounded-lg border border-outline-variant/25 focus:outline-none focus:border-primary"
                        >
                          <option value="pendiente">Pendiente</option>
                          <option value="confirmado">Confirmado</option>
                          <option value="preparado">Preparado</option>
                          <option value="enviado">Enviado</option>
                          <option value="entregado">Entregado</option>
                        </select>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* TAB 4: CARRUSEL PRINCIPAL */}
      {activeTab === 'carrusel' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-on-surface">
                Carrusel Principal de Inicio
              </h3>
              <p className="text-xs sm:text-sm text-outline">
                Edita los textos, cupones y número de WhatsApp de cada diapositiva del banner principal
              </p>
            </div>
            <button
              type="button"
              onClick={addHeroSlide}
              className="min-h-[42px] bg-primary hover:bg-primary-container text-on-primary px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-sm whitespace-nowrap shrink-0"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Nueva Diapositiva</span>
            </button>
          </div>

          <div className="space-y-4">
            {heroSlides.map((slide, index) => (
              <HeroSlideEditorCard
                key={slide.id}
                slide={slide}
                index={index}
                canDelete={heroSlides.length > 1}
                onSave={updateHeroSlide}
                onDelete={deleteHeroSlide}
              />
            ))}
          </div>
        </section>
      )}

      {/* TAB 5: WHATSAPP & MENSAJE DE PEDIDOS */}
      {activeTab === 'whatsapp' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-display text-lg font-semibold text-on-surface">
                WhatsApp y Mensaje de Pedidos
              </h3>
              <p className="text-xs sm:text-sm text-outline">
                Personaliza el número oficial de atención y la plantilla de mensaje que reciben y envían los clientes al confirmar un pedido.
              </p>
            </div>
            <button
              type="button"
              onClick={resetWhatsappConfig}
              className="min-h-[40px] bg-surface-container-high hover:bg-surface-variant text-on-surface px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar predeterminado</span>
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const cleanedDigits = waPhoneDraft.replace(/\D/g, '');
                if (cleanedDigits.length < 7) {
                  showToast('Ingresa un número de WhatsApp válido (mínimo 7 dígitos)', 'warning');
                  return;
                }
                if (!waTemplateDraft.trim()) {
                  showToast('Escribe el mensaje predeterminado para los pedidos', 'warning');
                  return;
                }
                updateWhatsappConfig({
                  phoneNumber: waPhoneDraft.trim(),
                  orderMessageTemplate: waTemplateDraft,
                });
              }}
              className="lg:col-span-7 bg-surface-container-lowest rounded-2xl p-4 sm:p-5 border border-outline-variant/20 shadow-xs space-y-4"
            >
              <div>
                <label
                  htmlFor="admin-wa-phone"
                  className="block text-xs font-bold text-on-surface-variant mb-1"
                >
                  Número de WhatsApp de Centro Cosmeticos
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Phone className="w-4 h-4 text-outline absolute left-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="admin-wa-phone"
                      type="text"
                      required
                      value={waPhoneDraft}
                      onChange={(e) => setWaPhoneDraft(e.target.value)}
                      placeholder="Ej. 3102956275 o +57 310 295 6275"
                      className="w-full bg-surface-container-low rounded-xl pl-10 pr-3.5 py-2.5 text-sm font-semibold text-on-surface border border-outline-variant/25 focus:outline-none focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-outline mt-1">
                  Se usará en el botón flotante, ficha de producto y confirmación de pedidos. Enlace activo:{' '}
                  <span className="font-mono text-primary">
                    wa.me/{formatWhatsappDigits(waPhoneDraft)}
                  </span>
                </p>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <label
                    htmlFor="admin-wa-template"
                    className="block text-xs font-bold text-on-surface-variant"
                  >
                    Mensaje predeterminado al hacer un pedido
                  </label>
                  <span className="text-[11px] text-outline">
                    Toca una etiqueta para insertarla
                  </span>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {[
                    { token: '{pedido}', label: 'N.º Pedido' },
                    { token: '{cliente}', label: 'Cliente' },
                    { token: '{telefono}', label: 'Teléfono' },
                    { token: '{ciudad}', label: 'Ciudad' },
                    { token: '{direccion}', label: 'Dirección' },
                    { token: '{productos}', label: 'Productos' },
                    { token: '{subtotal}', label: 'Subtotal' },
                    { token: '{descuento}', label: 'Descuento' },
                    { token: '{pago}', label: 'Medio de Pago' },
                    { token: '{total}', label: 'Total' },
                    { token: '{notas}', label: 'Notas' },
                  ].map((item) => (
                    <button
                      key={item.token}
                      type="button"
                      onClick={() => {
                        const textarea = waTemplateRef.current;
                        if (!textarea) {
                          setWaTemplateDraft((prev) => `${prev}${prev ? ' ' : ''}${item.token}`);
                          return;
                        }
                        const start = textarea.selectionStart ?? waTemplateDraft.length;
                        const end = textarea.selectionEnd ?? waTemplateDraft.length;
                        const next =
                          waTemplateDraft.slice(0, start) +
                          item.token +
                          waTemplateDraft.slice(end);
                        setWaTemplateDraft(next);
                        window.requestAnimationFrame(() => {
                          textarea.focus();
                          const pos = start + item.token.length;
                          textarea.setSelectionRange(pos, pos);
                        });
                      }}
                      className="px-2.5 py-1 rounded-lg bg-primary-fixed hover:bg-primary/15 text-on-primary-fixed text-[11px] font-semibold transition-colors"
                    >
                      + {item.label} <span className="font-mono opacity-75">{item.token}</span>
                    </button>
                  ))}
                </div>

                <textarea
                  ref={waTemplateRef}
                  id="admin-wa-template"
                  rows={9}
                  required
                  value={waTemplateDraft}
                  onChange={(e) => setWaTemplateDraft(e.target.value)}
                  placeholder="Escribe el mensaje que verán y enviarán tus clientes al confirmar su pedido..."
                  className="w-full bg-surface-container-low rounded-xl px-3.5 py-2.5 text-xs sm:text-sm text-on-surface border border-outline-variant/25 focus:outline-none focus:ring-2 focus:ring-primary leading-relaxed font-sans"
                />
              </div>

              <div className="flex justify-end pt-1">
                <button
                  type="submit"
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-bold inline-flex items-center gap-1.5 shadow-sm transition-colors"
                >
                  <Check className="w-4 h-4" />
                  <span>Guardar configuración de WhatsApp</span>
                </button>
              </div>
            </form>

            {/* Live Order Message Preview */}
            <div className="lg:col-span-5 bg-surface-container-lowest rounded-2xl p-4 sm:p-5 border border-outline-variant/20 shadow-xs space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/15">
                <div className="flex items-center gap-2">
                  <span className="w-8 h-8 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center">
                    <MessageCircle className="w-4 h-4" />
                  </span>
                  <div>
                    <h4 className="text-xs font-bold text-on-surface">
                      Vista previa del pedido
                    </h4>
                    <p className="text-[11px] text-outline">
                      Destino: +{formatWhatsappDigits(waPhoneDraft)}
                    </p>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-md bg-secondary-container/60 text-on-secondary-container text-[10px] font-bold">
                  En vivo
                </span>
              </div>

              <div className="bg-surface-container-low rounded-xl p-3.5 border border-outline-variant/15">
                <pre className="whitespace-pre-wrap font-sans text-xs text-on-surface leading-relaxed">
                  {buildOrderWhatsappMessage(waTemplateDraft, {
                    orderId: 'CC-4829',
                    customerName: 'Salón Sofía Martínez',
                    phone: '+57 312 849 2011',
                    city: 'Ibagué, Tolima',
                    address: 'Cra 5 # 37-20 Local 4',
                    notes: 'Entregar en horario de la tarde',
                    itemsSummary:
                      '• 2x Tratamiento Plex Reconstructor Pro - $89.800\n• 1x Kit Keratina Alisado Pro - $115.000',
                    subtotal: '$204.800',
                    discount: '-$30.720',
                    total: '$174.080',
                    paymentMethod: 'Asesor Comercial WhatsApp',
                  })}
                </pre>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* MODAL: NUEVO PRODUCTO */}
      {showNewProductModal && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-surface-container-lowest w-full max-w-lg rounded-t-2xl sm:rounded-2xl p-5 sm:p-6 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
              <h3 className="font-display text-lg font-bold text-on-surface">Nuevo Producto</h3>
              <button
                type="button"
                aria-label="Cerrar modal"
                onClick={() => setShowNewProductModal(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleCreateProductSubmit} className="space-y-4 pt-4">
              {/* Upload from Computer + Live Preview */}
              <div className="space-y-2.5">
                <label className="text-xs font-bold text-on-surface-variant block">
                  Imagen del Catálogo
                </label>

                <input
                  ref={fileInputRef}
                  id="product-image-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  className="sr-only"
                  onChange={(e) => handleImageFile(e.target.files?.[0])}
                />

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(true);
                  }}
                  onDragLeave={() => setIsDraggingImage(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDraggingImage(false);
                    handleImageFile(e.dataTransfer.files?.[0]);
                  }}
                  className={`rounded-2xl border-2 border-dashed p-3.5 transition-colors flex items-center gap-3.5 ${
                    isDraggingImage
                      ? 'border-primary bg-primary-fixed/30'
                      : 'border-outline-variant/45 bg-surface-container-low'
                  }`}
                >
                  <div className="w-20 h-20 rounded-xl overflow-hidden bg-surface-container shrink-0 border border-outline-variant/20">
                    <ProductImage
                      src={newImage}
                      alt="Vista previa del producto"
                      className="w-full h-full object-cover"
                    />
                  </div>

                  <div className="flex-1 min-w-0 space-y-1.5">
                    <p className="text-xs font-semibold text-on-surface truncate">
                      {uploadedFileName
                        ? `Archivo: ${uploadedFileName}`
                        : 'Sube una fotografía desde tu ordenador'}
                    </p>
                    <p className="text-[11px] text-outline">
                      JPG, PNG o WEBP (arrastra aquí o selecciona un archivo)
                    </p>

                    <div className="flex flex-wrap items-center gap-2 pt-0.5">
                      <label
                        htmlFor="product-image-upload"
                        className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary hover:bg-primary-container text-on-primary text-xs font-bold transition-colors"
                      >
                        {uploadingImage ? (
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <Upload className="w-3.5 h-3.5" />
                        )}
                        <span>{uploadedFileName ? 'Cambiar foto' : 'Subir desde ordenador'}</span>
                      </label>

                      {uploadedFileName && (
                        <button
                          type="button"
                          onClick={() => {
                            setNewImage(PRODUCT_IMAGES.plexPro);
                            setUploadedFileName(null);
                            setUploadError(null);
                          }}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-surface-container text-on-surface-variant text-[11px] font-semibold hover:text-on-surface"
                        >
                          <ImagePlus className="w-3.5 h-3.5" />
                          <span>Usar base</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                {uploadError && (
                  <p className="text-xs font-semibold text-error flex items-center gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{uploadError}</span>
                  </p>
                )}

                <div>
                  <span className="text-[11px] font-medium text-outline block mb-1.5">
                    O selecciona una foto de estudio rápida:
                  </span>
                  <div className="grid grid-cols-6 gap-2">
                    {Object.entries(PRODUCT_IMAGES).map(([key, imgUrl]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => {
                          setNewImage(imgUrl);
                          setUploadedFileName(null);
                          setUploadError(null);
                        }}
                        className={`aspect-square rounded-lg overflow-hidden border-2 ${
                          newImage === imgUrl
                            ? 'border-primary'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <ProductImage src={imgUrl} alt={key} className="w-full h-full object-cover" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                  Nombre comercial
                </label>
                <input
                  type="text"
                  required
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ej. Sérum Ácido Hialurónico 2% Ultra"
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                    Referencia / SKU
                  </label>
                  <input
                    type="text"
                    required
                    value={newSku}
                    onChange={(e) => setNewSku(e.target.value)}
                    placeholder="LP-SER-001"
                    className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                    Marca
                  </label>
                  <input
                    type="text"
                    value={newBrand}
                    onChange={(e) => setNewBrand(e.target.value)}
                    className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                  Categoría
                </label>
                <select
                  value={newCat}
                  onChange={(e) => setNewCat(e.target.value)}
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none"
                >
                  {categories.map((c) => (
                    <option key={c.id} value={c.name}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                    Precio Mayorista (COP)
                  </label>
                  <input
                    type="number"
                    required
                    min={1000}
                    value={newPrice}
                    onChange={(e) => setNewPrice(e.target.value)}
                    placeholder="45000"
                    className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                    Precio Anterior (Opcional)
                  </label>
                  <input
                    type="number"
                    value={newRetail}
                    onChange={(e) => setNewRetail(e.target.value)}
                    placeholder="60000"
                    className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                    Stock Inicial (Unid.)
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={newStock}
                    onChange={(e) => setNewStock(e.target.value)}
                    className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                    Estado Inicial
                  </label>
                  <select
                    value={newEnabled ? 'disponible' : 'pausado'}
                    onChange={(e) => setNewEnabled(e.target.value === 'disponible')}
                    className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none"
                  >
                    <option value="disponible">Disponible</option>
                    <option value="pausado">Pausado</option>
                  </select>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowNewProductModal(false)}
                  className="flex-1 min-h-[44px] bg-surface-container text-on-surface py-2.5 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[44px] bg-primary hover:bg-primary-container text-on-primary py-2.5 rounded-xl text-xs font-bold shadow-sm"
                >
                  Guardar Producto
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: NUEVA CATEGORÍA */}
      {showNewCategoryModal && (
        <div className="fixed inset-0 z-50 bg-inverse-surface/50 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-t-2xl sm:rounded-2xl p-5 shadow-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-outline-variant/20">
              <h3 className="font-display text-lg font-bold text-on-surface">Nueva Categoría</h3>
              <button
                type="button"
                aria-label="Cerrar modal"
                onClick={() => setShowNewCategoryModal(false)}
                className="w-8 h-8 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateCategorySubmit} className="space-y-4 pt-4">
              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                  Nombre de Categoría *
                </label>
                <input
                  type="text"
                  required
                  value={newCatName}
                  onChange={(e) => setNewCatName(e.target.value)}
                  placeholder="Ej. Depilación & Ceras"
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div>
                <label className="text-xs font-bold text-on-surface-variant mb-1 block">
                  Nombre corto para carrusel (opcional)
                </label>
                <input
                  type="text"
                  value={newCatShortName}
                  onChange={(e) => setNewCatShortName(e.target.value)}
                  placeholder="Ej. Depilación"
                  className="w-full bg-surface-container px-3.5 py-2.5 rounded-xl text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
                />
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-on-surface-variant">
                    Imagen de Categoría
                  </label>
                  <input
                    ref={newCatFileRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => handleCatImageUpload(e.target.files?.[0], 'create')}
                  />
                  <button
                    type="button"
                    disabled={newCatUploading}
                    onClick={() => newCatFileRef.current?.click()}
                    className="text-xs font-bold text-primary hover:underline inline-flex items-center gap-1"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>{newCatUploading ? 'Cargando...' : 'Subir foto del ordenador'}</span>
                  </button>
                </div>

                <div className="flex items-center gap-3 bg-surface-container-low p-2.5 rounded-xl border border-outline-variant/20">
                  <div className="w-12 h-12 rounded-lg overflow-hidden bg-surface-container shrink-0">
                    <ProductImage
                      src={newCatImage}
                      alt="Vista previa de categoría"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <p className="text-xs text-on-surface-variant">
                    Elige una imagen de muestra o sube una foto personalizada desde tu ordenador.
                  </p>
                </div>

                <div className="grid grid-cols-5 gap-2 pt-1">
                  {Object.entries(PRODUCT_IMAGES)
                    .slice(0, 5)
                    .map(([key, imgUrl]) => (
                      <button
                        key={key}
                        type="button"
                        onClick={() => setNewCatImage(imgUrl)}
                        className={`aspect-square rounded-lg overflow-hidden border-2 transition-all ${
                          newCatImage === imgUrl
                            ? 'border-primary ring-2 ring-primary/25'
                            : 'border-transparent opacity-70 hover:opacity-100'
                        }`}
                      >
                        <ProductImage src={imgUrl} alt={key} className="w-full h-full object-cover" />
                      </button>
                    ))}
                </div>
              </div>

              <div className="flex items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setShowNewCategoryModal(false)}
                  className="flex-1 min-h-[42px] bg-surface-container text-on-surface py-2.5 rounded-xl text-xs font-bold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  className="flex-1 min-h-[42px] bg-primary text-on-primary py-2.5 rounded-xl text-xs font-bold shadow-sm"
                >
                  Guardar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
