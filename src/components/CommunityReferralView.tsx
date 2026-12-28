import React, { useState } from 'react';
import { Check, Copy, MessageCircle, Users } from 'lucide-react';
import type { User } from 'firebase/auth';
import { CATEGORY_META, CategoryKey, UserProfile } from '../types/store';
import { BrandMark } from './BrandMark';

interface CommunityReferralViewProps {
  user: User | null;
  profile: UserProfile | null;
  onSignIn: () => Promise<void>;
}

const CATEGORIES: CategoryKey[] = ['household', 'linens', 'trending', 'stainless', 'makeup'];

export const CommunityReferralView: React.FC<CommunityReferralViewProps> = ({
  user,
  profile,
  onSignIn,
}) => {
  const [copiedType, setCopiedType] = useState<'link' | 'code' | null>(null);

  const shareUrl = (() => {
    const base = window.location.origin + window.location.pathname;
    return profile?.referralCode ? `${base}?ref=${profile.referralCode}` : base;
  })();

  const shareMessage = `اكتشفي متجر Mero Store — فيه أدوات منزلية، مفروشات، ترندات، استانلس، وميكب بأسعار تحفة. ادخلي شوفي التشكيلة:\n${shareUrl}`;

  const copyText = async (text: string, type: 'link' | 'code') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedType(type);
      setTimeout(() => setCopiedType(null), 2000);
    } catch {
      setCopiedType(null);
    }
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 md:px-8 py-12 space-y-12">
      {/* Group Story */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch border-b border-[#E6E1D7] pb-12">
        <div className="lg:col-span-7 flex flex-col justify-center">
          <div className="flex items-center gap-3 mb-5">
            <BrandMark size={44} />
            <div className="text-xs text-[#625C53]">
              <p className="font-semibold text-[#181615] text-sm" dir="ltr">Mero Store</p>
              <p>متجر شامل لكل احتياجاتك</p>
            </div>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#181615] mb-5">
            شاركي الموقع مع أصحابك وقرايبك
          </h1>

          <blockquote className="text-base text-[#181615] leading-[1.95] bg-white border border-[#E6E1D7] rounded-sm p-6 mb-6">
            كل اللي بتدوري عليه في مكان واحد: أدوات منزلية، مفروشات، أحدث الترندات،
            إكسسوارات استانلس، وميكب مختار بعناية وبأسعار تحفة. شاركي الرابط مع أصحابك
            وقرايبك علشان الكل يستفاد، ودمتم بخير جميعاً.
          </blockquote>

          <div className="flex flex-wrap items-center gap-4 text-xs text-[#625C53]">
            <span>أسعار مميزة للجميع</span>
            <span aria-hidden="true">·</span>
            <span>تحديثات يومية</span>
            <span aria-hidden="true">·</span>
            <span>طلبات خاصة متاحة</span>
          </div>
        </div>

        {/* Share & Invite Card */}
        <div className="lg:col-span-5 bg-white border border-[#E6E1D7] rounded-sm p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-[#9E7C38] mb-3">
              <Users className="w-5 h-5" />
              <span className="text-xs font-semibold">شاركِ الموقع مع من تحبين</span>
            </div>
            <h2 className="font-display text-2xl font-bold text-[#181615] mb-2">
              رابط الدعوة الخاص بكِ
            </h2>
            <p className="text-xs text-[#625C53] leading-relaxed mb-6">
              عند مشاركة رابطك مع أصحابك وقرايبك، يُحفظ كود الدعوة تلقائياً في صفحة إتمام
              الطلب لمعرفة من دعاهم إلى Mero Store.
            </p>

            {user && profile ? (
              <div className="space-y-4 mb-6">
                <div>
                  <label className="block text-xs text-[#625C53] mb-1.5">كود الدعوة</label>
                  <div className="flex items-center gap-2">
                    <div
                      dir="ltr"
                      className="flex-1 px-3.5 py-2.5 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm font-bold text-[#181615] tracking-wider"
                    >
                      {profile.referralCode}
                    </div>
                    <button
                      type="button"
                      onClick={() => copyText(profile.referralCode, 'code')}
                      className="px-4 py-2.5 border border-[#E6E1D7] bg-white text-xs font-medium text-[#181615] rounded-sm hover:border-[#9E7C38] inline-flex items-center gap-1.5 cursor-pointer min-h-[42px]"
                    >
                      {copiedType === 'code' ? <Check className="w-3.5 h-3.5 text-[#2A6F4E]" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedType === 'code' ? 'تم النسخ' : 'نسخ'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#F5EEDF] border border-[#E6D7B6] rounded-sm p-4 mb-6 space-y-3">
                <p className="text-xs text-[#181615] leading-relaxed">
                  سجلي دخولك للحصول على كود دعوة شخصي باسمك، أو شاركي رابط المتجر العام مباشرة.
                </p>
                <button
                  type="button"
                  onClick={onSignIn}
                  className="w-full py-2.5 bg-[#181615] text-[#FAF9F6] text-xs font-medium rounded-sm hover:bg-[#2E2A27] cursor-pointer"
                >
                  تسجيل الدخول لإصدار كودك
                </button>
              </div>
            )}
          </div>

          <div className="space-y-3">
            <a
              href={`https://wa.me/?text=${encodeURIComponent(shareMessage)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full py-3 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#9E7C38] transition-colors inline-flex items-center justify-center gap-2"
            >
              <MessageCircle className="w-4 h-4" />
              <span>مشاركة الدعوة عبر واتساب</span>
            </a>

            <button
              type="button"
              onClick={() => copyText(shareUrl, 'link')}
              className="w-full py-2.5 border border-[#E6E1D7] bg-white text-xs font-medium text-[#181615] rounded-sm hover:bg-[#F2EFE9] inline-flex items-center justify-center gap-2 cursor-pointer"
            >
              {copiedType === 'link' ? <Check className="w-4 h-4 text-[#2A6F4E]" /> : <Copy className="w-4 h-4" />}
              <span>{copiedType === 'link' ? 'تم نسخ رابط الموقع بنجاح' : 'نسخ رابط الموقع'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* What Members Find Here */}
      <div>
        <h2 className="font-display text-2xl font-bold text-[#181615] mb-6">
          ماذا تجدين في Mero Store؟
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {CATEGORIES.map((key, idx) => (
            <div key={key} className="bg-white border border-[#E6E1D7] rounded-sm p-6">
              <p className="text-xs text-[#9E7C38] font-medium tabular-nums mb-2">
                0{idx + 1}.
              </p>
              <h3 className="font-display text-xl font-bold text-[#181615] mb-2">
                {CATEGORY_META[key].label}
              </h3>
              <p className="text-sm text-[#625C53] leading-relaxed">
                {CATEGORY_META[key].description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
