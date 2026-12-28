import React, { useMemo, useState } from 'react';
import { Heart, Search, ShoppingBag } from 'lucide-react';
import { CATEGORY_META, CategoryKey, Product, formatPrice } from '../types/store';
import { SafeImage } from './SafeImage';

interface CatalogSectionProps {
  products: Product[];
  loading: boolean;
  wishlistIds: string[];
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  onViewProduct: (product: Product) => void;
  showingDemoNotice: boolean;
  selectedCategory?: 'all' | CategoryKey;
  onSelectCategory?: (category: 'all' | CategoryKey) => void;
}

const CATEGORY_ORDER: CategoryKey[] = ['household', 'linens', 'trending', 'stainless', 'makeup'];

type SortOption = 'featured' | 'price-asc' | 'price-desc';

export const CatalogSection: React.FC<CatalogSectionProps> = ({
  products,
  loading,
  wishlistIds,
  onToggleWishlist,
  onAddToCart,
  onViewProduct,
  showingDemoNotice,
  selectedCategory: externalCategory,
  onSelectCategory,
}) => {
  const [internalCategory, setInternalCategory] = useState<'all' | CategoryKey>('all');
  const selectedCategory = externalCategory ?? internalCategory;
  const setSelectedCategory = (cat: 'all' | CategoryKey) => {
    setInternalCategory(cat);
    onCategoryChangeSafe(cat);
  };
  const onCategoryChangeSafe = (cat: 'all' | CategoryKey) => {
    if (onSelectCategory) onSelectCategory(cat);
  };
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = products.filter((p) => {
      const matchCat = selectedCategory === 'all' || p.category === selectedCategory;
      const matchQuery =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        CATEGORY_META[p.category].label.includes(q);
      return matchCat && matchQuery;
    });

    if (sortBy === 'price-asc') {
      return [...list].sort((a, b) => a.price - b.price);
    }
    if (sortBy === 'price-desc') {
      return [...list].sort((a, b) => b.price - a.price);
    }
    return [...list].sort((a, b) => Number(b.featured) - Number(a.featured));
  }, [products, selectedCategory, searchQuery, sortBy]);

  return (
    <section id="catalog" className="max-w-[1200px] mx-auto px-4 md:px-8 py-14">
      {/* Compact Visual Department Strip */}
      <div className="mb-12">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#181615]">
              أقسام المتجر
            </h2>
            <p className="text-sm text-[#625C53] mt-1">
              اختاري القسم المناسب لتصفح أحدث القطع والأسعار
            </p>
          </div>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className="text-xs font-medium text-[#9E7C38] hover:text-[#181615] transition-colors cursor-pointer whitespace-nowrap"
            >
              عرض جميع الأقسام
            </button>
          )}
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4">
          {CATEGORY_ORDER.map((key) => {
            const cat = CATEGORY_META[key];
            const active = selectedCategory === key;
            const count = products.filter((p) => p.category === key).length;
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  setSelectedCategory(active ? 'all' : key);
                }}
                className={`group text-right border rounded-sm overflow-hidden bg-white transition-all cursor-pointer ${
                  active
                    ? 'border-[#9E7C38] ring-1 ring-[#9E7C38]'
                    : 'border-[#E6E1D7] hover:border-[#C5A055]'
                }`}
              >
                <div className="aspect-[4/3] overflow-hidden bg-[#F2EFE9]">
                  <SafeImage
                    src={cat.imageUrl}
                    alt={cat.label}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    fallbackLabel={cat.label}
                  />
                </div>
                <div className="p-3">
                  <p className="text-sm font-semibold text-[#181615] truncate">{cat.label}</p>
                  <p className="text-xs text-[#625C53] mt-0.5 tabular-nums">{count} منتج</p>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="border-t border-b border-[#E6E1D7] py-4 mb-8 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`px-3.5 py-2 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px] ${
              selectedCategory === 'all'
                ? 'bg-[#181615] text-[#FAF9F6]'
                : 'text-[#625C53] hover:bg-[#F2EFE9] hover:text-[#181615]'
            }`}
          >
            الكل ({products.length})
          </button>
          {CATEGORY_ORDER.map((key) => {
            const active = selectedCategory === key;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedCategory(key)}
                className={`px-3.5 py-2 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 transition-colors cursor-pointer min-h-[38px] ${
                  active
                    ? 'bg-[#181615] text-[#FAF9F6]'
                    : 'text-[#625C53] hover:bg-[#F2EFE9] hover:text-[#181615]'
                }`}
              >
                {CATEGORY_META[key].shortLabel}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-4 h-4 text-[#625C53] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="ابحثي عن منتج أو قسم..."
              className="w-full pr-9 pl-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-sm text-[#181615] placeholder:text-[#8E867B] focus:border-[#9E7C38] focus:outline-none min-h-[40px]"
            />
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="ترتيب المنتجات"
            className="px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs font-medium text-[#181615] focus:border-[#9E7C38] focus:outline-none min-h-[40px] cursor-pointer"
          >
            <option value="featured">الأبرز أولاً</option>
            <option value="price-asc">السعر: من الأقل للأعلى</option>
            <option value="price-desc">السعر: من الأعلى للأقل</option>
          </select>
        </div>
      </div>

      {showingDemoNotice && (
        <div className="mb-6 text-xs text-[#625C53] flex items-center gap-2">
          <span>تشكيلة العرض التمهيدية لـ Mero Store — يمكن لإدارة المتجر تعديلها أو نشرها مباشرة من لوحة الإدارة.</span>
        </div>
      )}

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div key={idx} className="bg-white border border-[#E6E1D7] rounded-sm overflow-hidden animate-pulse">
              <div className="aspect-[4/3] bg-[#F2EFE9]" />
              <div className="p-5 space-y-3">
                <div className="h-3 w-20 bg-[#F2EFE9] rounded-sm" />
                <div className="h-5 w-4/5 bg-[#F2EFE9] rounded-sm" />
                <div className="h-4 w-24 bg-[#F2EFE9] rounded-sm" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredProducts.length === 0 ? (
        <div className="bg-white border border-[#E6E1D7] rounded-sm p-12 text-center">
          <p className="font-display text-xl font-bold text-[#181615] mb-2">
            لا توجد منتجات مطابقة للبحث
          </p>
          <p className="text-sm text-[#625C53] mb-6">
            جربي تغيير القسم أو كلمة البحث، أو أرسلي طلبك لنوفره لكِ.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedCategory('all');
              setSearchQuery('');
            }}
            className="px-5 py-2.5 bg-[#181615] text-[#FAF9F6] text-xs font-medium rounded-sm hover:bg-[#2F2B28] transition-colors cursor-pointer"
          >
            عرض جميع المنتجات
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
          {filteredProducts.map((product) => {
            const wished = wishlistIds.includes(product.id);
            const hasDiscount = typeof product.oldPrice === 'number' && product.oldPrice > product.price;
            return (
              <article
                key={product.id}
                className="group bg-white border border-[#E6E1D7] rounded-sm overflow-hidden flex flex-col transition-transform duration-200 hover:-translate-y-0.5 hover:border-[#C5A055]"
              >
                <div
                  className="relative aspect-[4/3] bg-[#F2EFE9] overflow-hidden cursor-pointer"
                  onClick={() => onViewProduct(product)}
                >
                  <SafeImage
                    src={product.imageUrl}
                    alt={product.title}
                    className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                    fallbackLabel={product.title}
                  />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleWishlist(product.id);
                    }}
                    aria-label={wished ? 'إزالة من المفضلة' : 'حفظ في المفضلة'}
                    className={`absolute top-3 left-3 w-9 h-9 rounded-full flex items-center justify-center transition-colors cursor-pointer ${
                      wished
                        ? 'bg-[#8E3B46] text-white'
                        : 'bg-white/90 text-[#181615] hover:bg-white'
                    }`}
                  >
                    <Heart className={`w-4 h-4 ${wished ? 'fill-current' : ''}`} />
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col">
                  {/* Unboxed quiet metadata */}
                  <div className="flex items-center gap-2 text-xs text-[#625C53] mb-2">
                    <span>{CATEGORY_META[product.category].label}</span>
                    {product.tag && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#9E7C38] font-medium">{product.tag}</span>
                      </>
                    )}
                    {!product.inStock && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-[#8E3B46] font-medium">غير متوفر حالياً</span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onViewProduct(product)}
                    className="text-right cursor-pointer mb-4"
                  >
                    <h3 className="text-base font-semibold text-[#181615] leading-snug line-clamp-2 hover:text-[#9E7C38] transition-colors">
                      {product.title}
                    </h3>
                  </button>

                  <div className="mt-auto pt-4 border-t border-[#E6E1D7] flex items-center justify-between gap-3">
                    <div className="flex items-baseline gap-2">
                      <span className="text-base font-bold text-[#181615] tabular-nums">
                        {formatPrice(product.price)}
                      </span>
                      {hasDiscount && (
                        <span className="text-xs text-[#8E867B] line-through tabular-nums">
                          {formatPrice(product.oldPrice as number)}
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      disabled={!product.inStock}
                      onClick={() => onAddToCart(product)}
                      className={`px-3.5 py-2 text-xs font-medium rounded-sm inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors min-h-[38px] ${
                        product.inStock
                          ? 'bg-[#181615] text-[#FAF9F6] hover:bg-[#9E7C38] cursor-pointer'
                          : 'bg-[#F2EFE9] text-[#8E867B] cursor-not-allowed'
                      }`}
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>{product.inStock ? 'أضيفي للسلة' : 'نفذت الكمية'}</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
