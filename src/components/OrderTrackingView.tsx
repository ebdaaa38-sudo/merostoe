import React, { useCallback, useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Clock,
  Copy,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  RefreshCw,
  Search,
  Share2,
  Truck,
  XCircle,
} from 'lucide-react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../lib/firebase';
import {
  ORDER_STATUS_META,
  ORDER_TRACKING_STEPS,
  Order,
  OrderStatus,
  OrderTracking,
  StoreSettings,
  formatIsoArabicDate,
  formatTimestamp,
} from '../types/store';

interface OrderTrackingViewProps {
  initialOrderNumber?: string;
  userOrders: Order[];
  settings: StoreSettings;
  onNotify: (msg: string) => void;
  onOpenAccount: () => void;
}

const STEP_INDEX: Record<Exclude<OrderStatus, 'cancelled'>, number> = {
  pending: 0,
  preparing: 1,
  shipped: 2,
  delivered: 3,
};

const STEP_ICONS: Record<Exclude<OrderStatus, 'cancelled'>, React.FC<{ className?: string }>> = {
  pending: Clock,
  preparing: Package,
  shipped: Truck,
  delivered: CheckCircle2,
};

function orderToTrackingFallback(order: Order): OrderTracking {
  const itemCount = order.items.reduce((sum, item) => sum + item.quantity, 0);
  return {
    orderNumber: order.orderNumber,
    orderId: order.id,
    status: order.status,
    city: order.city,
    itemCount: Math.max(1, itemCount),
    courierName: order.courierName || '',
    courierPhone: order.courierPhone || '',
    trackingCode: order.trackingCode || '',
    estimatedDelivery: order.estimatedDelivery || '',
    deliveryNote: order.deliveryNote || '',
    timeline:
      order.timeline && order.timeline.length > 0
        ? order.timeline
        : [
            {
              status: order.status,
              note:
                order.status === 'pending'
                  ? 'تم استلام طلبك بنجاح وهو قيد المراجعة والتأكيد.'
                  : `حالة الطلب الحالية: ${ORDER_STATUS_META[order.status].label}.`,
              at: '',
            },
          ],
    createdAt: order.createdAt,
    updatedAt: order.updatedAt,
  };
}

