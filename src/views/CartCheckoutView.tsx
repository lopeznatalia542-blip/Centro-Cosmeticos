import React, { useState } from 'react';
import {
  ArrowRight,
  BadgePercent,
  CheckCircle2,
  CreditCard,
  Landmark,
  Lock,
  Mail,
  MapPin,
  MessageCircle,
  Minus,
  Phone,
  Plus,
  Receipt,
  ShieldCheck,
  ShoppingBag,
  Trash2,
  Truck,
  User,
  Wallet,
} from 'lucide-react';
import {
  buildOrderWhatsappMessage,
  buildWhatsappUrl,
  formatCOP,
  useLumina,
} from '../store/LuminaContext';
import { ProductImage } from '../components/ProductImage';
import { Order } from '../types';

type PaymentChoice = 'transfer' | 'cards' | 'mercadopago';

export function CartCheckoutView() {
  const {
    cart,
    customer,
    appliedCoupon,
    storeOpen,
    whatsappConfig,
    navigate,
    updateCartQty,
    removeFromCart,
    updateCustomer,
    applyCoupon,
    placeOrder,
    showToast,
  } = useLumina();

  const [paymentChoice, setPaymentChoice] = useState<PaymentChoice>('transfer');
  const [couponInput, setCouponInput] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);
  const [confirmedWaMsg, setConfirmedWaMsg] = useState('');

  const subtotal = cart.reduce((acc, item) => acc + item.price * item.qty, 0);
  const totalUnits = cart.reduce((acc, item) => acc + item.qty, 0);
  const qualifiesWholesale = subtotal >= 120000 || appliedCoupon !== null;
  const discountVal = qualifiesWholesale ? Math.round(subtotal * 0.15) : 0;
  const total = subtotal - discountVal;

  const handleCouponSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    if (applyCoupon(couponInput)) {
      setCouponInput('');
    }
  };

  const validateCustomer = () => {
    if (!customer.name.trim() || !customer.phone.trim() || !customer.city.trim() || !customer.address.trim()) {
      showToast('Completa nombre, teléfono, ciudad y dirección de entrega', 'warning');
      return false;
    }
    return true;
  };

  const buildSnapshotMessage = (order: Order) => {
    const lines = order.items
      .map((it) => `• ${it.qty}x ${it.name} - ${formatCOP(it.price * it.qty)}`)
      .join('\n');
    const orderSubtotal = order.items.reduce((acc, it) => acc + it.price * it.qty, 0);
    const orderDiscount = Math.max(0, orderSubtotal - order.total);

    return buildOrderWhatsappMessage(whatsappConfig.orderMessageTemplate, {
      orderId: order.id,
      customerName: customer.name || order.customerName,
      phone: customer.phone,
      city: `${customer.city}, ${customer.dept}`,
      address: customer.address,
      notes: customer.notes,
      itemsSummary: lines,
      subtotal: formatCOP(orderSubtotal),
      discount: orderDiscount > 0 ? `-${formatCOP(orderDiscount)}` : formatCOP(0),
      total: formatCOP(order.total),
      paymentMethod: order.paymentMethod,
    });
  };

  const handleWhatsAppCheckout = async () => {
    if (cart.length === 0) {
      showToast('Tu bolsa está vacía', 'warning');
      return;
    }
    if (!storeOpen) {
      showToast('La tienda está pausada temporalmente por administración', 'warning');
      return;
    }
    if (!validateCustomer()) return;

    setIsProcessing(true);
    const order = await placeOrder('Asesor Comercial WhatsApp');
    setIsProcessing(false);
    if (!order) return;

    const msg = buildSnapshotMessage(order);
    setConfirmedWaMsg(msg);
    setConfirmedOrder(order);
  };

  const handleOnlineCheckout = async () => {
    if (cart.length === 0) {
      showToast('Tu bolsa está vacía', 'warning');
      return;
    }
    if (!storeOpen) {
      showToast('La tienda está pausada temporalmente por administración', 'warning');
      return;
    }
    if (!validateCustomer()) return;

    setIsProcessing(true);
    const labelMap: Record<PaymentChoice, string> = {
      transfer: 'Transferencia Bancolombia / PSE',
      cards: 'Tarjeta Crédito / Débito B2B',
      mercadopago: 'Mercado Pago Colombia',
    };

    const order = await placeOrder(labelMap[paymentChoice]);
    setIsProcessing(false);
    if (order) {
      setConfirmedWaMsg(buildSnapshotMessage(order));
      setConfirmedOrder(order);
    }
  };

  // Post-order confirmation receipt view
  if (confirmedOrder) {
    const confirmedWaUrl = buildWhatsappUrl(whatsappConfig.phoneNumber, confirmedWaMsg);
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-8 space-y-6">
        <div className="bg-surface-container-lowest rounded-2xl p-6 sm:p-8 border border-outline-variant/25 shadow-sm text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center mx-auto">
            <CheckCircle2 className="w-8 h-8" />
          </div>
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-primary">
              Pedido Registrado · #{confirmedOrder.id}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-on-surface mt-1">
              ¡Confirmamos tu orden!
            </h1>
            <p className="text-sm text-on-surface-variant mt-2 max-w-md mx-auto">
              Hemos registrado tu solicitud para <strong className="text-on-surface">{customer.email}</strong>. Envía ahora tu resumen por WhatsApp al <strong className="text-on-surface">{whatsappConfig.phoneNumber}</strong> para coordinar el despacho.
            </p>
          </div>

          <div className="bg-surface-container-low rounded-xl p-4 text-left space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Cliente / Salón</span>
              <span className="font-semibold text-on-surface">{confirmedOrder.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Destino</span>
              <span className="font-semibold text-on-surface">{confirmedOrder.city}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-on-surface-variant">Medio de Pago</span>
              <span className="font-semibold text-on-surface">{confirmedOrder.paymentMethod}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-outline-variant/25">
              <span className="font-bold text-on-surface">Total Liquidado</span>
              <span className="font-bold text-primary tabular-nums">{formatCOP(confirmedOrder.total)}</span>
            </div>
          </div>

          {confirmedWaMsg && (
            <div className="bg-surface-container-low rounded-xl p-4 text-left space-y-2.5 border border-outline-variant/20">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Mensaje de pedido para WhatsApp
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (navigator.clipboard) {
                      navigator.clipboard.writeText(confirmedWaMsg).catch(() => {});
                    }
                    showToast('Mensaje copiado al portapapeles', 'info');
                  }}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  Copiar texto
                </button>
              </div>
              <pre className="whitespace-pre-wrap font-sans text-xs text-on-surface-variant leading-relaxed bg-surface-container-lowest p-3 rounded-lg border border-outline-variant/15 max-h-48 overflow-y-auto">
                {confirmedWaMsg}
              </pre>
            </div>
          )}

          <div className="flex flex-col sm:flex-row gap-3 justify-center pt-1">
            <a
              href={confirmedWaUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-secondary-container hover:bg-secondary-fixed-dim text-on-secondary-container text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors shadow-xs"
            >
              <MessageCircle className="w-4 h-4" />
              <span>Enviar Pedido por WhatsApp</span>
            </a>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                navigate('catalogo');
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold flex items-center justify-center gap-2"
            >
              <span>Seguir Comprando</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmedOrder(null);
                navigate('inicio');
              }}
              className="min-h-[46px] px-5 py-2.5 rounded-xl bg-surface-container text-on-surface text-xs font-bold"
            >
              Volver a la Tienda
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-6">
      {/* 3-Step Checkout Stepper */}
      <section className="bg-surface-container-low rounded-2xl p-4 sm:p-5 border border-outline-variant/20">
        <div className="max-w-xl mx-auto flex items-center justify-between relative">
          <div className="absolute left-8 right-8 top-4 h-0.5 bg-surface-container-highest" />
          <div className="absolute left-8 w-1/2 top-4 h-0.5 bg-primary" />

          <div className="relative z-10 flex flex-col items-center gap-1.5">
            <div className="w-8 h-8 rounded-full bg-primary text-on-primary flex items-center justify-center shadow-xs">
              <ShoppingBag className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-bold text-primary">1. Bolsa</span>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-1.5">
            <div className="w-8 h-8 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center">
              <Truck className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-semibold text-on-surface">2. Entrega</span>
          </div>

          <div className="relative z-10 flex flex-col items-center gap-1.5">
            <div className="w-8 h-8 rounded-full bg-surface-container-highest text-on-surface-variant flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <span className="text-[11px] font-medium text-on-surface-variant">3. Cierre</span>
          </div>
        </div>
      </section>

      {/* B2B Wholesale Tier Banner */}
      <section
        className={`rounded-2xl p-4 flex items-center gap-3.5 ${
          qualifiesWholesale
            ? 'bg-secondary-container text-on-secondary-container'
            : 'bg-surface-container text-on-surface'
        }`}
      >
        <div className="w-10 h-10 rounded-xl bg-black/10 flex items-center justify-center shrink-0">
          <BadgePercent className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">
            {qualifiesWholesale
              ? 'Escala B2B Pro: 15% Dto. Mayorista Aplicado'
              : `Te faltan ${formatCOP(Math.max(0, 120000 - subtotal))} para activar 15% Dto. Mayorista`}
          </p>
          <p className="text-xs opacity-90">
            {qualifiesWholesale
              ? 'Has superado el mínimo mayorista de $120.000 COP con envío nacional sin costo.'
              : 'También puedes ingresar el cupón LUMINA15PRO en el resumen financiero.'}
          </p>
        </div>
      </section>

      {cart.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl p-10 text-center border border-outline-variant/25 space-y-3">
          <ShoppingBag className="w-10 h-10 text-primary mx-auto opacity-75" />
          <h2 className="font-display text-xl font-semibold text-on-surface">
            Tu bolsa mayorista está vacía
          </h2>
          <p className="text-sm text-outline max-w-md mx-auto">
            Explora tratamientos Plex, aparatología UV/LED y líneas profesionales para armar tu próximo pedido de salón.
          </p>
          <button
            type="button"
            onClick={() => navigate('catalogo')}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold inline-flex items-center gap-2"
          >
            <span>Explorar Catálogo</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Items + Customer Form */}
          <div className="lg:col-span-7 space-y-6">
            {/* Cart Items */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-lg font-semibold text-on-surface tabular-nums">
                  Artículos en pedido ({totalUnits} u.)
                </h2>
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Precios Salón Pro
                </span>
              </div>

              <div className="space-y-3">
                {cart.map((item) => {
                  const atMax = item.qty >= item.stock;
                  return (
                    <div
                      key={`${item.productId}-${item.variantId ?? 'std'}`}
                      className="bg-surface-container-lowest rounded-2xl p-4 border border-outline-variant/20 shadow-xs space-y-3"
                    >
                      <div className="flex gap-3.5">
                        <button
                          type="button"
                          onClick={() => navigate('producto', { productId: item.productId })}
                          className="w-20 h-20 rounded-xl overflow-hidden bg-surface-container shrink-0"
                        >
                          <ProductImage
                            src={item.image}
                            alt={item.name}
                            className="w-full h-full object-cover"
                          />
                        </button>

                        <div className="flex-1 min-w-0 flex flex-col justify-between">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-outline">
                                {item.brand} · {item.category}
                              </span>
                              <h3 className="text-sm sm:text-base font-semibold text-on-surface truncate">
                                {item.name}
                              </h3>
                            </div>
                            <button
                              type="button"
                              aria-label="Eliminar producto"
                              onClick={() => removeFromCart(item.productId, item.variantId)}
                              className="p-1.5 text-outline hover:text-error transition-colors shrink-0"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>

                          <div className="flex items-baseline gap-2 tabular-nums">
                            <span className="text-sm sm:text-base font-bold text-on-surface">
                              {formatCOP(item.price * item.qty)}
                            </span>
                            <span className="text-xs text-outline">
                              ({formatCOP(item.price)} c/u)
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div className="flex items-center gap-1.5 bg-surface-container-low rounded-xl p-1">
                          <button
                            type="button"
                            aria-label="Disminuir cantidad"
                            disabled={item.qty <= 1}
                            onClick={() => updateCartQty(item.productId, item.variantId, -1)}
                            className="w-8 h-8 rounded-lg bg-surface-container-lowest text-on-surface flex items-center justify-center disabled:opacity-40 hover:bg-surface-variant transition-colors"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 text-sm font-bold text-on-surface tabular-nums">
                            {item.qty}
                          </span>
                          <button
                            type="button"
                            aria-label="Aumentar cantidad"
                            onClick={() => updateCartQty(item.productId, item.variantId, 1)}
                            className="w-8 h-8 rounded-lg bg-surface-container-lowest text-on-surface flex items-center justify-center hover:bg-surface-variant transition-colors"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        {atMax && (
                          <span className="text-xs font-semibold text-tertiary tabular-nums">
                            Máx. {item.stock} unidades disp.
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Customer & Delivery Form */}
            <section className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/20 shadow-xs space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-primary-fixed text-on-primary-fixed flex items-center justify-center shrink-0">
                  <MapPin className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-on-surface">
                    Datos de Entrega y Facturación
                  </h2>
                  <p className="text-xs text-outline">
                    Para facturación electrónica DIAN y despacho prioritario
                  </p>
                </div>
              </div>

              <div className="space-y-3.5">
                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Nombre del Profesional / Negocio
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-outline absolute left-3 top-3" />
                    <input
                      type="text"
                      value={customer.name}
                      onChange={(e) => updateCustomer({ name: e.target.value })}
                      placeholder="Ej: Marcela Gómez / Spa Glow"
                      className="w-full bg-surface-container-low text-sm text-on-surface rounded-xl py-2.5 pl-9 pr-3 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Celular / WhatsApp
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-outline absolute left-3 top-3" />
                    <input
                      type="tel"
                      value={customer.phone}
                      onChange={(e) => updateCustomer({ phone: e.target.value })}
                      placeholder="Ej: +57 300 123 4567"
                      className="w-full bg-surface-container-low text-sm text-on-surface rounded-xl py-2.5 pl-9 pr-3 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Ciudad
                    </label>
                    <input
                      type="text"
                      value={customer.city}
                      onChange={(e) => updateCustomer({ city: e.target.value })}
                      className="w-full bg-surface-container-low text-sm text-on-surface rounded-xl py-2.5 px-3 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                      Departamento
                    </label>
                    <input
                      type="text"
                      value={customer.dept}
                      onChange={(e) => updateCustomer({ dept: e.target.value })}
                      className="w-full bg-surface-container-low text-sm text-on-surface rounded-xl py-2.5 px-3 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Dirección de entrega
                  </label>
                  <input
                    type="text"
                    value={customer.address}
                    onChange={(e) => updateCustomer({ address: e.target.value })}
                    className="w-full bg-surface-container-low text-sm text-on-surface rounded-xl py-2.5 px-3 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Correo electrónico (Factura electrónica DIAN)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-outline absolute left-3 top-3" />
                    <input
                      type="email"
                      value={customer.email}
                      onChange={(e) => updateCustomer({ email: e.target.value })}
                      className="w-full bg-surface-container-low text-sm text-on-surface rounded-xl py-2.5 pl-9 pr-3 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-on-surface-variant mb-1">
                    Instrucciones para transportadora (Opcional)
                  </label>
                  <textarea
                    rows={2}
                    value={customer.notes}
                    onChange={(e) => updateCustomer({ notes: e.target.value })}
                    className="w-full bg-surface-container-low text-sm text-on-surface rounded-xl py-2 px-3 focus:outline-none focus:bg-surface-container-lowest focus:ring-2 focus:ring-primary resize-none"
                  />
                </div>
              </div>
            </section>
          </div>

          {/* Right Column: Sticky Financial Summary & Payment Methods */}
          <div className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
            {/* Financial Breakdown */}
            <section className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/20 shadow-xs space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-lg font-semibold text-on-surface">
                  Resumen Financiero
                </h3>
                <Receipt className="w-5 h-5 text-outline" />
              </div>

              <form onSubmit={handleCouponSubmit} className="flex gap-2">
                <input
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Código cupón (ej. LUMINA15PRO)"
                  className="flex-1 bg-surface-container-low rounded-xl px-3 py-2 text-xs text-on-surface placeholder:text-outline focus:outline-none focus:ring-2 focus:ring-primary"
                />
                <button
                  type="submit"
                  className="min-h-[38px] px-3.5 rounded-xl bg-surface-container-high hover:bg-surface-variant text-on-surface text-xs font-bold whitespace-nowrap"
                >
                  Aplicar
                </button>
              </form>

              <div className="space-y-2.5 text-sm tabular-nums">
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span>Subtotal catálogo</span>
                  <span className="font-semibold text-on-surface">{formatCOP(subtotal)}</span>
                </div>
                <div className="flex items-center justify-between text-secondary">
                  <span>
                    Descuento Mayorista (15%){appliedCoupon ? ` · ${appliedCoupon}` : ''}
                  </span>
                  <span className="font-semibold">-{formatCOP(discountVal)}</span>
                </div>
                <div className="flex items-center justify-between text-on-surface-variant">
                  <span>Envío Nacional (Urbano)</span>
                  <span className="font-semibold text-secondary">Gratis</span>
                </div>
                <div className="h-px bg-outline-variant/25 my-1" />
                <div className="flex items-baseline justify-between pt-1">
                  <div>
                    <span className="font-display text-base font-bold text-on-surface block">
                      Total Liquidado
                    </span>
                    <span className="text-[11px] text-outline">Incluye IVA y retenciones</span>
                  </div>
                  <div className="text-right">
                    <span className="font-display text-xl font-bold text-primary block">
                      {formatCOP(total)}
                    </span>
                    {discountVal > 0 && (
                      <span className="text-xs font-semibold text-secondary">
                        Ahorras {formatCOP(discountVal)}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* WhatsApp Fast Checkout */}
            <section className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/20 shadow-xs space-y-3">
              <h3 className="text-sm font-bold text-on-surface">
                Vía Rápida con Asesor Comercial
              </h3>
              <p className="text-xs text-outline leading-relaxed">
                Envía tu pedido desglosado en 1 clic al equipo de despacho para agilizar pago contra-entrega o crédito comercial.
              </p>
              <button
                type="button"
                onClick={handleWhatsAppCheckout}
                className="w-full min-h-[46px] bg-secondary-container hover:bg-secondary-fixed-dim text-on-secondary-container text-sm font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-5 h-5" />
                <span>Pedir y Enviar por WhatsApp</span>
              </button>
            </section>

            {/* Digital Payment Methods */}
            <section className="bg-surface-container-lowest rounded-2xl p-5 border border-outline-variant/20 shadow-xs space-y-4">
              <div>
                <h3 className="text-sm font-bold text-on-surface">O Paga en Línea</h3>
                <p className="text-xs text-outline">
                  Transacción cifrada y confirmación inmediata
                </p>
              </div>

              <div className="space-y-2">
                {[
                  {
                    id: 'transfer' as const,
                    title: 'Transferencia Bancolombia / Nequi / PSE',
                    sub: 'Sin comisiones adicionales',
                    icon: Landmark,
                  },
                  {
                    id: 'cards' as const,
                    title: 'Tarjetas de Crédito / Débito',
                    sub: 'Hasta 6 cuotas para cuentas B2B',
                    icon: CreditCard,
                  },
                  {
                    id: 'mercadopago' as const,
                    title: 'Mercado Pago Colombia',
                    sub: 'Saldo en cuenta, PSE o Efecty',
                    icon: Wallet,
                  },
                ].map((opt) => {
                  const Icon = opt.icon;
                  const checked = paymentChoice === opt.id;
                  return (
                    <label
                      key={opt.id}
                      className={`flex items-center justify-between p-3 rounded-xl cursor-pointer transition-colors border ${
                        checked
                          ? 'bg-primary-fixed/40 border-primary/40'
                          : 'bg-surface-container-low border-transparent hover:bg-surface-container'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <input
                          type="radio"
                          name="payment_choice"
                          checked={checked}
                          onChange={() => setPaymentChoice(opt.id)}
                          className="accent-primary w-4 h-4"
                        />
                        <div>
                          <span className="text-xs sm:text-sm font-semibold text-on-surface block">
                            {opt.title}
                          </span>
                          <span className="text-[11px] text-outline">{opt.sub}</span>
                        </div>
                      </div>
                      <Icon className={`w-5 h-5 ${checked ? 'text-primary' : 'text-outline'}`} />
                    </label>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={handleOnlineCheckout}
                className="w-full min-h-[48px] bg-primary hover:bg-primary-container text-on-primary text-sm font-bold py-3 px-4 rounded-xl flex items-center justify-center gap-2 shadow-sm disabled:opacity-60 transition-colors"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {isProcessing
                    ? 'Confirmando pedido...'
                    : `Confirmar Pedido · ${formatCOP(total)}`}
                </span>
              </button>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
