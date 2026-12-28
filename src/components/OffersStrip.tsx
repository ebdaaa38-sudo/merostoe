import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Tag } from 'lucide-react';
import { CATEGORY_META, CategoryKey, Offer } from '../types/store';

interface OffersStripProps {
  offers: Offer[];
  onShopCategory: (category: 'all' | CategoryKey) => void;
}

export const OffersStrip: React.FC<OffersStripProps> = ({ offers, onShopCategory }) => {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const visibleOffers = offers.filter((o) => {
    if (!o.active) return false;
    if (o.endDate) {
      const end = new Date(`${o.endDate}T23:59:59`);
      if (!Number.isNaN(end.getTime()) && Date.now() > end.getTime()) return false;
    }
    return true;
  });

  if (visibleOffers.length === 0) return null;

  const handleCopy = async (offer: Offer) => {
    if (!offer.couponCode) return;
    try {
      await navigator.clipboard.writeText(offer.couponCode);
      setCopiedId(offer.id);
      setTimeout(() => setCopiedId((prev) => (prev === offer.id ? null : prev)), 2000);
    } catch {
      setCopiedId(null);
    }
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 md:px-8 pt-12 pb-2">
      <div className="flex items-end justify-between gap-4 mb-5">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#181615]">
            العروض وكوبونات الخصم
          </h2>
          <p className="text-sm text-[#625C53] mt-1">
            انسخي كود الخصم وطبقيه مباشرة في سلة التسوق قبل تأكيد الطلب
          </p>
        </div>
      </div>

      <div className={`grid grid-cols-1 ${visibleOffers.length > 1 ? 'md:grid-cols-2' : ''} gap-5`}>
        {visibleOffers.map((offer) => {
          const isCopied = copiedId === offer.id;
          const catLabel =
            offer.category === 'all' ? 'جميع الأقسام' : CATEGORY_META[offer.category].label;
          return (
            <article
              key={offer.id}
              className="bg-white border border-[#E6E1D7] rounded-sm p-6 flex flex-col justify-between gap-5"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#625C53] mb-2">
                  <span className="font-semibold text-[#9E7C38] inline-flex items-center gap-1">
                    <Tag className="w-3.5 h-3.5" />
                    {offer.discountLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{catLabel}</span>
                  {offer.endDate && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">حتى {offer.endDate}</span>
                    </>
                  )}
                </div>

                <h3 className="font-display text-xl font-bold text-[#181615] mb-1.5">
                  {offer.title}
                </h3>
                {offer.subtitle && (
                  <p className="text-sm text-[#625C53] leading-relaxed">{offer.subtitle}</p>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#E6E1D7]">
                {offer.couponCode ? (
                  <button
                    type="button"
                    onClick={() => handleCopy(offer)}
                    className="px-4 py-2 bg-[#F5EEDF] border border-[#C5A055]/60 text-[#181615] text-xs font-bold rounded-sm hover:bg-[#EFE2C6] transition-colors inline-flex items-center gap-2 cursor-pointer min-h-[38px]"
                  >
                    {isCopied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#2A6F4E]" />
                        <span>تم النسخ ({offer.couponCode})</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5 text-[#9E7C38]" />
                        <span dir="ltr">{offer.couponCode}</span>
                      </>
                    )}
                  </button>
                ) : (
                  <span className="text-xs text-[#625C53]">خصم مباشر داخل القسم</span>
                )}

                <button
                  type="button"
                  onClick={() => onShopCategory(offer.category)}
                  className="text-xs font-semibold text-[#181615] hover:text-[#9E7C38] inline-flex items-center gap-1.5 cursor-pointer whitespace-nowrap"
                >
                  <span>تسوقي العرض</span>
                  <ArrowLeft className="w-3.5 h-3.5" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
};
