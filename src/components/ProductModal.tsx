import React, { useState } from 'react';
import { Heart, Minus, Plus, ShoppingBag, X } from 'lucide-react';
import { CATEGORY_META, Product, formatPrice } from '../types/store';
import { SafeImage } from './SafeImage';

interface ProductModalProps {
  product: Product | null;
  onClose: () => void;
  onAddToCart: (product: Product, quantity: number) => void;
  isWished: boolean;
  onToggleWishlist: (productId: string) => void;
}

export const ProductModal: React.FC<ProductModalProps> = ({
  product,
  onClose,
  onAddToCart,
  isWished,
  onToggleWishlist,
}) => {
  const [quantity, setQuantity] = useState(1);

  if (!product) return null;

  const hasDiscount = typeof product.oldPrice === 'number' && product.oldPrice > product.price;
  const savings = hasDiscount ? (product.oldPrice as number) - product.price : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 flex items-center justify-center p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={product.title}
    >
      <div
        className="bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm max-w-3xl w-full overflow-hidden grid grid-cols-1 md:grid-cols-2 max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="aspect-[4/3] md:aspect-auto bg-[#F2EFE9] relative overflow-hidden">
          <SafeImage
            src={product.imageUrl}
            alt={product.title}
            className="w-full h-full object-cover"
            fallbackLabel={product.title}
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق التفاصيل"
            className="md:hidden absolute top-3 right-3 w-9 h-9 bg-white/95 rounded-full flex items-center justify-center text-[#181615] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 sm:p-8 flex flex-col overflow-y-auto">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="text-xs text-[#625C53] flex items-center gap-2">
              <span>{CATEGORY_META[product.category].label}</span>
              {product.tag && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-[#9E7C38] font-medium">{product.tag}</span>
                </>
              )}
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق التفاصيل"
              className="hidden md:flex p-1.5 text-[#625C53] hover:text-[#181615] transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <h2 className="font-display text-2xl font-bold text-[#181615] leading-snug mb-3">
            {product.title}
          </h2>

          <div className="flex items-baseline gap-3 mb-5">
            <span className="text-2xl font-bold text-[#181615] tabular-nums">
              {formatPrice(product.price)}
            </span>
            {hasDiscount && (
              <>
                <span className="text-sm text-[#8E867B] line-through tabular-nums">
                  {formatPrice(product.oldPrice as number)}
                </span>
                <span className="text-xs font-medium text-[#2A6F4E] tabular-nums">
                  وفري {formatPrice(savings)}
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-[#625C53] leading-[1.85] mb-6 border-t border-[#E6E1D7] pt-5">
            {product.description}
          </p>

          <div className="text-xs text-[#625C53] space-y-1.5 mb-6">
            <p>الحالة: {product.inStock ? 'متوفر للطلب الفوري' : 'غير متوفر حالياً'}</p>
            <p>الدفع: عند الاستلام أو بالاتفاق عبر الواتساب</p>
          </div>

          <div className="mt-auto space-y-3">
            {product.inStock && (
              <div className="flex items-center gap-3">
                <div className="flex items-center border border-[#E6E1D7] bg-white rounded-sm">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    aria-label="تقليل الكمية"
                    className="w-10 h-10 flex items-center justify-center text-[#181615] hover:bg-[#F2EFE9] cursor-pointer"
                  >
                    <Minus className="w-4 h-4" />
                  </button>
                  <span className="w-10 text-center text-sm font-semibold tabular-nums">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.min(20, q + 1))}
                    aria-label="زيادة الكمية"
                    className="w-10 h-10 flex items-center justify-center text-[#181615] hover:bg-[#F2EFE9] cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onAddToCart(product, quantity);
                    setQuantity(1);
                    onClose();
                  }}
                  className="flex-1 h-10 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#9E7C38] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShoppingBag className="w-4 h-4" />
                  <span>أضيفي للسلة</span>
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => onToggleWishlist(product.id)}
              className="w-full py-2.5 border border-[#E6E1D7] bg-white text-xs font-medium text-[#181615] rounded-sm hover:border-[#9E7C38] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              <Heart className={`w-4 h-4 ${isWished ? 'fill-[#8E3B46] text-[#8E3B46]' : ''}`} />
              <span>{isWished ? 'موجود في المفضلة' : 'حفظ في المفضلة'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
