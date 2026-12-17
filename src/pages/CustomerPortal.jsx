import React, { useState, useMemo } from 'react';
import {
  Sparkles, Coffee, Flame, Star, ShoppingBag, Plus, Minus,
  Search, CheckCircle2, ArrowRight, Menu, X, User, Crown,
  History, CalendarClock, LogOut, Utensils, GlassWater, Cookie,
  Send, MapPin, Users, Clock, ShieldCheck, Edit3
} from 'lucide-react';
import { MENU_ITEMS } from '../data/mockData';
import PaymentPreviewBox from '../components/PaymentPreviewBox';
import { generateVirtualAccount, getMembershipTier } from '../utils/storage';

const ORIGINS = ['All', 'Indonesia', 'Asian', 'Europe', 'Francis', 'Fusion'];

function MenuCard({ item, cartItem, addToCart, updateQty }) {
  const categoryEmoji =
    item.category === 'Coffee'
      ? '☕'
      : item.category === 'Juice & Milk'
      ? '🥤'
      : item.category === 'Mocktail'
      ? '🍹'
      : item.category === 'Makanan Berat'
      ? '🍽️'
      : '🥐';

  return (
    <div className="holo-glass holo-card-hover rounded-3xl p-5 flex flex-col justify-between relative overflow-hidden">
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <div className="flex items-center gap-2">
            <span className="w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center text-base">
              {categoryEmoji}
            </span>
            <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-pink-200">
              {item.category}
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            {item.bestSeller && (
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full holo-gradient-bg text-white">
                ★ Best Seller
              </span>
            )}
            <span className="text-[10px] px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 font-medium">
              {item.origin}
            </span>
          </div>
        </div>

        <h3 className="font-display font-bold text-white text-base leading-snug">{item.name}</h3>
        <p className="text-xs text-slate-300/90 mt-1.5 leading-relaxed line-clamp-2">{item.desc}</p>
      </div>

      <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
        <div>
          <div className="font-display font-bold text-base text-white">
            Rp {item.price.toLocaleString('id-ID')}
          </div>
          <div className="text-[11px] text-amber-300 flex items-center gap-1">
            <Star className="w-3 h-3 fill-amber-300" /> {item.rating}
          </div>
        </div>

        {cartItem ? (
          <div className="flex items-center gap-2 bg-pink-500/20 border border-pink-400/40 rounded-xl px-2 py-1">
            <button
              onClick={() => updateQty(item.id, -1)}
              className="p-1 rounded-lg hover:bg-white/10 text-white"
              aria-label="Kurangi jumlah"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="text-xs font-bold text-white min-w-[18px] text-center">{cartItem.qty}</span>
            <button
              onClick={() => updateQty(item.id, 1)}
              className="p-1 rounded-lg hover:bg-white/10 text-white"
              aria-label="Tambah jumlah"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => addToCart(item)}
            className="px-3.5 py-2 rounded-xl holo-gradient-bg text-white text-xs font-semibold shadow hover:opacity-90 transition flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" /> Pesan
          </button>
        )}
      </div>
    </div>
  );
}

