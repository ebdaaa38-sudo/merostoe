import React from 'react';
import { Heart, LogOut, Package, ShoppingBag, Truck } from 'lucide-react';
import type { User } from 'firebase/auth';
import {
  ORDER_STATUS_META,
  ORDER_TRACKING_STEPS,
  Order,
  Product,
  UserProfile,
  formatPrice,
  formatTimestamp,
} from '../types/store';
import { SafeImage } from './SafeImage';

interface AccountOrdersViewProps {
  user: User | null;
  profile: UserProfile | null;
  orders: Order[];
  loadingOrders: boolean;
  wishlistProducts: Product[];
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onCancelOrder: (orderId: string) => Promise<void>;
  onTrackOrder: (orderNumber: string) => void;
  onToggleWishlist: (productId: string) => void;
  onAddToCart: (product: Product) => void;
  isAdmin?: boolean;
  onOpenAdmin?: () => void;
}

export const AccountOrdersView: React.FC<AccountOrdersViewProps> = ({
  user,
  profile,
  orders,
  loadingOrders,
  wishlistProducts,
  onSignIn,
  onSignOut,
  onCancelOrder,
  onTrackOrder,
  onToggleWishlist,
  onAddToCart,
  isAdmin,
  onOpenAdmin,
}) => {
  return (
    <section className="max-w-[1200px] mx-auto px-4 md:px-8 py-12 space-y-12">
      {/* Header / Auth Box */}
      <div className="bg-white border border-[#E6E1D7] rounded-sm p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#181615] mb-1">
            {user ? `أهلاً بكِ، ${profile?.displayName || user.displayName || 'عميلة ميرو'}` : 'حسابك في Mero Store'}
          </h1>
          <p className="text-sm text-[#625C53]">
            {user
              ? `كود الدعوة الخاص بكِ: ${profile?.referralCode || '—'}`
              : 'سجلي دخولك لمتابعة طلباتك السابقة وحفظ مفضلتك عبر أجهزتك.'}
          </p>
          {user?.email && (
            <p className="mt-2 text-xs text-[#625C53]">
              <span dir="ltr">{user.email}</span>
              {' · '}
              <span className={user.emailVerified ? 'text-[#2A6F4E]' : 'text-[#9E7C38]'}>
                {user.emailVerified ? 'البريد مفعّل' : 'بانتظار تفعيل البريد'}
              </span>
            </p>
          )}
        </div>

        {user ? (
          <div className="flex items-center gap-3 self-start sm:self-center">
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                className="px-5 py-2.5 bg-[#181615] text-[#FAF9F6] text-xs font-medium rounded-sm hover:bg-[#9E7C38] transition-colors cursor-pointer whitespace-nowrap"
              >
                لوحة صاحب المتجر
              </button>
            )}
            <button
              type="button"
              onClick={onSignOut}
              className="px-5 py-2.5 border border-[#E6E1D7] text-xs font-medium text-[#181615] rounded-sm hover:border-[#8E3B46] hover:text-[#8E3B46] transition-colors inline-flex items-center gap-2 cursor-pointer whitespace-nowrap"
            >
              <LogOut className="w-4 h-4" />
              <span>تسجيل الخروج</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={onSignIn}
            className="px-6 py-3 bg-[#181615] text-[#FAF9F6] text-sm font-medium rounded-sm hover:bg-[#9E7C38] transition-colors cursor-pointer whitespace-nowrap self-start sm:self-center"
          >
            تسجيل الدخول / إنشاء حساب
          </button>
        )}
      </div>

      {/* Orders Section */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E6E1D7] pb-3 mb-6">
          <h2 className="font-display text-2xl font-bold text-[#181615]">طلباتي</h2>
          <span className="text-xs text-[#625C53] tabular-nums">{orders.length} طلب</span>
        </div>

        {!user ? (
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-10 text-center">
            <Package className="w-8 h-8 text-[#9E7C38] stroke-[1.25] mx-auto mb-3" />
            <p className="text-sm text-[#625C53]">سجلي دخولك لعرض سجل طلباتك ومتابعة حالة الشحن.</p>
          </div>
        ) : loadingOrders ? (
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-8 text-center text-sm text-[#625C53]">
            جاري تحميل طلباتك...
          </div>
        ) : orders.length === 0 ? (
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-10 text-center">
            <Package className="w-8 h-8 text-[#9E7C38] stroke-[1.25] mx-auto mb-3" />
            <p className="font-semibold text-[#181615] text-sm mb-1">لا توجد طلبات مسجلة بعد</p>
            <p className="text-xs text-[#625C53]">عندما تؤكدين أول طلب سيظهر هنا مع تفاصيل التوصيل والحالة.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {orders.map((order) => {
              const st = ORDER_STATUS_META[order.status];
              return (
                <article key={order.id} className="bg-white border border-[#E6E1D7] rounded-sm p-5 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E6E1D7]">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-[#625C53]">
                      <span className="font-bold text-[#181615] tabular-nums" dir="ltr">
                        {order.orderNumber}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{formatTimestamp(order.createdAt)}</span>
                      <span aria-hidden="true">·</span>
                      <span className={`font-semibold ${st.tone}`}>{st.label}</span>
                    </div>

                    <div className="flex items-center gap-4">
                      <span className="text-base font-bold text-[#181615] tabular-nums">
                        {formatPrice(order.total)}
                      </span>
                      {order.status === 'pending' && (
                        <button
                          type="button"
                          onClick={() => onCancelOrder(order.id)}
                          className="text-xs text-[#8E3B46] hover:underline cursor-pointer"
                        >
                          إلغاء الطلب
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 space-y-2">
                    {order.items.map((it) => (
                      <div key={it.productId} className="flex justify-between gap-4 text-sm text-[#625C53]">
                        <span className="truncate">
                          {it.title} × {it.quantity}
                        </span>
                        <span className="tabular-nums text-[#181615] shrink-0">
                          {formatPrice(it.price * it.quantity)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {order.status !== 'cancelled' && (
                    <div className="mt-4 pt-4 border-t border-[#E6E1D7]">
                      <div className="grid grid-cols-4 gap-2 mb-2">
                        {ORDER_TRACKING_STEPS.map((step, idx) => {
                          const orderIdx = ORDER_TRACKING_STEPS.findIndex((s) => s.status === order.status);
                          const active = idx <= orderIdx;
                          return (
                            <div key={step.status} className="space-y-1.5">
                              <div
                                className={`h-1 rounded-full ${active ? 'bg-[#9E7C38]' : 'bg-[#E6E1D7]'}`}
                              />
                              <p className={`text-[10px] sm:text-[11px] leading-tight truncate ${active ? 'text-[#181615] font-medium' : 'text-[#9C9488]'}`}>
                                {step.label}
                              </p>
                            </div>
                          );
                        })}
                      </div>
                      {(order.estimatedDelivery || order.courierName) && (
                        <p className="text-[11px] text-[#625C53]">
                          {[
                            order.estimatedDelivery && `الوصول المتوقع: ${order.estimatedDelivery}`,
                            order.courierName && `الشحن: ${order.courierName}`,
                          ]
                            .filter(Boolean)
                            .join(' · ')}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-4 pt-3 border-t border-[#E6E1D7] text-xs text-[#625C53] flex flex-wrap items-center justify-between gap-3">
                    <div className="flex flex-wrap gap-x-4 gap-y-1">
                      <span>الاستلام: {order.city} — {order.address}</span>
                      {order.couponCode && (order.discountAmount || 0) > 0 && (
                        <span className="text-[#2A6F4E] font-medium">
                          كوبون <span dir="ltr">{order.couponCode}</span> (-{formatPrice(order.discountAmount || 0)})
                        </span>
                      )}
                      {order.notes && <span>ملاحظة: {order.notes}</span>}
                    </div>
                    <button
                      type="button"
                      onClick={() => onTrackOrder(order.orderNumber)}
                      className="px-3.5 py-1.5 border border-[#E6E1D7] bg-[#FAF9F6] text-xs font-medium text-[#181615] rounded-sm hover:border-[#9E7C38] inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                    >
                      <Truck className="w-3.5 h-3.5 text-[#9E7C38]" />
                      <span>تتبعي التوصيل</span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Wishlist Section */}
      <div>
        <div className="flex items-center justify-between border-b border-[#E6E1D7] pb-3 mb-6">
          <h2 className="font-display text-2xl font-bold text-[#181615]">المفضلة</h2>
          <span className="text-xs text-[#625C53] tabular-nums">{wishlistProducts.length} منتج</span>
        </div>

        {wishlistProducts.length === 0 ? (
          <div className="bg-white border border-[#E6E1D7] rounded-sm p-10 text-center">
            <Heart className="w-8 h-8 text-[#9E7C38] stroke-[1.25] mx-auto mb-3" />
            <p className="text-sm text-[#625C53]">
              لم تحفظي أي منتجات في المفضلة بعد. اضغطي على رمز القلب لحفظ اختياراتك هنا.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {wishlistProducts.map((product) => (
              <div key={product.id} className="bg-white border border-[#E6E1D7] rounded-sm overflow-hidden flex flex-col">
                <div className="aspect-[4/3] bg-[#F2EFE9] relative">
                  <SafeImage
                    src={product.imageUrl}
                    alt={product.title}
                    className="w-full h-full object-cover"
                    fallbackLabel={product.title}
                  />
                  <button
                    type="button"
                    onClick={() => onToggleWishlist(product.id)}
                    aria-label="إزالة من المفضلة"
                    className="absolute top-3 left-3 w-8 h-8 rounded-full bg-[#8E3B46] text-white flex items-center justify-center cursor-pointer"
                  >
                    <Heart className="w-4 h-4 fill-current" />
                  </button>
                </div>
                <div className="p-4 flex-1 flex flex-col">
                  <h3 className="text-sm font-semibold text-[#181615] line-clamp-2 mb-3">
                    {product.title}
                  </h3>
                  <div className="mt-auto flex items-center justify-between gap-2 pt-3 border-t border-[#E6E1D7]">
                    <span className="text-sm font-bold text-[#181615] tabular-nums">
                      {formatPrice(product.price)}
                    </span>
                    <button
                      type="button"
                      disabled={!product.inStock}
                      onClick={() => onAddToCart(product)}
                      className="px-3 py-1.5 bg-[#181615] text-white text-xs rounded-sm hover:bg-[#9E7C38] inline-flex items-center gap-1.5 cursor-pointer disabled:bg-[#C8C0B2]"
                    >
                      <ShoppingBag className="w-3.5 h-3.5" />
                      <span>أضيفي للسلة</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
