'use client';

import { useState, useMemo } from 'react';
import { useUIStore } from '@/store/uiStore';
import { useCartStore } from '@/store/cartStore';
import { CATEGORIES } from '@/lib/categories';
import { PRODUCTS_BY_CATEGORY, MOCK_PRODUCTS, formatPrice } from '@/lib/mockData';
import { PRODUCT_PHOTO_MAP } from '@/lib/productPhotos';
import type { Product } from '@/types';

const PHOTO_MAP = PRODUCT_PHOTO_MAP;
const SIZES = ['S', 'M', 'L', 'XL', 'XXL'];

const NEW_ARRIVALS_IDS = ['mos-01', 'wos-01', 'mos-02', 'wos-02', 'msl-01', 'wsl-01', 'mos-03', 'wos-03'];
const TOP_SELLERS_IDS  = ['mos-08', 'wos-05', 'msl-02', 'wsl-02'];

function getProduct(id: string): Product | undefined {
  for (const cat of Object.values(PRODUCTS_BY_CATEGORY)) {
    const p = (cat as Product[]).find(p => p.id === id);
    if (p) return p;
  }
}

function ProductCard({ product, priority = false }: { product: Product; priority?: boolean }) {
  const { openProductOverlay, addToast } = useUIStore();
  const { addItem, openCart } = useCartStore();
  const [hovered, setHovered] = useState(false);
  const photos  = PHOTO_MAP[product.id];
  const hasPhoto = !!photos;

  const handleQuickAdd = (e: React.MouseEvent, size: string) => {
    e.stopPropagation();
    const variant = product.variants?.find(v => v.size === size);
    if (!variant) { openProductOverlay(product); return; }
    addItem({ productId: product.id, variantId: variant.id, name: product.name, price: product.price, size, quantity: 1, slug: product.slug });
    addToast('✓', `${product.name} (${size}) added to cart`);
    openCart();
  };

  return (
    <div className="pc-card" onClick={() => openProductOverlay(product)}
      onMouseEnter={() => setHovered(true)} onMouseLeave={() => setHovered(false)}>
      <div className="pc-img-wrap">
        {hasPhoto ? (
          <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photos.img} alt={product.name}
              className={`pc-img${hovered && photos.img2 ? ' pc-img--hide' : ''}`}
              loading={priority ? 'eager' : 'lazy'} />
            {photos.img2 && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photos.img2} alt={product.name}
                className={`pc-img pc-img--alt${hovered ? ' pc-img--show' : ''}`}
                loading="lazy" />
            )}
          </>
        ) : (
          <div className="pc-img-placeholder">
            <div className="pc-img-grid" />
            <span className="pc-img-initials">
              {product.name.split(' ').map(w => w[0]).join('').slice(0, 2)}
            </span>
          </div>
        )}
        {product.badge && (
          <div className={`pc-badge pc-badge--${product.badge.toLowerCase().replace(' ', '-')}`}>
            {product.badge}
          </div>
        )}
        <div className={`pc-quick-add${hovered ? ' pc-quick-add--show' : ''}`}>
          <span className="pc-quick-add-label">Quick Add</span>
          <div className="pc-quick-sizes">
            {SIZES.map(s => (
              <button key={s} className="pc-quick-size" onClick={e => handleQuickAdd(e, s)}>{s}</button>
            ))}
          </div>
        </div>
      </div>
      <div className="pc-info">
        <div className="pc-name">{product.name}</div>
        <div className="pc-price-row">
          <span className="pc-price">{formatPrice(product.price)}</span>
          {product.original_price && (
            <>
              <del className="pc-orig">{formatPrice(product.original_price)}</del>
              <span className="pc-discount">
                {Math.round((1 - product.price / product.original_price) * 100)}% off
              </span>
            </>
          )}
        </div>
        <div className="pc-size-dots">
          {SIZES.map(s => <span key={s} className="pc-size-dot">{s}</span>)}
        </div>
      </div>
    </div>
  );
}

