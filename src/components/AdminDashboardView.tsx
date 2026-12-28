import React, { useMemo, useState } from 'react';
import { Check, Copy, Pencil, Plus, Search, Share2, Trash2, Truck } from 'lucide-react';
import {
  ADMIN_EMAIL,
  AdminInvite,
  CATEGORY_META,
  CategoryKey,
  Coupon,
  DiscountType,
  ORDER_STATUS_META,
  Offer,
  Order,
  OrderStatus,
  Product,
  ProductRequest,
  REQUEST_CATEGORY_LABELS,
  REQUEST_STATUS_META,
  RequestStatus,
  StoreSettings,
  formatPrice,
  formatTimestamp,
  isCouponExpired,
} from '../types/store';
import { STUDIO_IMAGE_PRESETS } from '../data/catalog';
import { SafeImage } from './SafeImage';

interface AdminDashboardViewProps {
  products: Product[];
  usingDemoCatalog: boolean;
  coupons: Coupon[];
  usingDemoCoupons: boolean;
  offers: Offer[];
  usingDemoOffers: boolean;
  orders: Order[];
  requests: ProductRequest[];
  settings: StoreSettings;
  onSeedCatalog: () => Promise<void>;
  onSeedPromotions: () => Promise<void>;
  onSaveProduct: (data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onToggleProductStock: (product: Product) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onSaveCoupon: (data: Omit<Coupon, 'id' | 'createdAt' | 'updatedAt'>, isEdit: boolean) => Promise<void>;
  onToggleCoupon: (coupon: Coupon) => Promise<void>;
  onDeleteCoupon: (code: string) => Promise<void>;
  onSaveOffer: (data: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>, existingId?: string) => Promise<void>;
  onToggleOffer: (offer: Offer) => Promise<void>;
  onDeleteOffer: (offerId: string) => Promise<void>;
  onUpdateOrderStatus: (
    order: Order,
    status: OrderStatus,
    notes: string,
    tracking?: {
      courierName: string;
      courierPhone: string;
      trackingCode: string;
      estimatedDelivery: string;
      deliveryNote: string;
    }
  ) => Promise<void>;
  onUpdateRequest: (requestId: string, status: RequestStatus, adminReply: string) => Promise<void>;
  onSaveSettings: (settings: StoreSettings) => Promise<void>;
  adminInvites: AdminInvite[];
  onAddAdminInvite: (email: string, displayName: string) => Promise<void>;
  onRemoveAdminInvite: (inviteId: string) => Promise<void>;
}

const CATEGORIES: CategoryKey[] = ['household', 'linens', 'trending', 'stainless', 'makeup'];
const ORDER_STATUSES: OrderStatus[] = ['pending', 'preparing', 'shipped', 'delivered', 'cancelled'];
const REQUEST_STATUSES: RequestStatus[] = ['open', 'searching', 'available', 'closed'];

type AdminSection = 'products' | 'offers' | 'coupons' | 'orders' | 'requests' | 'managers' | 'settings';

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  products,
  usingDemoCatalog,
  coupons,
  usingDemoCoupons,
  offers,
  usingDemoOffers,
  orders,
  requests,
  settings,
  onSeedCatalog,
  onSeedPromotions,
  onSaveProduct,
  onToggleProductStock,
  onDeleteProduct,
  onSaveCoupon,
  onToggleCoupon,
  onDeleteCoupon,
  onSaveOffer,
  onToggleOffer,
  onDeleteOffer,
  onUpdateOrderStatus,
  onUpdateRequest,
  onSaveSettings,
  adminInvites,
  onAddAdminInvite,
  onRemoveAdminInvite,
}) => {
  const [section, setSection] = useState<AdminSection>('products');
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState('');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Manager invite form
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [newAdminName, setNewAdminName] = useState('');

  // Products search & filter
  const [prodSearch, setProdSearch] = useState('');
  const [prodFilter, setProdFilter] = useState<'all' | CategoryKey>('all');

  // Product form
  const [editingProdId, setEditingProdId] = useState<string | undefined>(undefined);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<CategoryKey>('household');
  const [price, setPrice] = useState('');
  const [oldPrice, setOldPrice] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [imageUrl, setImageUrl] = useState(STUDIO_IMAGE_PRESETS[1].url);
  const [inStock, setInStock] = useState(true);
  const [featured, setFeatured] = useState(false);

  // Coupon form
  const [editingCouponCode, setEditingCouponCode] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState('');
  const [discountType, setDiscountType] = useState<DiscountType>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderAmount, setMinOrderAmount] = useState('0');
  const [maxDiscount, setMaxDiscount] = useState('0');
  const [expiresAt, setExpiresAt] = useState('');
  const [couponActive, setCouponActive] = useState(true);
  const [couponNote, setCouponNote] = useState('');

  // Offer form
  const [editingOfferId, setEditingOfferId] = useState<string | undefined>(undefined);
  const [offerTitle, setOfferTitle] = useState('');
  const [offerSubtitle, setOfferSubtitle] = useState('');
  const [offerDiscountLabel, setOfferDiscountLabel] = useState('');
  const [offerCategory, setOfferCategory] = useState<'all' | CategoryKey>('all');
  const [offerCouponCode, setOfferCouponCode] = useState('');
  const [offerEndDate, setOfferEndDate] = useState('');
  const [offerActive, setOfferActive] = useState(true);

  // Orders filter
  const [orderStatusFilter, setOrderStatusFilter] = useState<'all' | OrderStatus>('all');

  // Settings draft
  const [draftSettings, setDraftSettings] = useState<StoreSettings>(settings);

  // Request replies draft
  const [replies, setReplies] = useState<Record<string, string>>({});

  // Order tracking editor draft
  const [editingTrackOrderId, setEditingTrackOrderId] = useState<string | null>(null);
  const [trackDraft, setTrackDraft] = useState<{
    status: OrderStatus;
    courierName: string;
    courierPhone: string;
    trackingCode: string;
    estimatedDelivery: string;
    deliveryNote: string;
  }>({
    status: 'pending',
    courierName: '',
    courierPhone: '',
    trackingCode: '',
    estimatedDelivery: '',
    deliveryNote: '',
  });

  const flash = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 3200);
  };

  // Filtered lists
  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    return products.filter((p) => {
      const catOk = prodFilter === 'all' || p.category === prodFilter;
      const qOk = !q || p.title.toLowerCase().includes(q) || CATEGORY_META[p.category].label.includes(q);
      return catOk && qOk;
    });
  }, [products, prodSearch, prodFilter]);

  const filteredOrders = useMemo(
    () => orders.filter((o) => orderStatusFilter === 'all' || o.status === orderStatusFilter),
    [orders, orderStatusFilter]
  );

  // KPI metrics
  const totalSales = useMemo(
    () => orders.filter((o) => o.status !== 'cancelled').reduce((s, o) => s + o.total, 0),
    [orders]
  );
  const pendingOrdersCount = orders.filter((o) => o.status === 'pending').length;
  const activePromosCount =
    coupons.filter((c) => c.active && !isCouponExpired(c.expiresAt)).length +
    offers.filter((o) => o.active).length;

  // Product handlers
  const resetProdForm = () => {
    setEditingProdId(undefined);
    setTitle('');
    setCategory('household');
    setPrice('');
    setOldPrice('');
    setTag('');
    setDescription('');
    setImageUrl(STUDIO_IMAGE_PRESETS[1].url);
    setInStock(true);
    setFeatured(false);
  };

  const startEditProduct = (p: Product) => {
    setEditingProdId(p.isDemo ? undefined : p.id);
    setTitle(p.title);
    setCategory(p.category);
    setPrice(String(p.price));
    setOldPrice(p.oldPrice ? String(p.oldPrice) : '');
    setTag(p.tag || '');
    setDescription(p.description);
    setImageUrl(p.imageUrl);
    setInStock(p.inStock);
    setFeatured(p.featured);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleProductSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = Number(price);
    const numericOld = oldPrice.trim() ? Number(oldPrice) : undefined;
    if (title.trim().length < 2 || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      flash('يرجى إدخال اسم منتج وسعر صحيح أكبر من صفر.');
      return;
    }

    setBusy(true);
    try {
      await onSaveProduct(
        {
          title: title.trim().slice(0, 100),
          category,
          price: numericPrice,
          ...(numericOld && Number.isFinite(numericOld) && numericOld > 0 ? { oldPrice: numericOld } : {}),
          description: description.trim().slice(0, 600),
          imageUrl: imageUrl.trim().slice(0, 500),
          inStock,
          featured,
          ...(tag.trim() ? { tag: tag.trim().slice(0, 30) } : {}),
        },
        editingProdId
      );
      resetProdForm();
      flash(editingProdId ? 'تم تحديث المنتج بنجاح.' : 'تمت إضافة المنتج إلى المتجر.');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'تعذر حفظ المنتج.');
    } finally {
      setBusy(false);
    }
  };

  // Coupon handlers
  const resetCouponForm = () => {
    setEditingCouponCode(null);
    setCouponCode('');
    setDiscountType('percent');
    setDiscountValue('10');
    setMinOrderAmount('0');
    setMaxDiscount('0');
    setExpiresAt('');
    setCouponActive(true);
    setCouponNote('');
  };

  const startEditCoupon = (c: Coupon) => {
    setEditingCouponCode(c.isDemo ? null : c.code);
    setCouponCode(c.code);
    setDiscountType(c.discountType);
    setDiscountValue(String(c.discountValue));
    setMinOrderAmount(String(c.minOrderAmount || 0));
    setMaxDiscount(String(c.maxDiscount || 0));
    setExpiresAt(c.expiresAt || '');
    setCouponActive(c.active);
    setCouponNote(c.note || '');
  };

  const handleCouponSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanCode = couponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '');
    const val = Number(discountValue);
    if (cleanCode.length < 3 || cleanCode.length > 24) {
      flash('كود الكوبون يجب أن يكون 3 إلى 24 حرف إنجليزي أو رقم.');
      return;
    }
    if (!Number.isFinite(val) || val <= 0 || (discountType === 'percent' && val > 95)) {
      flash('قيمة الخصم غير صحيحة (النسبة المئوية حتى 95%).');
      return;
    }
    setBusy(true);
    try {
      await onSaveCoupon(
        {
          code: cleanCode,
          discountType,
          discountValue: val,
          minOrderAmount: Math.max(0, Number(minOrderAmount) || 0),
          maxDiscount: Math.max(0, Number(maxDiscount) || 0),
          expiresAt: expiresAt.trim(),
          active: couponActive,
          note: couponNote.trim().slice(0, 200),
        },
        Boolean(editingCouponCode)
      );
      resetCouponForm();
      flash(editingCouponCode ? 'تم تحديث الكوبون.' : `تم إنشاء الكوبون ${cleanCode} بنجاح.`);
    } catch (err) {
      flash(err instanceof Error ? err.message : 'تعذر حفظ الكوبون.');
    } finally {
      setBusy(false);
    }
  };

  // Offer handlers
  const resetOfferForm = () => {
    setEditingOfferId(undefined);
    setOfferTitle('');
    setOfferSubtitle('');
    setOfferDiscountLabel('');
    setOfferCategory('all');
    setOfferCouponCode('');
    setOfferEndDate('');
    setOfferActive(true);
  };

  const startEditOffer = (o: Offer) => {
    setEditingOfferId(o.isDemo ? undefined : o.id);
    setOfferTitle(o.title);
    setOfferSubtitle(o.subtitle);
    setOfferDiscountLabel(o.discountLabel);
    setOfferCategory(o.category);
    setOfferCouponCode(o.couponCode);
    setOfferEndDate(o.endDate);
    setOfferActive(o.active);
  };

  const handleOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (offerTitle.trim().length < 2 || offerDiscountLabel.trim().length < 1) {
      flash('يرجى إدخال عنوان العرض وقيمة الخصم المعروضة.');
      return;
    }
    setBusy(true);
    try {
      await onSaveOffer(
        {
          title: offerTitle.trim().slice(0, 100),
          subtitle: offerSubtitle.trim().slice(0, 220),
          discountLabel: offerDiscountLabel.trim().slice(0, 40),
          category: offerCategory,
          couponCode: offerCouponCode.trim().toUpperCase().replace(/[^A-Z0-9_-]/g, '').slice(0, 24),
          endDate: offerEndDate.trim(),
          active: offerActive,
        },
        editingOfferId
      );
      resetOfferForm();
      flash(editingOfferId ? 'تم تحديث العرض.' : 'تمت إضافة العرض إلى واجهة المتجر.');
    } catch (err) {
      flash(err instanceof Error ? err.message : 'تعذر حفظ العرض.');
    } finally {
      setBusy(false);
    }
  };

  const handleCopyCode = async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode((p) => (p === code ? null : p)), 1800);
    } catch {
      setCopiedCode(null);
    }
  };

  return (
    <section className="max-w-[1200px] mx-auto px-4 md:px-8 py-10 space-y-8">
      <div className="border-b border-[#E6E1D7] pb-6">
        <h1 className="font-display text-3xl font-bold text-[#181615]">لوحة تحكم صاحب المتجر</h1>
        <p className="text-sm text-[#625C53] mt-1">
          أضيفي أو عدّلي أو احذفي المنتجات، وأنشئي عروضاً وكوبونات خصم وتابعي الطلبات من مكان واحد.
        </p>

        {/* Live KPI Summary Row */}
        <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-4">
            <p className="text-xs text-[#625C53]">إجمالي المنتجات</p>
            <p className="font-display text-2xl font-bold text-[#181615] tabular-nums mt-1">{products.length}</p>
            <p className="text-[11px] text-[#625C53] tabular-nums mt-0.5">
              {products.filter((p) => p.inStock).length} متوفر حالياً
            </p>
          </div>
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-4">
            <p className="text-xs text-[#625C53]">الطلبات الواردة</p>
            <p className="font-display text-2xl font-bold text-[#181615] tabular-nums mt-1">{orders.length}</p>
            <p className="text-[11px] text-[#9E7C38] font-medium tabular-nums mt-0.5">
              {pendingOrdersCount} قيد المراجعة
            </p>
          </div>
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-4">
            <p className="text-xs text-[#625C53]">إجمالي المبيعات</p>
            <p className="font-display text-2xl font-bold text-[#181615] tabular-nums mt-1">
              {formatPrice(totalSales)}
            </p>
            <p className="text-[11px] text-[#625C53] mt-0.5">باستثناء الطلبات الملغية</p>
          </div>
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-4">
            <p className="text-xs text-[#625C53]">العروض والكوبونات الفعالة</p>
            <p className="font-display text-2xl font-bold text-[#181615] tabular-nums mt-1">
              {activePromosCount}
            </p>
            <p className="text-[11px] text-[#625C53] tabular-nums mt-0.5">
              {offers.length} عرض · {coupons.length} كوبون
            </p>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {(
          [
            { id: 'products', label: `المنتجات (${products.length})` },
            { id: 'offers', label: `العروض (${offers.length})` },
            { id: 'coupons', label: `كوبونات الخصم (${coupons.length})` },
            { id: 'orders', label: `الطلبات (${orders.length})` },
            { id: 'requests', label: `طلبات التوفير (${requests.length})` },
            { id: 'managers', label: `المديرون (${adminInvites.length + 1})` },
            { id: 'settings', label: 'الإعدادات' },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setSection(tab.id)}
            className={`px-4 py-2.5 text-xs font-medium rounded-sm whitespace-nowrap shrink-0 cursor-pointer transition-colors min-h-[40px] ${
              section === tab.id
                ? 'bg-[#181615] text-white'
                : 'bg-white border border-[#E6E1D7] text-[#625C53] hover:border-[#9E7C38]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {toast && (
        <div className="bg-[#F5EEDF] border border-[#C5A055] text-[#181615] text-xs font-medium px-4 py-3 rounded-sm">
          {toast}
        </div>
      )}

      {/* ---------------- PRODUCTS TAB ---------------- */}
      {section === 'products' && (
        <div className="space-y-6">
          {usingDemoCatalog && (
            <div className="bg-white border border-[#C5A055] rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#181615]">المنتجات المعروضة حالياً تمهيدية</p>
                <p className="text-xs text-[#625C53] mt-0.5">
                  اضغطي لنشر الـ 10 منتجات في قاعدة البيانات لتتمكني من تعديلها وحذفها مباشرة.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onSeedCatalog();
                    flash('تم نشر الكتالوج الافتراضي في قاعدة البيانات.');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="px-5 py-2.5 bg-[#181615] text-white text-xs font-medium rounded-sm hover:bg-[#9E7C38] whitespace-nowrap cursor-pointer disabled:bg-[#C8C0B2]"
              >
                نشر الكتالوج الافتراضي
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleProductSubmit}
              className="lg:col-span-5 bg-white border border-[#E6E1D7] rounded-sm p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#181615]">
                  {editingProdId ? 'تعديل منتج' : 'إضافة منتج جديد'}
                </h2>
                {editingProdId && (
                  <button
                    type="button"
                    onClick={resetProdForm}
                    className="text-xs text-[#625C53] hover:text-[#181615] cursor-pointer"
                  >
                    إلغاء
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">اسم المنتج</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: طقم أكواب زجاج مضلع 6 قطع"
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1">القسم</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CategoryKey)}
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                  >
                    {CATEGORIES.map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1">وسم مختصر (اختياري)</label>
                  <input
                    type="text"
                    maxLength={30}
                    value={tag}
                    onChange={(e) => setTag(e.target.value)}
                    placeholder="مثال: عرض خاص"
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1">السعر الحالي (ج.م)</label>
                  <input
                    type="number"
                    required
                    min={1}
                    max={500000}
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm tabular-nums focus:border-[#9E7C38] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1">قبل الخصم (اختياري)</label>
                  <input
                    type="number"
                    min={0}
                    max={500000}
                    value={oldPrice}
                    onChange={(e) => setOldPrice(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm tabular-nums focus:border-[#9E7C38] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">صورة المنتج</label>
                <select
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-xs focus:border-[#9E7C38] focus:outline-none mb-2"
                >
                  {STUDIO_IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  maxLength={500}
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  dir="ltr"
                  placeholder="أو رابط صورة https://..."
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-xs text-right focus:border-[#9E7C38] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">وصف المنتج</label>
                <textarea
                  rows={3}
                  maxLength={600}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none resize-none"
                />
              </div>

              <div className="flex items-center gap-6 text-xs">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={inStock}
                    onChange={(e) => setInStock(e.target.checked)}
                    className="accent-[#181615]"
                  />
                  <span>متوفر للبيع</span>
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={featured}
                    onChange={(e) => setFeatured(e.target.checked)}
                    className="accent-[#181615]"
                  />
                  <span>عرض في المقدمة</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 bg-[#181615] text-white text-sm font-medium rounded-sm hover:bg-[#9E7C38] inline-flex items-center justify-center gap-2 cursor-pointer disabled:bg-[#C8C0B2]"
              >
                <Plus className="w-4 h-4" />
                <span>{editingProdId ? 'حفظ تعديلات المنتج' : 'إضافة المنتج للمتجر'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#625C53] absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={prodSearch}
                    onChange={(e) => setProdSearch(e.target.value)}
                    placeholder="ابحثي داخل المنتجات..."
                    className="w-full pr-9 pl-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs focus:border-[#9E7C38] focus:outline-none min-h-[38px]"
                  />
                </div>
                <select
                  value={prodFilter}
                  onChange={(e) => setProdFilter(e.target.value as 'all' | CategoryKey)}
                  className="px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs min-h-[38px]"
                >
                  <option value="all">جميع الأقسام</option>
                  {CATEGORIES.map((k) => (
                    <option key={k} value={k}>
                      {CATEGORY_META[k].label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-white border border-[#E6E1D7] rounded-sm divide-y divide-[#E6E1D7]">
                {filteredProducts.length === 0 ? (
                  <p className="p-8 text-center text-xs text-[#625C53]">لا توجد منتجات مطابقة.</p>
                ) : (
                  filteredProducts.map((p) => {
                    const discountPct =
                      p.oldPrice && p.oldPrice > p.price
                        ? Math.round(((p.oldPrice - p.price) / p.oldPrice) * 100)
                        : 0;
                    return (
                      <div key={p.id} className="p-4 flex items-center gap-4">
                        <div className="w-16 h-16 bg-[#F2EFE9] rounded-sm overflow-hidden shrink-0">
                          <SafeImage src={p.imageUrl} alt={p.title} className="w-full h-full object-cover" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-semibold text-[#181615] truncate">{p.title}</p>
                          <div className="text-xs text-[#625C53] mt-0.5 flex flex-wrap items-center gap-2 tabular-nums">
                            <span>{CATEGORY_META[p.category].label}</span>
                            <span>·</span>
                            <span className="font-semibold text-[#181615]">{formatPrice(p.price)}</span>
                            {discountPct > 0 && (
                              <span className="text-[#2A6F4E] font-medium">خصم {discountPct}%</span>
                            )}
                            <span>·</span>
                            <span className={p.inStock ? 'text-[#2A6F4E]' : 'text-[#8E3B46]'}>
                              {p.inStock ? 'متوفر' : 'غير متوفر'}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          {!p.isDemo && (
                            <button
                              type="button"
                              onClick={async () => {
                                await onToggleProductStock(p);
                                flash(p.inStock ? 'تم تحويل المنتج إلى غير متوفر.' : 'تم تفعيل توفر المنتج.');
                              }}
                              className="px-2.5 py-1 text-[11px] border border-[#E6E1D7] rounded-sm hover:border-[#9E7C38] cursor-pointer whitespace-nowrap hidden sm:inline-block"
                            >
                              {p.inStock ? 'إخفاء التوفر' : 'متوفر الآن'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEditProduct(p)}
                            aria-label="تعديل المنتج"
                            className="p-2 text-[#625C53] hover:text-[#181615] cursor-pointer"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          {!p.isDemo && (
                            <button
                              type="button"
                              onClick={async () => {
                                setBusy(true);
                                try {
                                  await onDeleteProduct(p.id);
                                  flash('تم حذف المنتج.');
                                } finally {
                                  setBusy(false);
                                }
                              }}
                              aria-label="حذف المنتج"
                              className="p-2 text-[#8E867B] hover:text-[#8E3B46] cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ---------------- OFFERS TAB ---------------- */}
      {section === 'offers' && (
        <div className="space-y-6">
          {(usingDemoOffers || usingDemoCoupons) && (
            <div className="bg-white border border-[#C5A055] rounded-sm p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="text-sm font-semibold text-[#181615]">العروض والكوبونات المعروضة حالياً تمهيدية</p>
                <p className="text-xs text-[#625C53] mt-0.5">
                  يمكنك نشر العروض والكوبونات الافتراضية في قاعدة البيانات لتعديلها أو إيقافها في أي وقت.
                </p>
              </div>
              <button
                type="button"
                disabled={busy}
                onClick={async () => {
                  setBusy(true);
                  try {
                    await onSeedPromotions();
                    flash('تم نشر العروض والكوبونات الافتراضية بنجاح.');
                  } finally {
                    setBusy(false);
                  }
                }}
                className="px-5 py-2.5 bg-[#181615] text-white text-xs font-medium rounded-sm hover:bg-[#9E7C38] whitespace-nowrap cursor-pointer"
              >
                نشر العروض والكوبونات
              </button>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleOfferSubmit}
              className="lg:col-span-5 bg-white border border-[#E6E1D7] rounded-sm p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-[#181615]">
                  {editingOfferId ? 'تعديل عرض' : 'إضافة عرض جديد'}
                </h2>
                {editingOfferId && (
                  <button type="button" onClick={resetOfferForm} className="text-xs text-[#625C53] cursor-pointer">
                    إلغاء
                  </button>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">عنوان العرض</label>
                <input
                  type="text"
                  required
                  maxLength={100}
                  value={offerTitle}
                  onChange={(e) => setOfferTitle(e.target.value)}
                  placeholder="مثال: عرض نهاية الأسبوع على المفروشات"
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1">عنوان الخصم المختصر</label>
                  <input
                    type="text"
                    required
                    maxLength={40}
                    value={offerDiscountLabel}
                    onChange={(e) => setOfferDiscountLabel(e.target.value)}
                    placeholder="خصم 15%"
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1">القسم المستهدف</label>
                  <select
                    value={offerCategory}
                    onChange={(e) => setOfferCategory(e.target.value as 'all' | CategoryKey)}
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                  >
                    <option value="all">جميع الأقسام</option>
                    {CATEGORIES.map((k) => (
                      <option key={k} value={k}>
                        {CATEGORY_META[k].label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">وصف العرض</label>
                <textarea
                  rows={2}
                  maxLength={220}
                  value={offerSubtitle}
                  onChange={(e) => setOfferSubtitle(e.target.value)}
                  placeholder="تفاصيل العرض وشروطه باختصار..."
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1">ربط بكوبون (اختياري)</label>
                  <input
                    type="text"
                    maxLength={24}
                    dir="ltr"
                    value={offerCouponCode}
                    onChange={(e) => setOfferCouponCode(e.target.value.toUpperCase())}
                    placeholder="MERO10"
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm text-right uppercase focus:border-[#9E7C38] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#181615] mb-1">تاريخ الانتهاء (اختياري)</label>
                  <input
                    type="date"
                    value={offerEndDate}
                    onChange={(e) => setOfferEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                <input
                  type="checkbox"
                  checked={offerActive}
                  onChange={(e) => setOfferActive(e.target.checked)}
                  className="accent-[#181615]"
                />
                <span>إظهار العرض الآن في المتجر</span>
              </label>

              <button
                type="submit"
                disabled={busy}
                className="w-full py-3 bg-[#181615] text-white text-sm font-medium rounded-sm hover:bg-[#9E7C38] inline-flex items-center justify-center gap-2 cursor-pointer disabled:bg-[#C8C0B2]"
              >
                <Plus className="w-4 h-4" />
                <span>{editingOfferId ? 'حفظ تعديلات العرض' : 'نشر العرض'}</span>
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-[#E6E1D7] rounded-sm divide-y divide-[#E6E1D7]">
              {offers.length === 0 ? (
                <p className="p-8 text-center text-xs text-[#625C53]">لا توجد عروض مسجلة بعد.</p>
              ) : (
                offers.map((o) => (
                  <div key={o.id} className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#625C53] mb-1">
                        <span className="font-semibold text-[#9E7C38]">{o.discountLabel}</span>
                        <span>·</span>
                        <span>{o.category === 'all' ? 'كل الأقسام' : CATEGORY_META[o.category].label}</span>
                        <span>·</span>
                        <span className={o.active ? 'text-[#2A6F4E]' : 'text-[#8E3B46]'}>
                          {o.active ? 'نشط' : 'موقوف'}
                        </span>
                        {o.endDate && (
                          <>
                            <span>·</span>
                            <span className="tabular-nums">حتى {o.endDate}</span>
                          </>
                        )}
                      </div>
                      <h3 className="text-base font-semibold text-[#181615]">{o.title}</h3>
                      {o.subtitle && <p className="text-xs text-[#625C53] mt-1">{o.subtitle}</p>}
                      {o.couponCode && (
                        <p className="text-xs text-[#181615] mt-2">
                          الكوبون المرفق: <strong dir="ltr">{o.couponCode}</strong>
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {!o.isDemo && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onToggleOffer(o);
                            flash(o.active ? 'تم إيقاف العرض.' : 'تم تفعيل العرض.');
                          }}
                          className="px-2.5 py-1 text-[11px] border border-[#E6E1D7] rounded-sm hover:border-[#9E7C38] cursor-pointer"
                        >
                          {o.active ? 'إيقاف' : 'تفعيل'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditOffer(o)}
                        aria-label="تعديل العرض"
                        className="p-2 text-[#625C53] hover:text-[#181615] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {!o.isDemo && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteOffer(o.id);
                            flash('تم حذف العرض.');
                          }}
                          aria-label="حذف العرض"
                          className="p-2 text-[#8E867B] hover:text-[#8E3B46] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* ---------------- COUPONS TAB ---------------- */}
      {section === 'coupons' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleCouponSubmit}
            className="lg:col-span-5 bg-white border border-[#E6E1D7] rounded-sm p-6 space-y-4"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-[#181615]">
                {editingCouponCode ? `تعديل كوبون ${editingCouponCode}` : 'إنشاء كوبون خصم'}
              </h2>
              {editingCouponCode && (
                <button type="button" onClick={resetCouponForm} className="text-xs text-[#625C53] cursor-pointer">
                  إلغاء
                </button>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1">
                كود الكوبون (حروف إنجليزية وأرقام)
              </label>
              <input
                type="text"
                required
                disabled={Boolean(editingCouponCode)}
                maxLength={24}
                dir="ltr"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
                placeholder="MERO15"
                className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm text-right uppercase disabled:opacity-60 focus:border-[#9E7C38] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">نوع الخصم</label>
                <select
                  value={discountType}
                  onChange={(e) => setDiscountType(e.target.value as DiscountType)}
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
                >
                  <option value="percent">نسبة مئوية (%)</option>
                  <option value="fixed">مبلغ ثابت (ج.م)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">
                  {discountType === 'percent' ? 'النسبة (%)' : 'المبلغ (ج.م)'}
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={discountType === 'percent' ? 95 : 100000}
                  value={discountValue}
                  onChange={(e) => setDiscountValue(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm tabular-nums focus:border-[#9E7C38] focus:outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">أقل قيمة للطلب (ج.م)</label>
                <input
                  type="number"
                  min={0}
                  max={500000}
                  value={minOrderAmount}
                  onChange={(e) => setMinOrderAmount(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm tabular-nums focus:border-[#9E7C38] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#181615] mb-1">أقصى خصم (0 = مفتوح)</label>
                <input
                  type="number"
                  min={0}
                  max={500000}
                  value={maxDiscount}
                  onChange={(e) => setMaxDiscount(e.target.value)}
                  className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm tabular-nums focus:border-[#9E7C38] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1">تاريخ الانتهاء (اختياري)</label>
              <input
                type="date"
                value={expiresAt}
                onChange={(e) => setExpiresAt(e.target.value)}
                className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1">ملاحظة داخلية (اختياري)</label>
              <input
                type="text"
                maxLength={200}
                value={couponNote}
                onChange={(e) => setCouponNote(e.target.value)}
                placeholder="مثال: كوبون عرض الصيف"
                className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={couponActive}
                onChange={(e) => setCouponActive(e.target.checked)}
                className="accent-[#181615]"
              />
              <span>كوبون مفعل وجاهز للاستخدام</span>
            </label>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 bg-[#181615] text-white text-sm font-medium rounded-sm hover:bg-[#9E7C38] inline-flex items-center justify-center gap-2 cursor-pointer disabled:bg-[#C8C0B2]"
            >
              <Plus className="w-4 h-4" />
              <span>{editingCouponCode ? 'حفظ تعديلات الكوبون' : 'إنشاء الكوبون'}</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E6E1D7] rounded-sm divide-y divide-[#E6E1D7]">
            {coupons.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#625C53]">لا توجد كوبونات خصم بعد.</p>
            ) : (
              coupons.map((c) => {
                const expired = isCouponExpired(c.expiresAt);
                return (
                  <div key={c.code} className="p-5 flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 mb-1">
                        <span className="font-bold text-base text-[#181615] tracking-wider" dir="ltr">
                          {c.code}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleCopyCode(c.code)}
                          className="text-xs text-[#9E7C38] inline-flex items-center gap-1 cursor-pointer"
                        >
                          {copiedCode === c.code ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>{copiedCode === c.code ? 'تم النسخ' : 'نسخ'}</span>
                        </button>
                        <span className="text-xs text-[#625C53]">·</span>
                        <span className={`text-xs font-medium ${c.active && !expired ? 'text-[#2A6F4E]' : 'text-[#8E3B46]'}`}>
                          {expired ? 'منتهي' : c.active ? 'مفعل' : 'موقوف'}
                        </span>
                      </div>
                      <p className="text-sm text-[#181615] tabular-nums">
                        خصم{' '}
                        {c.discountType === 'percent' ? `${c.discountValue}%` : formatPrice(c.discountValue)}
                        {c.minOrderAmount > 0 ? ` للطلبات فوق ${formatPrice(c.minOrderAmount)}` : ' بدون حد أدنى'}
                        {c.discountType === 'percent' && c.maxDiscount > 0 ? ` · حد أقصى ${formatPrice(c.maxDiscount)}` : ''}
                      </p>
                      {(c.note || c.expiresAt) && (
                        <p className="text-xs text-[#625C53] mt-1">
                          {c.note}
                          {c.expiresAt ? ` ${c.note ? '· ' : ''}ينتهي: ${c.expiresAt}` : ''}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      {!c.isDemo && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onToggleCoupon(c);
                            flash(c.active ? 'تم إيقاف الكوبون.' : 'تم تفعيل الكوبون.');
                          }}
                          className="px-2.5 py-1 text-[11px] border border-[#E6E1D7] rounded-sm hover:border-[#9E7C38] cursor-pointer"
                        >
                          {c.active ? 'إيقاف' : 'تفعيل'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => startEditCoupon(c)}
                        aria-label="تعديل الكوبون"
                        className="p-2 text-[#625C53] hover:text-[#181615] cursor-pointer"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      {!c.isDemo && (
                        <button
                          type="button"
                          onClick={async () => {
                            await onDeleteCoupon(c.code);
                            flash('تم حذف الكوبون.');
                          }}
                          aria-label="حذف الكوبون"
                          className="p-2 text-[#8E867B] hover:text-[#8E3B46] cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* ---------------- ORDERS TAB ---------------- */}
      {section === 'orders' && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setOrderStatusFilter('all')}
              className={`px-3 py-1.5 text-xs rounded-sm whitespace-nowrap cursor-pointer ${
                orderStatusFilter === 'all' ? 'bg-[#181615] text-white' : 'bg-white border border-[#E6E1D7] text-[#625C53]'
              }`}
            >
              الكل ({orders.length})
            </button>
            {ORDER_STATUSES.map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setOrderStatusFilter(st)}
                className={`px-3 py-1.5 text-xs rounded-sm whitespace-nowrap cursor-pointer ${
                  orderStatusFilter === st ? 'bg-[#181615] text-white' : 'bg-white border border-[#E6E1D7] text-[#625C53]'
                }`}
              >
                {ORDER_STATUS_META[st].label} ({orders.filter((o) => o.status === st).length})
              </button>
            ))}
          </div>

          {filteredOrders.length === 0 ? (
            <div className="bg-white border border-[#E6E1D7] rounded-sm p-10 text-center text-sm text-[#625C53]">
              لا توجد طلبات مطابقة.
            </div>
          ) : (
            filteredOrders.map((order) => {
              const isEditingTrack = editingTrackOrderId === order.id;
              return (
              <div key={order.id} className="bg-white border border-[#E6E1D7] rounded-sm p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#E6E1D7]">
                  <div className="text-xs text-[#625C53] flex flex-wrap items-center gap-2">
                    <span className="font-bold text-[#181615] tabular-nums" dir="ltr">{order.orderNumber}</span>
                    <span>·</span>
                    <span className="font-medium text-[#181615]">{order.customerName}</span>
                    <span>·</span>
                    <span dir="ltr" className="tabular-nums">{order.phone}</span>
                    <span>·</span>
                    <span>{formatTimestamp(order.createdAt)}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-sm text-[#181615] tabular-nums ml-1">
                      {formatPrice(order.total)}
                    </span>
                    <select
                      value={order.status}
                      onChange={async (e) => {
                        const next = e.target.value as OrderStatus;
                        await onUpdateOrderStatus(order, next, order.notes);
                        flash(`تم تحديث حالة الطلب ${order.orderNumber}.`);
                      }}
                      className="px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-xs font-medium cursor-pointer"
                    >
                      {ORDER_STATUSES.map((st) => (
                        <option key={st} value={st}>
                          {ORDER_STATUS_META[st].label}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => {
                        if (isEditingTrack) {
                          setEditingTrackOrderId(null);
                        } else {
                          setEditingTrackOrderId(order.id);
                          setTrackDraft({
                            status: order.status,
                            courierName: order.courierName || '',
                            courierPhone: order.courierPhone || '',
                            trackingCode: order.trackingCode || '',
                            estimatedDelivery: order.estimatedDelivery || '',
                            deliveryNote: order.deliveryNote || '',
                          });
                        }
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-sm border inline-flex items-center gap-1.5 cursor-pointer ${
                        isEditingTrack
                          ? 'bg-[#181615] text-white border-[#181615]'
                          : 'bg-[#FAF9F6] text-[#181615] border-[#E6E1D7] hover:border-[#9E7C38]'
                      }`}
                    >
                      <Truck className="w-3.5 h-3.5" />
                      <span>التوصيل والتتبع</span>
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        try {
                          const url = new URL(window.location.href);
                          url.searchParams.set('track', order.orderNumber);
                          await navigator.clipboard.writeText(url.toString());
                          flash(`تم نسخ رابط تتبع الطلب ${order.orderNumber}.`);
                        } catch {
                          flash('تعذر نسخ الرابط تلقائياً.');
                        }
                      }}
                      aria-label="نسخ رابط التتبع"
                      className="p-1.5 border border-[#E6E1D7] bg-[#FAF9F6] rounded-sm hover:border-[#9E7C38] cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5 text-[#181615]" />
                    </button>
                  </div>
                </div>

                <div className="text-xs text-[#625C53] space-y-1">
                  <p>العنوان: {order.city} — {order.address}</p>
                  {order.couponCode && (order.discountAmount || 0) > 0 && (
                    <p className="text-[#2A6F4E] font-medium">
                      كوبون مطبق: <strong dir="ltr">{order.couponCode}</strong> (-{formatPrice(order.discountAmount || 0)})
                    </p>
                  )}
                  {order.referralCode && <p>كود الدعوة: <strong dir="ltr">{order.referralCode}</strong></p>}
                  {order.notes && <p>ملاحظات: {order.notes}</p>}
                  {(order.courierName || order.estimatedDelivery || order.trackingCode) && !isEditingTrack && (
                    <p className="text-[#181615] pt-1">
                      التوصيل:{' '}
                      {[
                        order.courierName && `المندوب/الشركة: ${order.courierName}`,
                        order.courierPhone && `(${order.courierPhone})`,
                        order.trackingCode && `بوليصة: ${order.trackingCode}`,
                        order.estimatedDelivery && `الموعد: ${order.estimatedDelivery}`,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </p>
                  )}
                  <div className="pt-2 space-y-1 text-[#181615]">
                    {order.items.map((it) => (
                      <p key={it.productId}>• {it.title} × {it.quantity} ({formatPrice(it.price * it.quantity)})</p>
                    ))}
                  </div>
                </div>

                {isEditingTrack && (
                  <div className="mt-3 pt-4 border-t border-[#E6E1D7] bg-[#FAF9F6] -mx-5 -mb-5 p-5 space-y-3 rounded-b-sm">
                    <p className="text-xs font-bold text-[#181615]">تحديث بيانات التوصيل الظاهرة للعميلة</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#625C53]">حالة التوصيل</span>
                        <select
                          value={trackDraft.status}
                          onChange={(e) => setTrackDraft((d) => ({ ...d, status: e.target.value as OrderStatus }))}
                          className="w-full px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs"
                        >
                          {ORDER_STATUSES.map((st) => (
                            <option key={st} value={st}>{ORDER_STATUS_META[st].label}</option>
                          ))}
                        </select>
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#625C53]">شركة الشحن / اسم المندوب</span>
                        <input
                          type="text"
                          value={trackDraft.courierName}
                          maxLength={60}
                          placeholder="مثال: بوسطة / أ. محمد"
                          onChange={(e) => setTrackDraft((d) => ({ ...d, courierName: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#625C53]">هاتف المندوب (اختياري)</span>
                        <input
                          type="text"
                          dir="ltr"
                          value={trackDraft.courierPhone}
                          maxLength={20}
                          placeholder="01XXXXXXXXX"
                          onChange={(e) => setTrackDraft((d) => ({ ...d, courierPhone: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs"
                        />
                      </label>
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#625C53]">رقم البوليصة (اختياري)</span>
                        <input
                          type="text"
                          dir="ltr"
                          value={trackDraft.trackingCode}
                          maxLength={40}
                          placeholder="AWB-12345"
                          onChange={(e) => setTrackDraft((d) => ({ ...d, trackingCode: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs"
                        />
                      </label>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                      <label className="block space-y-1">
                        <span className="text-[11px] text-[#625C53]">موعد التسليم المتوقع</span>
                        <input
                          type="text"
                          value={trackDraft.estimatedDelivery}
                          maxLength={40}
                          placeholder="مثال: خلال 48 ساعة / الخميس"
                          onChange={(e) => setTrackDraft((d) => ({ ...d, estimatedDelivery: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs"
                        />
                      </label>
                      <label className="block space-y-1 sm:col-span-2">
                        <span className="text-[11px] text-[#625C53]">رسالة التحديث للعميلة</span>
                        <input
                          type="text"
                          value={trackDraft.deliveryNote}
                          maxLength={240}
                          placeholder="مثال: تم تسليم الشحنة لشركة التوصيل وسيصل إليكِ قريباً"
                          onChange={(e) => setTrackDraft((d) => ({ ...d, deliveryNote: e.target.value }))}
                          className="w-full px-3 py-2 bg-white border border-[#E6E1D7] rounded-sm text-xs"
                        />
                      </label>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingTrackOrderId(null)}
                        className="px-4 py-2 border border-[#E6E1D7] bg-white text-xs text-[#625C53] rounded-sm hover:text-[#181615] cursor-pointer"
                      >
                        إلغاء
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          setBusy(true);
                          try {
                            await onUpdateOrderStatus(order, trackDraft.status, order.notes, {
                              courierName: trackDraft.courierName.trim().slice(0, 60),
                              courierPhone: trackDraft.courierPhone.replace(/[^0-9+\-\s]/g, '').slice(0, 20),
                              trackingCode: trackDraft.trackingCode.trim().slice(0, 40),
                              estimatedDelivery: trackDraft.estimatedDelivery.trim().slice(0, 40),
                              deliveryNote: trackDraft.deliveryNote.trim().slice(0, 240),
                            });
                            setEditingTrackOrderId(null);
                            flash(`تم حفظ بيانات تتبع الطلب ${order.orderNumber}.`);
                          } finally {
                            setBusy(false);
                          }
                        }}
                        className="px-5 py-2 bg-[#181615] text-[#FAF9F6] text-xs font-medium rounded-sm hover:bg-[#9E7C38] cursor-pointer disabled:bg-[#9C9488]"
                      >
                        حفظ وإرسال التحديث للعميلة
                      </button>
                    </div>
                  </div>
                )}
              </div>
              );
            })
          )}
        </div>
      )}

      {/* ---------------- REQUESTS TAB ---------------- */}
      {section === 'requests' && (
        <div className="space-y-4">
          {requests.length === 0 ? (
            <div className="bg-white border border-[#E6E1D7] rounded-sm p-10 text-center text-sm text-[#625C53]">
              لا توجد طلبات توفير حالياً.
            </div>
          ) : (
            requests.map((req) => (
              <div key={req.id} className="bg-white border border-[#E6E1D7] rounded-sm p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="text-xs text-[#625C53]">
                      {req.authorName} · {REQUEST_CATEGORY_LABELS[req.category]} · {req.visibility === 'private' ? 'خاص' : 'عام'}
                    </p>
                    <h3 className="text-base font-semibold text-[#181615] mt-0.5">{req.itemName}</h3>
                    {req.details && <p className="text-xs text-[#625C53] mt-1">{req.details}</p>}
                  </div>
                  <select
                    value={req.status}
                    onChange={async (e) => {
                      const st = e.target.value as RequestStatus;
                      await onUpdateRequest(req.id, st, replies[req.id] ?? req.adminReply);
                      flash('تم تحديث حالة الطلب.');
                    }}
                    className="px-2.5 py-1.5 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-xs cursor-pointer"
                  >
                    {REQUEST_STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {REQUEST_STATUS_META[st].label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col sm:flex-row gap-2 pt-2 border-t border-[#E6E1D7]">
                  <input
                    type="text"
                    maxLength={300}
                    value={replies[req.id] ?? req.adminReply}
                    onChange={(e) => setReplies((prev) => ({ ...prev, [req.id]: e.target.value }))}
                    placeholder="اكتبي ردك على هذا الطلب..."
                    className="flex-1 px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-xs focus:border-[#9E7C38] focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={async () => {
                      await onUpdateRequest(req.id, req.status, (replies[req.id] ?? req.adminReply).trim());
                      flash('تم حفظ الرد.');
                    }}
                    className="px-4 py-2 bg-[#181615] text-white text-xs font-medium rounded-sm hover:bg-[#9E7C38] cursor-pointer whitespace-nowrap"
                  >
                    حفظ الرد
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ---------------- MANAGERS TAB ---------------- */}
      {section === 'managers' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const cleanEmail = newAdminEmail.trim().toLowerCase();
              const cleanName = newAdminName.trim() || 'مدير المتجر';
              if (!/^[a-z0-9._+\-]+@[a-z0-9.\-]+\.[a-z]{2,}$/.test(cleanEmail)) {
                flash('يرجى إدخال بريد إلكتروني صحيح.');
                return;
              }
              if (cleanEmail === ADMIN_EMAIL) {
                flash('هذا البريد هو حساب المالك الأساسي بالفعل.');
                return;
              }
              setBusy(true);
              try {
                await onAddAdminInvite(cleanEmail, cleanName.slice(0, 80));
                setNewAdminEmail('');
                setNewAdminName('');
                flash(`تمت إضافة ${cleanEmail} كمدير للمتجر — بمجرد تسجيل دخوله وتفعيل بريده الإلكتروني ستفتح له لوحة الإدارة فوراً.`);
              } catch (err) {
                flash(err instanceof Error ? err.message : 'تعذر إضافة المستخدم.');
              } finally {
                setBusy(false);
              }
            }}
            className="lg:col-span-5 bg-white border border-[#E6E1D7] rounded-sm p-6 space-y-4"
          >
            <div>
              <h2 className="font-display text-xl font-bold text-[#181615]">إضافة مدير جديد</h2>
              <p className="text-xs text-[#625C53] mt-1 leading-relaxed">
                أدخلي البريد الإلكتروني الخاص بالشخص الآخر ليتمكن من إضافة وتعديل المنتجات والعروض والكوبونات وإدارة الطلبات بعد تفعيل بريده.
              </p>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1">اسم الشخص</label>
              <input
                type="text"
                required
                maxLength={80}
                value={newAdminName}
                onChange={(e) => setNewAdminName(e.target.value)}
                placeholder="مثال: سارة محمد"
                className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm focus:border-[#9E7C38] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1">
                البريد الإلكتروني
              </label>
              <input
                type="email"
                required
                maxLength={120}
                dir="ltr"
                value={newAdminEmail}
                onChange={(e) => setNewAdminEmail(e.target.value)}
                placeholder="name@gmail.com"
                className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm text-right focus:border-[#9E7C38] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="w-full py-3 bg-[#181615] text-white text-sm font-medium rounded-sm hover:bg-[#9E7C38] inline-flex items-center justify-center gap-2 cursor-pointer disabled:bg-[#C8C0B2]"
            >
              <Plus className="w-4 h-4" />
              <span>منح صلاحية التحكم</span>
            </button>

            <div className="pt-3 border-t border-[#E6E1D7] text-xs text-[#625C53] space-y-2">
              <p>بعد الإضافة، شاركي رابط المتجر مع هذا الشخص ليسجّل الدخول أو ينشئ حساباً بنفس البريد الإلكتروني ويفعّله من رسالة التأكيد.</p>
              <button
                type="button"
                onClick={() => handleCopyCode(window.location.origin + window.location.pathname)}
                className="text-[#9E7C38] font-medium inline-flex items-center gap-1.5 cursor-pointer hover:text-[#181615]"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>نسخ رابط الموقع للمشاركة</span>
              </button>
            </div>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#E6E1D7] rounded-sm divide-y divide-[#E6E1D7]">
            {/* Primary Owner Row (locked) */}
            <div className="p-5 flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold text-[#181615]">المالك الأساسي للمتجر</p>
                <p className="text-xs text-[#625C53] mt-0.5 truncate" dir="ltr">
                  {ADMIN_EMAIL}
                </p>
              </div>
              <span className="text-xs font-medium text-[#9E7C38] shrink-0">صلاحية دائمة</span>
            </div>

            {adminInvites.length === 0 ? (
              <p className="p-8 text-center text-xs text-[#625C53]">
                لم تتم إضافة مديرين إضافيين بعد.
              </p>
            ) : (
              adminInvites.map((invite) => (
                <div key={invite.id} className="p-5 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#181615] truncate">{invite.displayName}</p>
                    <div className="text-xs text-[#625C53] mt-0.5 flex flex-wrap items-center gap-2">
                      <span dir="ltr" className="truncate">{invite.email}</span>
                      <span>·</span>
                      <span>مدير متجر</span>
                      <span>·</span>
                      <span>{formatTimestamp(invite.createdAt)}</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      setBusy(true);
                      try {
                        await onRemoveAdminInvite(invite.id);
                        flash(`تم سحب الصلاحية من ${invite.email}.`);
                      } finally {
                        setBusy(false);
                      }
                    }}
                    className="px-3 py-1.5 text-xs text-[#8E3B46] border border-[#E5C1C5] rounded-sm hover:bg-[#FBEFF0] inline-flex items-center gap-1 cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>إزالة</span>
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ---------------- SETTINGS TAB ---------------- */}
      {section === 'settings' && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            try {
              await onSaveSettings(draftSettings);
              flash('تم حفظ إعدادات المتجر بنجاح.');
            } catch (err) {
              flash(err instanceof Error ? err.message : 'تعذر حفظ الإعدادات.');
            } finally {
              setBusy(false);
            }
          }}
          className="max-w-xl bg-white border border-[#E6E1D7] rounded-sm p-6 space-y-4"
        >
          <h2 className="font-display text-xl font-bold text-[#181615]">إعدادات المتجر</h2>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1">اسم المتجر</label>
            <input
              type="text"
              required
              maxLength={60}
              value={draftSettings.storeName}
              onChange={(e) => setDraftSettings({ ...draftSettings, storeName: e.target.value })}
              className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1">رسالة الشريط العلوي</label>
            <input
              type="text"
              maxLength={160}
              value={draftSettings.announcement}
              onChange={(e) => setDraftSettings({ ...draftSettings, announcement: e.target.value })}
              className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#181615] mb-1">رقم واتساب لاستقبال الطلبات</label>
            <input
              type="text"
              maxLength={20}
              dir="ltr"
              placeholder="201012345678"
              value={draftSettings.whatsappNumber}
              onChange={(e) =>
                setDraftSettings({
                  ...draftSettings,
                  whatsappNumber: e.target.value.replace(/[^0-9+]/g, ''),
                })
              }
              className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm text-right tabular-nums"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1">تكلفة الشحن (ج.م)</label>
              <input
                type="number"
                min={0}
                max={5000}
                value={draftSettings.shippingFee}
                onChange={(e) =>
                  setDraftSettings({ ...draftSettings, shippingFee: Math.max(0, Number(e.target.value) || 0) })
                }
                className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm tabular-nums"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#181615] mb-1">الشحن المجاني فوق (ج.م)</label>
              <input
                type="number"
                min={0}
                max={100000}
                value={draftSettings.freeShippingThreshold}
                onChange={(e) =>
                  setDraftSettings({
                    ...draftSettings,
                    freeShippingThreshold: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-full px-3 py-2 bg-[#FAF9F6] border border-[#E6E1D7] rounded-sm text-sm tabular-nums"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="w-full py-3 bg-[#181615] text-white text-sm font-medium rounded-sm hover:bg-[#9E7C38] cursor-pointer disabled:bg-[#C8C0B2]"
          >
            حفظ الإعدادات
          </button>
        </form>
      )}
    </section>
  );
};
