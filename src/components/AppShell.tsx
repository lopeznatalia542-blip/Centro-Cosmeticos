import React from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  FolderKanban,
  Info,
  Lock,
  MessageCircle,
  ShoppingBag,
  Store,
} from 'lucide-react';
import { buildWhatsappUrl, useLumina } from '../store/LuminaContext';
import { AppRoute } from '../types';

const NAV_ITEMS: { id: AppRoute; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'inicio', label: 'Tienda', icon: Store },
  { id: 'catalogo', label: 'Catálogo', icon: FolderKanban },
  { id: 'carrito', label: 'Carrito', icon: ShoppingBag },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const { route, navigate, cart, storeOpen, toast, whatsappConfig } = useLumina();
  const totalCartUnits = cart.reduce((acc, item) => acc + item.qty, 0);

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-40 w-full pt-safe bg-surface/90 backdrop-blur-xl border-b border-outline-variant/25">
        <div className="max-w-7xl mx-auto h-14 md:h-16 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-8">
          {/* Zone 1: Brand / Mobile Back */}
          {route === 'producto' ? (
            <div className="flex items-center gap-2 min-w-0 shrink-0">
              <button
                type="button"
                onClick={() => navigate('catalogo')}
                aria-label="Volver al catálogo"
                className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors focus-visible:outline-2 focus-visible:outline-primary"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={() => navigate('inicio')}
                className="flex items-center gap-2 font-display text-lg font-bold tracking-tight text-on-surface whitespace-nowrap shrink-0"
              >
                <img
                  src="/assets/aistudio/LOGO_CC___cono_para_tienda_de_Etsy___1__b2bcc86d.png"
                  alt="Logo Centro Cosmeticos"
                  className="w-8 h-8 rounded-full object-cover shrink-0"
                />
                <span>Centro Cosmeticos</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => navigate('inicio')}
              className="flex items-center gap-2.5 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary rounded-lg"
            >
              <img
                src="/assets/aistudio/LOGO_CC___cono_para_tienda_de_Etsy___1__b2bcc86d.png"
                alt="Logo Centro Cosmeticos"
                className="w-9 h-9 rounded-full object-cover shrink-0 shadow-xs"
              />
              <span className="font-display text-lg font-bold tracking-tight text-on-surface whitespace-nowrap shrink-0">
                Centro Cosmeticos
              </span>
            </button>
          )}

          {/* Zone 2: Desktop Single-Line Navigation Links */}
          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7">
            {NAV_ITEMS.map((item) => {
              const isActive =
                route === item.id || (route === 'producto' && item.id === 'catalogo');
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary ${
                    isActive
                      ? 'text-primary font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-px h-0.5 bg-primary rounded-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Primary Action (Cart Bag) */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={() => navigate('carrito')}
              aria-label="Abrir carrito de compras"
              className="inline-flex items-center gap-2 min-h-[40px] px-3.5 py-2 rounded-xl bg-surface-container-low hover:bg-surface-container text-on-surface text-sm font-semibold transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-primary"
            >
              <ShoppingBag className="w-4 h-4 text-primary" />
              <span className="hidden sm:inline">Pedido</span>
              <span className="min-w-[20px] h-5 px-1.5 rounded-md bg-secondary-container text-on-secondary-container text-xs font-bold tabular-nums flex items-center justify-center">
                {totalCartUnits}
              </span>
            </button>
          </div>
        </div>

        {/* Store Paused Notice (only when Admin toggles storeOpen = false) */}
        {!storeOpen && (
          <div className="bg-error-container text-on-error-container text-xs font-medium px-4 py-1.5 text-center flex items-center justify-center gap-2">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
            <span>Tienda en modo catálogo temporalmente. Despachos pausados por administración.</span>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 w-full pb-24 md:pb-12">{children}</main>

      {/* Editorial Footer */}
      <footer className="border-t border-outline-variant/25 bg-surface-container-low/60 mb-16 md:mb-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 md:py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 md:gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/assets/aistudio/LOGO_CC___cono_para_tienda_de_Etsy___1__b2bcc86d.png"
              alt="Logo Centro Cosmeticos"
              className="w-10 h-10 rounded-full object-cover shrink-0"
            />
            <div>
              <p className="font-display font-bold text-on-surface">Centro Cosmeticos</p>
              <p className="text-xs text-on-surface-variant mt-0.5">
                Ubicados en Ibagué · Envíos nacionales y atención personalizada por WhatsApp.
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs font-medium text-on-surface-variant">
            <button type="button" onClick={() => navigate('catalogo')} className="hover:text-primary transition-colors">
              Catálogo Mayorista
            </button>
            <a
              href={buildWhatsappUrl(
                whatsappConfig.phoneNumber,
                'Hola Centro Cosmeticos, deseo atención personalizada',
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-primary transition-colors"
            >
              Atención WhatsApp
            </a>
            <button
              type="button"
              onClick={() => navigate('panel-admin')}
              aria-label="Acceso privado"
              title="Acceso privado"
              className="inline-flex items-center gap-1 text-outline hover:text-primary transition-colors"
            >
              <Lock className="w-3.5 h-3.5" />
              <span>Acceso interno</span>
            </button>
          </div>
        </div>
      </footer>

      {/* Floating WhatsApp Button */}
      {route !== 'panel-admin' && (
        <aside className="fixed bottom-20 md:bottom-6 right-4 md:right-6 z-30">
          <a
            href={buildWhatsappUrl(
              whatsappConfig.phoneNumber,
              'Hola Centro Cosmeticos, tengo una consulta sobre mi pedido',
            )}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Asesoría Mayorista por WhatsApp"
            className="group relative flex items-center justify-center w-12 h-12 md:w-13 md:h-13 rounded-full bg-secondary-container text-on-secondary-container shadow-lg hover:scale-105 active:scale-95 transition-transform"
          >
            <MessageCircle className="w-6 h-6" />
            <span className="hidden md:block absolute right-15 px-3 py-1.5 rounded-lg bg-inverse-surface text-inverse-on-surface text-xs font-medium whitespace-nowrap shadow-md opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity">
              Asesoría Mayorista
            </span>
          </a>
        </aside>
      )}

      {/* Mobile Bottom Tab Bar (Public Storefront Only) */}
      {route !== 'producto' && route !== 'panel-admin' && (
        <nav
          aria-label="Menú inferior móvil"
          className="md:hidden fixed bottom-0 inset-x-0 z-40 pb-safe bg-surface/95 backdrop-blur-xl border-t border-outline-variant/25 shadow-[0_-4px_20px_rgba(107,56,212,0.06)]"
        >
          <div className="grid grid-cols-3 items-center h-16 px-2">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = route === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative flex flex-col items-center justify-center h-14 rounded-xl transition-colors ${
                    isActive
                      ? 'text-primary font-semibold'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                  <span className="text-[11px] mt-1 leading-none whitespace-nowrap">{item.label}</span>
                  {item.id === 'carrito' && totalCartUnits > 0 && (
                    <span className="absolute top-1.5 right-6 min-w-[16px] h-4 px-1 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold tabular-nums flex items-center justify-center">
                      {totalCartUnits}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </nav>
      )}

      {/* Live Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-18 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-xl bg-inverse-surface text-inverse-on-surface text-xs sm:text-sm font-medium shadow-xl flex items-center gap-2 max-w-[90vw]"
        >
          {toast.tone === 'warning' ? (
            <AlertTriangle className="w-4 h-4 text-tertiary-fixed-dim shrink-0" />
          ) : toast.tone === 'info' ? (
            <Info className="w-4 h-4 text-inverse-primary shrink-0" />
          ) : (
            <CheckCircle2 className="w-4 h-4 text-secondary-container shrink-0" />
          )}
          <span className="truncate">{toast.message}</span>
        </div>
      )}
    </div>
  );
}
