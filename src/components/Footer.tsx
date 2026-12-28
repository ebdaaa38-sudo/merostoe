import React from 'react';
import { ActiveTab } from '../types/store';
import { BrandMark } from './BrandMark';

interface FooterProps {
  onNavigate: (tab: ActiveTab) => void;
}

export const Footer: React.FC<FooterProps> = ({ onNavigate }) => {
  const go = (tab: ActiveTab) => {
    onNavigate(tab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-[#E6E1D7] bg-[#F2EFE9]/60 mt-16">
      <div className="max-w-[1200px] mx-auto px-4 md:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
        <div className="md:col-span-6 space-y-4">
          <div className="flex items-center gap-3">
            <BrandMark size={36} />
            <span className="font-display text-xl font-bold text-[#181615]" dir="ltr">
              Mero Store
            </span>
          </div>
          <p className="text-sm text-[#625C53] leading-[1.85] max-w-md">
            أدوات منزلية، مفروشات، كل حاجة ترند، إكسسوارات استانلس، وميكب بأسعار تحفة.
            اختيارات متجددة بعناية وتوصيل سريع حتى باب بيتك.
          </p>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-sm">
          <p className="font-semibold text-[#181615] mb-3">روابط سريعة</p>
          <button type="button" onClick={() => go('store')} className="block text-[#625C53] hover:text-[#181615] cursor-pointer">
            المتجر والأقسام
          </button>
          <button type="button" onClick={() => go('tracking')} className="block text-[#625C53] hover:text-[#181615] cursor-pointer">
            تتبع توصيل الطلب
          </button>
          <button type="button" onClick={() => go('requests')} className="block text-[#625C53] hover:text-[#181615] cursor-pointer">
            اطلبي منتج مش موجود
          </button>
          <button type="button" onClick={() => go('community')} className="block text-[#625C53] hover:text-[#181615] cursor-pointer">
            دعوة الأصدقاء والقرايب
          </button>
          <button type="button" onClick={() => go('account')} className="block text-[#625C53] hover:text-[#181615] cursor-pointer">
            طلباتي والمفضلة
          </button>
        </div>

        <div className="md:col-span-3 space-y-2.5 text-sm">
          <p className="font-semibold text-[#181615] mb-3">أقسامنا</p>
          <p className="text-[#625C53]">أدوات منزلية · مفروشات</p>
          <p className="text-[#625C53]">ترندات · إكسسوارات استانلس</p>
          <p className="text-[#625C53]">ميكب ومستحضرات تجميل</p>
          <p className="text-xs text-[#625C53] pt-2">توصيل لجميع المحافظات</p>
        </div>
      </div>

      <div className="border-t border-[#E6E1D7] py-4 px-4 md:px-8">
        <div className="max-w-[1200px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#625C53]">
          <p>© 2026 Mero Store — جميع الحقوق محفوظة</p>
          <p>الدفع عند الاستلام · توصيل لجميع المحافظات</p>
        </div>
      </div>
    </footer>
  );
};
