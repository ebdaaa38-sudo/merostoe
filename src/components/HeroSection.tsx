import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { HERO_IMAGE_URL } from '../types/store';
import { SafeImage } from './SafeImage';
import { BrandMark } from './BrandMark';

interface HeroSectionProps {
  onExplore: () => void;
  onOpenRequests: () => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  onExplore,
  onOpenRequests,
}) => {
  return (
    <section className="border-b border-[#E6E1D7] bg-[#FAF9F6]">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 pt-6 pb-8 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Editorial Copy Column */}
          <div className="lg:col-span-5 flex flex-col justify-center py-2 lg:py-8">
            <div className="flex items-center gap-3 mb-5">
              <BrandMark size={38} />
              <span className="text-xs font-medium text-[#625C53] tracking-wide">
                الموقع الرسمي لـ Mero Store
              </span>
            </div>

            <h1 className="font-display text-4xl sm:text-5xl font-bold text-[#181615] leading-[1.2] mb-5">
              كل حاجة وبأسعار تحفة في مكان واحد
            </h1>

            <p className="text-base text-[#625C53] leading-[1.85] max-w-[46ch] mb-8">
              متجرك المتكامل لكل احتياجات بيتك وإطلالتك. هتلاقي أدوات منزلية،
              مفروشات، كل حاجة ترند، إكسسوارات استانلس، وميكب مختار بعناية مع سهولة الطلب
              ومتابعة حالته في أي وقت.
            </p>

            <div className="flex flex-wrap items-center gap-5">
              <button
                type="button"
                onClick={onExplore}
                className="px-7 py-3 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#2F2B28] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap min-h-[44px]"
              >
                <span>تصفحي المنتجات</span>
                <ArrowLeft className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onOpenRequests}
                className="text-sm font-medium text-[#181615] border-b border-[#9E7C38] pb-1 hover:text-[#9E7C38] transition-colors cursor-pointer whitespace-nowrap min-h-[44px] inline-flex items-center"
              >
                اطلبي منتج مش موجود
              </button>
            </div>
          </div>

          {/* Editorial Hero Visual */}
          <div className="lg:col-span-7 relative overflow-hidden bg-[#F2EFE9] border border-[#E6E1D7] rounded-sm min-h-[280px] lg:min-h-[430px]">
            <SafeImage
              src={HERO_IMAGE_URL}
              alt="تشكيلة Mero Store من الأدوات المنزلية والمفروشات والإكسسوارات والميكب"
              className="w-full h-full object-cover lg:h-full"
              fallbackLabel="Mero Store — تشكيلة مختارة"
            />
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 via-black/35 to-transparent p-5 sm:p-6">
              <p className="text-[#FAF9F6] text-sm font-medium">
                أدوات منزلية · مفروشات · ترندات · استانلس · ميكب
              </p>
              <p className="text-[#E6DFD3] text-xs mt-1">
                تشكيلة متجددة بأسعار مميزة وتوصيل لجميع المحافظات
              </p>
            </div>
          </div>
        </div>

        {/* Clean 4-column store promises strip below the split */}
        <div className="mt-10 pt-8 border-t border-[#E6E1D7] grid grid-cols-2 lg:grid-cols-4 gap-6">
          <div>
            <p className="font-display text-xl font-bold text-[#181615]">أسعار تحفة</p>
            <p className="text-xs text-[#625C53] mt-1">اختيارات مميزة لكل بيت</p>
          </div>
          <div>
            <p className="font-display text-2xl font-bold text-[#181615] tabular-nums">5</p>
            <p className="text-xs text-[#625C53] mt-1">أقسام متنوعة تلبي كل بيت</p>
          </div>
          <div>
            <p className="font-display text-xl font-bold text-[#181615]">الدفع عند الاستلام</p>
            <p className="text-xs text-[#625C53] mt-1">معاينة وتأكيد قبل الشحن</p>
          </div>
          <div>
            <p className="font-display text-xl font-bold text-[#181615]">طلبات خاصة</p>
            <p className="text-xs text-[#625C53] mt-1">نوفرلك أي منتج ترند بتدوري عليه</p>
          </div>
        </div>
      </div>
    </section>
  );
};
