import React, { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { ActiveTab } from '../types/store';

interface HeaderProps {
  activeTab: ActiveTab;
  onSelectTab: (tab: ActiveTab) => void;
  cartCount: number;
  onOpenCart: () => void;
  isAdmin: boolean;
  announcement?: string;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  cartCount,
  onOpenCart,
  isAdmin,
  announcement,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [bannerDismissed, setBannerDismissed] = useState(false);

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'store', label: 'المتجر' },
    { id: 'tracking', label: 'تتبع الطلب' },
    { id: 'requests', label: 'اطلبي منتج' },
    { id: 'community', label: 'دعوة الأصدقاء' },
    { id: 'account', label: 'حسابي' },
    ...(isAdmin ? [{ id: 'admin' as ActiveTab, label: 'الإدارة' }] : []),
  ];

  const handleNav = (tab: ActiveTab) => {
    onSelectTab(tab);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <>
      {announcement && !bannerDismissed && (
        <div className="bg-[#181615] text-[#FAF9F6] text-xs py-2 px-4 relative">
          <div className="max-w-[1200px] mx-auto flex items-center justify-center gap-4">
            <p className="truncate text-center tracking-wide">{announcement}</p>
            <button
              type="button"
              onClick={() => setBannerDismissed(true)}
              aria-label="إغلاق الشريط"
              className="text-[#C8C0B2] hover:text-white transition-colors shrink-0 cursor-pointer p-0.5"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-[#E6E1D7]">
        <div className="max-w-[1200px] mx-auto px-4 md:px-8 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => handleNav('store')}
            className="font-display text-2xl font-bold tracking-tight text-[#181615] whitespace-nowrap shrink-0 cursor-pointer hover:text-[#9E7C38] transition-colors"
            dir="ltr"
          >
            Mero Store
          </button>

          {/* Zone 2: 4-5 single-line text navigation links */}
          <nav className="hidden md:flex items-center gap-7 text-sm font-medium" aria-label="التنقل الرئيسي">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#181615] border-[#9E7C38]'
                      : 'text-[#625C53] border-transparent hover:text-[#181615]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onOpenCart}
              className="flex items-center gap-2 px-4 py-2 bg-[#181615] text-[#FAF9F6] text-xs font-medium rounded-sm hover:bg-[#2E2A27] transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[40px]"
            >
              <ShoppingBag className="w-4 h-4 stroke-[1.75]" />
              <span>السلة</span>
              <span className="tabular-nums text-[#E5C882]">({cartCount})</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
              className="md:hidden p-2 text-[#181615] hover:bg-[#F2EFE9] rounded-sm transition-colors cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-[#E6E1D7] bg-[#FAF9F6] px-4 py-3 flex flex-col gap-1"
            aria-label="قائمة الجوال"
          >
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleNav(item.id)}
                  className={`text-right px-3 py-2.5 text-sm font-medium rounded-sm transition-colors cursor-pointer ${
                    active ? 'bg-[#F2EFE9] text-[#181615]' : 'text-[#625C53] hover:bg-[#F2EFE9]/60'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>
    </>
  );
};
