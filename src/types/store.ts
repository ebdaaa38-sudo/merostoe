export type CategoryKey = 'household' | 'linens' | 'trending' | 'stainless' | 'makeup';
export type RequestCategoryKey = CategoryKey | 'other';
export type OrderStatus = 'pending' | 'preparing' | 'shipped' | 'delivered' | 'cancelled';
export type RequestStatus = 'open' | 'searching' | 'available' | 'closed';

export interface Product {
  id: string;
  title: string;
  category: CategoryKey;
  price: number;
  oldPrice?: number;
  description: string;
  imageUrl: string;
  inStock: boolean;
  featured: boolean;
  tag?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface CartItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  imageUrl?: string;
}

export interface OrderTrackingEvent {
  status: OrderStatus;
  note: string;
  at: string;
}

export interface OrderTracking {
  orderNumber: string;
  orderId: string;
  status: OrderStatus;
  city: string;
  itemCount: number;
  courierName: string;
  courierPhone: string;
  trackingCode: string;
  estimatedDelivery: string;
  deliveryNote: string;
  timeline: OrderTrackingEvent[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId: string;
  customerName: string;
  phone: string;
  address: string;
  city: string;
  notes: string;
  referralCode: string;
  couponCode?: string;
  discountAmount?: number;
  items: CartItem[];
  subtotal: number;
  shippingFee: number;
  total: number;
  status: OrderStatus;
  courierName?: string;
  courierPhone?: string;
  trackingCode?: string;
  estimatedDelivery?: string;
  deliveryNote?: string;
  timeline?: OrderTrackingEvent[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type DiscountType = 'percent' | 'fixed';

export interface Coupon {
  id: string;
  code: string;
  discountType: DiscountType;
  discountValue: number;
  minOrderAmount: number;
  maxDiscount: number;
  expiresAt: string;
  active: boolean;
  note: string;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface Offer {
  id: string;
  title: string;
  subtitle: string;
  discountLabel: string;
  category: 'all' | CategoryKey;
  couponCode: string;
  endDate: string;
  active: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
  isDemo?: boolean;
}

export interface AdminInvite {
  id: string;
  email: string;
  displayName: string;
  role: 'admin';
  addedBy: string;
  createdAt?: unknown;
}

export interface ProductRequest {
  id: string;
  userId: string;
  authorName: string;
  itemName: string;
  category: RequestCategoryKey;
  details: string;
  budget: string;
  visibility: 'public' | 'private';
  status: RequestStatus;
  adminReply: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  referralCode: string;
  referredBy: string;
  wishlist: string[];
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StoreSettings {
  storeName: string;
  announcement: string;
  memberCount: number;
  whatsappNumber: string;
  shippingFee: number;
  freeShippingThreshold: number;
  updatedAt?: unknown;
}

export type ActiveTab = 'store' | 'tracking' | 'requests' | 'community' | 'account' | 'admin';

export const ORDER_TRACKING_STEPS: { status: Exclude<OrderStatus, 'cancelled'>; label: string; subtitle: string }[] = [
  { status: 'pending', label: 'تم استلام الطلب', subtitle: 'قيد المراجعة والتأكيد' },
  { status: 'preparing', label: 'جاري التجهيز', subtitle: 'تغليف وإعداد طلبك بعناية' },
  { status: 'shipped', label: 'تم الشحن', subtitle: 'الطلب مع المندوب في طريقه إليك' },
  { status: 'delivered', label: 'تم التسليم', subtitle: 'وصل الطلب بنجاح' },
];

export function formatIsoArabicDate(value: string): string {
  if (!value) return 'الآن';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return value;
  return d.toLocaleString('ar-EG', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export const CATEGORY_META: Record<CategoryKey, { label: string; shortLabel: string; description: string; imageUrl: string }> = {
  household: {
    label: 'أدوات منزلية',
    shortLabel: 'أدوات منزلية',
    description: 'منظمات المطبخ، أطقم التقديم والسيراميك، وكل ما يسهل تفاصيل بيتك بأناقة.',
    imageUrl: '/src/assets/images/cat_household_1797977106788.jpg',
  },
  linens: {
    label: 'مفروشات',
    shortLabel: 'مفروشات',
    description: 'ملايات قطن مصري، كوفرتات وخدديات بألوان هادئة وخامات مريحة تدوم.',
    imageUrl: '/src/assets/images/cat_linens_1797977108214.jpg',
  },
  trending: {
    label: 'ترندات',
    shortLabel: 'ترندات',
    description: 'كل الترندات المنتشرة وأفكار الديكور العصرية اللي بتدوري عليها بأفضل سعر.',
    imageUrl: '/src/assets/images/cat_trending_1797977108303.jpg',
  },
  stainless: {
    label: 'استانلس',
    shortLabel: 'استانلس',
    description: 'إكسسوارات استانلس ستيل ضد الصدأ وتغيير اللون بلمعة ذهب راقية.',
    imageUrl: '/src/assets/images/cat_stainless_1797977108736.jpg',
  },
  makeup: {
    label: 'ميكب',
    shortLabel: 'ميكب',
    description: 'مستحضرات تجميل، سيروم، وأدوات عناية أصلية مختارة بعناية لإطلالتك.',
    imageUrl: '/src/assets/images/cat_makeup_1797977108352.jpg',
  },
};

export const REQUEST_CATEGORY_LABELS: Record<RequestCategoryKey, string> = {
  household: 'أدوات منزلية',
  linens: 'مفروشات',
  trending: 'ترندات',
  stainless: 'استانلس',
  makeup: 'ميكب',
  other: 'أخرى',
};

export const ORDER_STATUS_META: Record<OrderStatus, { label: string; tone: string }> = {
  pending: { label: 'قيد المراجعة', tone: 'text-[#8C6822]' },
  preparing: { label: 'جاري التجهيز', tone: 'text-[#2B5B84]' },
  shipped: { label: 'تم الشحن', tone: 'text-[#5C4B8A]' },
  delivered: { label: 'تم التسليم', tone: 'text-[#2A6F4E]' },
  cancelled: { label: 'ملغي', tone: 'text-[#8E3B46]' },
};

export const REQUEST_STATUS_META: Record<RequestStatus, { label: string; tone: string }> = {
  open: { label: 'طلب جديد', tone: 'text-[#8C6822]' },
  searching: { label: 'جاري التوفير', tone: 'text-[#2B5B84]' },
  available: { label: 'متوفر الآن', tone: 'text-[#2A6F4E]' },
  closed: { label: 'مغلق', tone: 'text-[#625C53]' },
};

export const ADMIN_EMAIL = 'elgebalya6@gmail.com';
export const HERO_IMAGE_URL = '/src/assets/images/hero_mero_store_1797977106062.jpg';

export function formatPrice(amount: number): string {
  return `${Math.round(amount).toLocaleString('en-US')} ج.م`;
}

export function formatTimestamp(value: unknown): string {
  if (!value) return 'الآن';
  if (typeof value === 'object' && value !== null && 'toDate' in value && typeof (value as { toDate: () => Date }).toDate === 'function') {
    const d = (value as { toDate: () => Date }).toDate();
    return d.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  if (value instanceof Date) {
    return value.toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' });
  }
  return 'الآن';
}

export function generateReferralCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 6).padEnd(4, 'M');
  return `MERO-${clean}`;
}

export function isCouponExpired(expiresAt: string): boolean {
  if (!expiresAt) return false;
  const end = new Date(`${expiresAt}T23:59:59`);
  if (Number.isNaN(end.getTime())) return false;
  return Date.now() > end.getTime();
}

export function computeCouponDiscount(
  coupon: Coupon,
  subtotal: number
): { valid: boolean; discount: number; reason?: string } {
  if (!coupon.active) {
    return { valid: false, discount: 0, reason: 'هذا الكوبون غير مفعل حالياً.' };
  }
  if (isCouponExpired(coupon.expiresAt)) {
    return { valid: false, discount: 0, reason: 'انتهت صلاحية هذا الكوبون.' };
  }
  if (subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      discount: 0,
      reason: `الحد الأدنى لتطبيق هذا الكوبون هو ${formatPrice(coupon.minOrderAmount)}.`,
    };
  }
  let raw =
    coupon.discountType === 'percent'
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.discountType === 'percent' && coupon.maxDiscount > 0) {
    raw = Math.min(raw, coupon.maxDiscount);
  }
  const discount = Math.max(0, Math.min(subtotal, Math.round(raw)));
  return { valid: true, discount };
}

export function emailToAdminKey(email: string): string {
  return email
    .trim()
    .toLowerCase()
    .replace(/@/g, '_AT_')
    .replace(/\./g, '_DOT_')
    .replace(/\+/g, '_PLUS_');
}