function SectionHeader({ title, catId, label, useFullCollection = false }: {
  title: string; catId?: string; label?: string; useFullCollection?: boolean;
}) {
  const { openCategoryOverlay, openFullCollection } = useUIStore();
  const handleViewAll = () => {
    if (useFullCollection) { openFullCollection(); return; }
    if (catId) { const cat = CATEGORIES.find(c => c.id === catId); if (cat) openCategoryOverlay(cat); }
  };
  return (
    <div className="sh-row">
      <div className="sh-left">
        {label && <span className="sh-eyebrow">{label}</span>}
        <h2 className="sh-title">{title}</h2>
      </div>
      <button className="sh-view-all" onClick={handleViewAll}>View All →</button>
    </div>
  );
}

// ── Sort & Filter bar ────────────────────────────────────────────
type SortKey = 'default' | 'price-asc' | 'price-desc' | 'newest';
type SizeFilter = '' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'default',    label: 'Featured'       },
  { value: 'newest',     label: 'Newest'         },
  { value: 'price-asc',  label: 'Price: Low → High' },
  { value: 'price-desc', label: 'Price: High → Low' },
];

function AllProductsGrid() {
  const { openCategoryOverlay } = useUIStore();
  const [activeCat,  setActiveCat]  = useState<string>('all');
  const [activeSort, setActiveSort] = useState<SortKey>('default');
  const [activeSize, setActiveSize] = useState<SizeFilter>('');
  const [inStockOnly, setInStockOnly] = useState(false);

  const filtered = useMemo(() => {
    let products = [...MOCK_PRODUCTS].filter(p => p.is_active);

    // Category filter
    if (activeCat !== 'all') products = products.filter(p => p.category_id === activeCat);

    // Size filter — check inventory
    if (activeSize) {
      products = products.filter(p => {
        const variant = p.variants?.find(v => v.size === activeSize);
        if (!variant) return false;
        const inv = p.inventory?.find(i => i.variant_id === variant.id);
        return (inv?.quantity ?? 0) > 0;
      });
    }

    // In-stock filter
    if (inStockOnly) {
      products = products.filter(p =>
        p.inventory?.some(i => i.quantity > 0)
      );
    }

    // Sort
    switch (activeSort) {
      case 'price-asc':  return [...products].sort((a, b) => a.price - b.price);
      case 'price-desc': return [...products].sort((a, b) => b.price - a.price);
      case 'newest':     return [...products].sort((a, b) => b.created_at.localeCompare(a.created_at));
      default:           return products;
    }
  }, [activeCat, activeSort, activeSize, inStockOnly]);

  const activeCount = (activeCat !== 'all' ? 1 : 0) + (activeSize ? 1 : 0) + (inStockOnly ? 1 : 0);

  const clearAll = () => { setActiveCat('all'); setActiveSize(''); setInStockOnly(false); setActiveSort('default'); };

  return (
    <div className="sg-section" id="all-products">
      {/* Section header */}
      <div className="sh-row">
        <div className="sh-left">
          <span className="sh-eyebrow">Full Collection</span>
          <h2 className="sh-title">All Products</h2>
        </div>
        {activeCount > 0 && (
          <button className="sh-view-all" onClick={clearAll} style={{ color: 'var(--blush)' }}>
            Clear filters ({activeCount}) ✕
          </button>
        )}
      </div>

      {/* Filter + sort bar */}
      <div className="sg-filter-bar">
        {/* Category tabs */}
        <div className="sg-filter-group">
          <button className={`sg-filter-pill${activeCat === 'all' ? ' active' : ''}`} onClick={() => setActiveCat('all')}>
            All
          </button>
          {CATEGORIES.map(c => (
            <button key={c.id} className={`sg-filter-pill${activeCat === c.id ? ' active' : ''}`}
              onClick={() => setActiveCat(activeCat === c.id ? 'all' : c.id)}>
              {c.label}
            </button>
          ))}
        </div>

        {/* Size filter */}
        <div className="sg-filter-group">
          {SIZES.map(s => (
            <button key={s} className={`sg-filter-pill sg-filter-pill--size${activeSize === s ? ' active' : ''}`}
              onClick={() => setActiveSize(activeSize === s ? '' : s as SizeFilter)}>
              {s}
            </button>
          ))}
        </div>

        {/* Sort + in-stock */}
        <div className="sg-filter-right">
          <button
            className={`sg-filter-pill${inStockOnly ? ' active' : ''}`}
            onClick={() => setInStockOnly(p => !p)}
          >
            In Stock
          </button>
          <select
            className="sg-sort-select"
            value={activeSort}
            onChange={e => setActiveSort(e.target.value as SortKey)}
          >
            {SORT_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>
      </div>

      {/* Results count */}
      <div className="sg-results-count">
        {filtered.length} product{filtered.length !== 1 ? 's' : ''}
        {activeCount > 0 ? ` matching filters` : ''}
      </div>

      {filtered.length === 0 ? (
        <div className="sg-empty">
          <p>No products match your filters.</p>
          <button onClick={clearAll}>Clear all filters</button>
        </div>
      ) : (
        <div className="sg-grid-2col">
          {filtered.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 4} />)}
        </div>
      )}
    </div>
  );
}

