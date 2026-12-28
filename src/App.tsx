import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  ADMIN_EMAIL,
  ActiveTab,
  AdminInvite,
  CartItem,
  CategoryKey,
  Coupon,
  ORDER_STATUS_META,
  Offer,
  Order,
  OrderStatus,
  OrderTrackingEvent,
  Product,
  ProductRequest,
  RequestCategoryKey,
  RequestStatus,
  StoreSettings,
  UserProfile,
  emailToAdminKey,
  generateReferralCode,
} from './types/store';
import {
  DEFAULT_STORE_SETTINGS,
  INITIAL_DEMO_COUPONS,
  INITIAL_DEMO_OFFERS,
  INITIAL_DEMO_PRODUCTS,
} from './data/catalog';
import {
  OperationType,
  auth,
  db,
  handleFirestoreError,
  signOutUser,
  testConnection,
} from './lib/firebase';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { HeroSection } from './components/HeroSection';
import { OffersStrip } from './components/OffersStrip';
import { CatalogSection } from './components/CatalogSection';
import { ProductModal } from './components/ProductModal';
import { CartDrawer } from './components/CartDrawer';
import { AuthModal } from './components/AuthModal';
import { MemberRequestsView } from './components/MemberRequestsView';
import { CommunityReferralView } from './components/CommunityReferralView';
import { AccountOrdersView } from './components/AccountOrdersView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { OrderTrackingView } from './components/OrderTrackingView';
import { Footer } from './components/Footer';

const CART_STORAGE_KEY = 'mero_store_cart_v1';
const GUEST_WISHLIST_KEY = 'mero_store_wishlist_v1';
const REF_STORAGE_KEY = 'mero_store_ref_v1';

function readStoredCart(): CartItem[] {
  try {
    const raw = localStorage.getItem(CART_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is CartItem =>
        Boolean(item && typeof item.productId === 'string' && typeof item.price === 'number' && typeof item.quantity === 'number')
      )
      .slice(0, 20);
  } catch {
    return [];
  }
}