export const OrderTrackingView: React.FC<OrderTrackingViewProps> = ({
  initialOrderNumber = '',
  userOrders,
  settings,
  onNotify,
  onOpenAccount,
}) => {
  const [inputCode, setInputCode] = useState(initialOrderNumber);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<OrderTracking | null>(null);
  const [searchedCode, setSearchedCode] = useState('');
  const [copiedKey, setCopiedKey] = useState<string>('');

  const lookupOrder = useCallback(
    async (rawCode: string) => {
      const normalized = rawCode.trim().toUpperCase().replace(/\s+/g, '');
      setErrorMsg('');

      if (!/^MS-[0-9]{4,8}$/.test(normalized)) {
        setResult(null);
        setSearchedCode('');
        setErrorMsg('يرجى إدخال رقم طلب صحيح يبدأ بـ MS- مثل MS-482910.');
        return;
      }

      setLoading(true);
      setSearchedCode(normalized);
      try {
        const snap = await getDoc(doc(db, 'orderTracking', normalized));
        if (snap.exists()) {
          setResult(snap.data() as OrderTracking);
          return;
        }

        const localMatch = userOrders.find((o) => o.orderNumber === normalized);
        if (localMatch) {
          setResult(orderToTrackingFallback(localMatch));
          return;
        }

        setResult(null);
        setErrorMsg(`لم يتم العثور على طلب برقم ${normalized}. تأكدي من الرقم وحاولي مرة أخرى.`);
      } catch {
        const localMatch = userOrders.find((o) => o.orderNumber === normalized);
        if (localMatch) {
          setResult(orderToTrackingFallback(localMatch));
          return;
        }
        setResult(null);
        setErrorMsg('تعذر الوصول لبيانات التتبع حالياً. حاولي مرة أخرى بعد لحظات.');
      } finally {
        setLoading(false);
      }
    },
    [userOrders]
  );

  useEffect(() => {
    if (initialOrderNumber) {
      setInputCode(initialOrderNumber);
      lookupOrder(initialOrderNumber);
    }
  }, [initialOrderNumber, lookupOrder]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    lookupOrder(inputCode);
  };

  const handleCopy = async (text: string, key: string, message: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      onNotify(message);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? '' : prev)), 2000);
    } catch {
      onNotify('تعذر النسخ التلقائي.');
    }
  };

  const buildShareLink = (orderNumber: string) => {
    try {
      const url = new URL(window.location.href);
      url.searchParams.set('track', orderNumber);
      return url.toString();
    } catch {
      return `/?track=${orderNumber}`;
    }
  };

  const buildWhatsappSupportHref = (orderNumber: string) => {
    const cleanNum = settings.whatsappNumber.replace(/[^0-9]/g, '');
    const msg = encodeURIComponent(`أهلاً Mero Store، أريد الاستفسار عن حالة توصيل طلبي رقم ${orderNumber}`);
    return cleanNum ? `https://wa.me/${cleanNum}?text=${msg}` : `https://wa.me/?text=${msg}`;
  };

  const isCancelled = result?.status === 'cancelled';
  const currentIndex = result && result.status !== 'cancelled' ? STEP_INDEX[result.status] : -1;
  const sortedTimeline = result
    ? [...(result.timeline || [])].reverse()
    : [];

  return (
    <section className="max-w-[960px] mx-auto px-4 md:px-8 py-12 space-y-10">
      {/* Header */}
      <div className="text-center max-w-xl mx-auto space-y-3">
        <p className="text-xs font-medium text-[#9E7C38] tracking-[0.14em]">خدمة التوصيل المباشرة</p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#181615]">
          تتبّعي توصيل طلبك
        </h1>
        <p className="text-sm text-[#625C53] leading-relaxed">
          أدخلي رقم الطلب الذي ظهر لكِ عند التأكيد لمتابعة مراحل التجهيز والشحن وبيانات المندوب
          أولاً بأول.
        </p>
      </div>

      {/* Search Card */}
      <div className="bg-white border border-[#E6E1D7] rounded-sm p-6 sm:p-8 space-y-5">
        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-[#625C53] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              dir="ltr"
              value={inputCode}
              onChange={(e) => setInputCode(e.target.value.toUpperCase())}
              placeholder="MS-482910"
              aria-label="رقم الطلب"
              maxLength={20}
              className="w-full pr-10 pl-4 py-3 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm font-semibold text-[#181615] tracking-wider placeholder:font-normal placeholder:text-[#9C9488] focus:outline-none focus:border-[#9E7C38]"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="px-7 py-3 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#9E7C38] transition-colors cursor-pointer whitespace-nowrap disabled:bg-[#9C9488]"
          >
            {loading ? 'جاري البحث...' : 'عرض حالة الطلب'}
          </button>
        </form>

        {userOrders.length > 0 && (
          <div className="pt-4 border-t border-[#E6E1D7] flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#625C53] ml-1">طلباتك الأخيرة:</span>
            {userOrders.slice(0, 5).map((order) => {
              const active = searchedCode === order.orderNumber;
              return (
                <button
                  key={order.id}
                  type="button"
                  onClick={() => {
                    setInputCode(order.orderNumber);
                    lookupOrder(order.orderNumber);
                  }}
                  dir="ltr"
                  className={`px-3 py-1.5 text-xs font-medium rounded-sm border transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#181615] text-[#FAF9F6] border-[#181615]'
                      : 'bg-[#FAF9F6] text-[#181615] border-[#E6E1D7] hover:border-[#9E7C38]'
                  }`}
                >
                  {order.orderNumber}
                </button>
              );
            })}
          </div>
        )}

        {errorMsg && (
          <div className="p-3.5 bg-[#8E3B46]/5 border border-[#8E3B46]/25 rounded-sm text-xs text-[#8E3B46]">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Empty State Prompt */}
      {!result && !loading && !errorMsg && (
        <div className="bg-[#F2EFE9]/60 border border-[#E6E1D7] rounded-sm p-8 sm:p-10 text-center space-y-3">
          <Truck className="w-9 h-9 text-[#9E7C38] stroke-[1.35] mx-auto" />
          <p className="font-semibold text-[#181615] text-sm">هل نسيتِ رقم طلبك؟</p>
          <p className="text-xs text-[#625C53] max-w-md mx-auto leading-relaxed">
            يمكنكِ العثور على جميع أرقام طلباتك السابقة وحالتها مباشرة من صفحة حسابك، أو من رسالة
            تأكيد الطلب على واتساب.
          </p>
          <button
            type="button"
            onClick={onOpenAccount}
            className="mt-2 px-5 py-2 border border-[#E6E1D7] bg-white text-xs font-medium text-[#181615] rounded-sm hover:border-[#9E7C38] transition-colors cursor-pointer"
          >
            فتح طلباتي في حسابي
          </button>
        </div>
      )}

      {/* Result Card */}
      {result && (
        <div className="space-y-6">
          {/* Summary & Actions Bar */}
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#E6E1D7]">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs text-[#625C53]">
                  <span>رقم الطلب</span>
                  <span className="font-bold text-[#181615] text-base tabular-nums" dir="ltr">
                    {result.orderNumber}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#625C53]">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#9E7C38]" />
                    {result.city}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{result.itemCount} قطعة</span>
                  <span aria-hidden="true">·</span>
                  <span className={`font-semibold ${ORDER_STATUS_META[result.status].tone}`}>
                    {ORDER_STATUS_META[result.status].label}
                  </span>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => lookupOrder(result.orderNumber)}
                  disabled={loading}
                  className="px-3.5 py-2 border border-[#E6E1D7] bg-[#FAF9F6] text-xs font-medium text-[#181615] rounded-sm hover:border-[#9E7C38] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
                  <span>تحديث</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      buildShareLink(result.orderNumber),
                      'link',
                      'تم نسخ رابط التتبع المباشر.'
                    )
                  }
                  className="px-3.5 py-2 border border-[#E6E1D7] bg-[#FAF9F6] text-xs font-medium text-[#181615] rounded-sm hover:border-[#9E7C38] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedKey === 'link' ? (
                    <Check className="w-3.5 h-3.5 text-[#2A6F4E]" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span>نسخ الرابط</span>
                </button>
              </div>
            </div>

            {/* Progress Stepper or Cancelled State */}
            {isCancelled ? (
              <div className="p-5 bg-[#8E3B46]/5 border border-[#8E3B46]/25 rounded-sm flex items-start gap-3">
                <XCircle className="w-6 h-6 text-[#8E3B46] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-[#8E3B46]">تم إلغاء هذا الطلب</p>
                  <p className="text-xs text-[#625C53] leading-relaxed">
                    {result.deliveryNote ||
                      'إذا كنتِ ترغبين في إعادة الطلب أو الاستفسار عن سبب الإلغاء تواصلي معنا عبر واتساب.'}
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-5 md:gap-3 pt-2">
                {ORDER_TRACKING_STEPS.map((step, idx) => {
                  const Icon = STEP_ICONS[step.status];
                  const done = idx <= currentIndex;
                  const isCurrent = idx === currentIndex;
                  return (
                    <div key={step.status} className="relative flex md:flex-col items-start md:items-center gap-4 md:gap-3 md:text-center">
                      {/* Horizontal connector on desktop */}
                      {idx < ORDER_TRACKING_STEPS.length - 1 && (
                        <div
                          aria-hidden="true"
                          className={`hidden md:block absolute top-5 right-[calc(50%+24px)] w-[calc(100%-48px)] h-[2px] ${
                            idx < currentIndex ? 'bg-[#9E7C38]' : 'bg-[#E6E1D7]'
                          }`}
                        />
                      )}
                      {/* Vertical connector on mobile */}
                      {idx < ORDER_TRACKING_STEPS.length - 1 && (
                        <div
                          aria-hidden="true"
                          className={`md:hidden absolute top-11 right-5 w-[2px] h-[calc(100%-16px)] ${
                            idx < currentIndex ? 'bg-[#9E7C38]' : 'bg-[#E6E1D7]'
                          }`}
                        />
                      )}

                      <div
                        className={`relative z-10 w-10 h-10 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                          done
                            ? isCurrent
                              ? 'bg-[#181615] text-[#E5C882] border-[#181615]'
                              : 'bg-[#9E7C38] text-white border-[#9E7C38]'
                            : 'bg-[#FAF9F6] text-[#9C9488] border-[#E6E1D7]'
                        }`}
                      >
                        <Icon className="w-4 h-4 stroke-[1.75]" />
                      </div>

                      <div className="space-y-0.5 pb-3 md:pb-0">
                        <p className={`text-sm font-bold ${done ? 'text-[#181615]' : 'text-[#9C9488]'}`}>
                          {step.label}
                        </p>
                        <p className="text-xs text-[#625C53] leading-snug">{step.subtitle}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Latest Update Message */}
            {result.deliveryNote && !isCancelled && (
              <div className="p-4 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-xs text-[#181615] leading-relaxed">
                <span className="font-semibold text-[#9E7C38] ml-1.5">آخر تحديث:</span>
                {result.deliveryNote}
              </div>
            )}

            {/* Estimated Delivery & Courier Details */}
            {(result.estimatedDelivery || result.courierName || result.courierPhone || result.trackingCode) && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-[#E6E1D7]">
                {result.estimatedDelivery && (
                  <div className="bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm p-4 space-y-1">
                    <p className="text-xs text-[#625C53]">موعد التوصيل المتوقع</p>
                    <p className="text-sm font-bold text-[#181615]">{result.estimatedDelivery}</p>
                  </div>
                )}

                {result.courierName && (
                  <div className="bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm p-4 space-y-1">
                    <p className="text-xs text-[#625C53]">شركة الشحن / المندوب</p>
                    <p className="text-sm font-bold text-[#181615]">{result.courierName}</p>
                  </div>
                )}

                {result.trackingCode && (
                  <div className="bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm p-4 flex items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-[#625C53]">رقم البوليصة</p>
                      <p className="text-sm font-bold text-[#181615] tabular-nums truncate" dir="ltr">
                        {result.trackingCode}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(result.trackingCode, 'waybill', 'تم نسخ رقم البوليصة.')
                      }
                      aria-label="نسخ رقم البوليصة"
                      className="p-2 border border-[#E6E1D7] bg-white rounded-sm hover:border-[#9E7C38] cursor-pointer shrink-0"
                    >
                      {copiedKey === 'waybill' ? (
                        <Check className="w-4 h-4 text-[#2A6F4E]" />
                      ) : (
                        <Copy className="w-4 h-4 text-[#181615]" />
                      )}
                    </button>
                  </div>
                )}

                {result.courierPhone && (
                  <div className="bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm p-4 flex items-center justify-between gap-3">
                    <div className="space-y-1 min-w-0">
                      <p className="text-xs text-[#625C53]">هاتف المندوب</p>
                      <p className="text-sm font-bold text-[#181615] tabular-nums truncate" dir="ltr">
                        {result.courierPhone}
                      </p>
                    </div>
                    <a
                      href={`tel:${result.courierPhone.replace(/[^0-9+]/g, '')}`}
                      className="px-3 py-2 bg-[#181615] text-[#FAF9F6] text-xs font-medium rounded-sm hover:bg-[#9E7C38] transition-colors inline-flex items-center gap-1.5 shrink-0"
                    >
                      <Phone className="w-3.5 h-3.5" />
                      <span>اتصال</span>
                    </a>
                  </div>
                )}
              </div>
            )}

            {/* Support Link */}
            <div className="pt-4 border-t border-[#E6E1D7] flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-[#625C53]">
                تاريخ الطلب: {formatTimestamp(result.createdAt)}
              </span>
              <a
                href={buildWhatsappSupportHref(result.orderNumber)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 font-medium text-[#181615] hover:text-[#9E7C38] transition-colors"
              >
                <MessageCircle className="w-4 h-4" />
                <span>تواصلي معنا بخصوص هذا الطلب</span>
              </a>
            </div>
          </div>

          {/* Detailed Timeline */}
          {sortedTimeline.length > 0 && (
            <div className="bg-white border border-[#E6E1D7] rounded-sm p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-xl font-bold text-[#181615]">سجل تحديثات التوصيل</h2>
              <div className="space-y-4">
                {sortedTimeline.map((entry, idx) => {
                  const meta = ORDER_STATUS_META[entry.status];
                  return (
                    <div
                      key={`${entry.status}-${entry.at}-${idx}`}
                      className="flex items-start gap-3 pb-4 border-b border-[#E6E1D7] last:border-b-0 last:pb-0"
                    >
                      <div
                        className={`w-2.5 h-2.5 rounded-full mt-1.5 shrink-0 ${
                          idx === 0 ? 'bg-[#9E7C38]' : 'bg-[#D6CFC2]'
                        }`}
                      />
                      <div className="flex-1 space-y-1">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className={`text-sm font-semibold ${meta.tone}`}>{meta.label}</span>
                          {entry.at && (
                            <span className="text-xs text-[#625C53]">
                              {formatIsoArabicDate(entry.at)}
                            </span>
                          )}
                        </div>
                        {entry.note && (
                          <p className="text-xs text-[#625C53] leading-relaxed">{entry.note}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
};