export default function ShopGrid() {
  const newArrivals = NEW_ARRIVALS_IDS.map(getProduct).filter(Boolean) as Product[];
  const topSellers  = TOP_SELLERS_IDS.map(getProduct).filter(Boolean) as Product[];
  const { openCategoryOverlay } = useUIStore();

  const oc = (id: string) => {
    const cat = CATEGORIES.find(c => c.id === id);
    if (cat) openCategoryOverlay(cat);
  };

  return (
    <div className="sg-root" id="shop">

      {/* ── NEW ARRIVALS ── */}
      <div className="sg-section">
        <SectionHeader title="New Arrivals" catId="cat-1" label="SS25" />
        <div className="sg-grid-2col">
          {newArrivals.map((p, i) => <ProductCard key={p.id} product={p} priority={i < 2} />)}
        </div>
      </div>

      {/* ── INNER MARQUEE ── */}
      <div className="sg-marquee" aria-hidden>
        <div className="sg-marquee-track">
          {['WEAR THE RARE', '✦', 'STREET CORE', '✦', 'SS25', '✦', 'FEEL THE EASE', '✦',
            'PREMIUM GSM', '✦', 'INDIA MADE', '✦', 'WEAR THE RARE', '✦', 'STREET CORE', '✦',
            'SS25', '✦', 'FEEL THE EASE', '✦', 'PREMIUM GSM', '✦', 'INDIA MADE', '✦'].map((t, i) => (
            <span key={i} className="sg-marquee-item">{t}</span>
          ))}
        </div>
      </div>

      {/* ── SHOP BY CATEGORY ── */}
      <div className="sg-section">
        <div className="sh-row">
          <div className="sh-left">
            <span className="sh-eyebrow">Collections</span>
            <h2 className="sh-title">Shop By Category</h2>
          </div>
        </div>
        <div className="sg-cat-strip">
          {[
            { id: 'cat-1', name: "Men's Oversized",  img: '/products/men-tee-2.jpg' },
            { id: 'cat-2', name: "Women's Oversized", img: '/products/women-tee-back-1.jpg' },
            { id: 'cat-6', name: "Women's Combo",     img: '/products/women-combo-1.jpg' },
            { id: 'cat-3', name: "Men's Sleeveless",  img: null },
            { id: 'cat-4', name: "Women's Sleeveless",img: null },
            { id: 'cat-5', name: "Men's Combo",       img: null },
          ].map(cat => (
            <button key={cat.id} className="sg-cat-pill" onClick={() => oc(cat.id)}>
              <div className="sg-cat-pill-img">
                {cat.img ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={cat.img} alt={cat.name} />
                ) : (
                  <div className="sg-cat-pill-placeholder">RE</div>
                )}
              </div>
              <span className="sg-cat-pill-name">{cat.name}</span>
            </button>
          ))}
        </div>
      </div>

      {/* ── TOP SELLERS ── */}
      <div className="sg-section" id="top-sellers">
        <SectionHeader title="Top Sellers" useFullCollection label="Most Loved" />
        <div className="sg-grid-2col">
          {topSellers.map(p => <ProductCard key={p.id} product={p} />)}
        </div>
      </div>

      {/* ── ALL PRODUCTS with sort/filter ── */}
      <AllProductsGrid />

      {/* ── TRUST STRIP ── */}
      <div className="sg-trust-strip">
        <div className="sg-trust-item">
          <span className="sg-trust-num">240 GSM</span>
          <span className="sg-trust-label">Min. Fabric</span>
        </div>
        <div className="sg-trust-divider" />
        <div className="sg-trust-item">
          <span className="sg-trust-num">India</span>
          <span className="sg-trust-label">Made</span>
        </div>
      </div>

    </div>
  );
}