export default function CustomerPortal({
  currentUser,
  onUpdateUserProfile,
  onLogout,
  cart,
  addToCart,
  updateQty,
  clearCart,
  orders,
  onSubmitOrder,
  reservations,
  onAddReservation,
  onNavigateAdmin,
}) {
  // Pages: welcome | makanan | minuman | snack | akun | membership | keranjang | history | reservasi
  const [activePage, setActivePage] = useState('welcome');
  const [drawerOpen, setDrawerOpen] = useState(false);

  // Filter states for menu pages
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedOrigin, setSelectedOrigin] = useState('All');
  const [drinkSubCategory, setDrinkSubCategory] = useState('All Drinks'); // All Drinks | Coffee | Juice & Milk | Mocktail

  // Checkout state
  const [customerName, setCustomerName] = useState(currentUser?.name || '');
  const [customerPhone, setCustomerPhone] = useState(currentUser?.phone || '');
  const [orderType, setOrderType] = useState('Dine-In (Meja Senja)');
  const [tableOrAddress, setTableOrAddress] = useState('Meja 07 - Rooftop Senja');
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [selectedBank, setSelectedBank] = useState('BCA VA');
  const [orderNote, setOrderNote] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);

  // Account edit state
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editPhone, setEditPhone] = useState(currentUser?.phone || '');
  const [editEmail, setEditEmail] = useState(currentUser?.email || '');
  const [editPassword, setEditPassword] = useState('');
  const [accountSavedMsg, setAccountSavedMsg] = useState('');

  // Reservation form state
  const [rsvDate, setRsvDate] = useState('2026-12-18');
  const [rsvTime, setRsvTime] = useState('17:30');
  const [rsvGuests, setRsvGuests] = useState(2);
  const [rsvArea, setRsvArea] = useState('Rooftop Senja (Sunset View)');
  const [rsvNote, setRsvNote] = useState('');
  const [rsvSuccess, setRsvSuccess] = useState(null);

  const tier = getMembershipTier(currentUser?.points || 0);
  const bestSellers = useMemo(() => MENU_ITEMS.filter((m) => m.bestSeller), []);

  const userOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          o.userId === currentUser?.id ||
          (currentUser?.phone && o.customerPhone === currentUser.phone)
      ),
    [orders, currentUser]
  );

  const userReservations = useMemo(
    () =>
      reservations.filter(
        (r) =>
          r.userId === currentUser?.id ||
          (currentUser?.phone && r.customerPhone === currentUser.phone)
      ),
    [reservations, currentUser]
  );

  const filteredSectionItems = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      if (activePage === 'makanan' && item.category !== 'Makanan Berat') return false;
      if (activePage === 'snack' && item.category !== 'Makanan Ringan') return false;
      if (activePage === 'minuman') {
        const isDrink = ['Coffee', 'Juice & Milk', 'Mocktail'].includes(item.category);
        if (!isDrink) return false;
        if (drinkSubCategory !== 'All Drinks' && item.category !== drinkSubCategory) return false;
      }
      const matchOrigin = selectedOrigin === 'All' || item.origin === selectedOrigin;
      const matchSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchTerm.toLowerCase());
      return matchOrigin && matchSearch;
    });
  }, [activePage, drinkSubCategory, selectedOrigin, searchTerm]);

  // Cart Calculations with Member Discount
  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const memberDiscount = Math.round(subtotal * (tier.discountPercent / 100));
  const afterDiscount = Math.max(0, subtotal - memberDiscount);
  const tax = Math.round(afterDiscount * 0.1);
  const grandTotal = afterDiscount + tax;

  const switchPage = (pageId) => {
    setActivePage(pageId);
    setDrawerOpen(false);
    setSearchTerm('');
    setSelectedOrigin('All');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCheckout = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const paymentDetail =
      paymentMethod === 'Bank VA'
        ? `${selectedBank} • ${generateVirtualAccount(selectedBank, customerPhone || currentUser?.phone)}`
        : paymentMethod === 'QRIS'
        ? 'QRIS Instant (SENJA DISEDUH)'
        : 'Bayar Tunai di Kasir';

    const newOrder = {
      id: `SD-${Math.floor(1000 + Math.random() * 9000)}`,
      userId: currentUser?.id || null,
      customerName: customerName || currentUser?.name || 'Tamu Senja',
      customerPhone: customerPhone || currentUser?.phone || '-',
      customerEmail: currentUser?.email || '-',
      orderType,
      tableOrAddress,
      paymentMethod,
      paymentDetail,
      note: orderNote,
      items: [...cart],
      subtotal,
      memberDiscount,
      tax,
      total: grandTotal,
      status: paymentMethod === 'Cash ke Kasir' ? 'Menunggu Pembayaran di Kasir' : 'Menunggu Konfirmasi Barista',
      createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      createdDate: new Date().toISOString().slice(0, 10),
      source: 'Website Customer Portal'
    };

    onSubmitOrder(newOrder);
    setOrderSuccess(newOrder);
    clearCart();
  };

  const handleSaveAccount = (e) => {
    e.preventDefault();
    onUpdateUserProfile({
      name: editName.trim() || currentUser.name,
      phone: editPhone.trim() || currentUser.phone,
      email: editEmail.trim().toLowerCase() || currentUser.email,
      ...(editPassword.trim() ? { password: editPassword.trim() } : {})
    });
    setEditPassword('');
    setAccountSavedMsg('Profil akun berhasil diperbarui & tersinkronisasi.');
    setTimeout(() => setAccountSavedMsg(''), 3000);
  };

  const handleCreateReservation = (e) => {
    e.preventDefault();
    const newRsv = {
      id: `RSV-${Math.floor(100 + Math.random() * 900)}`,
      userId: currentUser?.id || null,
      customerName: currentUser?.name || 'Tamu Senja',
      customerPhone: currentUser?.phone || '-',
      customerEmail: currentUser?.email || '-',
      date: rsvDate,
      time: rsvTime,
      guests: Number(rsvGuests) || 2,
      area: rsvArea,
      note: rsvNote,
      status: 'Menunggu Konfirmasi Admin',
      createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' })
    };
    onAddReservation(newRsv);
    setRsvSuccess(newRsv);
    setRsvNote('');
  };

  const mainNavTabs = [
    { id: 'welcome', label: 'Welcome & Best Seller', icon: Sparkles },
    { id: 'makanan', label: 'Menu Makanan', icon: Utensils },
    { id: 'minuman', label: 'Menu Minuman', icon: GlassWater },
    { id: 'snack', label: 'Menu Snack', icon: Cookie },
  ];

  const drawerItems = [
    { id: 'akun', label: 'Akun Saya', desc: 'Profil, email, no. telp & keamanan', icon: User },
    { id: 'membership', label: 'Membership', desc: `${tier.name} • ${currentUser?.points || 0} Poin`, icon: Crown },
    { id: 'keranjang', label: 'Keranjang Pemesanan', desc: `${totalItems} item siap checkout`, icon: ShoppingBag, badge: totalItems },
    { id: 'history', label: 'History Pemesanan', desc: `${userOrders.length} riwayat transaksi`, icon: History, badge: userOrders.length },
    { id: 'reservasi', label: 'Reservasi Meja', desc: `${userReservations.length} jadwal reservasi`, icon: CalendarClock, badge: userReservations.length },
  ];

  return (
    <div className="min-h-screen w-full senja-grid-bg flex flex-col">
      {/* FULL-WIDTH STICKY PROFESSIONAL NAVBAR */}
      <header className="sticky top-0 z-40 w-full border-b border-white/10 bg-[#090714]/85 backdrop-blur-xl">
        <div className="w-full px-4 sm:px-8 lg:px-12 h-20 flex items-center justify-between gap-4">
          {/* Brand */}
          <button
            onClick={() => switchPage('welcome')}
            className="flex items-center gap-3 text-left group shrink-0"
          >
            <div className="w-11 h-11 rounded-2xl holo-gradient-bg flex items-center justify-center text-white shadow-lg group-hover:scale-105 transition">
              <Coffee className="w-6 h-6" />
            </div>
            <div>
              <span className="font-display font-extrabold text-lg sm:text-xl tracking-wider holo-text block leading-none">
                SENJA DISEDUH
              </span>
              <span className="text-[11px] text-slate-400 italic hidden sm:block">
                Sejenak nikmati senja sambil nyeduh kopi
              </span>
            </div>
          </button>

          {/* Center Main Menu Links (4 Separated Pages) */}
          <nav className="hidden lg:flex items-center gap-1.5 bg-white/5 p-1.5 rounded-2xl border border-white/10">
            {mainNavTabs.map((tab) => {
              const Icon = tab.icon;
              const active = activePage === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => switchPage(tab.id)}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                    active
                      ? 'holo-gradient-bg text-white shadow-md'
                      : 'text-slate-300 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Right Controls: User Badge + Quick Cart + 3-Strip Hamburger */}
          <div className="flex items-center gap-2.5">
            <button
              onClick={() => switchPage('membership')}
              className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-[11px] font-bold ${tier.badge}`}
            >
              <Crown className="w-3.5 h-3.5" />
              {tier.name} • {currentUser?.points || 0} pts
            </button>

            <button
              onClick={() => switchPage('keranjang')}
              className="relative px-3.5 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 text-xs font-bold text-white flex items-center gap-2 transition"
              aria-label="Buka Keranjang Pemesanan"
            >
              <ShoppingBag className="w-4 h-4 text-pink-300" />
              <span className="hidden sm:inline">Keranjang</span>
              {totalItems > 0 && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-extrabold holo-gradient-bg text-white">
                  {totalItems}
                </span>
              )}
            </button>

            {/* GARIS STRIP 3 POJOK KANAN ATAS */}
            <button
              onClick={() => setDrawerOpen(true)}
              className="w-11 h-11 rounded-xl bg-white/10 hover:bg-pink-500/25 border border-white/15 hover:border-pink-400/50 flex items-center justify-center text-white transition relative"
              aria-label="Buka Menu Akun dan Layanan"
              title="Menu Akun, Membership, Keranjang, History & Reservasi"
            >
              <Menu className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Horizontal Tabs for the 4 Main Pages */}
        <div className="lg:hidden px-4 pb-3 flex items-center gap-2 overflow-x-auto">
          {mainNavTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activePage === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => switchPage(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition ${
                  active ? 'holo-gradient-bg text-white' : 'bg-white/5 text-slate-300'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* SLIDE-OVER DRAWER (GARIS STRIP 3) */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <aside className="relative w-full max-w-sm h-full holo-glass-strong border-l border-white/15 p-6 flex flex-col justify-between overflow-y-auto animate-slide-in-right">
            <div className="space-y-6">
              {/* Drawer Header */}
              <div className="flex items-center justify-between">
                <span className="font-display font-bold text-sm uppercase tracking-wider text-pink-300">
                  Menu Pelanggan
                </span>
                <button
                  onClick={() => setDrawerOpen(false)}
                  className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition"
                  aria-label="Tutup Menu"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Logged-in User Card */}
              <div className="rounded-3xl p-4 bg-gradient-to-br from-pink-500/15 via-purple-500/15 to-cyan-500/15 border border-white/15 space-y-2">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-2xl holo-gradient-bg flex items-center justify-center font-display font-extrabold text-lg text-white">
                    {(currentUser?.name || 'S')[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <div className="font-display font-bold text-white text-base truncate">
                      {currentUser?.name}
                    </div>
                    <div className="text-[11px] text-slate-300 truncate">{currentUser?.email}</div>
                    <div className="text-[11px] text-cyan-300">{currentUser?.phone}</div>
                  </div>
                </div>
                <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px]">
                  <span className="text-amber-300 font-bold flex items-center gap-1">
                    <Crown className="w-3.5 h-3.5" /> {tier.name}
                  </span>
                  <span className="text-white font-semibold">{currentUser?.points || 0} Poin</span>
                </div>
              </div>

              {/* 5 Requested Menu Items */}
              <div className="space-y-2">
                {drawerItems.map((item) => {
                  const Icon = item.icon;
                  const active = activePage === item.id;
                  return (
                    <button
                      key={item.id}
                      onClick={() => switchPage(item.id)}
                      className={`w-full p-3.5 rounded-2xl border text-left flex items-center justify-between gap-3 transition ${
                        active
                          ? 'holo-gradient-bg border-transparent text-white shadow-lg'
                          : 'bg-white/5 border-white/10 hover:bg-white/10 text-white'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${active ? 'bg-white/20' : 'bg-white/10 text-pink-300'}`}>
                          <Icon className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="text-xs font-bold">{item.label}</div>
                          <div className={`text-[10px] ${active ? 'text-white/80' : 'text-slate-400'}`}>
                            {item.desc}
                          </div>
                        </div>
                      </div>
                      {item.badge > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white">
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Logout */}
            <div className="pt-6 border-t border-white/10 space-y-2">
              <button
                onClick={() => {
                  setDrawerOpen(false);
                  onLogout();
                }}
                className="w-full py-3 rounded-2xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-rose-200 font-bold text-xs flex items-center justify-center gap-2 transition"
              >
                <LogOut className="w-4 h-4" />
                Keluar dari Akun
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* FULL-SCREEN PAGE BODY */}
      <main className="flex-1 w-full px-4 sm:px-8 lg:px-12 py-8">
        {/* ==================== 1. LAMAN WELCOME USER & BEST SELLER ==================== */}
        {activePage === 'welcome' && (
          <div className="space-y-12">
            {/* Full-Width Hero Welcome Section */}
            <section className="relative rounded-[2.5rem] holo-glass p-7 sm:p-12 lg:p-14 overflow-hidden border border-white/15">
              <div className="absolute -top-28 -left-24 w-96 h-96 rounded-full bg-fuchsia-500/25 blur-3xl pointer-events-none" />
              <div className="absolute -bottom-28 -right-24 w-96 h-96 rounded-full bg-cyan-500/25 blur-3xl pointer-events-none" />

              <div className="grid lg:grid-cols-12 gap-10 items-center relative z-10">
                <div className="lg:col-span-7 space-y-6">
                  <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-pink-400/30 text-xs font-semibold text-pink-200">
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                    Selamat Datang, <strong className="text-white">{currentUser?.name}</strong> • Member {tier.name}
                  </div>

                  <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-extrabold tracking-tight leading-tight">
                    <span className="holo-text">SENJA DISEDUH</span>
                    <span className="block text-2xl sm:text-3xl xl:text-4xl font-semibold text-white/95 mt-2">
                      “Sejenak nikmati senja sambil nyeduh kopi”
                    </span>
                  </h1>

                  <p className="text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
                    Jelajahi racikan kopi Nusantara & dunia, mocktail berkilau, serta sajian kuliner{' '}
                    <span className="text-pink-300 font-semibold">Indonesia, Asian, Europe & Francis</span>.
                    Setiap pesanan Anda otomatis terhubung ke dapur & kasir serta menambah poin membership.
                  </p>

                  {/* Category Shortcuts */}
                  <div className="flex flex-wrap gap-3 pt-2">
                    <button
                      onClick={() => switchPage('minuman')}
                      className="px-6 py-3.5 rounded-2xl holo-gradient-bg text-white font-bold text-sm shadow-[0_12px_30px_rgba(236,72,153,0.4)] hover:scale-[1.02] transition flex items-center gap-2"
                    >
                      <GlassWater className="w-4 h-4" /> Menu Minuman (48) <ArrowRight className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => switchPage('makanan')}
                      className="px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition flex items-center gap-2"
                    >
                      <Utensils className="w-4 h-4 text-amber-300" /> Menu Makanan (15)
                    </button>
                    <button
                      onClick={() => switchPage('snack')}
                      className="px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition flex items-center gap-2"
                    >
                      <Cookie className="w-4 h-4 text-cyan-300" /> Snack (10)
                    </button>
                    <button
                      onClick={() => switchPage('reservasi')}
                      className="px-5 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition flex items-center gap-2"
                    >
                      <CalendarClock className="w-4 h-4 text-pink-300" /> Reservasi Meja
                    </button>
                  </div>
                </div>

                {/* Floating Showcase Cards */}
                <div className="lg:col-span-5 relative h-[360px] flex items-center justify-center">
                  <div className="absolute top-2 left-2 sm:left-4 w-64 p-5 rounded-3xl holo-glass border border-pink-400/40 animate-float shadow-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-400/20 text-amber-300 border border-amber-400/30">
                        ★ #1 BEST SELLER
                      </span>
                      <span className="text-xs font-bold text-pink-300">4.9 ⭐</span>
                    </div>
                    <div className="text-3xl mb-2">☕✨</div>
                    <h3 className="font-display font-bold text-white text-sm">Senja Signature Aren Latte</h3>
                    <p className="text-[11px] text-slate-300 mt-1">Gayo Arabika + Gula Aren Organik</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-bold text-cyan-300 text-sm">Rp 28.000</span>
                      <button
                        onClick={() => addToCart(MENU_ITEMS[0])}
                        className="px-3 py-1 rounded-xl bg-pink-500/40 hover:bg-pink-500 text-white text-xs font-semibold transition"
                      >
                        + Pesan
                      </button>
                    </div>
                  </div>

                  <div className="absolute bottom-2 right-2 sm:right-4 w-64 p-5 rounded-3xl holo-glass border border-cyan-400/40 animate-float-delayed shadow-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-400/20 text-cyan-200 border border-cyan-400/30">
                        🇫🇷 FRANCIS SIGNATURE
                      </span>
                      <span className="text-xs font-bold text-amber-300">4.9 ⭐</span>
                    </div>
                    <div className="text-3xl mb-2">🥐🥩</div>
                    <h3 className="font-display font-bold text-white text-sm">Almond Croissant Feuilleté</h3>
                    <p className="text-[11px] text-slate-300 mt-1">Pastry mentega berlapis renyah ala Paris</p>
                    <div className="mt-3 flex items-center justify-between">
                      <span className="font-bold text-pink-300 text-sm">Rp 32.000</span>
                      <button
                        onClick={() => addToCart(MENU_ITEMS.find((m) => m.id === 'lm-01'))}
                        className="px-3 py-1 rounded-xl bg-cyan-500/40 hover:bg-cyan-500 text-white text-xs font-semibold transition"
                      >
                        + Pesan
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* Menu Best Seller Grid */}
            <section className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white flex items-center gap-2.5">
                    <Flame className="w-7 h-7 text-amber-400" />
                    Menu Best Seller Pilihan Pelanggan
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-400 mt-1">
                    Rekomendasi favorit kopi, mocktail, makanan berat, dan pastry yang paling sering dipesan hari ini.
                  </p>
                </div>
                <span className="px-4 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-xs font-bold text-amber-200">
                  {bestSellers.length} Menu Favorit
                </span>
              </div>

              <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                {bestSellers.map((item) => (
                  <MenuCard
                    key={item.id}
                    item={item}
                    cartItem={cart.find((c) => c.id === item.id)}
                    addToCart={addToCart}
                    updateQty={updateQty}
                  />
                ))}
              </div>
            </section>
          </div>
        )}

        {/* ==================== 2, 3, 4. LAMAN MENU MAKANAN / MINUMAN / SNACK ==================== */}
        {['makanan', 'minuman', 'snack'].includes(activePage) && (
          <div className="space-y-7">
            {/* Page Header Banner */}
            <div className="holo-glass rounded-[2rem] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold bg-pink-500/20 text-pink-200 border border-pink-400/30">
                  {activePage === 'makanan' && '🍽️ Kuliner 3 Benua'}
                  {activePage === 'minuman' && '☕ Barista & Mixology Bar'}
                  {activePage === 'snack' && '🥐 Artisan Bakery & Bites'}
                </span>
                <h1 className="font-display text-3xl sm:text-4xl font-extrabold text-white">
                  {activePage === 'makanan' && 'Menu Makanan Berat Senja Diseduh'}
                  {activePage === 'minuman' && 'Menu Minuman Coffee, Juice & Mocktail'}
                  {activePage === 'snack' && 'Menu Snack, Pastry & Camilan'}
                </h1>
                <p className="text-xs sm:text-sm text-slate-400">
                  {activePage === 'makanan' && '15 hidangan utama autentik Indonesia, Asian, Europe & Francis.'}
                  {activePage === 'minuman' && '28 varian Coffee, 10 Juice & Milk segar, dan 10 Mocktail hologram.'}
                  {activePage === 'snack' && '10 pilihan croissant Prancis, camilan Eropa & kudapan Nusantara.'}
                </p>
              </div>

              {/* Search Input */}
              <div className="relative w-full lg:w-96">
                <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  placeholder="Cari nama menu atau bahan..."
                  className="w-full bg-white/5 border border-white/15 rounded-2xl pl-11 pr-4 py-3 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-400"
                />
              </div>
            </div>

            {/* Filter Bar */}
            <div className="holo-glass rounded-3xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              {activePage === 'minuman' ? (
                <div className="flex flex-wrap gap-2">
                  {['All Drinks', 'Coffee', 'Juice & Milk', 'Mocktail'].map((sub) => (
                    <button
                      key={sub}
                      onClick={() => setDrinkSubCategory(sub)}
                      className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                        drinkSubCategory === sub
                          ? 'holo-gradient-bg text-white shadow'
                          : 'bg-white/5 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {sub === 'All Drinks' ? 'Semua Minuman (48)' : sub}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="text-xs font-semibold text-slate-300">
                  Menampilkan <strong className="text-pink-300">{filteredSectionItems.length}</strong> menu pilihan
                </div>
              )}

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs text-slate-400">Asal Cita Rasa:</span>
                {ORIGINS.map((orig) => (
                  <button
                    key={orig}
                    onClick={() => setSelectedOrigin(orig)}
                    className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition ${
                      selectedOrigin === orig
                        ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-400/50'
                        : 'bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {orig === 'All' ? 'Semua' : orig}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredSectionItems.map((item) => (
                <MenuCard
                  key={item.id}
                  item={item}
                  cartItem={cart.find((c) => c.id === item.id)}
                  addToCart={addToCart}
                  updateQty={updateQty}
                />
              ))}
            </div>
          </div>
        )}

        {/* ==================== 5. LAMAN AKUN (DARI GARIS STRIP 3) ==================== */}
        {activePage === 'akun' && (
          <div className="max-w-4xl mx-auto space-y-6">
            <div className="holo-glass rounded-[2rem] p-7 sm:p-10 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                <div className="flex items-center gap-4">
                  <div className="w-16 h-16 rounded-3xl holo-gradient-bg flex items-center justify-center font-display font-extrabold text-2xl text-white">
                    {(currentUser?.name || 'S')[0].toUpperCase()}
                  </div>
                  <div>
                    <h1 className="font-display text-2xl font-bold text-white">Pengaturan Akun Pelanggan</h1>
                    <p className="text-xs text-slate-400">
                      ID Member: {currentUser?.id} • Bergabung sejak {currentUser?.joinedAt}
                    </p>
                  </div>
                </div>
                <button
                  onClick={onLogout}
                  className="px-4 py-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-400/30 text-xs font-bold text-rose-200 flex items-center gap-2"
                >
                  <LogOut className="w-4 h-4" /> Keluar Akun
                </button>
              </div>

              {accountSavedMsg && (
                <div className="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-200 font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4" /> {accountSavedMsg}
                </div>
              )}

              <form onSubmit={handleSaveAccount} className="grid sm:grid-cols-2 gap-5 text-xs">
                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">Nama Lengkap</label>
                  <input
                    type="text"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-pink-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">Nomor Telepon / WhatsApp</label>
                  <input
                    type="tel"
                    required
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-pink-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">Email</label>
                  <input
                    type="email"
                    required
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-white focus:outline-none focus:border-pink-400"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-semibold mb-1.5">Password Baru (Opsional)</label>
                  <input
                    type="password"
                    value={editPassword}
                    onChange={(e) => setEditPassword(e.target.value)}
                    placeholder="Kosongkan jika tidak ingin ubah password"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl px-4 py-3 text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
                  />
                </div>
                <div className="sm:col-span-2 pt-2">
                  <button
                    type="submit"
                    className="px-6 py-3.5 rounded-2xl holo-gradient-bg text-white font-bold text-xs flex items-center gap-2 hover:opacity-95 transition"
                  >
                    <Edit3 className="w-4 h-4" /> Simpan Perubahan Profil
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ==================== 6. LAMAN MEMBERSHIP (DARI GARIS STRIP 3) ==================== */}
        {activePage === 'membership' && (
          <div className="max-w-5xl mx-auto space-y-8">
            <div className="grid lg:grid-cols-12 gap-6 items-stretch">
              {/* Digital Holographic Loyalty Card */}
              <div className={`lg:col-span-6 rounded-[2rem] p-8 bg-gradient-to-br ${tier.color} text-white shadow-2xl flex flex-col justify-between min-h-[260px] relative overflow-hidden`}>
                <div className="absolute -right-10 -top-10 w-44 h-44 rounded-full bg-white/15 blur-2xl" />
                <div className="flex items-center justify-between relative z-10">
                  <div>
                    <div className="text-[11px] uppercase tracking-widest opacity-80 font-bold">
                      SENJA DISEDUH LOYALTY
                    </div>
                    <h2 className="font-display text-2xl font-extrabold mt-0.5">{tier.name}</h2>
                  </div>
                  <Crown className="w-9 h-9 text-white/90" />
                </div>

                <div className="relative z-10 space-y-1 my-4">
                  <div className="text-xs opacity-80">Total Poin Senja Anda</div>
                  <div className="font-display text-4xl font-extrabold">
                    {currentUser?.points || 0} <span className="text-lg font-semibold">PTS</span>
                  </div>
                </div>

                <div className="relative z-10 flex items-center justify-between text-xs border-t border-white/25 pt-4">
                  <div>
                    <div className="font-bold">{currentUser?.name}</div>
                    <div className="opacity-80">{currentUser?.phone}</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold">Diskon Member</div>
                    <div className="text-sm font-extrabold">{tier.discountPercent}% OFF</div>
                  </div>
                </div>
              </div>

              {/* Tier Progress & Benefits */}
              <div className="lg:col-span-6 holo-glass rounded-[2rem] p-7 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <h3 className="font-display text-xl font-bold text-white">Keuntungan Member {tier.name}</h3>
                  {tier.nextTier ? (
                    <div className="space-y-2">
                      <div className="flex justify-between text-xs text-slate-300">
                        <span>Menuju tier <strong className="text-amber-300">{tier.nextTier}</strong></span>
                        <span>{currentUser?.points || 0} / {tier.nextTarget} pts</span>
                      </div>
                      <div className="w-full h-2.5 rounded-full bg-white/10 overflow-hidden">
                        <div
                          className="h-full holo-gradient-bg rounded-full transition-all"
                          style={{ width: `${Math.min(100, Math.round(((currentUser?.points || 0) / tier.nextTarget) * 100))}%` }}
                        />
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-amber-300 font-semibold">
                      Selamat! Anda sudah mencapai tier tertinggi Twilight VIP.
                    </p>
                  )}

                  <ul className="space-y-2.5 pt-2">
                    {tier.perks.map((perk) => (
                      <li key={perk} className="flex items-center gap-2.5 text-xs text-slate-200">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        {perk}
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="p-4 rounded-2xl bg-white/5 border border-white/10 text-xs text-slate-300">
                  Diskon member <strong className="text-pink-300">{tier.discountPercent}%</strong> otomatis diterapkan saat Anda checkout di Keranjang Pemesanan.
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ==================== 7. LAMAN KERANJANG PEMESANAN & CHECKOUT ==================== */}
        {activePage === 'keranjang' && (
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Cart Items List */}
            <div className="lg:col-span-7 space-y-5">
              <div className="holo-glass rounded-[2rem] p-6 sm:p-8">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h1 className="font-display text-2xl font-bold text-white">Keranjang Pemesanan</h1>
                    <p className="text-xs text-slate-400">
                      Pesanan langsung diteruskan ke Kasir Admin, Finance & Logistik secara real-time.
                    </p>
                  </div>
                  {cart.length > 0 && (
                    <button
                      onClick={clearCart}
                      className="text-xs text-rose-300 hover:underline font-semibold"
                    >
                      Kosongkan
                    </button>
                  )}
                </div>

                {cart.length === 0 ? (
                  <div className="text-center py-14 space-y-4">
                    <div className="text-5xl">☕</div>
                    <p className="text-sm text-slate-300">Keranjang Anda masih kosong.</p>
                    <div className="flex flex-wrap justify-center gap-3">
                      <button
                        onClick={() => switchPage('minuman')}
                        className="px-5 py-2.5 rounded-xl holo-gradient-bg text-white text-xs font-bold"
                      >
                        Pilih Minuman
                      </button>
                      <button
                        onClick={() => switchPage('makanan')}
                        className="px-5 py-2.5 rounded-xl bg-white/10 text-white text-xs font-semibold"
                      >
                        Pilih Makanan
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {cart.map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-2xl bg-white/5 border border-white/10"
                      >
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-sm text-white">{item.name}</h4>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-pink-200">
                              {item.origin}
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            Rp {item.price.toLocaleString('id-ID')} x {item.qty}
                          </p>
                        </div>

                        <div className="flex items-center gap-4">
                          <span className="font-bold text-sm text-cyan-300">
                            Rp {(item.price * item.qty).toLocaleString('id-ID')}
                          </span>
                          <div className="flex items-center gap-1.5 bg-white/10 rounded-xl p-1">
                            <button
                              onClick={() => updateQty(item.id, -1)}
                              className="p-1.5 hover:bg-white/10 rounded-lg"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="text-xs font-bold px-2">{item.qty}</span>
                            <button
                              onClick={() => updateQty(item.id, 1)}
                              className="p-1.5 hover:bg-white/10 rounded-lg"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {orderSuccess && (
                <div className="holo-glass border border-emerald-400/50 rounded-3xl p-6 space-y-3 bg-emerald-950/20">
                  <div className="flex items-center gap-2 text-emerald-300 font-bold text-base">
                    <CheckCircle2 className="w-5 h-5" />
                    Pesanan #{orderSuccess.id} Terkirim ke Admin & Dapur!
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Metode Pembayaran: <strong className="text-white">{orderSuccess.paymentMethod}</strong> ({orderSuccess.paymentDetail}).
                    Total: <strong className="text-emerald-300">Rp {orderSuccess.total.toLocaleString('id-ID')}</strong>.
                    Status terbaru dapat dipantau di halaman <strong>History Pemesanan</strong>.
                  </p>
                  <div className="flex flex-wrap gap-3 pt-1">
                    <button
                      onClick={() => switchPage('history')}
                      className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/20 text-white font-bold text-xs transition"
                    >
                      Lihat History Pemesanan
                    </button>
                    <a
                      href={`https://wa.me/6281234567890?text=${encodeURIComponent(
                        `Halo SENJA DISEDUH! Order #${orderSuccess.id} a.n ${orderSuccess.customerName} (${orderSuccess.paymentDetail}) Total: Rp ${orderSuccess.total.toLocaleString('id-ID')}`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition"
                    >
                      <Send className="w-3.5 h-3.5" /> Konfirmasi via WhatsApp
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Checkout & Payment Form */}
            <div className="lg:col-span-5">
              <form onSubmit={handleCheckout} className="holo-glass rounded-[2rem] p-6 sm:p-8 space-y-5">
                <h2 className="font-display text-xl font-bold text-white">Checkout & Pembayaran</h2>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-300 mb-1">Nama Pemesan</label>
                    <input
                      type="text"
                      required
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-pink-400"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1">No. HP / WhatsApp</label>
                    <input
                      type="text"
                      required
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-white focus:outline-none focus:border-pink-400"
                    />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-slate-300 mb-1">Tipe Layanan</label>
                    <select
                      value={orderType}
                      onChange={(e) => setOrderType(e.target.value)}
                      className="w-full bg-[#141026] border border-white/15 rounded-xl px-3 py-2.5 text-white"
                    >
                      <option>Dine-In (Meja Senja)</option>
                      <option>Takeaway / Pickup</option>
                      <option>Delivery Kurir Senja</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1">Meja / Alamat</label>
                    <input
                      type="text"
                      value={tableOrAddress}
                      onChange={(e) => setTableOrAddress(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                </div>

                <div className="text-xs">
                  <label className="block text-slate-300 mb-1">Catatan Barista / Dapur</label>
                  <input
                    type="text"
                    value={orderNote}
                    onChange={(e) => setOrderNote(e.target.value)}
                    placeholder="Contoh: Less sugar, extra ice..."
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
                  />
                </div>

                {/* Payment Methods: QRIS, Cash ke Kasir, Bank VA */}
                <PaymentPreviewBox
                  paymentMethod={paymentMethod}
                  setPaymentMethod={setPaymentMethod}
                  selectedBank={selectedBank}
                  setSelectedBank={setSelectedBank}
                  grandTotal={grandTotal}
                  userPhone={customerPhone || currentUser?.phone}
                />

                {/* Price Breakdown */}
                <div className="pt-4 border-t border-white/10 space-y-1.5 text-xs">
                  <div className="flex justify-between text-slate-400">
                    <span>Subtotal ({totalItems} item)</span>
                    <span>Rp {subtotal.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-emerald-300">
                    <span>Diskon Member {tier.name} ({tier.discountPercent}%)</span>
                    <span>- Rp {memberDiscount.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-slate-400">
                    <span>PB1 / Pajak Resto (10%)</span>
                    <span>Rp {tax.toLocaleString('id-ID')}</span>
                  </div>
                  <div className="flex justify-between text-lg font-display font-bold text-white pt-2">
                    <span>Total Bayar</span>
                    <span className="holo-text">Rp {grandTotal.toLocaleString('id-ID')}</span>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={cart.length === 0}
                  className="w-full py-3.5 rounded-2xl holo-gradient-bg text-white font-bold text-sm shadow-lg disabled:opacity-40 hover:opacity-95 transition"
                >
                  Proses Pesanan Sekarang
                </button>
              </form>
            </div>
          </div>
        )}

        {/* ==================== 8. LAMAN HISTORY PEMESANAN ==================== */}
        {activePage === 'history' && (
          <div className="max-w-5xl mx-auto space-y-6">
            <div className="holo-glass rounded-[2rem] p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl sm:text-3xl font-bold text-white">History Pemesanan</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Status pesanan tersinkronisasi langsung dengan Barista & Kasir Admin.
                </p>
              </div>
              <button
                onClick={() => switchPage('minuman')}
                className="px-4 py-2.5 rounded-xl holo-gradient-bg text-white text-xs font-bold"
              >
                + Buat Pesanan Baru
              </button>
            </div>

            {userOrders.length === 0 ? (
              <div className="holo-glass rounded-3xl p-12 text-center space-y-3">
                <History className="w-10 h-10 text-slate-400 mx-auto" />
                <p className="text-sm text-slate-300">Belum ada riwayat pemesanan atas akun ini.</p>
                <button
                  onClick={() => switchPage('welcome')}
                  className="px-5 py-2.5 rounded-xl holo-gradient-bg text-white text-xs font-bold"
                >
                  Lihat Menu Best Seller
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {userOrders.map((ord) => (
                  <div key={ord.id} className="holo-glass rounded-3xl p-6 space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-3">
                      <div>
                        <div className="flex items-center gap-2.5">
                          <span className="font-display font-bold text-base text-pink-300">#{ord.id}</span>
                          <span className="text-xs text-slate-400">
                            {ord.createdDate || 'Hari ini'} • {ord.createdAt}
                          </span>
                        </div>
                        <div className="text-xs text-slate-300 mt-0.5">
                          {ord.orderType} ({ord.tableOrAddress}) • {ord.paymentMethod}
                          {ord.paymentDetail ? ` — ${ord.paymentDetail}` : ''}
                        </div>
                      </div>

                      <div className="text-right">
                        <span
                          className={`inline-block px-3 py-1 rounded-full text-[11px] font-bold ${
                            ord.status === 'Selesai Disajikan'
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                              : 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                          }`}
                        >
                          {ord.status}
                        </span>
                        <div className="font-display font-bold text-lg text-white mt-1">
                          Rp {ord.total.toLocaleString('id-ID')}
                        </div>
                      </div>
                    </div>

                    {ord.items && ord.items.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {ord.items.map((it, idx) => (
                          <span
                            key={idx}
                            className="px-3 py-1.5 rounded-xl bg-white/5 border border-white/10 text-xs text-slate-200"
                          >
                            {it.name} <strong className="text-pink-300">x{it.qty}</strong>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ==================== 9. LAMAN RESERVASI MEJA ==================== */}
        {activePage === 'reservasi' && (
          <div className="max-w-6xl mx-auto grid lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-5 holo-glass rounded-[2rem] p-6 sm:p-8 space-y-5">
              <div>
                <h1 className="font-display text-2xl font-bold text-white">Reservasi Meja Senja</h1>
                <p className="text-xs text-slate-400 mt-1">
                  Booking meja Rooftop atau Lounge langsung masuk ke jadwal Admin.
                </p>
              </div>

              {rsvSuccess && (
                <div className="p-4 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-200 space-y-1">
                  <div className="font-bold flex items-center gap-1.5">
                    <CheckCircle2 className="w-4 h-4" /> Reservasi #{rsvSuccess.id} Terkirim!
                  </div>
                  <p>
                    {rsvSuccess.date} pukul {rsvSuccess.time} untuk {rsvSuccess.guests} orang di {rsvSuccess.area}.
                  </p>
                </div>
              )}

              <form onSubmit={handleCreateReservation} className="space-y-4 text-xs">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 mb-1">Tanggal</label>
                    <input
                      type="date"
                      required
                      value={rsvDate}
                      onChange={(e) => setRsvDate(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1">Jam Kedatangan</label>
                    <input
                      type="time"
                      required
                      value={rsvTime}
                      onChange={(e) => setRsvTime(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-slate-300 mb-1">Jumlah Tamu (Pax)</label>
                    <input
                      type="number"
                      min="1"
                      max="30"
                      required
                      value={rsvGuests}
                      onChange={(e) => setRsvGuests(e.target.value)}
                      className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-300 mb-1">Area Tempat Duduk</label>
                    <select
                      value={rsvArea}
                      onChange={(e) => setRsvArea(e.target.value)}
                      className="w-full bg-[#141026] border border-white/15 rounded-xl px-3 py-2.5 text-white"
                    >
                      <option>Rooftop Senja (Sunset View)</option>
                      <option>Indoor Hologram Lounge</option>
                      <option>Outdoor Garden</option>
                      <option>VIP Meeting Pod</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-slate-300 mb-1">Permintaan Khusus</label>
                  <textarea
                    rows="3"
                    value={rsvNote}
                    onChange={(e) => setRsvNote(e.target.value)}
                    placeholder="Contoh: Meja dekat colokan, acara ulang tahun kecil..."
                    className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-white"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-3.5 rounded-2xl holo-gradient-bg text-white font-bold text-sm shadow-lg hover:opacity-95 transition"
                >
                  Konfirmasi Booking Meja
                </button>
              </form>
            </div>

            <div className="lg:col-span-7 holo-glass rounded-[2rem] p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-xl font-bold text-white">Daftar Reservasi Anda</h2>

              {userReservations.length === 0 ? (
                <div className="text-center py-12 text-xs text-slate-400">
                  Belum ada reservasi meja terjadwal.
                </div>
              ) : (
                <div className="space-y-3">
                  {userReservations.map((rsv) => (
                    <div
                      key={rsv.id}
                      className="p-4 rounded-2xl bg-white/5 border border-white/10 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-pink-300">#{rsv.id}</span>
                          <span className="text-xs font-semibold text-white">{rsv.area}</span>
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300">
                          <span className="flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-cyan-300" /> {rsv.date} • {rsv.time}</span>
                          <span className="flex items-center gap-1"><Users className="w-3.5 h-3.5 text-amber-300" /> {rsv.guests} Orang</span>
                        </div>
                        {rsv.note && <p className="text-[11px] text-slate-400 italic">“{rsv.note}”</p>}
                      </div>

                      <span
                        className={`px-3 py-1 rounded-full text-[11px] font-bold ${
                          rsv.status === 'Terkonfirmasi'
                            ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                            : 'bg-amber-500/20 text-amber-200 border border-amber-400/40'
                        }`}
                      >
                        {rsv.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </main>

      {/* FULL-WIDTH FOOTER */}
      <footer className="w-full border-t border-white/10 bg-black/40 py-6 px-4 sm:px-8 lg:px-12 mt-auto">
        <div className="w-full flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-pink-400" />
            <span>
              <strong className="text-white">SENJA DISEDUH</strong> — Coffee, Culinary 3 Benua & AI Concierge
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span>© 2026 Senja Diseduh Roastery</span>
            <button
              onClick={onNavigateAdmin}
              className="text-slate-400 hover:text-cyan-300 transition flex items-center gap-1"
            >
              <ShieldCheck className="w-3.5 h-3.5" /> Portal Admin
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
