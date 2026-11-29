import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  BellRing,
  Check,
  Download,
  FileText,
  FolderOpen,
  Heart,
  LayoutGrid,
  LayoutList,
  Search,
  ShoppingCart,
  SlidersHorizontal,
  Truck,
  X,
} from 'lucide-react';
import { buildWhatsappUrl, formatCompactCOP, useLumina } from '../store/LuminaContext';
import { ProductImage } from '../components/ProductImage';

type SortOption = 'featured' | 'discount' | 'price_asc' | 'price_desc' | 'new';

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export function CatalogView() {
  const {
    products,
    categories,
    favorites,
    stockAlerts,
    wholesaleBanner,
    whatsappConfig,
    catalogFilterIntent,
    clearCatalogFilterIntent,
    navigate,
    addToCart,
    toggleFavorite,
    requestStockAlert,
    showToast,
  } = useLumina();

  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [selectedBrands, setSelectedBrands] = useState<string[]>([]);
  const [maxPrice, setMaxPrice] = useState<number | null>(null);
  const [stockFilter, setStockFilter] = useState<'all' | 'in_stock' | 'low' | 'out'>('all');
  const [quickTag, setQuickTag] = useState<'none' | 'offers' | 'combos'>('none');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [layoutMode, setLayoutMode] = useState<'grid' | 'list'>('grid');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [addedId, setAddedId] = useState<string | null>(null);
  const [searchFocused, setSearchFocused] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutside = (event: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(event.target as Node)) {
        setSearchFocused(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  useEffect(() => {
    if (!catalogFilterIntent) return;
    setSelectedCategory(catalogFilterIntent.category ?? 'Todos');
    if (catalogFilterIntent.search !== undefined) setSearch(catalogFilterIntent.search);
    if (catalogFilterIntent.onlyOffers) {
      setQuickTag('offers');
    } else if (catalogFilterIntent.onlyCombos) {
      setQuickTag('combos');
    } else {
      setQuickTag('none');
    }
    clearCatalogFilterIntent();
  }, [catalogFilterIntent, clearCatalogFilterIntent]);

  const visibleProducts = useMemo(
    () => products.filter((p) => p.visible && p.enabled),
    [products],
  );

  const priceCeiling = useMemo(() => {
    const highest = visibleProducts.reduce((acc, p) => Math.max(acc, p.price), 0);
    return Math.max(150000, Math.ceil(highest / 5000) * 5000);
  }, [visibleProducts]);

  const effectiveMaxPrice = maxPrice === null ? priceCeiling : Math.min(maxPrice, priceCeiling);

  const allBrands = useMemo(
    () => Array.from(new Set(visibleProducts.map((p) => p.brand))),
    [visibleProducts],
  );

  const normalizedQuery = useMemo(() => normalizeText(search), [search]);
  const queryTokens = useMemo(
    () => (normalizedQuery ? normalizedQuery.split(/\s+/).filter(Boolean) : []),
    [normalizedQuery],
  );

  const matchedCategories = useMemo(() => {
    if (!normalizedQuery) return [];
    return categories.filter((c) => {
      const catText = normalizeText(`${c.name} ${c.shortName}`);
      return queryTokens.every((token) => catText.includes(token));
    });
  }, [categories, normalizedQuery, queryTokens]);

  const quickProductMatches = useMemo(() => {
    if (!normalizedQuery) return [];
    return visibleProducts
      .filter((p) => {
        const haystack = normalizeText(`${p.name} ${p.category} ${p.subcategory} ${p.brand} ${p.sku}`);
        return queryTokens.every((token) => haystack.includes(token));
      })
      .slice(0, 5);
  }, [visibleProducts, normalizedQuery, queryTokens]);

  const filteredProducts = useMemo(() => {
    const list = visibleProducts.filter((p) => {
      if (selectedCategory !== 'Todos' && p.category !== selectedCategory) return false;
      if (selectedBrands.length > 0 && !selectedBrands.includes(p.brand)) return false;
      if (maxPrice !== null && p.price > effectiveMaxPrice) return false;
      if (stockFilter === 'in_stock' && p.stock <= 0) return false;
      if (stockFilter === 'low' && (p.stock <= 0 || p.stock > 5)) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;

      if (quickTag === 'offers') {
        const isOffer =
          Boolean(p.isFlashDeal) ||
          Boolean(p.flashBadge) ||
          (p.retailPrice ? (p.retailPrice - p.price) / p.retailPrice >= 0.2 : false);
        if (!isOffer) return false;
      }
      if (quickTag === 'combos') {
        const isCombo =
          Boolean(p.isSalonPack) || /combo|kit|pack|caja/i.test(`${p.name} ${p.packInfo}`);
        if (!isCombo) return false;
      }

      if (queryTokens.length > 0) {
        const haystack = normalizeText(`${p.name} ${p.category} ${p.subcategory} ${p.brand} ${p.sku}`);
        if (!queryTokens.every((token) => haystack.includes(token))) return false;
      }
      return true;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price_asc') return a.price - b.price;
      if (sortBy === 'price_desc') return b.price - a.price;
      if (sortBy === 'discount') {
        const discA = a.retailPrice ? (a.retailPrice - a.price) / a.retailPrice : 0;
        const discB = b.retailPrice ? (b.retailPrice - b.price) / b.retailPrice : 0;
        return discB - discA;
      }
      if (sortBy === 'new') return (b.isNew ? 1 : 0) - (a.isNew ? 1 : 0);
      return (b.isFeatured ? 1 : 0) - (a.isFeatured ? 1 : 0);
    });
  }, [
    visibleProducts,
    selectedCategory,
    selectedBrands,
    maxPrice,
    effectiveMaxPrice,
    stockFilter,
    quickTag,
    queryTokens,
    sortBy,
  ]);

  const activeFilterCount =
    (selectedCategory !== 'Todos' ? 1 : 0) +
    selectedBrands.length +
    (stockFilter !== 'all' ? 1 : 0) +
    (quickTag !== 'none' ? 1 : 0) +
    (maxPrice !== null && effectiveMaxPrice < priceCeiling ? 1 : 0) +
    (normalizedQuery ? 1 : 0);

  const resetAllFilters = () => {
    setSelectedCategory('Todos');
    setSelectedBrands([]);
    setMaxPrice(null);
    setStockFilter('all');
    setQuickTag('none');
    setSearch('');
  };

  const toggleBrand = (brand: string) => {
    setSelectedBrands((prev) =>
      prev.includes(brand) ? prev.filter((b) => b !== brand) : [...prev, brand],
    );
  };

  const handleQuickAdd = (productId: string) => {
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    addToCart({
      productId: prod.id,
      name: prod.name,
      brand: prod.brand,
      category: prod.category,
      sku: prod.sku,
      price: prod.price,
      stock: prod.stock,
      image: prod.image,
    });
    setAddedId(productId);
    window.setTimeout(() => setAddedId(null), 1200);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4 sm:pt-6 space-y-5">
      {/* Top Search & Filter Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div ref={searchBoxRef} className="relative flex-1">
          <div className="relative flex items-center">
            <Search className="w-4 h-4 text-primary absolute left-3.5 pointer-events-none" />
            <input
              type="search"
              role="searchbox"
              aria-label="Buscar productos por nombre o categoría"
              value={search}
              onFocus={() => setSearchFocused(true)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  setSearchFocused(false);
                }
              }}
              onChange={(e) => {
                setSearch(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Buscar producto por nombre o categoría (ej. Plex, Capilar, Uñas)..."
              className="w-full min-h-[44px] bg-surface-container-low pl-10 pr-10 py-2.5 rounded-xl text-sm text-on-surface placeholder:text-outline border border-outline-variant/25 focus:outline-none focus:bg-surface-container-lowest focus:border-primary transition-colors"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Limpiar búsqueda"
                className="w-7 h-7 rounded-full bg-surface-container-high text-on-surface-variant absolute right-2.5 flex items-center justify-center hover:text-on-surface"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Instant Category & Product Suggestions Dropdown */}
          {searchFocused && normalizedQuery.length > 0 && (matchedCategories.length > 0 || quickProductMatches.length > 0) && (
            <div className="absolute left-0 right-0 top-full mt-1.5 z-30 bg-surface-container-lowest rounded-2xl border border-outline-variant/30 shadow-xl overflow-hidden max-h-80 overflow-y-auto">
              {matchedCategories.length > 0 && (
                <div className="p-2 border-b border-outline-variant/15">
                  <span className="px-2.5 py-1 block text-[10px] font-bold uppercase tracking-wider text-outline">
                    Categorías coincidentes
                  </span>
                  <div className="space-y-0.5 mt-0.5">
                    {matchedCategories.map((cat) => {
                      const catCount = visibleProducts.filter((p) => p.category === cat.name).length;
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.name);
                            setSearch('');
                            setSearchFocused(false);
                          }}
                          className="w-full px-2.5 py-2 rounded-xl hover:bg-surface-container-low flex items-center justify-between gap-2 text-left transition-colors"
                        >
                          <span className="flex items-center gap-2 text-xs font-semibold text-on-surface">
                            <FolderOpen className="w-4 h-4 text-primary shrink-0" />
                            <span>{cat.name}</span>
                          </span>
                          <span className="text-[11px] text-outline tabular-nums">
                            {catCount} {catCount === 1 ? 'producto' : 'productos'}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {quickProductMatches.length > 0 && (
                <div className="p-2">
                  <span className="px-2.5 py-1 block text-[10px] font-bold uppercase tracking-wider text-outline">
                    Productos coincidentes
                  </span>
                  <div className="space-y-0.5 mt-0.5">
                    {quickProductMatches.map((prod) => (
                      <button
                        key={prod.id}
                        type="button"
                        onClick={() => {
                          setSearchFocused(false);
                          navigate('producto', { productId: prod.id });
                        }}
                        className="w-full px-2.5 py-2 rounded-xl hover:bg-surface-container-low flex items-center justify-between gap-3 text-left transition-colors"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-lg overflow-hidden bg-surface-container shrink-0">
                            <ProductImage
                              src={prod.image}
                              alt={prod.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="text-xs font-semibold text-on-surface truncate">
                              {prod.name}
                            </p>
                            <p className="text-[11px] text-outline truncate">
                              {prod.category} · {prod.brand}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-bold text-primary tabular-nums shrink-0">
                          {formatCompactCOP(prod.price)}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="relative min-h-[44px] px-4 bg-surface-container-high hover:bg-surface-variant text-primary rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Filtros</span>
            {activeFilterCount > 0 && (
              <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-primary text-on-primary text-[11px] tabular-nums flex items-center justify-center">
                {activeFilterCount}
              </span>
            )}
          </button>

          <div className="bg-surface-container-low rounded-xl px-3 min-h-[44px] flex items-center border border-outline-variant/25">
            <select
              aria-label="Ordenar productos"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="bg-transparent text-xs font-semibold text-on-surface focus:outline-none cursor-pointer pr-2"
            >
              <option value="featured">Más vendidos</option>
              <option value="discount">Mayor descuento</option>
              <option value="price_asc">Precio: menor a mayor</option>
              <option value="price_desc">Precio: mayor a menor</option>
              <option value="new">Más recientes</option>
            </select>
          </div>

          <div className="flex items-center bg-surface-container-low p-1 rounded-xl border border-outline-variant/25">
            <button
              type="button"
              aria-label="Vista cuadrícula"
              onClick={() => setLayoutMode('grid')}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                layoutMode === 'grid'
                  ? 'bg-surface-container-lowest text-primary shadow-xs'
                  : 'text-outline hover:text-on-surface'
              }`}
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              type="button"
              aria-label="Vista lista"
              onClick={() => setLayoutMode('list')}
              className={`w-9 h-9 rounded-lg flex items-center justify-center transition-colors ${
                layoutMode === 'list'
                  ? 'bg-surface-container-lowest text-primary shadow-xs'
                  : 'text-outline hover:text-on-surface'
              }`}
            >
              <LayoutList className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Category Chips with Dynamic Counters */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
        <button
          type="button"
          onClick={() => setSelectedCategory('Todos')}
          className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
            selectedCategory === 'Todos'
              ? 'bg-primary text-on-primary shadow-xs'
              : 'bg-surface-container-low hover:bg-surface-container text-on-surface'
          }`}
        >
          <span>Todos</span>
          <span
            className={`px-1.5 py-0.5 rounded-md text-[11px] tabular-nums ${
              selectedCategory === 'Todos'
                ? 'bg-primary-container text-on-primary-container'
                : 'bg-surface-container-high text-on-surface-variant'
            }`}
          >
            {visibleProducts.length}
          </span>
        </button>

        {categories.map((cat) => {
          const count = visibleProducts.filter((p) => p.category === cat.name).length;
          const active = selectedCategory === cat.name;
          return (
            <button
              key={cat.id}
              type="button"
              onClick={() => setSelectedCategory(cat.name)}
              className={`min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 ${
                active
                  ? 'bg-primary text-on-primary shadow-xs'
                  : 'bg-surface-container-low hover:bg-surface-container text-on-surface'
              }`}
            >
              <span>{cat.name}</span>
              <span
                className={`px-1.5 py-0.5 rounded-md text-[11px] tabular-nums ${
                  active
                    ? 'bg-primary-container text-on-primary-container'
                    : 'bg-surface-container-high text-on-surface-variant'
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Quick Promo Filter Strip: Ofertas y Combos */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setQuickTag((prev) => (prev === 'offers' ? 'none' : 'offers'))}
          className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
            quickTag === 'offers'
              ? 'bg-secondary-container text-on-secondary-container border-secondary/30 shadow-xs'
              : 'bg-surface-container-lowest hover:bg-primary-fixed text-on-surface border-outline-variant/25'
          }`}
        >
          Ofertas
        </button>
        <button
          type="button"
          onClick={() => setQuickTag((prev) => (prev === 'combos' ? 'none' : 'combos'))}
          className={`min-h-[36px] px-3.5 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap shrink-0 ${
            quickTag === 'combos'
              ? 'bg-secondary-container text-on-secondary-container border-secondary/30 shadow-xs'
              : 'bg-surface-container-lowest hover:bg-primary-fixed text-on-surface border-outline-variant/25'
          }`}
        >
          Combos
        </button>
      </div>

      {/* Active Filter Summary Line + Reset */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-2 text-on-surface-variant">
          <span className="font-semibold text-on-surface tabular-nums">
            Mostrando {filteredProducts.length} {filteredProducts.length === 1 ? 'ítem' : 'ítems'}
          </span>
          {selectedCategory !== 'Todos' && (
            <>
              <span aria-hidden="true">·</span>
              <span>{selectedCategory}</span>
            </>
          )}
          {normalizedQuery && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-primary">
                Búsqueda: &ldquo;{search.trim()}&rdquo;
              </span>
            </>
          )}
          {selectedBrands.length > 0 && (
            <>
              <span aria-hidden="true">·</span>
              <span>{selectedBrands.join(', ')}</span>
            </>
          )}
          {stockFilter !== 'all' && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                {stockFilter === 'in_stock'
                  ? 'En Stock'
                  : stockFilter === 'low'
                    ? 'Pocas unidades'
                    : 'Agotados'}
              </span>
            </>
          )}
          {quickTag !== 'none' && (
            <>
              <span aria-hidden="true">·</span>
              <span>{quickTag === 'offers' ? 'Ofertas' : 'Combos'}</span>
            </>
          )}
        </div>

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={resetAllFilters}
            className="text-primary font-semibold hover:underline whitespace-nowrap"
          >
            Limpiar filtros
          </button>
        )}
      </div>

      {/* Wholesale Tier Banner (controlled from Admin Panel) */}
      {wholesaleBanner.enabled && (
        <div className="p-3.5 sm:p-4 bg-secondary-container text-on-secondary-container rounded-2xl flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-on-secondary-container/10 flex items-center justify-center shrink-0">
              <Truck className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold">{wholesaleBanner.title}</p>
              <p className="text-xs opacity-90 truncate">{wholesaleBanner.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => navigate('carrito')}
            className="text-xs font-bold underline whitespace-nowrap shrink-0"
          >
            Ver bolsa
          </button>
        </div>
      )}

      {/* Products Grid / List */}
      {filteredProducts.length === 0 ? (
        <div className="bg-surface-container-lowest rounded-2xl p-10 text-center border border-outline-variant/25 space-y-3">
          <p className="font-display text-lg font-semibold text-on-surface">
            No encontramos productos con esos criterios
          </p>
          <p className="text-sm text-outline">
            Prueba ajustando tu búsqueda por nombre o seleccionando otra categoría profesional.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {selectedCategory !== 'Todos' && normalizedQuery && (
              <button
                type="button"
                onClick={() => setSelectedCategory('Todos')}
                className="min-h-[42px] px-5 py-2 rounded-xl bg-secondary-container text-on-secondary-container text-xs font-bold"
              >
                Buscar en todas las categorías
              </button>
            )}
            <button
              type="button"
              onClick={resetAllFilters}
              className="min-h-[42px] px-5 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold"
            >
              Mostrar todo el catálogo
            </button>
          </div>
        </div>
      ) : (
        <div
          className={
            layoutMode === 'grid'
              ? 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-5'
              : 'flex flex-col gap-3'
          }
        >
          {filteredProducts.map((product) => {
            const isOut = product.stock === 0;
            const isLow = product.stock > 0 && product.stock <= 5;
            const isFav = favorites.includes(product.id);
            const hasAlert = stockAlerts.includes(product.id);
            const isJustAdded = addedId === product.id;

            return (
              <div
                key={product.id}
                className={`bg-surface-container-lowest rounded-2xl p-3 sm:p-4 border border-outline-variant/20 shadow-xs hover:shadow-md transition-all flex ${
                  layoutMode === 'list' ? 'flex-row items-center gap-4' : 'flex-col justify-between'
                } ${isOut ? 'opacity-90' : ''}`}
              >
                <div
                  className={
                    layoutMode === 'list'
                      ? 'relative w-28 h-28 sm:w-32 sm:h-32 shrink-0 rounded-xl overflow-hidden bg-surface-container-low'
                      : 'relative w-full aspect-square rounded-xl overflow-hidden bg-surface-container-low mb-3'
                  }
                >
                  <button
                    type="button"
                    onClick={() => navigate('producto', { productId: product.id })}
                    className="w-full h-full block"
                  >
                    <ProductImage
                      src={product.image}
                      alt={product.name}
                      className={`w-full h-full object-cover hover:scale-105 transition-transform duration-300 ${
                        isOut ? 'grayscale-[35%]' : ''
                      }`}
                    />
                  </button>
                  <button
                    type="button"
                    aria-label="Guardar en favoritos"
                    onClick={() => toggleFavorite(product.id)}
                    className="absolute top-2 right-2 w-8 h-8 rounded-full bg-surface-container-lowest/90 backdrop-blur-sm flex items-center justify-center text-on-surface-variant hover:text-error transition-colors shadow-xs"
                  >
                    <Heart
                      className={`w-4 h-4 ${isFav ? 'fill-error text-error' : ''}`}
                    />
                  </button>
                </div>

                <div className="flex flex-col flex-1 justify-between min-w-0">
                  <div>
                    <div className="flex items-center justify-between gap-2 text-[11px] text-outline">
                      <span className="font-bold uppercase tracking-wider truncate">
                        {product.brand}
                      </span>
                      <span className="font-mono truncate">{product.sku}</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => navigate('producto', { productId: product.id })}
                      className="text-left block w-full mt-1"
                    >
                      <h3 className="text-sm sm:text-base font-semibold text-on-surface line-clamp-2 leading-snug hover:text-primary transition-colors">
                        {product.name}
                      </h3>
                    </button>

                    <div className="flex items-center gap-1.5 mt-1.5 text-xs">
                      <span
                        className={`font-semibold ${
                          isOut ? 'text-outline' : isLow ? 'text-tertiary' : 'text-secondary'
                        }`}
                      >
                        {isOut
                          ? 'Sin stock B2B'
                          : isLow
                            ? `Últimas ${product.stock} uds.`
                            : 'Disponible'}
                      </span>
                      <span className="text-outline">·</span>
                      <span className="text-outline truncate">{product.packInfo}</span>
                    </div>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-baseline gap-2 mb-2.5 tabular-nums">
                      <span className="text-base sm:text-lg font-bold text-primary">
                        {formatCompactCOP(product.price)}
                      </span>
                      {product.retailPrice && (
                        <span className="text-xs line-through text-outline">
                          {formatCompactCOP(product.retailPrice)}
                        </span>
                      )}
                    </div>

                    {isOut ? (
                      <button
                        type="button"
                        onClick={() => requestStockAlert(product.id)}
                        className={`w-full min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                          hasAlert
                            ? 'bg-primary-fixed text-on-primary-fixed'
                            : 'bg-surface-container hover:bg-surface-container-high text-primary'
                        }`}
                      >
                        <BellRing className="w-4 h-4" />
                        <span>{hasAlert ? 'Alerta activa' : 'Avisarme'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => handleQuickAdd(product.id)}
                        className={`w-full min-h-[40px] py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all whitespace-nowrap ${
                          isJustAdded
                            ? 'bg-secondary-container text-on-secondary-container'
                            : 'bg-primary hover:bg-primary-container text-on-primary'
                        }`}
                      >
                        {isJustAdded ? (
                          <>
                            <Check className="w-4 h-4" />
                            <span>Añadido</span>
                          </>
                        ) : (
                          <>
                            <ShoppingCart className="w-4 h-4" />
                            <span>Añadir</span>
                          </>
                        )}
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Bulk / Pallet Assistance Banner */}
      <section className="p-5 sm:p-6 bg-surface-container-low rounded-2xl border border-outline-variant/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-primary-fixed text-primary flex items-center justify-center shrink-0">
            <FileText className="w-5 h-5" />
          </div>
          <div>
            <h4 className="font-display text-base font-semibold text-on-surface">
              ¿Buscas pedidos al por mayor o pallets?
            </h4>
            <p className="text-xs sm:text-sm text-on-surface-variant mt-0.5">
              Los asesores comerciales de Centro Cosmeticos configuran condiciones de entrega y precios a medida para tu negocio.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <a
            href={buildWhatsappUrl(
              whatsappConfig.phoneNumber,
              'Hola Centro Cosmeticos, necesito cotización por volumen',
            )}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[40px] px-4 py-2 rounded-xl bg-surface-container-highest text-on-surface text-xs font-bold flex items-center whitespace-nowrap"
          >
            Línea Mayorista Directa
          </a>
          <button
            type="button"
            onClick={() => showToast('Catálogo PDF 2026 generado para descarga', 'info')}
            className="min-h-[40px] px-4 py-2 rounded-xl bg-primary text-on-primary text-xs font-bold flex items-center gap-1.5 whitespace-nowrap"
          >
            <span>Catálogo PDF</span>
            <Download className="w-4 h-4" />
          </button>
        </div>
      </section>

      {/* Advanced Filters Slide-Over / Sheet Modal */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex items-end md:items-center md:justify-end">
          <div
            className="absolute inset-0 bg-on-surface/40 backdrop-blur-xs"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-full md:max-w-md max-h-[85vh] md:h-full md:max-h-none bg-surface rounded-t-3xl md:rounded-none md:rounded-l-3xl shadow-2xl flex flex-col overflow-hidden">
            <div className="px-5 pt-4 pb-3 border-b border-outline-variant/25 flex items-center justify-between">
              <h2 className="font-display text-lg font-semibold text-on-surface">
                Filtros Avanzados
              </h2>
              <button
                type="button"
                aria-label="Cerrar filtros"
                onClick={() => setDrawerOpen(false)}
                className="w-9 h-9 rounded-full bg-surface-container-low text-on-surface-variant flex items-center justify-center hover:bg-surface-container"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-6">
              {/* Categoría */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-outline block">
                  Categoría Principal
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {['Todos', ...categories.map((c) => c.name)].map((catName) => (
                    <button
                      key={catName}
                      type="button"
                      onClick={() => setSelectedCategory(catName)}
                      className={`p-2.5 rounded-xl text-xs font-semibold text-left transition-colors truncate ${
                        selectedCategory === catName
                          ? 'bg-primary-fixed text-on-primary-fixed'
                          : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {catName}
                    </button>
                  ))}
                </div>
              </div>

              {/* Marcas */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-outline block">
                  Marca Profesional
                </span>
                <div className="space-y-1.5">
                  {allBrands.map((brand) => {
                    const checked = selectedBrands.includes(brand);
                    return (
                      <label
                        key={brand}
                        className="flex items-center justify-between p-2.5 rounded-xl bg-surface-container-low cursor-pointer hover:bg-surface-container transition-colors"
                      >
                        <span className="text-xs font-medium text-on-surface">{brand}</span>
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleBrand(brand)}
                          className="w-4 h-4 accent-primary rounded"
                        />
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Rango de Precio */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold uppercase tracking-wider text-outline">
                    Precio Máximo B2B
                  </span>
                  <span className="text-sm font-bold text-primary tabular-nums">
                    {maxPrice === null || effectiveMaxPrice >= priceCeiling
                      ? 'Sin límite'
                      : `Hasta ${formatCompactCOP(effectiveMaxPrice)}`}
                  </span>
                </div>
                <input
                  type="range"
                  min={15000}
                  max={priceCeiling}
                  step={5000}
                  value={effectiveMaxPrice}
                  onChange={(e) => {
                    const nextVal = Number(e.target.value);
                    setMaxPrice(nextVal >= priceCeiling ? null : nextVal);
                  }}
                  className="w-full accent-primary cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-outline tabular-nums">
                  <span>$15.000</span>
                  <span>{formatCompactCOP(Math.round((15000 + priceCeiling) / 2))}</span>
                  <span>{formatCompactCOP(priceCeiling)}+</span>
                </div>
              </div>

              {/* Tipo de Promoción */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-outline block">
                  Promociones y Combos
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'none', label: 'Todos' },
                    { id: 'offers', label: 'Ofertas' },
                    { id: 'combos', label: 'Combos' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setQuickTag(opt.id as typeof quickTag)}
                      className={`p-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        quickTag === opt.id
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Disponibilidad */}
              <div className="space-y-2.5">
                <span className="text-xs font-bold uppercase tracking-wider text-outline block">
                  Disponibilidad en Almacén
                </span>
                <div className="grid grid-cols-2 gap-2">
                  {[
                    { id: 'all', label: 'Todos' },
                    { id: 'in_stock', label: 'En Stock' },
                    { id: 'low', label: 'Pocas unidades' },
                    { id: 'out', label: 'Agotado' },
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setStockFilter(opt.id as typeof stockFilter)}
                      className={`p-2.5 rounded-xl text-xs font-semibold transition-colors ${
                        stockFilter === opt.id
                          ? 'bg-secondary-container text-on-secondary-container'
                          : 'bg-surface-container-low text-on-surface hover:bg-surface-container'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-surface-container-lowest border-t border-outline-variant/25 flex items-center gap-3">
              <button
                type="button"
                onClick={resetAllFilters}
                className="w-1/3 min-h-[44px] py-2.5 rounded-xl bg-surface-container-low text-on-surface text-xs font-bold hover:bg-surface-container transition-colors"
              >
                Restablecer
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                className="flex-1 min-h-[44px] py-2.5 rounded-xl bg-primary text-on-primary text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm"
              >
                <span>Ver {filteredProducts.length} Resultados</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
