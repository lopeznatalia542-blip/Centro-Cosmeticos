import { useEffect, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  FlaskConical,
  Heart,
  Leaf,
  MessageCircle,
  Minus,
  Plus,
  Share2,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  Sparkles,
  Zap,
} from 'lucide-react';
import { buildWhatsappUrl, formatCOP, formatCompactCOP, useLumina } from '../store/LuminaContext';
import { ProductImage } from '../components/ProductImage';

export function ProductDetailView() {
  const {
    products,
    selectedProductId,
    favorites,
    whatsappConfig,
    navigate,
    addToCart,
    toggleFavorite,
    showToast,
  } = useLumina();

  const product = products.find((p) => p.id === selectedProductId) ?? products[0];
  const variants = product.variants ?? [];

  const [selectedVariantIdx, setSelectedVariantIdx] = useState(variants.length > 1 ? 1 : 0);
  const [activeImageIdx, setActiveImageIdx] = useState(0);
  const [qty, setQty] = useState(1);
  const [openAccordion, setOpenAccordion] = useState<string | null>('desc');
  const [justAdded, setJustAdded] = useState(false);

  useEffect(() => {
    setSelectedVariantIdx(variants.length > 1 ? 1 : 0);
    setActiveImageIdx(0);
    setQty(1);
    setOpenAccordion('desc');
  }, [product.id, variants.length]);

  const activeVariant = variants[selectedVariantIdx];
  const activePrice = activeVariant ? activeVariant.price : product.price;
  const activeRetail = activeVariant ? activeVariant.retailPrice : product.retailPrice;
  const activeStock = activeVariant ? activeVariant.stock : product.stock;
  const activeLabel = activeVariant ? activeVariant.label : product.packInfo;

  const gallery =
    product.gallery && product.gallery.length > 0
      ? product.gallery
      : [product.image, ...products.filter((p) => p.id !== product.id).slice(0, 3).map((p) => p.image)];

  const isFav = favorites.includes(product.id);
  const discountPct =
    activeRetail && activeRetail > activePrice
      ? Math.round(((activeRetail - activePrice) / activeRetail) * 100)
      : null;

  const complementaryProducts = (product.complementaryIds ?? [])
    .map((id) => products.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  const handleAdjustQty = (delta: number) => {
    const next = qty + delta;
    if (next < 1) return;
    if (next > activeStock) {
      showToast(`Solo quedan ${activeStock} unidades disponibles`, 'warning');
      return;
    }
    setQty(next);
  };

  const handleAdd = () => {
    addToCart(
      {
        productId: product.id,
        variantId: activeVariant?.id,
        variantLabel: activeVariant?.label,
        name: activeVariant ? `${product.name} (${activeVariant.label})` : product.name,
        brand: product.brand,
        category: product.category,
        sku: product.sku,
        price: activePrice,
        stock: activeStock,
        image: product.image,
      },
      qty,
    );
    setJustAdded(true);
    window.setTimeout(() => setJustAdded(false), 1200);
  };

  const handleShare = async () => {
    const shareText = `${product.name} — ${formatCOP(activePrice)} en Centro Cosmeticos`;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: shareText,
          url: window.location.href,
        });
        return;
      } catch {
        // fallback to clipboard
      }
    }
    if (navigator.clipboard) {
      navigator.clipboard.writeText(window.location.href).catch(() => {});
    }
    showToast('Enlace de ficha técnica copiado al portapapeles', 'info');
  };

  const waUrl = buildWhatsappUrl(
    whatsappConfig.phoneNumber,
    `Hola Centro Cosmeticos, deseo comprar ${qty} unidad(es) de ${product.name} (${activeLabel}) al precio de ${formatCOP(activePrice)}.`,
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-8">
      {/* Contextual Top Meta & Share/Favorite Row */}
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-primary min-w-0">
          <button
            type="button"
            onClick={() => navigate('catalogo', { filter: { category: product.category } })}
            className="hover:underline truncate"
          >
            {product.category}
          </button>
          <ChevronRight className="w-3.5 h-3.5 shrink-0 text-outline" />
          <span className="text-on-surface-variant truncate">{product.subcategory}</span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            aria-label="Compartir ficha"
            onClick={handleShare}
            className="w-10 h-10 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors"
          >
            <Share2 className="w-4 h-4" />
          </button>
          <button
            type="button"
            aria-label="Guardar en favoritos"
            onClick={() => toggleFavorite(product.id)}
            className="w-10 h-10 rounded-full bg-surface-container hover:bg-surface-container-high text-on-surface flex items-center justify-center transition-colors"
          >
            <Heart className={`w-4 h-4 ${isFav ? 'fill-error text-error' : ''}`} />
          </button>
        </div>
      </div>

      {/* Main 2-Column Split: Gallery Left + Contiguous Purchase Module Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start">
        {/* Left: Visual Gallery */}
        <div className="lg:col-span-6 lg:sticky lg:top-24 space-y-3">
          <div className="relative w-full aspect-square rounded-2xl bg-surface-container-low overflow-hidden border border-outline-variant/20 shadow-sm">
            <ProductImage
              src={gallery[activeImageIdx] ?? product.image}
              alt={product.name}
              className="w-full h-full object-cover"
            />
            <div className="absolute bottom-3 right-3 px-3 py-1 rounded-lg bg-surface-container-lowest/90 backdrop-blur-md text-on-surface text-xs font-semibold flex items-center gap-1.5 shadow-xs">
              <ShieldCheck className="w-4 h-4 text-primary" />
              <span>Grado Salón</span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
            {gallery.map((imgUrl, idx) => (
              <button
                key={`${imgUrl}-${idx}`}
                type="button"
                onClick={() => setActiveImageIdx(idx)}
                className={`relative shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden bg-surface-container-low transition-all ${
                  activeImageIdx === idx
                    ? 'ring-2 ring-primary ring-offset-2 ring-offset-surface'
                    : 'opacity-75 hover:opacity-100'
                }`}
              >
                <ProductImage
                  src={imgUrl}
                  alt={`${product.name} vista ${idx + 1}`}
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-6 space-y-5">
          {/* Header & SKU */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2 text-xs text-on-surface-variant">
              <span className="font-bold uppercase tracking-wider">{product.brand}</span>
              <span className="font-mono bg-surface-container-high px-2 py-0.5 rounded text-on-surface">
                SKU: {product.sku}
              </span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface leading-tight text-balance">
              {product.name}
            </h1>
          </div>

          {/* Pricing Card */}
          <div className="p-4 sm:p-5 rounded-2xl bg-surface-container-lowest border border-outline-variant/20 shadow-xs space-y-2">
            <div className="flex items-baseline gap-3 flex-wrap tabular-nums">
              <span className="font-display text-2xl sm:text-3xl font-bold text-primary">
                {formatCOP(activePrice)}
              </span>
              {activeRetail && (
                <span className="text-sm sm:text-base text-on-surface-variant line-through">
                  {formatCOP(activeRetail)}
                </span>
              )}
              {discountPct !== null && (
                <span className="text-xs font-bold text-on-secondary-container bg-secondary-container px-2.5 py-0.5 rounded-md">
                  -{discountPct}% Ahorro B2B
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-on-surface-variant flex items-center gap-1.5">
              <Award className="w-4 h-4 text-secondary shrink-0" />
              <span>Tarifa mayorista para salones y profesionales verificados.</span>
            </p>
          </div>

          {/* Real-Time Availability Widget */}
          <div className="p-4 rounded-2xl bg-surface-container-low flex items-center justify-between gap-3">
            <div>
              <p
                className={`text-xs font-bold uppercase tracking-wider ${
                  activeStock === 0
                    ? 'text-error'
                    : activeStock <= 5
                      ? 'text-tertiary'
                      : 'text-secondary'
                }`}
              >
                {activeStock === 0
                  ? 'AGOTADO TEMPORALMENTE'
                  : activeStock <= 5
                    ? 'QUEDAN POCAS UNIDADES'
                    : 'DISPONIBLE EN BODEGA'}
              </p>
              <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5 tabular-nums">
                <strong className="text-on-surface">{activeStock} unidades</strong> listas para despacho
              </p>
            </div>
            <span className="px-2.5 py-1.5 rounded-lg bg-surface-container-high text-on-surface text-xs font-semibold flex items-center gap-1 shrink-0">
              <Zap className="w-3.5 h-3.5 text-primary" />
              <span>Despacho 24h</span>
            </span>
          </div>

          {/* Presentation Variants */}
          {variants.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between text-sm">
                <span className="font-semibold text-on-surface">Seleccionar Presentación</span>
                <span className="text-xs font-bold text-primary">{activeLabel}</span>
              </div>
              <div className="grid grid-cols-3 gap-2.5">
                {variants.map((variant, idx) => {
                  const selected = idx === selectedVariantIdx;
                  return (
                    <button
                      key={variant.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariantIdx(idx);
                        if (qty > variant.stock) setQty(Math.max(1, variant.stock));
                      }}
                      className={`p-3 rounded-xl text-center transition-all flex flex-col items-center gap-0.5 border ${
                        selected
                          ? 'bg-primary-fixed text-on-primary-fixed border-primary/40 shadow-xs'
                          : 'bg-surface-container-lowest hover:bg-surface-container text-on-surface border-outline-variant/25'
                      }`}
                    >
                      <span className="text-xs sm:text-sm font-bold">{variant.label}</span>
                      <span className="text-[11px] opacity-85">{variant.subtitle}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Wholesale Quantity Stepper */}
          <div className="p-4 rounded-2xl bg-surface-container-lowest border border-outline-variant/20 flex items-center justify-between gap-4">
            <div>
              <span className="text-sm font-semibold text-on-surface block">
                Cantidad Mayorista
              </span>
              <span className="text-xs text-on-surface-variant tabular-nums">
                Máx. disponible: {activeStock} unid.
              </span>
            </div>
            <div className="flex items-center gap-1.5 bg-surface-container rounded-xl p-1">
              <button
                type="button"
                aria-label="Restar una unidad"
                disabled={qty <= 1 || activeStock === 0}
                onClick={() => handleAdjustQty(-1)}
                className="w-9 h-9 rounded-lg bg-surface-container-lowest text-on-surface flex items-center justify-center disabled:opacity-40 hover:bg-surface-variant transition-colors"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-10 text-center text-base font-bold text-on-surface tabular-nums select-none">
                {activeStock === 0 ? 0 : qty}
              </span>
              <button
                type="button"
                aria-label="Sumar una unidad"
                disabled={activeStock === 0}
                onClick={() => handleAdjustQty(1)}
                className="w-9 h-9 rounded-lg bg-surface-container-lowest text-on-surface flex items-center justify-center disabled:opacity-40 hover:bg-surface-variant transition-colors"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Primary Purchase CTAs */}
          <div className="flex flex-col sm:flex-row gap-3">
            <button
              type="button"
              disabled={activeStock === 0}
              onClick={handleAdd}
              className={`flex-1 min-h-[48px] py-3 px-5 rounded-xl text-sm font-bold flex items-center justify-center gap-2 shadow-sm transition-all whitespace-nowrap ${
                activeStock === 0
                  ? 'bg-surface-container-high text-outline cursor-not-allowed'
                  : justAdded
                    ? 'bg-secondary text-on-secondary'
                    : 'bg-primary hover:bg-primary-container text-on-primary'
              }`}
            >
              {justAdded ? (
                <>
                  <Check className="w-5 h-5" />
                  <span>Agregado al Carrito</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-5 h-5" />
                  <span className="tabular-nums">
                    Agregar ({qty}) · {formatCompactCOP(activePrice * qty)}
                  </span>
                </>
              )}
            </button>

            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="sm:w-auto min-h-[48px] py-3 px-5 rounded-xl bg-secondary-container text-on-secondary-container text-sm font-bold flex items-center justify-center gap-2 hover:opacity-95 transition-opacity whitespace-nowrap"
            >
              <MessageCircle className="w-5 h-5" />
              <span>Comprar por WhatsApp</span>
            </a>
          </div>

          {/* Technical Information Accordions */}
          <div className="space-y-2.5 pt-2">
            {/* Descripción */}
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/20 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'desc' ? null : 'desc')}
                className="w-full p-4 flex items-center justify-between text-left"
              >
                <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-primary" />
                  <span>Descripción Completa</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform ${
                    openAccordion === 'desc' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'desc' && (
                <div className="px-4 pb-4 text-sm text-on-surface-variant leading-relaxed">
                  {product.description}
                </div>
              )}
            </div>

            {/* Beneficios */}
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/20 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'benefits' ? null : 'benefits')}
                className="w-full p-4 flex items-center justify-between text-left"
              >
                <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-primary" />
                  <span>Características y Beneficios</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform ${
                    openAccordion === 'benefits' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'benefits' && (
                <div className="px-4 pb-4 space-y-2.5">
                  {product.benefits.map((b) => (
                    <div key={b.title} className="flex items-start gap-2 text-sm text-on-surface-variant">
                      <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                      <p>
                        <strong className="text-on-surface">{b.title}:</strong> {b.detail}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Modo de uso */}
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/20 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'usage' ? null : 'usage')}
                className="w-full p-4 flex items-center justify-between text-left"
              >
                <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
                  <FlaskConical className="w-4 h-4 text-primary" />
                  <span>Modo de Uso Profesional</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform ${
                    openAccordion === 'usage' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'usage' && (
                <ol className="px-4 pb-4 space-y-2.5 text-sm text-on-surface-variant">
                  {product.usageSteps.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-surface-container-high text-primary font-bold flex items-center justify-center text-xs shrink-0 mt-0.5 tabular-nums">
                        {i + 1}
                      </span>
                      <span>{step}</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>

            {/* Ingredientes */}
            <div className="rounded-xl bg-surface-container-lowest border border-outline-variant/20 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenAccordion(openAccordion === 'ingredients' ? null : 'ingredients')}
                className="w-full p-4 flex items-center justify-between text-left"
              >
                <span className="text-sm font-semibold text-on-surface flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-primary" />
                  <span>Ingredientes Activos</span>
                </span>
                <ChevronDown
                  className={`w-4 h-4 text-on-surface-variant transition-transform ${
                    openAccordion === 'ingredients' ? 'rotate-180' : ''
                  }`}
                />
              </button>
              {openAccordion === 'ingredients' && (
                <div className="px-4 pb-4 text-sm text-on-surface-variant">
                  {product.activeIngredients.join(' · ')}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Complementary Routine Section */}
      {complementaryProducts.length > 0 && (
        <section className="space-y-4 pt-4 border-t border-outline-variant/25">
          <div>
            <h2 className="font-display text-xl font-semibold text-on-surface">
              Completa tu rutina de salón
            </h2>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              Sinergia recomendada por educadores de marca
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {complementaryProducts.map((comp) => (
              <div
                key={comp.id}
                className="p-3.5 rounded-2xl bg-surface-container-lowest border border-outline-variant/20 flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => navigate('producto', { productId: comp.id })}
                    className="w-full aspect-4/3 rounded-xl bg-surface-container-low overflow-hidden mb-3 block"
                  >
                    <ProductImage
                      src={comp.image}
                      alt={comp.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </button>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
                    {comp.brand}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('producto', { productId: comp.id })}
                    className="text-left block w-full mt-0.5"
                  >
                    <h3 className="text-sm font-semibold text-on-surface line-clamp-1 hover:text-primary">
                      {comp.name}
                    </h3>
                  </button>
                  <p className="text-sm font-bold text-primary tabular-nums mt-1">
                    {formatCOP(comp.price)}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    addToCart({
                      productId: comp.id,
                      name: comp.name,
                      brand: comp.brand,
                      category: comp.category,
                      sku: comp.sku,
                      price: comp.price,
                      stock: comp.stock,
                      image: comp.image,
                    })
                  }
                  className="mt-3 w-full min-h-[38px] py-2 rounded-xl bg-surface-container hover:bg-surface-container-high text-on-surface text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <ShoppingCart className="w-3.5 h-3.5" />
                  <span>Añadir</span>
                </button>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
