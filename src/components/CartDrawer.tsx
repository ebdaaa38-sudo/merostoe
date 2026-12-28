import React, { useEffect, useState } from 'react';
import { CheckCircle2, MessageCircle, Minus, Plus, Tag, Trash2, Truck, X } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  CartItem,
  Coupon,
  StoreSettings,
  computeCouponDiscount,
  formatPrice,
} from '../types/store';
import { SafeImage } from './SafeImage';

interface CartDrawerProps {
  open: boolean;
  onClose: () => void;
  items: CartItem[];
  onUpdateQty: (productId: string, delta: number) => void;
  onRemoveItem: (productId: string) => void;
  onClearCart: () => void;
  settings: StoreSettings;
  coupons: Coupon[];
  user: User | null;
  onSignIn: () => Promise<void>;
  initialReferralCode: string;
  onSubmitOrder: (payload: {
    customerName: string;
    phone: string;
    city: string;
    address: string;
    notes: string;
    referralCode: string;
    couponCode: string;
    discountAmount: number;
    subtotal: number;
    shippingFee: number;
    total: number;
  }) => Promise<string>;
  onTrackOrder: (orderNumber: string) => void;
}

const EGYPT_CITIES = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'الدقهلية',
  'الشرقية',
  'الغربية',
  'القليوبية',
  'المنوفية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'مطروح',
];

