import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Barcode,
  Check,
  ChevronRight,
  Copy,
  Flame,
  Headset,
  MapPin,
  MessageCircle,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Tag,
  Timer,
  Truck,
} from 'lucide-react';
import { buildWhatsappUrl, formatCompactCOP, useLumina } from '../store/LuminaContext';
import { ProductImage } from '../components/ProductImage';

export function HomeView() {
  const { products, categories, heroSlides, whatsappConfig, navigate, addToCart, showToast } = useLumina();
  const [searchTerm, setSearchTerm] = useState('');
  const [heroIndex, setHeroIndex] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(16339);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [addedId, setAddedId] = useState<string | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    if (heroIndex >= heroSlides.length) {
      setHeroIndex(0);
    }
  }, [heroIndex, heroSlides.length]);

  const formatTimer = (totalSecs: number) => {
    const h = Math.floor(totalSecs / 3600);
    const m = Math.floor((totalSecs % 3600) / 60);
    const s = totalSecs % 60;
    return [h, m, s].map((n) => String(n).padStart(2, '0')).join(':');
  };

  const visibleProducts = products.filter((p) => p.visible && p.enabled);
  const flashDeals = visibleProducts.filter((p) => p.isFlashDeal);
  const featuredProducts = visibleProducts.filter((p) => p.isFeatured).slice(0, 4);

  const activeSlide = heroSlides[heroIndex] ?? heroSlides[0];
  const slideWaPhone = activeSlide?.whatsapp?.trim() || whatsappConfig.phoneNumber;
  const slideWaHref = slideWaPhone
    ? buildWhatsappUrl(
        slideWaPhone,
        `Hola Centro Cosmeticos, vi el anuncio "${activeSlide.title}" y deseo más información.`,
      )
    : null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigate('catalogo', { filter: { search: searchTerm.trim() } });
  };

  const handleCopyCoupon = (code: string) => {
    if (navigator.clipboard) {
      navigator.clipboard.writeText(code).catch(() => {});
    }
    setCopiedCode(code);
    showToast(`Cupón copiado: ${code}`);
    window.setTimeout(() => setCopiedCode(null), 1800);
  };

  const handleQuickAdd = (productId: string) => {
    const product = products.find((p) => p.id === productId);
    if (!product) return;
    addToCart({
      productId: product.id,
      name: product.name,
      brand: product.brand,
      category: product.category,
      sku: product.sku,
      price: product.price,
      stock: product.stock,
      image: product.image,
    });
    setAddedId(productId);
    window.setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-8 sm:space-y-10">
      {/* Search & Quick Filter Bar */}
      <section className="space-y-3">
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center gap-2 bg-surface-container-low p-1.5 rounded-2xl border border-outline-variant/25"
        >
          <div className="flex items-center flex-1 pl-3 min-w-0">
            <Search className="w-4 h-4 text-outline shrink-0 mr-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar por marca, SKU o tratamiento..."
              className="w-full bg-transparent text-sm text-on-surface placeholder:text-outline focus:outline-none min-h-[38px]"
            />
          </div>
          <button
            type="button"
            onClick={() => {
              setSearchTerm('LUM-CAP-0482');
              showToast('Escáner SKU detectado: LUM-CAP-0482', 'info');
            }}
            aria-label="Simular lectura de SKU"
            className="w-10 h-10 rounded-xl bg-surface-container-lowest text-on-surface flex items-center justify-center border border-outline-variant/20 hover:text-primary transition-colors shrink-0"
          >
            <Barcode className="w-4 h-4" />
          </button>
          <button
            type="submit"
            aria-label="Buscar en catálogo"
            className="h-10 px-4 rounded-xl bg-primary hover:bg-primary-container text-on-primary text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Filtrar</span>
          </button>
        </form>

        {/* Interactive Quick Filter Controls */}
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
          <button
            type="button"
            onClick={() => navigate('catalogo', { filter: { onlyOffers: true } })}
            className="px-4 py-2 rounded-lg bg-surface-container-lowest hover:bg-primary-fixed text-on-surface text-xs font-semibold border border-outline-variant/25 transition-colors whitespace-nowrap shrink-0"
          >
            Ofertas
          </button>
          <button
            type="button"
            onClick={() => navigate('catalogo', { filter: { onlyCombos: true } })}
            className="px-4 py-2 rounded-lg bg-surface-container-lowest hover:bg-primary-fixed text-on-surface text-xs font-semibold border border-outline-variant/25 transition-colors whitespace-nowrap shrink-0"
          >
            Combos
          </button>
        </div>
      </section>

      {/* Storefront Hero Section */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-primary via-primary-container to-surface-tint text-on-primary shadow-lg p-6 sm:p-8 lg:p-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center relative z-10">
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center gap-2 text-xs font-medium text-primary-fixed">
              <Truck className="w-4 h-4 text-secondary-container shrink-0" />
              <span>{activeSlide.kicker}</span>
            </div>

            <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight leading-tight text-balance">
              {activeSlide.title}
            </h1>

            <p className="text-sm sm:text-base text-primary-fixed/95 max-w-xl leading-relaxed">
              {activeSlide.subtitle}
            </p>

            {/* Coupon Voucher Strip (only shown if slide has a coupon) */}
            {activeSlide.coupon.trim().length > 0 && (
              <div className="bg-surface-container-lowest/15 backdrop-blur-md rounded-xl p-3 flex items-center justify-between gap-4 max-w-md border border-white/15">
                <div className="flex items-center gap-3 min-w-0">
                  <Tag className="w-5 h-5 text-secondary-container shrink-0" />
                  <div className="min-w-0">
                    <span className="block text-[11px] font-semibold uppercase tracking-wider text-primary-fixed">
                      Cupón Promocional
                    </span>
                    <span className="font-mono text-sm sm:text-base font-bold tracking-wider text-secondary-container">
                      {activeSlide.coupon}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCoupon(activeSlide.coupon)}
                  className="min-h-[36px] px-3 py-1.5 rounded-lg bg-secondary-container text-on-secondary-container text-xs font-bold flex items-center gap-1.5 hover:opacity-90 active:scale-95 transition-all whitespace-nowrap shrink-0"
                >
                  {copiedCode === activeSlide.coupon ? (
                    <>
                      <Check className="w-3.5 h-3.5" />
                      <span>Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigate('catalogo')}
                  className="inline-flex items-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-secondary-container text-on-secondary-container text-sm font-bold shadow-md hover:opacity-95 active:scale-95 transition-all whitespace-nowrap shrink-0"
                >
                  <span>{activeSlide.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>

                {slideWaHref && slideWaPhone && (
                  <a
                    href={slideWaHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-[44px] px-4 py-2.5 rounded-xl bg-surface-container-lowest/15 hover:bg-surface-container-lowest/25 border border-white/25 text-white text-sm font-bold backdrop-blur-md transition-all whitespace-nowrap shrink-0"
                  >
                    <MessageCircle className="w-4 h-4 text-secondary-container" />
                    <span>WhatsApp {slideWaPhone}</span>
                  </a>
                )}
              </div>

              <div className="flex items-center gap-2" role="tablist" aria-label="Diapositivas promocionales">
                {heroSlides.map((slide, idx) => (
                  <button
                    key={slide.id}
                    type="button"
                    aria-label={`Ver campaña ${idx + 1}`}
                    onClick={() => setHeroIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      heroIndex === idx
                        ? 'w-6 bg-secondary-container'
                        : 'w-2 bg-white/40 hover:bg-white/70'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          {/* Editorial Product Preview Cluster on Desktop */}
          <div className="hidden lg:grid lg:col-span-5 grid-cols-2 gap-3">
            {featuredProducts.slice(0, 2).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate('producto', { productId: item.id })}
                className="text-left bg-surface-container-lowest/12 backdrop-blur-md border border-white/15 rounded-xl p-3 hover:bg-surface-container-lowest/20 transition-colors"
              >
                <div className="aspect-square rounded-lg overflow-hidden bg-surface-container-lowest mb-2.5">
                  <ProductImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-primary-fixed truncate">
                  {item.brand}
                </p>
                <p className="text-xs font-semibold text-white line-clamp-1 mt-0.5">{item.name}</p>
                <p className="text-sm font-bold text-secondary-container tabular-nums mt-1">
                  {formatCompactCOP(item.price)}
                </p>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Categories Carousel */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-display text-xl sm:text-2xl font-semibold text-on-surface">
            Categorías Clave
          </h2>
          <button
            type="button"
            onClick={() => navigate('catalogo')}
            className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>Explorar todas</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        <div className="flex md:grid md:grid-cols-7 gap-3 overflow-x-auto no-scrollbar pb-1">
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => navigate('catalogo', { filter: { category: cat.name } })}
              className="flex flex-col items-center flex-shrink-0 w-22 md:w-auto p-2 rounded-xl hover:bg-surface-container-low transition-colors group"
            >
              <div className="w-16 h-16 rounded-full p-1 bg-surface-container-lowest border border-outline-variant/25 overflow-hidden group-hover:border-primary/40 transition-colors">
                <ProductImage
                  src={cat.image}
                  alt={cat.name}
                  className="w-full h-full object-cover rounded-full"
                />
              </div>
              <span className="text-xs font-semibold text-on-surface text-center mt-2 line-clamp-2 leading-tight">
                {cat.shortName}
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Ofertas Relámpago */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-on-surface">
              Ofertas Relámpago
            </h2>
            <p className="text-xs sm:text-sm text-outline mt-0.5">
              Precios de liquidación por lote para mayoristas registrados
            </p>
          </div>
          <div className="inline-flex items-center gap-1.5 bg-surface-container-low px-3 py-1.5 rounded-lg border border-outline-variant/25 text-xs font-bold text-on-surface tabular-nums">
            <Timer className="w-4 h-4 text-tertiary" />
            <span>{formatTimer(secondsLeft)}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {flashDeals.map((item) => {
            const soldPct = item.flashSoldPercent ?? 75;
            const isJustAdded = addedId === item.id;
            return (
              <div
                key={item.id}
                className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/20 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => navigate('producto', { productId: item.id })}
                    className="relative w-full aspect-4/3 rounded-xl overflow-hidden bg-surface-container-low mb-3 block"
                  >
                    <ProductImage
                      src={item.image}
                      alt={item.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                    <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-md bg-inverse-surface/85 text-inverse-on-surface text-[11px] font-semibold">
                      {item.packInfo}
                    </span>
                  </button>

                  <div className="flex items-center justify-between gap-2 text-xs text-outline">
                    <span className="font-bold uppercase tracking-wider text-primary truncate">
                      {item.brand}
                    </span>
                    <span className="font-semibold text-on-secondary-container whitespace-nowrap">
                      {item.flashBadge}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('producto', { productId: item.id })}
                    className="text-left block w-full mt-1"
                  >
                    <h3 className="font-semibold text-sm sm:text-base text-on-surface line-clamp-1 hover:text-primary transition-colors">
                      {item.name}
                    </h3>
                  </button>

                  <div className="flex items-baseline gap-2 mt-2 tabular-nums">
                    <span className="text-lg font-bold text-on-surface">
                      {formatCompactCOP(item.price)}
                    </span>
                    {item.retailPrice && (
                      <span className="text-xs line-through text-outline">
                        {formatCompactCOP(item.retailPrice)}
                      </span>
                    )}
                  </div>

                  <div className="mt-3 space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-tertiary font-semibold flex items-center gap-1">
                        <Flame className="w-3.5 h-3.5" />
                        <span>Quedan {item.stock} disponibles</span>
                      </span>
                      <span className="text-outline tabular-nums">{soldPct}% vendido</span>
                    </div>
                    <div className="w-full h-1.5 bg-surface-container-high rounded-full overflow-hidden">
                      <div
                        className="h-full bg-secondary-container rounded-full"
                        style={{ width: `${soldPct}%` }}
                      />
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={item.stock === 0}
                  onClick={() => handleQuickAdd(item.id)}
                  className={`w-full mt-4 min-h-[42px] py-2 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                    item.stock === 0
                      ? 'bg-surface-container-high text-outline cursor-not-allowed'
                      : isJustAdded
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-surface-container hover:bg-primary hover:text-on-primary text-on-surface'
                  }`}
                >
                  {item.stock === 0 ? (
                    <span>Agotado</span>
                  ) : isJustAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Agregado</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      <span>Agregar al Pedido</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Productos Destacados (2-col mobile, 4-col desktop) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-on-surface">
              Productos Destacados
            </h2>
            <p className="text-xs sm:text-sm text-outline mt-0.5">
              Favoritos en salones y alta cosmética profesional
            </p>
          </div>
          <button
            type="button"
            onClick={() => navigate('catalogo')}
            className="text-xs sm:text-sm font-semibold text-primary hover:underline flex items-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>Ver catálogo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
          {featuredProducts.map((product) => {
            const isLow = product.stock > 0 && product.stock <= 5;
            const isOut = product.stock === 0;
            const isJustAdded = addedId === product.id;

            return (
              <div
                key={product.id}
                className="bg-surface-container-lowest rounded-2xl p-3 sm:p-4 border border-outline-variant/20 shadow-xs hover:shadow-md transition-all flex flex-col justify-between"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => navigate('producto', { productId: product.id })}
                    className="relative w-full aspect-square rounded-xl overflow-hidden bg-surface-container-low mb-3 block"
                  >
                    <ProductImage
                      src={product.image}
                      alt={product.name}
                      className="w-full h-full object-cover hover:scale-105 transition-transform duration-300"
                    />
                  </button>

                  <div className="flex items-center justify-between gap-2 text-[11px] text-outline">
                    <span className="font-bold uppercase tracking-wider truncate">
                      {product.brand}
                    </span>
                    <span
                      className={`font-semibold whitespace-nowrap ${
                        isOut ? 'text-error' : isLow ? 'text-tertiary' : 'text-secondary'
                      }`}
                    >
                      {isOut ? 'Agotado' : isLow ? 'Pocas uds.' : 'Disponible'}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate('producto', { productId: product.id })}
                    className="text-left block w-full mt-1"
                  >
                    <h3 className="text-sm font-semibold text-on-surface line-clamp-2 leading-snug hover:text-primary transition-colors">
                      {product.name}
                    </h3>
                  </button>

                  <div className="mt-2.5">
                    <span className="text-[11px] text-outline block">Precio por unidad B2B</span>
                    <div className="flex items-baseline gap-2 mt-0.5 tabular-nums">
                      <span className="text-base sm:text-lg font-bold text-on-surface">
                        {formatCompactCOP(product.price)}
                      </span>
                      {product.retailPrice && (
                        <span className="text-xs line-through text-outline">
                          {formatCompactCOP(product.retailPrice)}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isOut}
                  onClick={() => handleQuickAdd(product.id)}
                  className={`w-full mt-3 min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                    isOut
                      ? 'bg-surface-container-high text-outline cursor-not-allowed'
                      : isJustAdded
                        ? 'bg-secondary-container text-on-secondary-container'
                        : 'bg-primary hover:bg-primary-container text-on-primary'
                  }`}
                >
                  {isJustAdded ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>Listo</span>
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="w-4 h-4" />
                      <span>{isOut ? 'Agotado' : 'Añadir'}</span>
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Personalized Advisory + Local & Shipping Guarantees */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        <div className="lg:col-span-7 bg-surface-container-low rounded-2xl p-5 sm:p-6 border border-outline-variant/20 flex items-start gap-4">
          <div className="w-12 h-12 rounded-xl bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
            <Headset className="w-6 h-6" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              Atención Personalizada
            </span>
            <h3 className="font-display text-lg sm:text-xl font-semibold text-on-surface mt-0.5">
              ¿Necesitas asesoría para tu pedido?
            </h3>
            <p className="text-sm text-on-surface-variant mt-1 leading-relaxed">
              Chatea directamente con nuestro equipo de Centro Cosmeticos para recibir recomendaciones de productos, cotizaciones y acompañamiento personalizado.
            </p>
            <div className="mt-4">
              <a
                href={buildWhatsappUrl(
                  whatsappConfig.phoneNumber,
                  'Hola Centro Cosmeticos, deseo atención personalizada',
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-xs sm:text-sm font-bold hover:opacity-95 transition-opacity whitespace-nowrap"
              >
                <MessageCircle className="w-4 h-4" />
                <span>Hablar por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 grid grid-cols-3 gap-3">
          <div className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/20 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary mb-2">
              <Truck className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-on-surface">Envíos Nacionales</span>
            <span className="text-[11px] text-outline mt-0.5 leading-tight">
              Despachos a toda Colombia
            </span>
          </div>
          <div className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/20 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary mb-2">
              <MapPin className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-on-surface">Ubicados en Ibagué</span>
            <span className="text-[11px] text-outline mt-0.5 leading-tight">
              Tolima · Entrega segura
            </span>
          </div>
          <a
            href={buildWhatsappUrl(
              whatsappConfig.phoneNumber,
              'Hola Centro Cosmeticos, tengo una consulta',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/20 hover:border-primary/35 transition-colors flex flex-col items-center justify-center text-center"
          >
            <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-primary mb-2">
              <MessageCircle className="w-5 h-5" />
            </div>
            <span className="text-xs font-bold text-on-surface">Atención por WhatsApp</span>
            <span className="text-[11px] text-outline mt-0.5 leading-tight">
              Respuesta rápida directa
            </span>
          </a>
        </div>
      </section>
    </div>
  );
}
