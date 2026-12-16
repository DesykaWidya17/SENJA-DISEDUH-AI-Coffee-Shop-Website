import React, { useState } from 'react';
import { Coffee, ShieldCheck, User, Sparkles, Wifi } from 'lucide-react';
import CustomerPortal from './pages/CustomerPortal';
import AdminPortal from './pages/AdminPortal';
import FloatingWhatsAppBot from './components/FloatingWhatsAppBot';
import {
  INITIAL_INVENTORY,
  INITIAL_TRANSACTIONS,
  SOCIAL_LEADS_DATA
} from './data/mockData';

export default function App() {
  const [roleView, setRoleView] = useState('customer'); // 'customer' | 'admin'
  const [cart, setCart] = useState([]);
  const [transactions, setTransactions] = useState(INITIAL_TRANSACTIONS);
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);
  const [leads] = useState(SOCIAL_LEADS_DATA);
  const [orders, setOrders] = useState([
    {
      id: 'SD-101',
      customerName: 'Kak Rina (WA AI Bot)',
      customerPhone: '0812-9988-7766',
      orderType: 'Delivery Kurir Senja',
      tableOrAddress: 'Jl. Pahlawan No. 18',
      paymentMethod: 'QRIS Instant',
      total: 118000,
      status: 'Sedang Diseduh Barista',
      createdAt: '16:45',
      source: 'WhatsApp Looping Chatbot'
    }
  ]);

  // Cart Handlers
  const addToCart = (item) => {
    setCart((prev) => {
      const existing = prev.find((i) => i.id === item.id);
      if (existing) {
        return prev.map((i) => (i.id === item.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [...prev, { ...item, qty: 1 }];
    });
  };

  const updateQty = (id, delta) => {
    setCart((prev) =>
      prev
        .map((item) => (item.id === id ? { ...item, qty: Math.max(0, item.qty + delta) } : item))
        .filter((item) => item.qty > 0)
    );
  };

  const clearCart = () => setCart([]);

  // Unified Order Submission -> Updates Orders, Finance Income, and Deducts Logistics Stock
  const handleSubmitOrder = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev]);

    // Auto record income in Finance
    setTransactions((prev) => [
      {
        id: `TRX-${newOrder.id}`,
        date: new Date().toISOString().slice(0, 10),
        type: 'income',
        category: newOrder.source.includes('POS') ? 'Penjualan POS & Web' : 'Penjualan Online & WA',
        desc: `Order #${newOrder.id} (${newOrder.customerName})`,
        amount: newOrder.total,
        payment: newOrder.paymentMethod
      },
      ...prev
    ]);

    // Auto deduct relevant raw materials in Logistics Stock
    setInventory((prev) =>
      prev.map((inv) => {
        if (inv.id === 'INV-08') {
          return { ...inv, stock: Math.max(0, inv.stock - 1), lastUpdated: new Date().toISOString().slice(0, 10) };
        }
        if (inv.id === 'INV-03') {
          return { ...inv, stock: Math.max(0, inv.stock - 1), lastUpdated: new Date().toISOString().slice(0, 10) };
        }
        return inv;
      })
    );
  };

  const updateOrderStatus = (orderId, status) => {
    setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)));
  };

  const addTransaction = (trx) => {
    setTransactions((prev) => [trx, ...prev]);
  };

  const updateStock = (invId, addQty) => {
    setInventory((prev) =>
      prev.map((item) =>
        item.id === invId
          ? { ...item, stock: item.stock + addQty, lastUpdated: new Date().toISOString().slice(0, 10) }
          : item
      )
    );
  };

  return (
    <div className="min-h-screen flex flex-col">
      {/* Top Holographic Floating Navbar */}
      <header className="sticky top-0 z-40 px-4 pt-3">
        <nav className="max-w-7xl mx-auto holo-glass rounded-3xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-4 border border-white/15">
          {/* Brand Logo */}
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl holo-gradient-bg flex items-center justify-center text-white shadow-lg animate-pulse-glow">
              <Coffee className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display font-extrabold text-lg tracking-wider holo-text">
                  SENJA DISEDUH
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-400/30">
                  <Wifi className="w-2.5 h-2.5" /> WA AI CONNECTED
                </span>
              </div>
              <p className="text-[11px] text-slate-300 italic">
                “Sejenak nikmati senja sambil nyeduh kopi”
              </p>
            </div>
          </div>

          {/* Role Switcher: Laman User (Pembeli) vs Laman Admin / Staff / Manager */}
          <div className="flex items-center gap-2 bg-black/40 p-1.5 rounded-2xl border border-white/10">
            <button
              onClick={() => setRoleView('customer')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                roleView === 'customer'
                  ? 'holo-gradient-bg text-white shadow-md'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <User className="w-3.5 h-3.5" />
              Laman Pembeli
            </button>
            <button
              onClick={() => setRoleView('admin')}
              className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition ${
                roleView === 'admin'
                  ? 'holo-gradient-bg text-white shadow-md'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              Admin, Kasir & Manager AI
            </button>
          </div>
        </nav>
      </header>

      {/* Main Content Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 pt-6">
        {roleView === 'customer' ? (
          <CustomerPortal
            cart={cart}
            addToCart={addToCart}
            updateQty={updateQty}
            clearCart={clearCart}
            onSubmitOrder={handleSubmitOrder}
          />
        ) : (
          <AdminPortal
            transactions={transactions}
            addTransaction={addTransaction}
            inventory={inventory}
            updateStock={updateStock}
            orders={orders}
            updateOrderStatus={updateOrderStatus}
            onSubmitOrder={handleSubmitOrder}
            leads={leads}
          />
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/10 bg-black/30 py-6 px-4 mt-12">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-400">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-pink-400" />
            <span>
              <strong className="text-white">SENJA DISEDUH</strong> — Built with RCTF Prompt Engineering, Gemini AI & WhatsApp Cloud API
            </span>
          </div>
          <div>© 2026 Senja Diseduh Coffee & Roastery</div>
        </div>
      </footer>

      {/* Always-On Floating WhatsApp Looping AI Concierge */}
      <FloatingWhatsAppBot onQuickOrderAdd={addToCart} />
    </div>
  );
}
