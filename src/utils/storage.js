export const STORAGE_KEYS = {
  USERS: 'senja_users_v1',
  CURRENT_USER_ID: 'senja_current_user_id_v1',
  ADMIN_AUTH: 'senja_admin_auth_v1',
  ORDERS: 'senja_orders_v1',
  TRANSACTIONS: 'senja_transactions_v1',
  INVENTORY: 'senja_inventory_v1',
  RESERVATIONS: 'senja_reservations_v1',
  CART: 'senja_cart_v1',
};

export const INITIAL_ORDERS = [
  {
    id: 'SD-101',
    userId: null,
    customerName: 'Kak Rina (WA AI Bot)',
    customerPhone: '0812-9988-7766',
    customerEmail: 'rina@senja.id',
    orderType: 'Delivery Kurir Senja',
    tableOrAddress: 'Jl. Pahlawan No. 18',
    paymentMethod: 'QRIS',
    paymentDetail: 'QRIS Instant Verified',
    total: 118000,
    subtotal: 107273,
    tax: 10727,
    items: [
      { id: 'cof-01', name: 'Senja Signature Aren Latte', price: 28000, qty: 2, origin: 'Indonesia' },
      { id: 'hm-01', name: 'Nasi Goreng Kecombrang Wagyu', price: 52000, qty: 1, origin: 'Indonesia' }
    ],
    status: 'Sedang Diseduh Barista',
    createdAt: '16:45',
    createdDate: '2026-12-17',
    source: 'WhatsApp Looping Chatbot'
  }
];

export const INITIAL_RESERVATIONS = [
  {
    id: 'RSV-401',
    userId: 'USR-DEMO',
    customerName: 'Nadia Putri',
    customerPhone: '081234567890',
    customerEmail: 'nadia@senjadiseduh.id',
    date: '2026-12-18',
    time: '17:30',
    guests: 4,
    area: 'Rooftop Senja (Sunset View)',
    note: 'Dekat sudut lampu hologram untuk foto senja',
    status: 'Terkonfirmasi',
    createdAt: '15:20'
  }
];

export const INITIAL_USERS = [
  {
    id: 'USR-DEMO',
    name: 'Nadia Putri',
    phone: '081234567890',
    email: 'nadia@senjadiseduh.id',
    password: 'password123',
    isVerified: true,
    points: 245,
    totalSpent: 245000,
    joinedAt: '2026-12-01'
  }
];

export function loadFromStorage(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw);
  } catch {
    return fallback;
  }
}

export function saveToStorage(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors in constrained environments
  }
}

export function getMembershipTier(points = 0) {
  if (points >= 500) {
    return {
      name: 'Twilight VIP',
      color: 'from-amber-400 via-pink-500 to-purple-600',
      badge: 'text-amber-200 border-amber-400/50 bg-amber-500/20',
      discountPercent: 15,
      nextTier: null,
      nextTarget: 500,
      perks: ['Diskon 15% semua menu', 'Prioritas reservasi Rooftop Senja', 'Gratis 1 Pastry tiap akhir pekan']
    };
  }
  if (points >= 200) {
    return {
      name: 'Gold Aurora',
      color: 'from-amber-400 to-orange-500',
      badge: 'text-amber-200 border-amber-400/40 bg-amber-500/15',
      discountPercent: 10,
      nextTier: 'Twilight VIP',
      nextTarget: 500,
      perks: ['Diskon 10% minuman Coffee & Mocktail', 'Akses early booking Golden Hour', 'Double poin di hari Jumat']
    };
  }
  return {
    name: 'Silver Senja',
    color: 'from-slate-300 to-cyan-400',
    badge: 'text-cyan-200 border-cyan-400/40 bg-cyan-500/15',
    discountPercent: 5,
    nextTier: 'Gold Aurora',
    nextTarget: 200,
    perks: ['Diskon 5% pembelian pertama', '1 Poin setiap transaksi Rp 1.000', 'Notifikasi promo via WhatsApp AI']
  };
}

export function generateVirtualAccount(bankCode, phone = '') {
  const prefixMap = {
    'BCA VA': '88017',
    'Mandiri VA': '89012',
    'BNI VA': '88085',
    'BRI VA': '88120',
  };
  const digits = (phone || '081234567890').replace(/\D/g, '').slice(-8).padStart(8, '0');
  return `${prefixMap[bankCode] || '88017'}${digits}`;
}
