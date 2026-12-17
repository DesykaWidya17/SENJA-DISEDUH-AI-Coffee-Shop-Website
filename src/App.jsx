import React, { useState, useEffect } from 'react';
import CustomerPortal from './pages/CustomerPortal';
import AdminPortal from './pages/AdminPortal';
import UserAuthScreen from './components/UserAuthScreen';
import AdminLoginScreen from './components/AdminLoginScreen';
import FloatingWhatsAppBot from './components/FloatingWhatsAppBot';
import {
  INITIAL_INVENTORY,
  INITIAL_TRANSACTIONS,
  SOCIAL_LEADS_DATA
} from './data/mockData';
import {
  STORAGE_KEYS,
  INITIAL_ORDERS,
  INITIAL_RESERVATIONS,
  INITIAL_USERS,
  loadFromStorage,
  saveToStorage
} from './utils/storage';

const ADMIN_CREDENTIALS = {
  username: 'admin',
  password: '123456789'
};

export default function App() {
  const [pathname, setPathname] = useState(() => window.location.pathname || '/');
  const isAdminRoute = pathname.startsWith('/admin');

  // Shared Synchronized State (persisted in localStorage across User & Admin links/tabs)
  const [users, setUsers] = useState(() => loadFromStorage(STORAGE_KEYS.USERS, INITIAL_USERS));
  const [currentUserId, setCurrentUserId] = useState(() => loadFromStorage(STORAGE_KEYS.CURRENT_USER_ID, null));
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(() =>
    Boolean(loadFromStorage(STORAGE_KEYS.ADMIN_AUTH, false))
  );
  const [activationNotice, setActivationNotice] = useState('');
  const [prefillIdentifier, setPrefillIdentifier] = useState('');

  const [cart, setCart] = useState(() => loadFromStorage(STORAGE_KEYS.CART, []));
  const [orders, setOrders] = useState(() => loadFromStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS));
  const [transactions, setTransactions] = useState(() =>
    loadFromStorage(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS)
  );
  const [inventory, setInventory] = useState(() =>
    loadFromStorage(STORAGE_KEYS.INVENTORY, INITIAL_INVENTORY)
  );
  const [reservations, setReservations] = useState(() =>
    loadFromStorage(STORAGE_KEYS.RESERVATIONS, INITIAL_RESERVATIONS)
  );
  const [leads] = useState(SOCIAL_LEADS_DATA);

  const currentUser = users.find((u) => u.id === currentUserId) || null;

  // Browser URL routing
  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigateTo = (targetPath) => {
    if (window.location.pathname !== targetPath) {
      window.history.pushState({}, '', targetPath);
      setPathname(targetPath);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  // Persist states to localStorage
  useEffect(() => saveToStorage(STORAGE_KEYS.USERS, users), [users]);
  useEffect(() => saveToStorage(STORAGE_KEYS.CURRENT_USER_ID, currentUserId), [currentUserId]);
  useEffect(() => saveToStorage(STORAGE_KEYS.ADMIN_AUTH, isAdminAuthenticated), [isAdminAuthenticated]);
  useEffect(() => saveToStorage(STORAGE_KEYS.CART, cart), [cart]);
  useEffect(() => saveToStorage(STORAGE_KEYS.ORDERS, orders), [orders]);
  useEffect(() => saveToStorage(STORAGE_KEYS.TRANSACTIONS, transactions), [transactions]);
  useEffect(() => saveToStorage(STORAGE_KEYS.INVENTORY, inventory), [inventory]);
  useEffect(() => saveToStorage(STORAGE_KEYS.RESERVATIONS, reservations), [reservations]);

  // Real-time Cross-Tab Synchronization between "/" (User) and "/admin" (Admin)
  useEffect(() => {
    const handleStorageSync = (e) => {
      if (!e.key) return;
      if (e.key === STORAGE_KEYS.USERS) setUsers(loadFromStorage(STORAGE_KEYS.USERS, INITIAL_USERS));
      if (e.key === STORAGE_KEYS.CURRENT_USER_ID)
        setCurrentUserId(loadFromStorage(STORAGE_KEYS.CURRENT_USER_ID, null));
      if (e.key === STORAGE_KEYS.ADMIN_AUTH)
        setIsAdminAuthenticated(Boolean(loadFromStorage(STORAGE_KEYS.ADMIN_AUTH, false)));
      if (e.key === STORAGE_KEYS.ORDERS) setOrders(loadFromStorage(STORAGE_KEYS.ORDERS, INITIAL_ORDERS));
      if (e.key === STORAGE_KEYS.TRANSACTIONS)
        setTransactions(loadFromStorage(STORAGE_KEYS.TRANSACTIONS, INITIAL_TRANSACTIONS));
      if (e.key === STORAGE_KEYS.INVENTORY)
        setInventory(loadFromStorage(STORAGE_KEYS.INVENTORY, INITIAL_INVENTORY));
      if (e.key === STORAGE_KEYS.RESERVATIONS)
        setReservations(loadFromStorage(STORAGE_KEYS.RESERVATIONS, INITIAL_RESERVATIONS));
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  // User Auth & WhatsApp Activation Handlers
  const dispatchWhatsAppActivation = async (userObj) => {
    const activationLink = `${window.location.origin}/?activate=${encodeURIComponent(userObj.activationToken)}`;
    const fallbackMessage = [
      `Halo *${userObj.name}*! 👋`,
      ``,
      `Terima kasih sudah mendaftar akun di *SENJA DISEDUH*.`,
      `Email terdaftar: ${userObj.email}`,
      ``,
      `Klik link aktivasi berikut untuk mengaktifkan akun Anda agar bisa login:`,
      `${activationLink}`
    ].join('\n');

    const digits = String(userObj.phone || '').replace(/\D/g, '');
    const normalizedPhone = digits.startsWith('0')
      ? `62${digits.slice(1)}`
      : digits.startsWith('62')
      ? digits
      : `62${digits}`;

    try {
      const res = await fetch('/api/auth/send-activation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: userObj.name,
          phone: userObj.phone,
          email: userObj.email,
          activationLink
        })
      });
      if (res.ok) {
        const data = await res.json();
        return {
          ok: true,
          deliveryMode: data.deliveryMode || 'wa_preview',
          phone: userObj.phone,
          email: userObj.email,
          waMessage: data.message || fallbackMessage,
          waUrl: data.waUrl || `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(fallbackMessage)}`,
          activationToken: userObj.activationToken,
          activationLink
        };
      }
    } catch {
      // Fallback when backend server is offline
    }

    return {
      ok: true,
      deliveryMode: 'wa_preview',
      phone: userObj.phone,
      email: userObj.email,
      waMessage: fallbackMessage,
      waUrl: `https://wa.me/${normalizedPhone}?text=${encodeURIComponent(fallbackMessage)}`,
      activationToken: userObj.activationToken,
      activationLink
    };
  };

  const handleActivateToken = (token) => {
    if (!token) return { ok: false };
    const storedUsers = loadFromStorage(STORAGE_KEYS.USERS, users);
    const target = storedUsers.find((u) => u.activationToken === token);
    if (!target) {
      setActivationNotice('Link aktivasi tidak ditemukan atau sudah kedaluwarsa.');
      return { ok: false };
    }

    const updated = storedUsers.map((u) =>
      u.id === target.id
        ? { ...u, isVerified: true, activatedAt: new Date().toISOString().slice(0, 10) }
        : u
    );
    setUsers(updated);
    saveToStorage(STORAGE_KEYS.USERS, updated);
    setCurrentUserId(null);
    setPrefillIdentifier(target.email);
    setActivationNotice(
      `Akun atas nama ${target.name} berhasil diaktivasi! Silakan login dengan email/no. WA dan password Anda.`
    );
    return { ok: true, email: target.email };
  };

  // Detect ?activate=<token> link opened from WhatsApp
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('activate');
    if (token) {
      handleActivateToken(token);
      window.history.replaceState({}, '', window.location.pathname || '/');
    }
  }, []);

  const handleUserRegister = async ({ name, phone, email, password }) => {
    const exists = users.find(
      (u) => u.email.toLowerCase() === email.toLowerCase() || u.phone === phone
    );
    if (exists) {
      return { ok: false, message: 'Email atau nomor WhatsApp sudah terdaftar. Silakan login.' };
    }
    const activationToken = `ACT-${Date.now().toString(36).toUpperCase()}-${Math.random()
      .toString(36)
      .slice(2, 7)
      .toUpperCase()}`;

    const newUser = {
      id: `USR-${Date.now().toString().slice(-6)}`,
      name,
      phone,
      email,
      password,
      isVerified: false,
      activationToken,
      points: 50, // Welcome bonus points
      totalSpent: 0,
      joinedAt: new Date().toISOString().slice(0, 10)
    };
    setUsers((prev) => [newUser, ...prev]);
    return dispatchWhatsAppActivation(newUser);
  };

  const handleResendActivation = async (targetIdentifier) => {
    const cleanId = (targetIdentifier || '').toLowerCase();
    const found = users.find(
      (u) => u.email.toLowerCase() === cleanId || u.phone === targetIdentifier
    );
    if (!found) {
      return { ok: false, message: 'Akun tidak ditemukan.' };
    }
    const token =
      found.activationToken ||
      `ACT-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 7).toUpperCase()}`;

    const updatedUser = { ...found, activationToken: token };
    if (!found.activationToken) {
      setUsers((prev) => prev.map((u) => (u.id === found.id ? updatedUser : u)));
    }
    return dispatchWhatsAppActivation(updatedUser);
  };

  const handleUserLogin = (identifier, password) => {
    const cleanId = identifier.toLowerCase();
    const found = users.find(
      (u) =>
        (u.email.toLowerCase() === cleanId || u.phone === identifier) &&
        u.password === password
    );
    if (!found) {
      return { ok: false, message: 'Email/No. WhatsApp atau password tidak cocok.' };
    }
    if (found.isVerified === false) {
      return {
        ok: false,
        needsActivation: true,
        email: found.email,
        message: 'Akun Anda belum diaktivasi. Silakan klik link aktivasi yang dikirim ke WhatsApp Anda.'
      };
    }
    setActivationNotice('');
    setCurrentUserId(found.id);
    return { ok: true };
  };

  const handleUserLogout = () => {
    setCurrentUserId(null);
  };

  const handleUpdateUserProfile = (updates) => {
    if (!currentUserId) return;
    setUsers((prev) =>
      prev.map((u) => (u.id === currentUserId ? { ...u, ...updates } : u))
    );
  };

  // Admin Auth Handlers
  const handleAdminLogin = (username, password) => {
    if (
      username === ADMIN_CREDENTIALS.username &&
      password === ADMIN_CREDENTIALS.password
    ) {
      setIsAdminAuthenticated(true);
      return true;
    }
    return false;
  };

  const handleAdminLogout = () => {
    setIsAdminAuthenticated(false);
  };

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

  // Unified Order Submission -> Updates Orders, Finance Income, Logistics Stock & User Points
  const handleSubmitOrder = (newOrder) => {
    setOrders((prev) => [newOrder, ...prev]);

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

    setInventory((prev) =>
      prev.map((inv) => {
        if (inv.id === 'INV-08' || inv.id === 'INV-03') {
          return {
            ...inv,
            stock: Math.max(0, inv.stock - 1),
            lastUpdated: new Date().toISOString().slice(0, 10)
          };
        }
        return inv;
      })
    );

    if (newOrder.userId) {
      const earnedPoints = Math.max(1, Math.floor(newOrder.total / 1000));
      setUsers((prev) =>
        prev.map((u) =>
          u.id === newOrder.userId
            ? {
                ...u,
                points: (u.points || 0) + earnedPoints,
                totalSpent: (u.totalSpent || 0) + newOrder.total
              }
            : u
        )
      );
    }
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

  const handleAddReservation = (newRsv) => {
    setReservations((prev) => [newRsv, ...prev]);
  };

  const updateReservationStatus = (rsvId, status) => {
    setReservations((prev) => prev.map((r) => (r.id === rsvId ? { ...r, status } : r)));
  };

  // ==================== ROUTE 1: PORTAL ADMIN (/admin) ====================
  if (isAdminRoute) {
    if (!isAdminAuthenticated) {
      return (
        <AdminLoginScreen
          onAdminLogin={handleAdminLogin}
          onBackToUser={() => navigateTo('/')}
        />
      );
    }

    return (
      <AdminPortal
        transactions={transactions}
        addTransaction={addTransaction}
        inventory={inventory}
        updateStock={updateStock}
        orders={orders}
        updateOrderStatus={updateOrderStatus}
        onSubmitOrder={handleSubmitOrder}
        leads={leads}
        reservations={reservations}
        updateReservationStatus={updateReservationStatus}
        users={users}
        onAdminLogout={handleAdminLogout}
        onNavigateUser={() => navigateTo('/')}
      />
    );
  }

  // ==================== ROUTE 2: PORTAL PEMBELI / USER (/) ====================
  if (!currentUser) {
    return (
      <UserAuthScreen
        onLogin={handleUserLogin}
        onRegister={handleUserRegister}
        onResendActivation={handleResendActivation}
        onActivateToken={handleActivateToken}
        activationNotice={activationNotice}
        prefillIdentifier={prefillIdentifier}
        onNavigateAdmin={() => navigateTo('/admin')}
      />
    );
  }

  return (
    <>
      <CustomerPortal
        currentUser={currentUser}
        onUpdateUserProfile={handleUpdateUserProfile}
        onLogout={handleUserLogout}
        cart={cart}
        addToCart={addToCart}
        updateQty={updateQty}
        clearCart={clearCart}
        orders={orders}
        onSubmitOrder={handleSubmitOrder}
        reservations={reservations}
        onAddReservation={handleAddReservation}
        onNavigateAdmin={() => navigateTo('/admin')}
      />
      <FloatingWhatsAppBot onQuickOrderAdd={addToCart} />
    </>
  );
}