export const CartDrawer: React.FC<CartDrawerProps> = ({
  open,
  onClose,
  items,
  onUpdateQty,
  onRemoveItem,
  onClearCart,
  settings,
  coupons,
  user,
  onSignIn,
  initialReferralCode,
  onSubmitOrder,
  onTrackOrder,
}) => {
  const [step, setStep] = useState<'cart' | 'checkout' | 'success'>('cart');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('القاهرة');
  const [address, setAddress] = useState('');
  const [notes, setNotes] = useState('');
  const [referralCode, setReferralCode] = useState(initialReferralCode);
  const [couponInput, setCouponInput] = useState('');
  const [appliedCoupon, setAppliedCoupon] = useState<Coupon | null>(null);
  const [couponFeedback, setCouponFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [confirmedOrderNumber, setConfirmedOrderNumber] = useState('');
  const [confirmedSummary, setConfirmedSummary] = useState<{
    items: CartItem[];
    total: number;
    discount: number;
    couponCode: string;
    name: string;
    city: string;
  } | null>(null);

  useEffect(() => {
    if (user?.displayName && !customerName) {
      setCustomerName(user.displayName);
    }
  }, [user, customerName]);

  useEffect(() => {
    if (initialReferralCode && !referralCode) {
      setReferralCode(initialReferralCode);
    }
  }, [initialReferralCode, referralCode]);

  if (!open) return null;

  const subtotal = items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const couponEval = appliedCoupon ? computeCouponDiscount(appliedCoupon, subtotal) : null;
  const discountAmount = couponEval?.valid ? couponEval.discount : 0;
  const afterDiscount = Math.max(0, subtotal - discountAmount);
  const freeThreshold = settings.freeShippingThreshold || 1200;
  const shippingFee = afterDiscount >= freeThreshold || subtotal === 0 ? 0 : settings.shippingFee;
  const total = afterDiscount + shippingFee;
  const remainingForFree = Math.max(0, freeThreshold - afterDiscount);
  const freeProgress = Math.min(100, freeThreshold > 0 ? (afterDiscount / freeThreshold) * 100 : 100);

  const handleApplyCoupon = () => {
    const clean = couponInput.trim().toUpperCase();
    if (!clean) {
      setCouponFeedback({ type: 'err', text: 'اكتبي كود الخصم أولاً.' });
      return;
    }
    const found = coupons.find((c) => c.code.toUpperCase() === clean);
    if (!found) {
      setAppliedCoupon(null);
      setCouponFeedback({ type: 'err', text: 'كود الخصم غير صحيح أو غير موجود.' });
      return;
    }
    const check = computeCouponDiscount(found, subtotal);
    if (!check.valid) {
      setAppliedCoupon(null);
      setCouponFeedback({ type: 'err', text: check.reason || 'لا يمكن تطبيق هذا الكوبون حالياً.' });
      return;
    }
    setAppliedCoupon(found);
    setCouponFeedback({
      type: 'ok',
      text: `تم تطبيق الكوبون ${found.code} — وفرتي ${formatPrice(check.discount)}!`,
    });
  };

  const handleRemoveCoupon = () => {
    setAppliedCoupon(null);
    setCouponInput('');
    setCouponFeedback(null);
  };

  const handleClose = () => {
    if (step === 'success') {
      setStep('cart');
    }
    setErrorMsg('');
    onClose();
  };

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!user) {
      setErrorMsg('يرجى تسجيل الدخول أولاً لحفظ الطلب.');
      return;
    }

    const cleanName = customerName.trim();
    const cleanPhone = phone.trim();
    const cleanAddress = address.trim();

    if (cleanName.length < 2) {
      setErrorMsg('يرجى إدخال الاسم الكامل.');
      return;
    }
    if (!/^[0-9+\-\s]{8,20}$/.test(cleanPhone)) {
      setErrorMsg('يرجى إدخال رقم هاتف صحيح (8 إلى 20 رقم).');
      return;
    }
    if (cleanAddress.length < 5) {
      setErrorMsg('يرجى إدخال العنوان بالتفصيل لتسهيل التوصيل.');
      return;
    }

    setSubmitting(true);
    try {
      const snapshotItems = [...items];
      const usedCoupon = couponEval?.valid && appliedCoupon ? appliedCoupon.code : '';
      const orderNum = await onSubmitOrder({
        customerName: cleanName.slice(0, 80),
        phone: cleanPhone.slice(0, 20),
        city: city.slice(0, 60),
        address: cleanAddress.slice(0, 240),
        notes: notes.trim().slice(0, 300),
        referralCode: referralCode.trim().toUpperCase().slice(0, 30),
        couponCode: usedCoupon,
        discountAmount,
        subtotal,
        shippingFee,
        total,
      });
      setConfirmedOrderNumber(orderNum);
      setConfirmedSummary({
        items: snapshotItems,
        total,
        discount: discountAmount,
        couponCode: usedCoupon,
        name: cleanName,
        city,
      });
      onClearCart();
      handleRemoveCoupon();
      setStep('success');
      setAddress('');
      setNotes('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'تعذر تسجيل الطلب، حاولي مرة أخرى.');
    } finally {
      setSubmitting(false);
    }
  };

  const buildWhatsappHref = () => {
    const cleanNum = settings.whatsappNumber.replace(/[^0-9]/g, '');
    const itemLines = (confirmedSummary?.items || [])
      .map((it) => `• ${it.title} × ${it.quantity} (${formatPrice(it.price * it.quantity)})`)
      .join('\n');
    const discountLine =
      confirmedSummary && confirmedSummary.discount > 0
        ? `\nكوبون الخصم (${confirmedSummary.couponCode}): -${formatPrice(confirmedSummary.discount)}`
        : '';
    const text = `أهلاً Mero Store، تم تسجيل طلبي رقم ${confirmedOrderNumber}\nالاسم: ${confirmedSummary?.name || ''}\nالمحافظة: ${confirmedSummary?.city || ''}\n${itemLines}${discountLine}\nالإجمالي عند الاستلام: ${formatPrice(confirmedSummary?.total || 0)}`;
    const encoded = encodeURIComponent(text);
    return cleanNum ? `https://wa.me/${cleanNum}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/45 flex justify-end"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
      aria-label="سلة التسوق"
    >
      <aside
        className="w-full max-w-md bg-[#FAF9F6] h-full border-r border-[#E6E1D7] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#E6E1D7] flex items-center justify-between bg-white">
          <h2 className="font-display text-xl font-bold text-[#181615]">
            {step === 'cart' && `سلة التسوق (${items.reduce((s, i) => s + i.quantity, 0)})`}
            {step === 'checkout' && 'إتمام الطلب'}
            {step === 'success' && 'تم تأكيد طلبك'}
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="إغلاق السلة"
            className="p-2 text-[#625C53] hover:text-[#181615] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {step === 'success' ? (
          <div className="p-8 flex-1 flex flex-col items-center justify-center text-center overflow-y-auto">
            <CheckCircle2 className="w-14 h-14 text-[#2A6F4E] stroke-[1.5] mb-4" />
            <h3 className="font-display text-2xl font-bold text-[#181615] mb-2">
              شكراً لثقتك في Mero Store
            </h3>
            <p className="text-sm text-[#625C53] mb-4">
              رقم طلبك هو{' '}
              <span className="font-bold text-[#181615] tabular-nums" dir="ltr">
                {confirmedOrderNumber}
              </span>
            </p>
            <p className="text-xs text-[#625C53] leading-relaxed mb-6 max-w-xs">
              تم حفظ طلبك بنجاح وحالته الآن: قيد المراجعة. يمكنك متابعته في صفحة «حسابي» أو
              إرسال ملخصه مباشرة عبر واتساب لتأكيد أسرع.
            </p>

            {confirmedSummary && (
              <div className="w-full bg-white border border-[#E6E1D7] rounded-sm p-4 text-right mb-6 space-y-2">
                {confirmedSummary.items.map((item) => (
                  <div key={item.productId} className="flex justify-between gap-2 text-xs text-[#625C53]">
                    <span className="truncate">
                      {item.title} × {item.quantity}
                    </span>
                    <span className="tabular-nums shrink-0 text-[#181615]">
                      {formatPrice(item.price * item.quantity)}
                    </span>
                  </div>
                ))}
                {confirmedSummary.discount > 0 && (
                  <div className="flex justify-between text-xs text-[#2A6F4E]">
                    <span>خصم الكوبون ({confirmedSummary.couponCode})</span>
                    <span className="tabular-nums">-{formatPrice(confirmedSummary.discount)}</span>
                  </div>
                )}
                <div className="pt-2 border-t border-[#E6E1D7] flex justify-between text-sm font-bold text-[#181615]">
                  <span>الإجمالي عند الاستلام</span>
                  <span className="tabular-nums">{formatPrice(confirmedSummary.total)}</span>
                </div>
              </div>
            )}

            <div className="w-full space-y-3">
              <button
                type="button"
                onClick={() => {
                  const num = confirmedOrderNumber;
                  handleClose();
                  onTrackOrder(num);
                }}
                className="w-full py-3 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#9E7C38] transition-colors inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Truck className="w-4 h-4" />
                <span>تتبّعي توصيل طلبك الآن</span>
              </button>
              <a
                href={buildWhatsappHref()}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-2.5 border border-[#E6E1D7] bg-white text-xs font-medium text-[#181615] rounded-sm hover:border-[#9E7C38] transition-colors inline-flex items-center justify-center gap-2"
              >
                <MessageCircle className="w-4 h-4" />
                <span>إرسال ملخص الطلب عبر واتساب</span>
              </a>
              <button
                type="button"
                onClick={handleClose}
                className="w-full py-2.5 border border-[#E6E1D7] bg-transparent text-xs font-medium text-[#625C53] rounded-sm hover:text-[#181615] cursor-pointer"
              >
                متابعة التسوق
              </button>
            </div>
          </div>
        ) : items.length === 0 ? (
          <div className="p-8 flex-1 flex flex-col items-center justify-center text-center">
            <p className="font-display text-xl font-bold text-[#181615] mb-2">السلة فارغة حالياً</p>
            <p className="text-sm text-[#625C53] mb-6">
              تصفحي أقسامنا وأضيفي القطع اللي عجبتك لإتمام الطلب بسهولة.
            </p>
            <button
              type="button"
              onClick={handleClose}
              className="px-6 py-2.5 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#2F2B28] cursor-pointer"
            >
              تصفحي المنتجات
            </button>
          </div>
        ) : step === 'cart' ? (
          <>
            <div className="px-6 py-3 bg-[#F2EFE9] border-b border-[#E6E1D7]">
              <p className="text-xs text-[#181615] mb-2">
                {remainingForFree === 0
                  ? 'مبروك! حصلتي على شحن مجاني لطلبك.'
                  : `أضيفي منتجات بقيمة ${formatPrice(remainingForFree)} للحصول على شحن مجاني.`}
              </p>
              <div className="h-1.5 bg-[#E6E1D7] rounded-full overflow-hidden">
                <div
                  className="h-full bg-[#9E7C38] transition-all duration-300"
                  style={{ width: `${freeProgress}%` }}
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
              {items.map((item) => (
                <div
                  key={item.productId}
                  className="flex gap-3 bg-white border border-[#E6E1D7] rounded-sm p-3"
                >
                  <div className="w-20 h-20 bg-[#F2EFE9] rounded-sm overflow-hidden shrink-0">
                    <SafeImage
                      src={item.imageUrl}
                      alt={item.title}
                      className="w-full h-full object-cover"
                      fallbackLabel={item.title}
                    />
                  </div>
                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-xs font-semibold text-[#181615] line-clamp-2 leading-snug">
                        {item.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => onRemoveItem(item.productId)}
                        aria-label="حذف المنتج"
                        className="text-[#8E867B] hover:text-[#8E3B46] p-0.5 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="flex items-center justify-between mt-2">
                      <div className="flex items-center border border-[#E6E1D7] rounded-sm">
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, -1)}
                          aria-label="تقليل"
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F2EFE9] cursor-pointer"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="w-7 text-center text-xs font-semibold tabular-nums">
                          {item.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => onUpdateQty(item.productId, 1)}
                          aria-label="زيادة"
                          className="w-7 h-7 flex items-center justify-center hover:bg-[#F2EFE9] cursor-pointer"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <span className="text-sm font-bold text-[#181615] tabular-nums">
                        {formatPrice(item.price * item.quantity)}
                      </span>
                    </div>
                  </div>
                </div>
              ))}

              {/* Discount Coupon Box */}
              <div className="bg-white border border-[#E6E1D7] rounded-sm p-3.5 space-y-2.5">
                <label className="text-xs font-medium text-[#181615] flex items-center gap-1.5">
                  <Tag className="w-3.5 h-3.5 text-[#9E7C38]" />
                  <span>هل لديكِ كوبون خصم؟</span>
                </label>

                {appliedCoupon && couponEval?.valid ? (
                  <div className="flex items-center justify-between gap-2 bg-[#EEF6F2] border border-[#BDDCCC] rounded-sm px-3 py-2 text-xs">
                    <span className="text-[#2A6F4E] font-semibold">
                      <span dir="ltr">{appliedCoupon.code}</span> · خصم {formatPrice(discountAmount)}
                    </span>
                    <button
                      type="button"
                      onClick={handleRemoveCoupon}
                      className="text-[#8E3B46] hover:underline cursor-pointer"
                    >
                      إزالة
                    </button>
                  </div>
                ) : (
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      maxLength={24}
                      dir="ltr"
                      placeholder="MERO10"
                      className="flex-1 px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-xs text-right uppercase focus:border-[#9E7C38] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCoupon}
                      className="px-4 py-2 bg-[#181615] text-white text-xs font-medium rounded-sm hover:bg-[#9E7C38] cursor-pointer whitespace-nowrap"
                    >
                      تطبيق
                    </button>
                  </div>
                )}

                {couponFeedback && (
                  <p
                    className={`text-[11px] ${
                      couponFeedback.type === 'ok' ? 'text-[#2A6F4E]' : 'text-[#8E3B46]'
                    }`}
                  >
                    {couponFeedback.text}
                  </p>
                )}
              </div>
            </div>

            <div className="p-6 border-t border-[#E6E1D7] bg-white space-y-3">
              <div className="space-y-1.5 text-sm">
                <div className="flex justify-between text-[#625C53]">
                  <span>المجموع الفرعي</span>
                  <span className="tabular-nums">{formatPrice(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-[#2A6F4E]">
                    <span>خصم الكوبون ({appliedCoupon?.code})</span>
                    <span className="tabular-nums">-{formatPrice(discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[#625C53]">
                  <span>الشحن</span>
                  <span className="tabular-nums">
                    {shippingFee === 0 ? 'مجاني' : formatPrice(shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between font-bold text-[#181615] pt-2 border-t border-[#E6E1D7]">
                  <span>الإجمالي عند الاستلام</span>
                  <span className="tabular-nums">{formatPrice(total)}</span>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setStep('checkout')}
                className="w-full py-3 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#9E7C38] transition-colors cursor-pointer"
              >
                متابعة بيانات التوصيل
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handlePlaceOrder} className="flex-1 flex flex-col overflow-hidden">
            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {!user && (
                <div className="bg-[#F5EEDF] border border-[#E6D7B6] rounded-sm p-4 space-y-3">
                  <p className="text-xs text-[#181615] leading-relaxed">
                    لإتمام وحفظ طلبك ومتابعة حالته في حسابك، سجلي دخولك أو أنشئي حساباً (سلتك
                    محفوظة ولن تضيع).
                  </p>
                  <button
                    type="button"
                    onClick={onSignIn}
                    className="w-full py-2.5 bg-[#181615] text-[#FAF9F6] text-xs font-medium rounded-sm hover:bg-[#2E2A27] cursor-pointer"
                  >
                    تسجيل الدخول / إنشاء حساب
                  </button>
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1.5">الاسم بالكامل</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  maxLength={80}
                  placeholder="مثال: مريم أحمد"
                  className="w-full px-3 py-2.5 bg-white border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1.5">رقم الموبايل / واتساب</label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  maxLength={20}
                  dir="ltr"
                  placeholder="01012345678"
                  className="w-full px-3 py-2.5 bg-white border border-[#E6E1D7] rounded-sm text-sm text-right focus:border-[#9E7C38] focus:outline-none tabular-nums"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1.5">المحافظة</label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3 py-2.5 bg-white border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none cursor-pointer"
                >
                  {EGYPT_CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1.5">العنوان بالتفصيل</label>
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  maxLength={240}
                  placeholder="المنطقة، الشارع، رقم العمارة والشقة..."
                  className="w-full px-3 py-2.5 bg-white border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none resize-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1.5">
                  كود دعوة (اختياري)
                </label>
                <input
                  type="text"
                  value={referralCode}
                  onChange={(e) => setReferralCode(e.target.value.toUpperCase())}
                  maxLength={30}
                  dir="ltr"
                  placeholder="MERO-XXXX"
                  className="w-full px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-sm text-right focus:border-[#9E7C38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1.5">
                  ملاحظات إضافية (اختياري)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  maxLength={300}
                  placeholder="مثال: اللون المفضل أو موعد التوصيل المناسب"
                  className="w-full px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                />
              </div>

              {errorMsg && (
                <p className="text-xs text-[#8E3B46] bg-[#FBEFF0] border border-[#E5C1C5] rounded-sm p-3">
                  {errorMsg}
                </p>
              )}
            </div>

            <div className="p-6 border-t border-[#E6E1D7] bg-white space-y-3">
              {discountAmount > 0 && (
                <div className="flex justify-between text-xs text-[#2A6F4E]">
                  <span>خصم الكوبون ({appliedCoupon?.code})</span>
                  <span className="tabular-nums">-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-bold text-[#181615]">
                <span>المبلغ المطلوب عند الاستلام</span>
                <span className="tabular-nums">{formatPrice(total)}</span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setStep('cart')}
                  className="px-4 py-3 border border-[#E6E1D7] text-xs font-medium text-[#181615] rounded-sm hover:bg-[#F2EFE9] cursor-pointer"
                >
                  رجوع
                </button>
                <button
                  type="submit"
                  disabled={submitting || !user}
                  className={`flex-1 py-3 text-sm font-medium rounded-sm transition-colors ${
                    submitting || !user
                      ? 'bg-[#C8C0B2] text-white cursor-not-allowed'
                      : 'bg-[#181615] text-[#FAF9F6] hover:bg-[#9E7C38] cursor-pointer'
                  }`}
                >
                  {submitting ? 'جاري تسجيل الطلب...' : 'تأكيد الطلب (الدفع عند الاستلام)'}
                </button>
              </div>
            </div>
          </form>
        )}
      </aside>
    </div>
  );
};
