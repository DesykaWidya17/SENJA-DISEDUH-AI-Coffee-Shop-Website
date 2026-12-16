import React, { useState, useMemo } from 'react';
import {
  LayoutDashboard, Calculator, Wallet, Package, Bot, Terminal,
  TrendingUp, TrendingDown, AlertTriangle, Plus, CheckCircle2,
  Send, FileText, Sparkles, RefreshCw, Share2, Award, Search, Users
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer, PieChart, Pie, Cell
} from 'recharts';
import { MENU_ITEMS, SALES_TREND_WEEKLY } from '../data/mockData';
import { RCTF_BLUEPRINTS, SYSTEM_PROMPT_WA_LOOPING } from '../prompts/rctfPrompts';

const HOLO_COLORS = ['#f472b6', '#a855f7', '#38bdf8', '#fbbf24', '#34d399'];

export default function AdminPortal({
  transactions,
  addTransaction,
  inventory,
  updateStock,
  orders,
  updateOrderStatus,
  onSubmitOrder,
  leads
}) {
  const [adminTab, setAdminTab] = useState('dashboard'); // dashboard | kasir | finance | logistik | ai_team | rctf_api

  // Kasir POS state
  const [posCart, setPosCart] = useState([]);
  const [posSearch, setPosSearch] = useState('');
  const [posCustomer, setPosCustomer] = useState('Walk-in Guest');
  const [posTable, setPosTable] = useState('Meja 01');
  const [posPayment, setPosPayment] = useState('QRIS');

  // Finance form state
  const [finType, setFinType] = useState('income');
  const [finCategory, setFinCategory] = useState('Penjualan POS & Web');
  const [finDesc, setFinDesc] = useState('');
  const [finAmount, setFinAmount] = useState('');

  // AI Team Discussion state
  const [reportPeriod, setReportPeriod] = useState('Harian'); // Harian | Mingguan | Bulanan
  const [customPromptTopic, setCustomPromptTopic] = useState('');
  const [isDiscussing, setIsDiscussing] = useState(false);
  const [sentToManager, setSentToManager] = useState(false);
  const [discussionLog, setDiscussionLog] = useState([
    {
      agent: 'Finance Agent',
      badge: 'FINANCE AI',
      color: 'from-emerald-500 to-teal-500',
      text: 'Arus kas hari ini sehat. Pemasukan didominasi oleh transaksi QRIS dan pesanan paket kopi + pastry. Rasio HPP (COGS) terjaga di 31%.'
    },
    {
      agent: 'Logistics & Stock Agent',
      badge: 'LOGISTICS AI',
      color: 'from-amber-500 to-orange-500',
      text: 'Deteksi dini gudang: Susu Segar Full Cream (14L / min 20L), Bubuk Uji Matcha (3kg / min 4kg), dan Sirup Butterfly Pea (5 btl / min 6 btl) perlu restock sebelum jam sibuk senja.'
    },
    {
      agent: 'Sales & POS Agent',
      badge: 'SALES AI',
      color: 'from-pink-500 to-rose-500',
      text: 'Varian Best Seller "Senja Signature Aren Latte" dan "Twilight Hologram Cold Brew" menyumbang 42% volume minuman. Makanan Francis "Beef Bourguignon" naik +19% minggu ini.'
    },
    {
      agent: 'Social Media & WA Lead Agent',
      badge: 'MARKETING & WA AI',
      color: 'from-cyan-500 to-blue-500',
      text: 'Reels Instagram tema Senja Hologram mendatangkan 5 prospek aktif ke WhatsApp AI Bot. Fitur Looping Question berhasil mengonversi 3 prospek menjadi order langsung.'
    },
    {
      agent: 'AI Manager (Orchestrator)',
      badge: 'ORCHESTRATOR',
      color: 'from-purple-500 to-indigo-500',
      text: 'Sintesis Eksekutif siap disetor ke Manager: Setujui PO restock 3 item kritis, pertahankan skrip looping WA untuk upselling Almond Croissant, dan jadwalkan follow-up reservasi komunitas 15 pax dari IG DM.'
    }
  ]);

  // Computed KPI Metrics
  const totalIncome = useMemo(
    () => transactions.filter(t => t.type === 'income').reduce((acc, cur) => acc + cur.amount, 0),
    [transactions]
  );
  const totalExpense = useMemo(
    () => transactions.filter(t => t.type === 'expense').reduce((acc, cur) => acc + cur.amount, 0),
    [transactions]
  );
  const netProfit = totalIncome - totalExpense;
  const lowStockItems = useMemo(
    () => inventory.filter(item => item.stock <= item.minStock),
    [inventory]
  );
  const inventoryValuation = useMemo(
    () => inventory.reduce((acc, item) => acc + item.stock * item.pricePerUnit, 0),
    [inventory]
  );

  const categoryBreakdown = [
    { name: 'Coffee (28)', value: 45 },
    { name: 'Makanan Berat (15)', value: 24 },
    { name: 'Mocktail (10)', value: 13 },
    { name: 'Makanan Ringan (10)', value: 10 },
    { name: 'Juice & Milk (10)', value: 8 },
  ];

  // POS Handlers
  const addPosItem = (menu) => {
    setPosCart(prev => {
      const found = prev.find(i => i.id === menu.id);
      if (found) return prev.map(i => i.id === menu.id ? { ...i, qty: i.qty + 1 } : i);
      return [...prev, { ...menu, qty: 1 }];
    });
  };

  const handlePosCheckout = () => {
    if (posCart.length === 0) return;
    const sub = posCart.reduce((s, i) => s + i.price * i.qty, 0);
    const total = Math.round(sub * 1.1);
    onSubmitOrder({
      id: `POS-${Math.floor(1000 + Math.random() * 9000)}`,
      customerName: posCustomer || 'Walk-in Guest',
      customerPhone: '-',
      orderType: 'Dine-In POS',
      tableOrAddress: posTable,
      paymentMethod: posPayment,
      items: [...posCart],
      subtotal: sub,
      tax: total - sub,
      total,
      status: 'Sedang Diseduh Barista',
      createdAt: new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }),
      source: 'Kasir POS Terminal'
    });
    setPosCart([]);
  };

  // Finance Submit Handler
  const handleAddFinance = (e) => {
    e.preventDefault();
    if (!finDesc || !finAmount) return;
    addTransaction({
      id: `TRX-${Date.now().toString().slice(-6)}`,
      date: new Date().toISOString().slice(0, 10),
      type: finType,
      category: finCategory,
      desc: finDesc,
      amount: Number(finAmount),
      payment: 'Input Admin'
    });
    setFinDesc('');
    setFinAmount('');
  };

  // Trigger Multi-Agent Discussion
  const runMultiAgentDiscussion = async (periodOverride) => {
    const activePeriod = periodOverride || reportPeriod;
    setReportPeriod(activePeriod);
    setIsDiscussing(true);
    setSentToManager(false);

    setTimeout(() => {
      const multiplier = activePeriod === 'Harian' ? 1 : activePeriod === 'Mingguan' ? 7 : 30;
      const estRev = totalIncome * (activePeriod === 'Harian' ? 1 : multiplier * 0.45);
      const estExp = totalExpense * (activePeriod === 'Harian' ? 1 : multiplier * 0.42);
      const focusNote = customPromptTopic ? ` Fokus instruksi khusus: "${customPromptTopic}".` : '';

      setDiscussionLog([
        {
          agent: 'Finance Agent',
          badge: `FINANCE (${activePeriod.toUpperCase()})`,
          color: 'from-emerald-500 to-teal-500',
          text: `Rekap ${activePeriod}: Estimasi pemasukan Rp ${Math.round(estRev).toLocaleString('id-ID')}, pengeluaran Rp ${Math.round(estExp).toLocaleString('id-ID')}, profit bersih Rp ${Math.round(estRev - estExp).toLocaleString('id-ID')}.${focusNote}`
        },
        {
          agent: 'Logistics & Stock Agent',
          badge: `LOGISTICS (${activePeriod.toUpperCase()})`,
          color: 'from-amber-500 to-orange-500',
          text: lowStockItems.length > 0
            ? `Status Kritis: ${lowStockItems.map(i => `${i.name} (sisa ${i.stock} ${i.unit})`).join(', ')}. Valuasi aset gudang saat ini Rp ${inventoryValuation.toLocaleString('id-ID')}.`
            : `Semua 10 kategori bahan baku utama dalam kondisi optimal untuk target penjualan ${activePeriod}.`
        },
        {
          agent: 'Sales & POS Agent',
          badge: `SALES (${activePeriod.toUpperCase()})`,
          color: 'from-pink-500 to-rose-500',
          text: `Total order tercatat di sistem: ${orders.length + 64} transaksi. Kombinasi kopi aren & pastry Prancis mencatat repeat order tertinggi.`
        },
        {
          agent: 'Social Media & WA Lead Agent',
          badge: `SOSMED & WA (${activePeriod.toUpperCase()})`,
          color: 'from-cyan-500 to-blue-500',
          text: `Dari ${leads.length} hot leads di IG DM, TikTok & WA Chatbot Looping, tingkat respons AI 100% di bawah 3 detik dengan tingkat kepuasan bertanya berulang yang tinggi.`
        },
        {
          agent: 'AI Manager (Orchestrator)',
          badge: 'FINAL REPORT TO MANAGER',
          color: 'from-purple-500 to-indigo-500',
          text: `LAPORAN ${activePeriod.toUpperCase()} TERKOMPILASI: Siap disetor ke Manager. Prioritas aksi: (1) Restock ${lowStockItems.length} item menipis, (2) Konversi ${leads.length} prospek WA/Sosmed menjadi booking meja senja.`
        }
      ]);
      setIsDiscussing(false);
    }, 700);
  };

  const navItems = [
    { id: 'dashboard', label: 'Dashboard Manager', icon: LayoutDashboard },
    { id: 'kasir', label: 'Kasir / POS', icon: Calculator },
    { id: 'finance', label: 'Finance (Masuk/Keluar)', icon: Wallet },
    { id: 'logistik', label: 'Stok & Logistik', icon: Package, badge: lowStockItems.length },
    { id: 'ai_team', label: 'Diskusi Tim AI & Laporan', icon: Bot },
    { id: 'rctf_api', label: 'RCTF Prompt & WA API', icon: Terminal },
  ];

  return (
    <div className="space-y-6 pb-16">
      {/* Admin Navigation Bar */}
      <div className="holo-glass rounded-2xl p-2 flex flex-wrap gap-2">
        {navItems.map((tab) => {
          const Icon = tab.icon;
          const active = adminTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setAdminTab(tab.id)}
              className={`px-4 py-2.5 rounded-xl text-xs font-semibold flex items-center gap-2 transition ${
                active
                  ? 'holo-gradient-bg text-white shadow-lg'
                  : 'text-slate-300 hover:bg-white/10'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge > 0 && (
                <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-rose-500 text-white font-bold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ================= 1. EXECUTIVE DASHBOARD MANAGER ================= */}
      {adminTab === 'dashboard' && (
        <div className="space-y-6">
          {/* KPI Cards */}
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="holo-glass rounded-3xl p-5 border-l-4 border-l-emerald-400">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Total Pemasukan</span>
                <TrendingUp className="w-4 h-4 text-emerald-400" />
              </div>
              <div className="font-display text-2xl font-extrabold text-white mt-2">
                Rp {totalIncome.toLocaleString('id-ID')}
              </div>
              <div className="text-[11px] text-emerald-300 mt-1">+18.4% dari periode sebelumnya</div>
            </div>

            <div className="holo-glass rounded-3xl p-5 border-l-4 border-l-rose-400">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Total Pengeluaran</span>
                <TrendingDown className="w-4 h-4 text-rose-400" />
              </div>
              <div className="font-display text-2xl font-extrabold text-white mt-2">
                Rp {totalExpense.toLocaleString('id-ID')}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Bahan baku, operasional & ads</div>
            </div>

            <div className="holo-glass rounded-3xl p-5 border-l-4 border-l-cyan-400">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Laba Bersih (Net Profit)</span>
                <Sparkles className="w-4 h-4 text-cyan-400" />
              </div>
              <div className="font-display text-2xl font-extrabold holo-text mt-2">
                Rp {netProfit.toLocaleString('id-ID')}
              </div>
              <div className="text-[11px] text-cyan-300 mt-1">
                Margin Profit: {totalIncome > 0 ? Math.round((netProfit / totalIncome) * 100) : 0}%
              </div>
            </div>

            <div className="holo-glass rounded-3xl p-5 border-l-4 border-l-amber-400">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Valuasi Stok & Peringatan</span>
                <AlertTriangle className="w-4 h-4 text-amber-400" />
              </div>
              <div className="font-display text-2xl font-extrabold text-white mt-2">
                Rp {inventoryValuation.toLocaleString('id-ID')}
              </div>
              <div className="text-[11px] text-amber-300 mt-1">
                {lowStockItems.length} bahan baku perlu restock segera
              </div>
            </div>
          </div>

          {/* Charts Row */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-8 holo-glass rounded-3xl p-6">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-display font-bold text-white text-base">
                    Tren Penjualan vs Pengeluaran Mingguan
                  </h3>
                  <p className="text-xs text-slate-400">Sinkronisasi real-time Kasir POS, Website & WhatsApp Bot</p>
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] bg-pink-500/20 text-pink-200 border border-pink-400/30">
                  Live Analytics
                </span>
              </div>
              <div className="h-72">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={SALES_TREND_WEEKLY}>
                    <defs>
                      <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#ec4899" stopOpacity={0.6} />
                        <stop offset="95%" stopColor="#ec4899" stopOpacity={0.0} />
                      </linearGradient>
                      <linearGradient id="expGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#38bdf8" stopOpacity={0.5} />
                        <stop offset="95%" stopColor="#38bdf8" stopOpacity={0.0} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                    <XAxis dataKey="day" stroke="#94a3b8" fontSize={12} />
                    <YAxis stroke="#94a3b8" fontSize={11} tickFormatter={(v) => `${v / 1000000}jt`} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#130F26', borderColor: '#ec4899', borderRadius: '16px', fontSize: '12px' }}
                      formatter={(val) => `Rp ${Number(val).toLocaleString('id-ID')}`}
                    />
                    <Area type="monotone" dataKey="revenue" name="Pemasukan" stroke="#ec4899" strokeWidth={3} fill="url(#revGrad)" />
                    <Area type="monotone" dataKey="expense" name="Pengeluaran" stroke="#38bdf8" strokeWidth={2} fill="url(#expGrad)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-4 holo-glass rounded-3xl p-6 flex flex-col justify-between">
              <div>
                <h3 className="font-display font-bold text-white text-base">Komposisi Penjualan Menu</h3>
                <p className="text-xs text-slate-400">Distribusi 73 varian produk</p>
              </div>
              <div className="h-52">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={categoryBreakdown} dataKey="value" nameKey="name" cx="50%" cy="50%" innerRadius={48} outerRadius={78} paddingAngle={4}>
                      {categoryBreakdown.map((_, idx) => (
                        <Cell key={idx} fill={HOLO_COLORS[idx % HOLO_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ backgroundColor: '#130F26', borderRadius: '12px', fontSize: '12px' }} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-1.5">
                {categoryBreakdown.map((c, idx) => (
                  <div key={c.name} className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: HOLO_COLORS[idx] }} />
                      {c.name}
                    </span>
                    <span className="font-bold text-white">{c.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Leads Sosmed & WA Chatbot Summary */}
          <div className="holo-glass rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-display font-bold text-white text-base flex items-center gap-2">
                  <Users className="w-5 h-5 text-pink-400" />
                  Prospek Pelanggan Tertarik dari Sosial Media & WhatsApp Looping Bot
                </h3>
                <p className="text-xs text-slate-400">Dipantau otomatis oleh Social Media & WA Lead AI Agent</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-3 px-3">Nama Pelanggan</th>
                    <th className="py-3 px-3">Kanal Sumber</th>
                    <th className="py-3 px-3">Kebutuhan / Minat</th>
                    <th className="py-3 px-3">Potensi Nilai</th>
                    <th className="py-3 px-3">Status AI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {leads.map((l) => (
                    <tr key={l.id} className="hover:bg-white/5">
                      <td className="py-3 px-3 font-semibold text-white">{l.name}</td>
                      <td className="py-3 px-3 text-cyan-300">{l.channel}</td>
                      <td className="py-3 px-3 text-slate-300">{l.interest}</td>
                      <td className="py-3 px-3 font-bold text-emerald-300">Rp {l.potentialValue.toLocaleString('id-ID')}</td>
                      <td className="py-3 px-3">
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-fuchsia-500/20 text-pink-200 border border-pink-400/30">
                          {l.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= 2. LAMAN KASIR / POS ================= */}
      {adminTab === 'kasir' && (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Menu Selector */}
          <div className="lg:col-span-7 holo-glass rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-white">Terminal Kasir POS — Senja Diseduh</h2>
              <div className="relative w-64">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={posSearch}
                  onChange={(e) => setPosSearch(e.target.value)}
                  placeholder="Cari cepat menu..."
                  className="w-full bg-white/5 border border-white/15 rounded-xl pl-8 pr-3 py-1.5 text-xs text-white"
                />
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-3 max-h-[460px] overflow-y-auto pr-1">
              {MENU_ITEMS.filter(m => m.name.toLowerCase().includes(posSearch.toLowerCase())).map(item => (
                <button
                  key={item.id}
                  onClick={() => addPosItem(item)}
                  className="text-left p-3.5 rounded-2xl bg-white/5 hover:bg-pink-500/20 border border-white/10 hover:border-pink-400/40 transition flex items-center justify-between"
                >
                  <div>
                    <div className="text-xs font-bold text-white">{item.name}</div>
                    <div className="text-[10px] text-slate-400">{item.category} • {item.origin}</div>
                  </div>
                  <div className="text-xs font-bold text-cyan-300">
                    Rp {(item.price / 1000)}k
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Active Bill & Incoming Orders */}
          <div className="lg:col-span-5 space-y-6">
            <div className="holo-glass rounded-3xl p-6 space-y-4">
              <h3 className="font-display text-base font-bold text-white">Struk Transaksi Baru</h3>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  value={posCustomer}
                  onChange={(e) => setPosCustomer(e.target.value)}
                  placeholder="Nama"
                  className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
                <input
                  type="text"
                  value={posTable}
                  onChange={(e) => setPosTable(e.target.value)}
                  placeholder="Meja"
                  className="bg-white/5 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
                />
                <select
                  value={posPayment}
                  onChange={(e) => setPosPayment(e.target.value)}
                  className="bg-[#161229] border border-white/15 rounded-xl px-2 py-2 text-xs text-white"
                >
                  <option>QRIS</option>
                  <option>Cash</option>
                  <option>Debit/EDC</option>
                </select>
              </div>

              <div className="space-y-2 max-h-48 overflow-y-auto">
                {posCart.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">Klik menu di samping untuk input pesanan kasir</p>
                ) : (
                  posCart.map(c => (
                    <div key={c.id} className="flex justify-between items-center text-xs bg-white/5 p-2.5 rounded-xl">
                      <span>{c.name} <strong className="text-pink-300">x{c.qty}</strong></span>
                      <span className="font-bold">Rp {(c.price * c.qty).toLocaleString('id-ID')}</span>
                    </div>
                  ))
                )}
              </div>

              <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                <span className="text-xs text-slate-400">Total (+PB1 10%)</span>
                <span className="font-display text-lg font-bold holo-text">
                  Rp {Math.round(posCart.reduce((s, i) => s + i.price * i.qty, 0) * 1.1).toLocaleString('id-ID')}
                </span>
              </div>

              <button
                onClick={handlePosCheckout}
                disabled={posCart.length === 0}
                className="w-full py-3 rounded-2xl holo-gradient-bg text-white font-bold text-xs disabled:opacity-40"
              >
                Cetak Struk & Masuk ke Finance + Potong Stok
              </button>
            </div>

            {/* Antrean Pesanan Web / WA */}
            <div className="holo-glass rounded-3xl p-6 space-y-3">
              <h3 className="font-display text-sm font-bold text-white">Antrean Pesanan Masuk ({orders.length})</h3>
              <div className="space-y-2.5 max-h-60 overflow-y-auto">
                {orders.map(ord => (
                  <div key={ord.id} className="p-3 rounded-2xl bg-white/5 border border-white/10 text-xs space-y-1.5">
                    <div className="flex justify-between font-bold">
                      <span className="text-pink-300">#{ord.id} • {ord.customerName}</span>
                      <span className="text-emerald-300">Rp {ord.total.toLocaleString('id-ID')}</span>
                    </div>
                    <div className="text-[11px] text-slate-400">{ord.orderType} ({ord.tableOrAddress}) • {ord.source}</div>
                    <div className="flex items-center justify-between pt-1">
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-200">{ord.status}</span>
                      {ord.status !== 'Selesai Disajikan' && (
                        <button
                          onClick={() => updateOrderStatus(ord.id, 'Selesai Disajikan')}
                          className="text-[11px] text-emerald-300 hover:underline font-semibold"
                        >
                          Tandai Selesai ✓
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= 3. LAMAN FINANCE PEMASUKAN & PENGELUARAN ================= */}
      {adminTab === 'finance' && (
        <div className="grid lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 holo-glass rounded-3xl p-6 h-fit">
            <h3 className="font-display text-lg font-bold text-white mb-4">Catat Transaksi Keuangan</h3>
            <form onSubmit={handleAddFinance} className="space-y-3.5 text-xs">
              <div>
                <label className="block text-slate-300 mb-1">Jenis Arus Kas</label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setFinType('income')}
                    className={`py-2 rounded-xl font-bold border ${
                      finType === 'income'
                        ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                        : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    + Pemasukan
                  </button>
                  <button
                    type="button"
                    onClick={() => setFinType('expense')}
                    className={`py-2 rounded-xl font-bold border ${
                      finType === 'expense'
                        ? 'bg-rose-500/20 border-rose-400 text-rose-300'
                        : 'bg-white/5 border-white/10 text-slate-400'
                    }`}
                  >
                    - Pengeluaran
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Kategori</label>
                <select
                  value={finCategory}
                  onChange={(e) => setFinCategory(e.target.value)}
                  className="w-full bg-[#161229] border border-white/15 rounded-xl px-3 py-2.5 text-white"
                >
                  <option>Penjualan POS & Web</option>
                  <option>Penjualan WhatsApp AI</option>
                  <option>Restock Bahan Baku</option>
                  <option>Marketing Sosmed</option>
                  <option>Operasional & Gaji</option>
                </select>
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Keterangan Transaksi</label>
                <input
                  type="text"
                  required
                  value={finDesc}
                  onChange={(e) => setFinDesc(e.target.value)}
                  placeholder="Contoh: Pembelian Biji Kopi Gayo 5kg"
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-white"
                />
              </div>

              <div>
                <label className="block text-slate-300 mb-1">Nominal (Rp)</label>
                <input
                  type="number"
                  required
                  value={finAmount}
                  onChange={(e) => setFinAmount(e.target.value)}
                  placeholder="250000"
                  className="w-full bg-white/5 border border-white/15 rounded-xl px-3 py-2.5 text-white"
                />
              </div>

              <button type="submit" className="w-full py-3 rounded-2xl holo-gradient-bg text-white font-bold">
                Simpan ke Buku Kas
              </button>
            </form>
          </div>

          <div className="lg:col-span-8 holo-glass rounded-3xl p-6">
            <h3 className="font-display text-lg font-bold text-white mb-4">Buku Besar Pemasukan & Pengeluaran</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-slate-400">
                    <th className="py-3 px-3">ID & Tanggal</th>
                    <th className="py-3 px-3">Kategori</th>
                    <th className="py-3 px-3">Deskripsi</th>
                    <th className="py-3 px-3">Nominal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {transactions.map(t => (
                    <tr key={t.id} className="hover:bg-white/5">
                      <td className="py-3 px-3">
                        <div className="font-bold text-white">{t.id}</div>
                        <div className="text-[10px] text-slate-400">{t.date} • {t.payment}</div>
                      </td>
                      <td className="py-3 px-3 text-slate-300">{t.category}</td>
                      <td className="py-3 px-3 text-slate-300">{t.desc}</td>
                      <td className={`py-3 px-3 font-bold ${t.type === 'income' ? 'text-emerald-400' : 'text-rose-400'}`}>
                        {t.type === 'income' ? '+' : '-'} Rp {t.amount.toLocaleString('id-ID')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ================= 4. LAMAN STOK / LOGISTIK ================= */}
      {adminTab === 'logistik' && (
        <div className="holo-glass rounded-3xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold text-white">Manajemen Stok & Logistik Bahan Baku</h2>
              <p className="text-xs text-slate-400">
                Terintegrasi otomatis dengan Kasir POS & dipantau oleh Logistics AI Agent
              </p>
            </div>
            <div className="px-4 py-2 rounded-2xl bg-amber-500/15 border border-amber-400/30 text-xs text-amber-200 font-semibold">
              {lowStockItems.length} Item Di Bawah Batas Minimum
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-slate-400">
                  <th className="py-3 px-3">Kode & Bahan Baku</th>
                  <th className="py-3 px-3">Kategori</th>
                  <th className="py-3 px-3">Stok Aktual</th>
                  <th className="py-3 px-3">Min. Stok</th>
                  <th className="py-3 px-3">Supplier</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3">Aksi Cepat</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {inventory.map(item => {
                  const isLow = item.stock <= item.minStock;
                  return (
                    <tr key={item.id} className="hover:bg-white/5">
                      <td className="py-3.5 px-3">
                        <div className="font-bold text-white">{item.name}</div>
                        <div className="text-[10px] text-slate-400">{item.id} • Rp {item.pricePerUnit.toLocaleString('id-ID')}/{item.unit}</div>
                      </td>
                      <td className="py-3.5 px-3 text-slate-300">{item.category}</td>
                      <td className="py-3.5 px-3 font-display font-bold text-sm text-white">
                        {item.stock} {item.unit}
                      </td>
                      <td className="py-3.5 px-3 text-slate-400">{item.minStock} {item.unit}</td>
                      <td className="py-3.5 px-3 text-cyan-300">{item.supplier}</td>
                      <td className="py-3.5 px-3">
                        {isLow ? (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/20 text-rose-300 border border-rose-400/40">
                            ⚠ Perlu Restock
                          </span>
                        ) : (
                          <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/40">
                            ✓ Aman
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-3">
                        <button
                          onClick={() => updateStock(item.id, 10)}
                          className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-emerald-500 hover:text-slate-950 font-semibold transition"
                        >
                          + Restock 10 {item.unit}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ================= 5. DISKUSI MULTI-AGENT AI & LAPORAN MANAGER ================= */}
      {adminTab === 'ai_team' && (
        <div className="space-y-6">
          <div className="holo-glass rounded-3xl p-6 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                  <Bot className="w-6 h-6 text-pink-400" />
                  Ruang Diskusi Multi-Agent AI Virtual Team
                </h2>
                <p className="text-xs text-slate-400">
                  Kolaborasi otomatis Finance AI, Logistics AI, Sales AI, Social Media & WA Lead AI → Disetor ke Manager
                </p>
              </div>

              {/* Period Selector */}
              <div className="flex items-center gap-2 bg-white/5 p-1.5 rounded-2xl border border-white/10">
                {['Harian', 'Mingguan', 'Bulanan'].map((p) => (
                  <button
                    key={p}
                    onClick={() => runMultiAgentDiscussion(p)}
                    className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                      reportPeriod === p
                        ? 'holo-gradient-bg text-white shadow'
                        : 'text-slate-300 hover:bg-white/10'
                    }`}
                  >
                    Laporan {p}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Orchestrator Instruction */}
            <div className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={customPromptTopic}
                onChange={(e) => setCustomPromptTopic(e.target.value)}
                placeholder="Beri instruksi rapat ke tim AI (misal: Evaluasi promo bundling croissant & konversi leads WA minggu ini)..."
                className="flex-1 bg-white/5 border border-white/15 rounded-2xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-pink-400"
              />
              <button
                onClick={() => runMultiAgentDiscussion(reportPeriod)}
                disabled={isDiscussing}
                className="px-5 py-2.5 rounded-2xl holo-gradient-bg text-white font-bold text-xs flex items-center justify-center gap-2"
              >
                <RefreshCw className={`w-4 h-4 ${isDiscussing ? 'animate-spin' : ''}`} />
                {isDiscussing ? 'Agent Berdiskusi...' : 'Mulai Rapat Tim AI'}
              </button>
            </div>
          </div>

          {/* Agent Discussion Feed */}
          <div className="grid md:grid-cols-2 gap-4">
            {discussionLog.map((item, index) => (
              <div
                key={index}
                className={`holo-glass rounded-3xl p-5 space-y-2.5 ${
                  index === discussionLog.length - 1 ? 'md:col-span-2 border-pink-400/40 bg-fuchsia-950/20' : ''
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-white">{item.agent}</span>
                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-gradient-to-r ${item.color} text-white`}>
                    {item.badge}
                  </span>
                </div>
                <p className="text-xs text-slate-200 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>

          {/* Submit Report to Manager Action Bar */}
          <div className="holo-glass rounded-3xl p-6 flex flex-col sm:flex-row items-center justify-between gap-4 border border-emerald-400/30">
            <div>
              <h4 className="font-display font-bold text-white text-base">
                Setor Laporan {reportPeriod} Terkompilasi ke Manager
              </h4>
              <p className="text-xs text-slate-400">
                Mencakup ringkasan Finance, Logistik Stok, Penjualan POS, & Prospek Sosmed/WhatsApp.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setSentToManager(true)}
                className="px-6 py-3 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center gap-2 transition"
              >
                <Send className="w-4 h-4" />
                {sentToManager ? `✓ Laporan ${reportPeriod} Terkirim ke Manager!` : `Setor Laporan ${reportPeriod} Sekarang`}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= 6. RCTF PROMPT ENGINEERING & WHATSAPP API CONFIG ================= */}
      {adminTab === 'rctf_api' && (
        <div className="space-y-6">
          <div className="holo-glass rounded-3xl p-6 space-y-3">
            <h2 className="font-display text-xl font-bold text-white">
              Arsitektur Prompting R-C-T-F & Koneksi WhatsApp Cloud API
            </h2>
            <p className="text-xs text-slate-300 leading-relaxed">
              Seluruh logika website, chatbot looping anti-dead-end, dan multi-agent team disusun menggunakan kerangka{' '}
              <strong className="text-pink-300">Role — Context — Task — Format (RCTF)</strong> sesuai modul webinar.
            </p>
          </div>

          {/* RCTF Blueprint Cards */}
          <div className="grid md:grid-cols-2 gap-4">
            {RCTF_BLUEPRINTS.map((bp) => (
              <div key={bp.id} className="holo-glass rounded-3xl p-5 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-display font-bold text-sm text-white">{bp.title}</span>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] bg-cyan-500/20 text-cyan-200">{bp.category}</span>
                </div>
                <div className="space-y-1.5 text-slate-300">
                  <p><strong className="text-pink-300">[R] Role:</strong> {bp.role}</p>
                  <p><strong className="text-purple-300">[C] Context:</strong> {bp.context}</p>
                  <p><strong className="text-cyan-300">[T] Task:</strong> {bp.task}</p>
                  <p><strong className="text-amber-300">[F] Format:</strong> {bp.format}</p>
                </div>
              </div>
            ))}
          </div>

          {/* WhatsApp API Endpoint & System Prompt */}
          <div className="grid lg:grid-cols-12 gap-6">
            <div className="lg:col-span-5 holo-glass rounded-3xl p-6 space-y-3 text-xs">
              <h3 className="font-display font-bold text-base text-white">Panduan Koneksi WhatsApp API</h3>
              <ol className="list-decimal list-inside space-y-2 text-slate-300">
                <li>Salin file <code className="text-pink-300">.env.example</code> menjadi <code className="text-pink-300">.env</code> di root folder VS Code.</li>
                <li>Isi <code className="text-cyan-300">GEMINI_API_KEY</code> dari Google AI Studio.</li>
                <li>Isi <code className="text-cyan-300">WHATSAPP_ACCESS_TOKEN</code> & <code className="text-cyan-300">WHATSAPP_PHONE_NUMBER_ID</code> dari Meta Developers.</li>
                <li>Jalankan <code className="text-emerald-300">npm start</code> untuk menyalakan Frontend + Backend Webhook (<code className="text-amber-300">/api/webhook/whatsapp</code>).</li>
                <li>Setiap pesan WA pelanggan otomatis dijawab dengan mekanisme <strong>Looping Question</strong> tanpa dead-end.</li>
              </ol>
            </div>

            <div className="lg:col-span-7 holo-glass rounded-3xl p-6 space-y-3">
              <h3 className="font-display font-bold text-base text-white">System Prompt Looping Chatbot (Active)</h3>
              <pre className="bg-black/50 border border-white/10 rounded-2xl p-4 text-[11px] text-pink-200 overflow-x-auto whitespace-pre-wrap leading-relaxed max-h-64">
                {SYSTEM_PROMPT_WA_LOOPING}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
