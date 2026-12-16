import React, { useState, useMemo } from 'react';
import {
  Sparkles, Coffee, Flame, Star, ShoppingBag, Plus, Minus,
  Search, CheckCircle2, ArrowRight, Utensils, GlassWater, Wine, Send
} from 'lucide-react';
import { MENU_ITEMS } from '../data/mockData';

export default function CustomerPortal({ cart, addToCart, updateQty, clearCart, onSubmitOrder }) {
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedOrigin, setSelectedOrigin] = useState('All');
  const [onlyBestSeller, setOnlyBestSeller] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [activeSubTab, setActiveSubTab] = useState('beranda'); // 'beranda' | 'pemesanan'

  // Order checkout state
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderType, setOrderType] = useState('Dine-In (Meja Senja)');
  const [tableOrAddress, setTableOrAddress] = useState('Meja 07 - Rooftop Senja');
  const [paymentMethod, setPaymentMethod] = useState('QRIS Instant');
  const [orderNote, setOrderNote] = useState('');
  const [orderSuccess, setOrderSuccess] = useState(null);

  const categories = [
    { name: 'All', label: 'Semua Menu (73)', count: MENU_ITEMS.length },
    { name: 'Coffee', label: 'Coffee (28)', count: MENU_ITEMS.filter(m => m.category === 'Coffee').length },
    { name: 'Juice & Milk', label: 'Juice & Milk (10)', count: MENU_ITEMS.filter(m => m.category === 'Juice & Milk').length },
    { name: 'Mocktail', label: 'Mocktail (10)', count: MENU_ITEMS.filter(m => m.category === 'Mocktail').length },
    { name: 'Makanan Berat', label: 'Makanan Berat (15)', count: MENU_ITEMS.filter(m => m.category === 'Makanan Berat').length },
    { name: 'Makanan Ringan', label: 'Makanan Ringan (10)', count: MENU_ITEMS.filter(m => m.category === 'Makanan Ringan').length },
  ];

  const origins = ['All', 'Indonesia', 'Asian', 'Europe', 'Francis', 'Fusion'];

  const filteredMenu = useMemo(() => {
    return MENU_ITEMS.filter((item) => {
      const matchCat = selectedCategory === 'All' || item.category === selectedCategory;
      const matchOrigin = selectedOrigin === 'All' || item.origin === selectedOrigin;
      const matchBest = !onlyBestSeller || item.bestSeller;
      const matchSearch =
        item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.desc.toLowerCase().includes(searchTerm.toLowerCase());
      return matchCat && matchOrigin && matchBest && matchSearch;
    });
  }, [selectedCategory, selectedOrigin, onlyBestSeller, searchTerm]);

  const bestSellers = useMemo(() => MENU_ITEMS.filter(m => m.bestSeller), []);

  const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
  const subtotal = cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  const tax = Math.round(subtotal * 0.1);
  const grandTotal = subtotal + tax;

  const handleCheckout = (e) => {
    e.preventDefault();
    if (cart.length === 0) return;

    const newOrder = {
      id: `SD-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: customerName || 'Tamu Senja',
      customerPhone: customerPhone || '0812-XXXX-XXXX',
      orderType,
      tableOrAddress,
      paymentMethod,
      note: orderNote,
      items: [...cart],
      subtotal,
      tax,
      total: grandTotal,
      status: 'Menunggu Konfirmasi Barista',
      createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      source: 'Website Customer Portal'
    };

    onSubmitOrder(newOrder);
    setOrderSuccess(newOrder);
    clearCart();
  };

  return (
    <div className="space-y-12 pb-16">
      {/* Sub-navigation Pill */}
      <div className="flex flex-wrap items-center justify-between gap-4 holo-glass rounded-2xl p-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setActiveSubTab('beranda')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold transition ${
              activeSubTab === 'beranda'
                ? 'holo-gradient-bg text-white shadow-lg'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            🌅 Beranda & Katalog Menu
          </button>
          <button
            onClick={() => setActiveSubTab('pemesanan')}
            className={`px-4 py-2 rounded-xl text-sm font-semibold flex items-center gap-2 transition ${
              activeSubTab === 'pemesanan'
                ? 'holo-gradient-bg text-white shadow-lg'
                : 'text-slate-300 hover:bg-white/10'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            Laman Pemesanan
            {totalItems > 0 && (
              <span className="px-2 py-0.5 text-xs rounded-full bg-white text-fuchsia-900 font-bold">
                {totalItems}
              </span>
            )}
          </button>
        </div>
        <div className="text-xs text-pink-200/80 hidden md:flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>Terhubung Real-Time ke Kasir, Logistik & Chatbot WhatsApp AI</span>
        </div>
      </div>

      {activeSubTab === 'beranda' ? (
        <>
          {/* HERO SECTION WITH ANTI-GRAVITY FLOATING HOLOGRAPHIC CARDS */}
          <section className="relative rounded-[2.25rem] holo-glass p-8 md:p-12 overflow-hidden border border-white/15">
            {/* Ambient Hologram Orbs */}
            <div className="absolute -top-24 -left-24 w-80 h-80 rounded-full bg-fuchsia-500/25 blur-3xl pointer-events-none" />
            <div className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full bg-cyan-500/25 blur-3xl pointer-events-none" />

            <div className="grid lg:grid-cols-12 gap-8 items-center relative z-10">
              <div className="lg:col-span-7 space-y-6">
                <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-pink-400/30 text-xs font-semibold text-pink-200">
                  <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  <span>AI-Powered Holographic Coffee Experience</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight">
                  <span className="holo-text">SENJA DISEDUH</span>
                  <span className="block text-2xl sm:text-3xl lg:text-4xl font-semibold text-white/95 mt-2">
                    “Sejenak nikmati senja sambil nyeduh kopi”
                  </span>
                </h1>

                <p className="text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
                  Perpaduan seduhan kopi Nusantara & artisan dunia dengan sajian kuliner pilihan dari{' '}
                  <span className="text-pink-300 font-semibold">Asian/Indonesia, Europe, hingga Francis</span>.
                  Pesan langsung dari meja atau ngobrol dengan Barista AI kami di WhatsApp yang siap merekomendasikan racikan terbaik untukmu.
                </p>

                <div className="flex flex-wrap items-center gap-4 pt-2">
                  <a
                    href="#katalog-menu"
                    className="px-6 py-3.5 rounded-2xl holo-gradient-bg text-white font-bold text-sm shadow-[0_12px_30px_rgba(236,72,153,0.4)] hover:scale-105 transition flex items-center gap-2"
                  >
                    Jelajahi 73 Varian Menu <ArrowRight className="w-4 h-4" />
                  </a>
                  <button
                    onClick={() => setActiveSubTab('pemesanan')}
                    className="px-6 py-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-semibold text-sm transition flex items-center gap-2"
                  >
                    <ShoppingBag className="w-4 h-4 text-cyan-300" />
                    Keranjang ({totalItems}) • Rp {subtotal.toLocaleString('id-ID')}
                  </button>
                </div>

                {/* Quick Metrics */}
                <div className="grid grid-cols-3 gap-4 pt-4 max-w-lg">
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="text-xl font-display font-bold text-pink-300">28</div>
                    <div className="text-[11px] text-slate-400">Varian Coffee</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="text-xl font-display font-bold text-cyan-300">20</div>
                    <div className="text-[11px] text-slate-400">Juice, Milk & Mocktail</div>
                  </div>
                  <div className="p-3 rounded-2xl bg-white/5 border border-white/10">
                    <div className="text-xl font-display font-bold text-amber-300">25</div>
                    <div className="text-[11px] text-slate-400">Makanan 3 Benua</div>
                  </div>
                </div>
              </div>

              {/* Floating Anti-Gravity Showcase Cards */}
              <div className="lg:col-span-5 relative h-[360px] flex items-center justify-center">
                {/* Card 1 */}
                <div className="absolute top-2 left-2 sm:left-6 w-60 p-4 rounded-3xl holo-glass border border-pink-400/40 animate-float shadow-2xl">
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
                      className="px-3 py-1 rounded-xl bg-pink-500/30 hover:bg-pink-500 text-white text-xs font-semibold transition"
                    >
                      + Pesan
                    </button>
                  </div>
                </div>

                {/* Card 2 */}
                <div className="absolute bottom-2 right-2 sm:right-4 w-64 p-4 rounded-3xl holo-glass border border-cyan-400/40 animate-float-delayed shadow-2xl">
                  <div className="flex items-center justify-between mb-2">
                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-cyan-400/20 text-cyan-200 border border-cyan-400/30">
                      🇫🇷 FRANCIS SIGNATURE
                    </span>
                    <span className="text-xs font-bold text-amber-300">4.9 ⭐</span>
                  </div>
                  <div className="text-3xl mb-2">🥐🥩</div>
                  <h3 className="font-display font-bold text-white text-sm">Beef Bourguignon & Almond Croissant</h3>
                  <p className="text-[11px] text-slate-300 mt-1">Autentik Prancis untuk teman senja</p>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="font-bold text-pink-300 text-sm">Mulai Rp 32.000</span>
                    <button
                      onClick={() => addToCart(MENU_ITEMS.find(m => m.id === 'lm-01'))}
                      className="px-3 py-1 rounded-xl bg-cyan-500/30 hover:bg-cyan-500 text-white text-xs font-semibold transition"
                    >
                      + Pesan
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* BEST SELLER HIGHLIGHTS */}
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                  <Flame className="w-6 h-6 text-amber-400" />
                  Menu Paling Best Seller di Senja Diseduh
                </h2>
                <p className="text-xs text-slate-400">Pilihan terfavorit pelanggan yang paling sering dipesan lewat Kasir & WhatsApp AI</p>
              </div>
              <button
                onClick={() => setOnlyBestSeller(!onlyBestSeller)}
                className={`px-4 py-2 rounded-xl text-xs font-semibold border transition ${
                  onlyBestSeller
                    ? 'bg-amber-400/20 border-amber-400 text-amber-200'
                    : 'bg-white/5 border-white/15 text-slate-300 hover:bg-white/10'
                }`}
              >
                {onlyBestSeller ? '✓ Menampilkan Best Seller' : 'Filter Best Seller Saja'}
              </button>
            </div>

            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {bestSellers.slice(0, 8).map((item, idx) => (
                <div
                  key={item.id}
                  style={{ animationDelay: `${idx * 0.25}s` }}
                  className="holo-glass holo-card-hover rounded-3xl p-5 flex flex-col justify-between relative overflow-hidden"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold holo-gradient-bg text-white">
                        ★ BEST SELLER
                      </span>
                      <span className="text-[11px] px-2 py-0.5 rounded-lg bg-white/10 text-cyan-200">
                        {item.origin}
                      </span>
                    </div>
                    <h3 className="font-display font-bold text-white text-base leading-snug">{item.name}</h3>
                    <p className="text-[11px] text-pink-300 font-medium mt-0.5">{item.category}</p>
                    <p className="text-xs text-slate-300/90 mt-2 line-clamp-2">{item.desc}</p>
                  </div>
                  <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                    <span className="font-display font-bold text-base text-white">
                      Rp {item.price.toLocaleString('id-ID')}
                    </span>
                    <button
                      onClick={() => addToCart(item)}
                      className="px-3.5 py-2 rounded-xl bg-white/10 hover:bg-pink-500 text-white text-xs font-semibold transition flex items-center gap-1"
                    >
                      <Plus className="w-3.5 h-3.5" /> Keranjang
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* FULL INTERACTIVE CATALOG (73 ITEMS) */}
          <section id="katalog-menu" className="space-y-6">
            <div className="holo-glass rounded-3xl p-6 space-y-5">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                  <h2 className="font-display text-2xl font-bold text-white">Katalog Lengkap Senja Diseduh</h2>
                  <p className="text-xs text-slate-400">
                    28 Coffee • 10 Juice & Milk • 10 Mocktail • 15 Makanan Berat • 10 Makanan Ringan
                  </p>
                </div>

                {/* Search Box */}
                <div className="relative w-full md:w-80">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Cari kopi, croissant, wagyu, mocktail..."
                    className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-400 focus:outline-none focus:border-pink-400"
                  />
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.name}
                    onClick={() => setSelectedCategory(cat.name)}
                    className={`px-4 py-2 rounded-2xl text-xs font-semibold transition ${
                      selectedCategory === cat.name
                        ? 'holo-gradient-bg text-white shadow-md'
                        : 'bg-white/5 text-slate-300 hover:bg-white/10 border border-white/10'
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>

              {/* Origin / Region Pills (Asian/Indonesia, Europe, Francis) */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="text-xs text-slate-400 mr-1">Cita Rasa Negara:</span>
                {origins.map((orig) => (
                  <button
                    key={orig}
                    onClick={() => setSelectedOrigin(orig)}
                    className={`px-3 py-1 rounded-xl text-[11px] font-medium transition ${
                      selectedOrigin === orig
                        ? 'bg-cyan-500/30 text-cyan-200 border border-cyan-400/50'
                        : 'bg-white/5 text-slate-400 hover:text-white'
                    }`}
                  >
                    {orig === 'All' ? 'Semua Negara' : orig}
                  </button>
                ))}
              </div>
            </div>

            {/* Menu Grid */}
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredMenu.map((item) => {
                const inCart = cart.find(c => c.id === item.id);
                return (
                  <div
                    key={item.id}
                    className="holo-glass holo-card-hover rounded-3xl p-5 flex flex-col justify-between"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-2.5">
                        <span className="text-[10px] font-semibold px-2.5 py-0.5 rounded-full bg-white/10 text-pink-200">
                          {item.category}
                        </span>
                        <div className="flex items-center gap-1.5">
                          {item.bestSeller && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-400/20 text-amber-300 border border-amber-400/30">
                              ★ Best Seller
                            </span>
                          )}
                          <span className="text-[10px] px-2 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300">
                            {item.origin}
                          </span>
                        </div>
                      </div>

                      <h3 className="font-display font-bold text-white text-sm">{item.name}</h3>
                      <p className="text-xs text-slate-400 mt-1.5 leading-relaxed">{item.desc}</p>
                    </div>

                    <div className="mt-4 pt-3 border-t border-white/10 flex items-center justify-between">
                      <div>
                        <div className="font-display font-bold text-sm text-white">
                          Rp {item.price.toLocaleString('id-ID')}
                        </div>
                        <div className="text-[10px] text-amber-300 flex items-center gap-0.5">
                          <Star className="w-3 h-3 fill-amber-300" /> {item.rating}
                        </div>
                      </div>

                      {inCart ? (
                        <div className="flex items-center gap-2 bg-pink-500/20 border border-pink-400/40 rounded-xl px-2 py-1">
                          <button
                            onClick={() => updateQty(item.id, -1)}
                            className="p-1 rounded-lg hover:bg-white/10 text-white"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="text-xs font-bold text-white min-w-[16px] text-center">{inCart.qty}</span>
                          <button
                            onClick={() => updateQty(item.id, 1)}
                            className="p-1 rounded-lg hover:bg-white/10 text-white"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToCart(item)}
                          className="px-3.5 py-2 rounded-xl holo-gradient-bg text-white text-xs font-semibold shadow hover:opacity-90 transition flex items-center gap-1"
                        >
                          <Plus className="w-3.5 h-3.5" /> Tambah
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        </>
      ) : (
        /* LAMAN PEMESANAN PEMBELI */
        <section className="grid lg:grid-cols-12 gap-8">
          <div className="lg:col-span-7 space-y-4">
            <div className="holo-glass rounded-3xl p-6">
              <h2 className="font-display text-xl font-bold text-white mb-1">Keranjang Pesanan Anda</h2>
              <p className="text-xs text-slate-400 mb-5">
                Setiap pesanan otomatis mengurangi stok logistik & tercatat di laporan keuangan.
              </p>

              {cart.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="text-4xl">☕</div>
                  <p className="text-sm text-slate-300">Keranjang kamu masih kosong nih.</p>
                  <button
                    onClick={() => setActiveSubTab('beranda')}
                    className="px-5 py-2.5 rounded-xl holo-gradient-bg text-white text-xs font-semibold"
                  >
                    Pilih Menu Sekarang
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between gap-4 p-4 rounded-2xl bg-white/5 border border-white/10"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-sm text-white">{item.name}</h4>
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-pink-200">
                            {item.origin}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-0.5">
                          Rp {item.price.toLocaleString('id-ID')} x {item.qty}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-sm text-cyan-300">
                          Rp {(item.price * item.qty).toLocaleString('id-ID')}
                        </span>
                        <div className="flex items-center gap-1.5 bg-white/10 rounded-xl p-1">
                          <button onClick={() => updateQty(item.id, -1)} className="p-1 hover:bg-white/10 rounded-lg">
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="text-xs font-bold px-1.5">{item.qty}</span>
                          <button onClick={() => updateQty(item.id, 1)} className="p-1 hover:bg-white/10 rounded-lg">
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
                  Pesanan #{orderSuccess.id} Berhasil Terkirim ke Kasir & Dapur!
                </div>
                <p className="text-xs text-slate-300">
                  Atas nama <span className="font-bold text-white">{orderSuccess.customerName}</span> ({orderSuccess.orderType} — {orderSuccess.tableOrAddress}).
                  Total pembayaran <span className="font-bold text-emerald-300">Rp {orderSuccess.total.toLocaleString('id-ID')}</span> via {orderSuccess.paymentMethod}.
                </p>
                <a
                  href={`https://wa.me/6281234567890?text=${encodeURIComponent(
                    `Halo SENJA DISEDUH! Konfirmasi Order #${orderSuccess.id} a.n ${orderSuccess.customerName} (${orderSuccess.orderType}) Total: Rp ${orderSuccess.total.toLocaleString('id-ID')}`
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs hover:bg-emerald-400 transition"
                >
                  <Send className="w-3.5 h-3.5" /> Kirim Bukti Order ke WhatsApp Bot
                </a>
              </div>
            )}
          </div>

          {/* Checkout Form */}
          <div className="lg:col-span-5">
            <form onSubmit={handleCheckout} className="holo-glass rounded-3xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-white">Detail Pemesanan & Pembayaran</h3>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Nama Pemesan</label>
                <input
                  type="text"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="Contoh: Kak Desyka"
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-pink-400"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Nomor WhatsApp (Untuk Notifikasi AI Bot)</label>
                <input
                  type="text"
                  required
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="Contoh: 08123456789"
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-pink-400"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Tipe Layanan</label>
                  <select
                    value={orderType}
                    onChange={(e) => setOrderType(e.target.value)}
                    className="w-full bg-[#161229] border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white"
                  >
                    <option>Dine-In (Meja Senja)</option>
                    <option>Takeaway / Pickup</option>
                    <option>Delivery Kurir Senja</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-300 mb-1">Metode Pembayaran</label>
                  <select
                    value={paymentMethod}
                    onChange={(e) => setPaymentMethod(e.target.value)}
                    className="w-full bg-[#161229] border border-white/15 rounded-xl px-3 py-2.5 text-xs text-white"
                  >
                    <option>QRIS Instant</option>
                    <option>Transfer Bank (BCA/Mandiri)</option>
                    <option>Bayar di Kasir</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Nomor Meja / Alamat Pengiriman</label>
                <input
                  type="text"
                  value={tableOrAddress}
                  onChange={(e) => setTableOrAddress(e.target.value)}
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-300 mb-1">Catatan Barista / Dapur</label>
                <input
                  type="text"
                  value={orderNote}
                  onChange={(e) => setOrderNote(e.target.value)}
                  placeholder="Contoh: Less sugar, es terpisah..."
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white"
                />
              </div>

              <div className="pt-3 border-t border-white/10 space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Subtotal ({totalItems} item)</span>
                  <span>Rp {subtotal.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>PB1 / Pajak Resto (10%)</span>
                  <span>Rp {tax.toLocaleString('id-ID')}</span>
                </div>
                <div className="flex justify-between text-base font-display font-bold text-white pt-2">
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
        </section>
      )}
    </div>
  );
}