function readStoredWishlist(): string[] {
  try {
    const raw = localStorage.getItem(GUEST_WISHLIST_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter((id): id is string => typeof id === 'string').slice(0, 50);
  } catch {
    return [];
  }
}

function MeroStoreApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('store');
  const [catalogCategory, setCatalogCategory] = useState<'all' | CategoryKey>('all');
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);

  const [settings, setSettings] = useState<StoreSettings>(DEFAULT_STORE_SETTINGS);
  const [dbProducts, setDbProducts] = useState<Product[]>([]);
  const [dbCoupons, setDbCoupons] = useState<Coupon[]>([]);
  const [dbOffers, setDbOffers] = useState<Offer[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  const [cart, setCart] = useState<CartItem[]>(() => readStoredCart());
  const [cartOpen, setCartOpen] = useState(false);
  const [guestWishlist, setGuestWishlist] = useState<string[]>(() => readStoredWishlist());
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);

  const [memberOrders, setMemberOrders] = useState<Order[]>([]);
  const [adminOrders, setAdminOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  const [requests, setRequests] = useState<ProductRequest[]>([]);
  const [loadingRequests, setLoadingRequests] = useState(false);
  const [adminInvites, setAdminInvites] = useState<AdminInvite[]>([]);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [trackingOrderNumber, setTrackingOrderNumber] = useState('');

  const [toast, setToast] = useState<string>('');
  const [incomingRef, setIncomingRef] = useState<string>(() => {
    try {
      return localStorage.getItem(REF_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  });

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    setTimeout(() => {
      setToast((prev) => (prev === msg ? '' : prev));
    }, 2800);
  }, []);

  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const ref = params.get('ref')?.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 24);
      if (ref) {
        setIncomingRef(ref);
        localStorage.setItem(REF_STORAGE_KEY, ref);
      }
      const track = params.get('track')?.trim().toUpperCase().replace(/[^A-Z0-9-]/g, '').slice(0, 20);
      if (track && /^MS-[0-9]{4,8}$/.test(track)) {
        setTrackingOrderNumber(track);
        setActiveTab('tracking');
      }
    } catch {
      // ignore invalid storage
    }
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch {
      // ignore
    }
  }, [cart]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(guestWishlist));
    } catch {
      // ignore
    }
  }, [guestWishlist]);

  useEffect(() => {
    testConnection();
    const unsubscribe = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  // Load public catalog, settings, active offers, and active coupons
  const loadPublicData = useCallback(async () => {
    setLoadingProducts(true);
    try {
      const settingsSnap = await getDoc(doc(db, 'settings', 'store'));
      if (settingsSnap.exists()) {
        const data = settingsSnap.data() as Partial<StoreSettings>;
        setSettings({
          storeName: typeof data.storeName === 'string' ? data.storeName : DEFAULT_STORE_SETTINGS.storeName,
          announcement: typeof data.announcement === 'string' ? data.announcement : DEFAULT_STORE_SETTINGS.announcement,
          memberCount: typeof data.memberCount === 'number' ? data.memberCount : DEFAULT_STORE_SETTINGS.memberCount,
          whatsappNumber: typeof data.whatsappNumber === 'string' ? data.whatsappNumber : '',
          shippingFee: typeof data.shippingFee === 'number' ? data.shippingFee : DEFAULT_STORE_SETTINGS.shippingFee,
          freeShippingThreshold:
            typeof data.freeShippingThreshold === 'number'
              ? data.freeShippingThreshold
              : DEFAULT_STORE_SETTINGS.freeShippingThreshold,
        });
      }
    } catch (error) {
      console.error('Settings read skipped:', error);
    }

    try {
      const snap = await getDocs(query(collection(db, 'products'), limit(80)));
      setDbProducts(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Product, 'id'>) })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'products');
    } finally {
      setLoadingProducts(false);
    }

    try {
      const offersSnap = await getDocs(
        query(collection(db, 'offers'), where('active', '==', true), limit(20))
      );
      setDbOffers(offersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offer, 'id'>) })));
    } catch {
      // Keep default offers if collection empty or restricted
    }

    try {
      const couponsSnap = await getDocs(
        query(collection(db, 'coupons'), where('active', '==', true), limit(30))
      );
      setDbCoupons(couponsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) })));
    } catch {
      // Keep default coupons if collection empty or restricted
    }
  }, []);

  const loadAdminPromotions = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    try {
      const [offersSnap, couponsSnap] = await Promise.all([
        getDocs(query(collection(db, 'offers'), limit(40))),
        getDocs(query(collection(db, 'coupons'), limit(40))),
      ]);
      setDbOffers(offersSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Offer, 'id'>) })));
      setDbCoupons(couponsSnap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Coupon, 'id'>) })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'offers');
    }
  }, [authReady, user, isAdmin]);

  const loadAdminInvites = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    try {
      const snap = await getDocs(query(collection(db, 'adminInvites'), limit(40)));
      setAdminInvites(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<AdminInvite, 'id'>) })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'adminInvites');
    }
  }, [authReady, user, isAdmin]);

  useEffect(() => {
    loadPublicData();
  }, [loadPublicData]);

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      setIsAdmin(false);
      setProfile(null);
      setMemberOrders([]);
      setAdminOrders([]);
      return;
    }

    let cancelled = false;
    const syncIdentity = async () => {
      let adminFlag = user.emailVerified && user.email === ADMIN_EMAIL;
      if (!adminFlag && user.emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', user.uid));
          if (adminDoc.exists()) adminFlag = true;
        } catch {
          adminFlag = false;
        }
      }
      if (!adminFlag && user.emailVerified && user.email) {
        try {
          const inviteDoc = await getDoc(doc(db, 'adminInvites', emailToAdminKey(user.email)));
          if (inviteDoc.exists()) adminFlag = true;
        } catch {
          adminFlag = false;
        }
      }
      if (!cancelled) setIsAdmin(adminFlag);

      const userRef = doc(db, 'users', user.uid);
      try {
        const snap = await getDoc(userRef);
        if (snap.exists()) {
          if (!cancelled) setProfile(snap.data() as UserProfile);
        } else {
          const newProfile: UserProfile = {
            userId: user.uid,
            displayName: (user.displayName || 'عميلة ميرو').slice(0, 80),
            referralCode: generateReferralCode(user.uid),
            referredBy: incomingRef.slice(0, 24),
            wishlist: guestWishlist.slice(0, 50),
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          await setDoc(userRef, newProfile);
          if (!cancelled) {
            setProfile({
              ...newProfile,
              createdAt: new Date(),
              updatedAt: new Date(),
            });
          }
        }
      } catch (error) {
        console.error('Profile sync error:', error);
      }
    };

    syncIdentity();
    return () => {
      cancelled = true;
    };
  }, [authReady, user, incomingRef]); // eslint-disable-line react-hooks/exhaustive-deps

  const loadMemberOrders = useCallback(async () => {
    if (!authReady || !user) return;
    setLoadingOrders(true);
    try {
      const q = query(
        collection(db, 'orders'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc'),
        limit(30)
      );
      const snap = await getDocs(q);
      setMemberOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) })));
    } catch {
      try {
        const qSimple = query(
          collection(db, 'orders'),
          where('userId', '==', user.uid),
          limit(30)
        );
        const snap = await getDocs(qSimple);
        setMemberOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) })));
      } catch (inner) {
        handleFirestoreError(inner, OperationType.LIST, 'orders');
      }
    } finally {
      setLoadingOrders(false);
    }
  }, [authReady, user]);

  const loadAdminOrders = useCallback(async () => {
    if (!authReady || !user || !isAdmin) return;
    try {
      const snap = await getDocs(query(collection(db, 'orders'), limit(60)));
      setAdminOrders(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<Order, 'id'>) })));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'orders');
    }
  }, [authReady, user, isAdmin]);

  const loadRequests = useCallback(async () => {
    setLoadingRequests(true);
    try {
      const merged = new Map<string, ProductRequest>();

      const snapPublic = await getDocs(
        query(collection(db, 'productRequests'), where('visibility', '==', 'public'), limit(50))
      );
      snapPublic.docs.forEach((d) => {
        merged.set(d.id, { id: d.id, ...(d.data() as Omit<ProductRequest, 'id'>) });
      });

      if (user) {
        const snapMine = await getDocs(
          query(collection(db, 'productRequests'), where('userId', '==', user.uid), limit(30))
        );
        snapMine.docs.forEach((d) => {
          merged.set(d.id, { id: d.id, ...(d.data() as Omit<ProductRequest, 'id'>) });
        });
      }

      if (user && isAdmin) {
        const snapAll = await getDocs(query(collection(db, 'productRequests'), limit(80)));
        snapAll.docs.forEach((d) => {
          merged.set(d.id, { id: d.id, ...(d.data() as Omit<ProductRequest, 'id'>) });
        });
      }

      setRequests(Array.from(merged.values()));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'productRequests');
    } finally {
      setLoadingRequests(false);
    }
  }, [user, isAdmin]);

  useEffect(() => {
    if (activeTab === 'account' || (activeTab === 'tracking' && user)) {
      loadMemberOrders();
    } else if (activeTab === 'requests') {
      loadRequests();
    } else if (activeTab === 'admin' && isAdmin) {
      loadAdminOrders();
      loadRequests();
      loadAdminPromotions();
      loadAdminInvites();
    }
  }, [activeTab, isAdmin, user, loadMemberOrders, loadAdminOrders, loadRequests, loadAdminPromotions, loadAdminInvites]);

  const usingDemoCatalog = dbProducts.length === 0;
  const usingDemoCoupons = dbCoupons.length === 0;
  const usingDemoOffers = dbOffers.length === 0;

  const displayedProducts = usingDemoCatalog ? INITIAL_DEMO_PRODUCTS : dbProducts;
  const displayedCoupons = usingDemoCoupons ? INITIAL_DEMO_COUPONS : dbCoupons;
  const displayedOffers = usingDemoOffers ? INITIAL_DEMO_OFFERS : dbOffers;

  const activeWishlist = profile?.wishlist ?? guestWishlist;
  const cartCount = useMemo(() => cart.reduce((sum, it) => sum + it.quantity, 0), [cart]);
  const wishlistProducts = useMemo(
    () => displayedProducts.filter((p) => activeWishlist.includes(p.id)),
    [displayedProducts, activeWishlist]
  );

  // Auth handlers
  const handleSignIn = async () => {
    setAuthModalOpen(true);
  };

  const handleSignOut = async () => {
    await signOutUser();
    setActiveTab('store');
    showToast('تم تسجيل الخروج.');
  };

  // Cart & wishlist handlers
  const handleAddToCart = (product: Product, quantity = 1) => {
    setCart((prev) => {
      const idx = prev.findIndex((i) => i.productId === product.id);
      if (idx >= 0) {
        const updated = [...prev];
        updated[idx] = { ...updated[idx], quantity: Math.min(99, updated[idx].quantity + quantity) };
        return updated;
      }
      if (prev.length >= 20) return prev;
      return [
        ...prev,
        {
          productId: product.id,
          title: product.title.slice(0, 100),
          price: product.price,
          quantity: Math.min(99, quantity),
          imageUrl: product.imageUrl.slice(0, 500),
        },
      ];
    });
    showToast(`تمت إضافة «${product.title}» إلى السلة.`);
  };

  const handleUpdateQty = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((item) =>
          item.productId === productId ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0)
    );
  };

  const handleRemoveCartItem = (productId: string) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const handleToggleWishlist = async (productId: string) => {
    const next = activeWishlist.includes(productId)
      ? activeWishlist.filter((id) => id !== productId)
      : [...activeWishlist.slice(0, 49), productId];

    setGuestWishlist(next);
    if (profile && user) {
      setProfile({ ...profile, wishlist: next });
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          wishlist: next,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `users/${user.uid}`);
      }
    }
    showToast(next.includes(productId) ? 'تم الحفظ في المفضلة.' : 'تمت الإزالة من المفضلة.');
  };

  // Order handlers
  const handleSubmitOrder = async (payload: {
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
  }): Promise<string> => {
    if (!user) throw new Error('يجب تسجيل الدخول أولاً.');
    const orderNumber = `MS-${Math.floor(100000 + Math.random() * 899999)}`;
    const orderRef = doc(collection(db, 'orders'));
    const sanitizedItems: CartItem[] = cart.slice(0, 20).map((it) => ({
      productId: it.productId.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128) || 'item',
      title: it.title.slice(0, 100),
      price: Number(it.price),
      quantity: Math.max(1, Math.min(99, Math.floor(it.quantity))),
      imageUrl: (it.imageUrl || '').slice(0, 500),
    }));

    const initialTimeline: OrderTrackingEvent[] = [
      {
        status: 'pending',
        note: 'تم استلام طلبك بنجاح وهو قيد المراجعة والتأكيد.',
        at: new Date().toISOString(),
      },
    ];
    const totalItemCount = Math.max(
      1,
      Math.min(
        500,
        sanitizedItems.reduce((sum, it) => sum + it.quantity, 0)
      )
    );

    try {
      await setDoc(orderRef, {
        orderNumber,
        userId: user.uid,
        customerName: payload.customerName,
        phone: payload.phone,
        address: payload.address,
        city: payload.city,
        notes: payload.notes,
        referralCode: payload.referralCode,
        ...(payload.couponCode ? { couponCode: payload.couponCode.slice(0, 24) } : {}),
        ...(payload.discountAmount > 0 ? { discountAmount: Number(payload.discountAmount) } : {}),
        items: sanitizedItems,
        subtotal: payload.subtotal,
        shippingFee: payload.shippingFee,
        total: payload.total,
        status: 'pending' as OrderStatus,
        courierName: '',
        courierPhone: '',
        trackingCode: '',
        estimatedDelivery: '',
        deliveryNote: 'تم استلام طلبك بنجاح وهو قيد المراجعة والتأكيد.',
        timeline: initialTimeline,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `orders/${orderRef.id}`);
    }

    // Create PII-free public tracking mirror after the order exists
    try {
      await setDoc(doc(db, 'orderTracking', orderNumber), {
        orderNumber,
        orderId: orderRef.id,
        status: 'pending' as OrderStatus,
        city: payload.city.slice(0, 60),
        itemCount: totalItemCount,
        courierName: '',
        courierPhone: '',
        trackingCode: '',
        estimatedDelivery: '',
        deliveryNote: 'تم استلام طلبك بنجاح وهو قيد المراجعة والتأكيد.',
        timeline: initialTimeline,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Tracking mirror creation skipped:', error);
    }

    if (activeTab === 'account') {
      loadMemberOrders();
    }
    return orderNumber;
  };

  const handleOpenTracking = (orderNumber: string) => {
    setTrackingOrderNumber(orderNumber);
    setActiveTab('tracking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCancelOrder = async (orderId: string) => {
    const existingOrder = memberOrders.find((o) => o.id === orderId);
    const nextTimeline: OrderTrackingEvent[] = [
      ...(existingOrder?.timeline || []),
      {
        status: 'cancelled' as OrderStatus,
        note: 'تم إلغاء الطلب بناءً على رغبتك.',
        at: new Date().toISOString(),
      },
    ].slice(-8);

    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status: 'cancelled',
        timeline: nextTimeline,
        updatedAt: serverTimestamp(),
      });
      if (existingOrder?.orderNumber) {
        try {
          const trackRef = doc(db, 'orderTracking', existingOrder.orderNumber);
          const trackSnap = await getDoc(trackRef);
          if (trackSnap.exists()) {
            await updateDoc(trackRef, {
              status: 'cancelled',
              timeline: nextTimeline,
              updatedAt: serverTimestamp(),
            });
          }
        } catch {
          // ignore if tracking mirror absent for legacy order
        }
      }
      setMemberOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: 'cancelled', timeline: nextTimeline } : o))
      );
      showToast('تم إلغاء الطلب.');
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${orderId}`);
    }
  };

  // Request handlers
  const handleCreateRequest = async (payload: {
    authorName: string;
    itemName: string;
    category: RequestCategoryKey;
    details: string;
    budget: string;
    visibility: 'public' | 'private';
  }) => {
    if (!user) throw new Error('يرجى تسجيل الدخول أولاً.');
    const reqRef = doc(collection(db, 'productRequests'));
    try {
      await setDoc(reqRef, {
        userId: user.uid,
        authorName: payload.authorName,
        itemName: payload.itemName,
        category: payload.category,
        details: payload.details,
        budget: payload.budget,
        visibility: payload.visibility,
        status: 'open' as RequestStatus,
        adminReply: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      await loadRequests();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `productRequests/${reqRef.id}`);
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    try {
      await deleteDoc(doc(db, 'productRequests', requestId));
      setRequests((prev) => prev.filter((r) => r.id !== requestId));
      showToast('تم حذف الطلب.');
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `productRequests/${requestId}`);
    }
  };

  // Admin handlers: Products, Offers, Coupons, Orders, Settings
  const handleSeedCatalog = async () => {
    if (!isAdmin) return;
    const batch = writeBatch(db);
    INITIAL_DEMO_PRODUCTS.forEach((p) => {
      const ref = doc(db, 'products', p.id.replace('demo-', 'mero-'));
      batch.set(ref, {
        title: p.title,
        category: p.category,
        price: p.price,
        ...(p.oldPrice ? { oldPrice: p.oldPrice } : {}),
        description: p.description,
        imageUrl: p.imageUrl,
        inStock: p.inStock,
        featured: p.featured,
        ...(p.tag ? { tag: p.tag } : {}),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });

    batch.set(doc(db, 'settings', 'store'), {
      storeName: settings.storeName,
      announcement: settings.announcement,
      memberCount: Math.floor(settings.memberCount),
      whatsappNumber: settings.whatsappNumber,
      shippingFee: settings.shippingFee,
      freeShippingThreshold: settings.freeShippingThreshold,
      updatedAt: serverTimestamp(),
    });

    try {
      await batch.commit();
      await loadPublicData();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'products');
    }
  };

  const handleSeedPromotions = async () => {
    if (!isAdmin) return;
    const batch = writeBatch(db);
    INITIAL_DEMO_COUPONS.forEach((c) => {
      batch.set(doc(db, 'coupons', c.code), {
        code: c.code,
        discountType: c.discountType,
        discountValue: c.discountValue,
        minOrderAmount: c.minOrderAmount,
        maxDiscount: c.maxDiscount,
        expiresAt: c.expiresAt,
        active: c.active,
        note: c.note,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    INITIAL_DEMO_OFFERS.forEach((o) => {
      batch.set(doc(db, 'offers', o.id.replace('demo-', 'mero-')), {
        title: o.title,
        subtitle: o.subtitle,
        discountLabel: o.discountLabel,
        category: o.category,
        couponCode: o.couponCode,
        endDate: o.endDate,
        active: o.active,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    try {
      await batch.commit();
      await loadAdminPromotions();
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'coupons');
    }
  };

  const handleSaveProduct = async (
    data: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!isAdmin) return;
    if (existingId) {
      try {
        await updateDoc(doc(db, 'products', existingId), { ...data, updatedAt: serverTimestamp() });
        await loadPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `products/${existingId}`);
      }
    } else {
      const ref = doc(collection(db, 'products'));
      try {
        await setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
        await loadPublicData();
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `products/${ref.id}`);
      }
    }
  };

  const handleToggleProductStock = async (product: Product) => {
    if (!isAdmin || product.isDemo) return;
    try {
      await updateDoc(doc(db, 'products', product.id), {
        inStock: !product.inStock,
        updatedAt: serverTimestamp(),
      });
      setDbProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, inStock: !p.inStock } : p))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `products/${product.id}`);
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'products', productId));
      setDbProducts((prev) => prev.filter((p) => p.id !== productId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `products/${productId}`);
    }
  };

  const handleSaveCoupon = async (
    data: Omit<Coupon, 'id' | 'createdAt' | 'updatedAt'>,
    isEdit: boolean
  ) => {
    if (!isAdmin) return;
    const ref = doc(db, 'coupons', data.code);
    try {
      if (isEdit) {
        await updateDoc(ref, {
          discountType: data.discountType,
          discountValue: data.discountValue,
          minOrderAmount: data.minOrderAmount,
          maxDiscount: data.maxDiscount,
          expiresAt: data.expiresAt,
          active: data.active,
          note: data.note,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(ref, {
          ...data,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      await loadAdminPromotions();
    } catch (error) {
      handleFirestoreError(error, isEdit ? OperationType.UPDATE : OperationType.CREATE, `coupons/${data.code}`);
    }
  };

  const handleToggleCoupon = async (coupon: Coupon) => {
    if (!isAdmin || coupon.isDemo) return;
    try {
      await updateDoc(doc(db, 'coupons', coupon.code), {
        active: !coupon.active,
        updatedAt: serverTimestamp(),
      });
      setDbCoupons((prev) =>
        prev.map((c) => (c.code === coupon.code ? { ...c, active: !c.active } : c))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `coupons/${coupon.code}`);
    }
  };

  const handleDeleteCoupon = async (code: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'coupons', code));
      setDbCoupons((prev) => prev.filter((c) => c.code !== code));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `coupons/${code}`);
    }
  };

  const handleSaveOffer = async (
    data: Omit<Offer, 'id' | 'createdAt' | 'updatedAt'>,
    existingId?: string
  ) => {
    if (!isAdmin) return;
    try {
      if (existingId) {
        await updateDoc(doc(db, 'offers', existingId), { ...data, updatedAt: serverTimestamp() });
      } else {
        const ref = doc(collection(db, 'offers'));
        await setDoc(ref, { ...data, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
      }
      await loadAdminPromotions();
    } catch (error) {
      handleFirestoreError(error, existingId ? OperationType.UPDATE : OperationType.CREATE, 'offers');
    }
  };

  const handleToggleOffer = async (offer: Offer) => {
    if (!isAdmin || offer.isDemo) return;
    try {
      await updateDoc(doc(db, 'offers', offer.id), {
        active: !offer.active,
        updatedAt: serverTimestamp(),
      });
      setDbOffers((prev) => prev.map((o) => (o.id === offer.id ? { ...o, active: !o.active } : o)));
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `offers/${offer.id}`);
    }
  };

  const handleDeleteOffer = async (offerId: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'offers', offerId));
      setDbOffers((prev) => prev.filter((o) => o.id !== offerId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `offers/${offerId}`);
    }
  };

  const handleAddAdminInvite = async (email: string, displayName: string) => {
    if (!isAdmin || !user) return;
    const cleanEmail = email.trim().toLowerCase();
    const key = emailToAdminKey(cleanEmail);
    try {
      await setDoc(doc(db, 'adminInvites', key), {
        email: cleanEmail,
        displayName: displayName.trim().slice(0, 80),
        role: 'admin',
        addedBy: user.uid,
        createdAt: serverTimestamp(),
      });
      await loadAdminInvites();
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `adminInvites/${key}`);
    }
  };

  const handleRemoveAdminInvite = async (inviteId: string) => {
    if (!isAdmin) return;
    try {
      await deleteDoc(doc(db, 'adminInvites', inviteId));
      setAdminInvites((prev) => prev.filter((item) => item.id !== inviteId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `adminInvites/${inviteId}`);
    }
  };

  const handleUpdateOrderStatus = async (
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
  ) => {
    if (!isAdmin) return;
    const courierName = (tracking?.courierName ?? order.courierName ?? '').slice(0, 60);
    const courierPhone = (tracking?.courierPhone ?? order.courierPhone ?? '').replace(/[^0-9+\-\s]/g, '').slice(0, 20);
    const trackingCode = (tracking?.trackingCode ?? order.trackingCode ?? '').slice(0, 40);
    const estimatedDelivery = (tracking?.estimatedDelivery ?? order.estimatedDelivery ?? '').slice(0, 40);
    const deliveryNote = (tracking?.deliveryNote ?? order.deliveryNote ?? '').slice(0, 240);

    const statusChanged = status !== order.status;
    const noteChanged = Boolean(tracking && tracking.deliveryNote !== (order.deliveryNote || ''));
    const nextTimeline: OrderTrackingEvent[] =
      statusChanged || noteChanged || !order.timeline || order.timeline.length === 0
        ? [
            ...(order.timeline || []),
            {
              status,
              note:
                deliveryNote ||
                `تم تحديث حالة الطلب إلى: ${ORDER_STATUS_META[status].label}.`,
              at: new Date().toISOString(),
            },
          ].slice(-8)
        : order.timeline;

    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status,
        notes: notes.slice(0, 300),
        courierName,
        courierPhone,
        trackingCode,
        estimatedDelivery,
        deliveryNote,
        timeline: nextTimeline,
        updatedAt: serverTimestamp(),
      });

      // Keep PII-free public tracking mirror synchronized (create if older order)
      const trackRef = doc(db, 'orderTracking', order.orderNumber);
      const trackSnap = await getDoc(trackRef);
      const itemCount = Math.max(
        1,
        Math.min(
          500,
          order.items.reduce((sum, it) => sum + it.quantity, 0)
        )
      );
      if (trackSnap.exists()) {
        await updateDoc(trackRef, {
          status,
          courierName,
          courierPhone,
          trackingCode,
          estimatedDelivery,
          deliveryNote,
          timeline: nextTimeline,
          updatedAt: serverTimestamp(),
        });
      } else {
        await setDoc(trackRef, {
          orderNumber: order.orderNumber,
          orderId: order.id,
          status,
          city: order.city.slice(0, 60),
          itemCount,
          courierName,
          courierPhone,
          trackingCode,
          estimatedDelivery,
          deliveryNote,
          timeline: nextTimeline,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      setAdminOrders((prev) =>
        prev.map((o) =>
          o.id === order.id
            ? {
                ...o,
                status,
                notes,
                courierName,
                courierPhone,
                trackingCode,
                estimatedDelivery,
                deliveryNote,
                timeline: nextTimeline,
              }
            : o
        )
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `orders/${order.id}`);
    }
  };

  const handleUpdateRequest = async (requestId: string, status: RequestStatus, adminReply: string) => {
    if (!isAdmin) return;
    try {
      await updateDoc(doc(db, 'productRequests', requestId), {
        status,
        adminReply: adminReply.slice(0, 300),
        updatedAt: serverTimestamp(),
      });
      setRequests((prev) =>
        prev.map((r) => (r.id === requestId ? { ...r, status, adminReply } : r))
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `productRequests/${requestId}`);
    }
  };

  const handleSaveSettings = async (next: StoreSettings) => {
    if (!isAdmin) return;
    const clean: StoreSettings = {
      storeName: next.storeName.trim().slice(0, 60) || 'Mero Store',
      announcement: next.announcement.trim().slice(0, 160),
      memberCount: Math.max(1, Math.floor(next.memberCount)),
      whatsappNumber: next.whatsappNumber.replace(/[^0-9+]/g, '').slice(0, 20),
      shippingFee: Math.max(0, Number(next.shippingFee)),
      freeShippingThreshold: Math.max(0, Number(next.freeShippingThreshold)),
    };
    try {
      await setDoc(doc(db, 'settings', 'store'), {
        ...clean,
        updatedAt: serverTimestamp(),
      });
      setSettings(clean);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'settings/store');
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF9F6] text-[#181615]">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        cartCount={cartCount}
        onOpenCart={() => setCartOpen(true)}
        isAdmin={isAdmin}
        announcement={settings.announcement}
      />

      <main className="flex-1">
        {activeTab === 'store' && (
          <>
            <HeroSection
              onExplore={() => {
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
              onOpenRequests={() => {
                setActiveTab('requests');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
            />
            <OffersStrip
              offers={displayedOffers}
              onShopCategory={(cat) => {
                setCatalogCategory(cat);
                document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
              }}
            />
            <CatalogSection
              products={displayedProducts}
              loading={loadingProducts}
              wishlistIds={activeWishlist}
              onToggleWishlist={handleToggleWishlist}
              onAddToCart={(p) => handleAddToCart(p, 1)}
              onViewProduct={setSelectedProduct}
              showingDemoNotice={usingDemoCatalog}
              selectedCategory={catalogCategory}
              onSelectCategory={setCatalogCategory}
            />
          </>
        )}

        {activeTab === 'tracking' && (
          <OrderTrackingView
            initialOrderNumber={trackingOrderNumber}
            userOrders={memberOrders}
            settings={settings}
            onNotify={showToast}
            onOpenAccount={() => {
              setActiveTab('account');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'requests' && (
          <MemberRequestsView
            requests={requests}
            loading={loadingRequests}
            user={user}
            onSignIn={handleSignIn}
            onCreateRequest={handleCreateRequest}
            onDeleteRequest={handleDeleteRequest}
          />
        )}

        {activeTab === 'community' && (
          <CommunityReferralView
            user={user}
            profile={profile}
            onSignIn={handleSignIn}
          />
        )}

        {activeTab === 'account' && (
          <AccountOrdersView
            user={user}
            profile={profile}
            orders={memberOrders}
            loadingOrders={loadingOrders}
            wishlistProducts={wishlistProducts}
            onSignIn={handleSignIn}
            onSignOut={handleSignOut}
            onCancelOrder={handleCancelOrder}
            onTrackOrder={handleOpenTracking}
            onToggleWishlist={handleToggleWishlist}
            onAddToCart={(p) => handleAddToCart(p, 1)}
            isAdmin={isAdmin}
            onOpenAdmin={() => {
              setActiveTab('admin');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
          />
        )}

        {activeTab === 'admin' && isAdmin && (
          <AdminDashboardView
            products={displayedProducts}
            usingDemoCatalog={usingDemoCatalog}
            coupons={displayedCoupons}
            usingDemoCoupons={usingDemoCoupons}
            offers={displayedOffers}
            usingDemoOffers={usingDemoOffers}
            orders={adminOrders}
            requests={requests}
            settings={settings}
            onSeedCatalog={handleSeedCatalog}
            onSeedPromotions={handleSeedPromotions}
            onSaveProduct={handleSaveProduct}
            onToggleProductStock={handleToggleProductStock}
            onDeleteProduct={handleDeleteProduct}
            onSaveCoupon={handleSaveCoupon}
            onToggleCoupon={handleToggleCoupon}
            onDeleteCoupon={handleDeleteCoupon}
            onSaveOffer={handleSaveOffer}
            onToggleOffer={handleToggleOffer}
            onDeleteOffer={handleDeleteOffer}
            onUpdateOrderStatus={handleUpdateOrderStatus}
            onUpdateRequest={handleUpdateRequest}
            onSaveSettings={handleSaveSettings}
            adminInvites={adminInvites}
            onAddAdminInvite={handleAddAdminInvite}
            onRemoveAdminInvite={handleRemoveAdminInvite}
          />
        )}
      </main>

      <Footer onNavigate={setActiveTab} />

      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
        isWished={selectedProduct ? activeWishlist.includes(selectedProduct.id) : false}
        onToggleWishlist={handleToggleWishlist}
      />

      <CartDrawer
        open={cartOpen}
        onClose={() => setCartOpen(false)}
        items={cart}
        onUpdateQty={handleUpdateQty}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={() => setCart([])}
        settings={settings}
        coupons={displayedCoupons}
        user={user}
        onSignIn={handleSignIn}
        initialReferralCode={incomingRef}
        onSubmitOrder={handleSubmitOrder}
        onTrackOrder={handleOpenTracking}
      />

      <AuthModal
        open={authModalOpen}
        onClose={() => setAuthModalOpen(false)}
        onSuccess={showToast}
      />

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 bg-[#181615] text-[#FAF9F6] text-xs font-medium px-5 py-3 rounded-sm border border-[#9E7C38]/50 whitespace-nowrap max-w-[92vw] truncate"
        >
          {toast}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MeroStoreApp />
    </ErrorBoundary>
  );
}
