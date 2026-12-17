import React, { useState } from 'react';
import {
  ShieldCheck, Lock, User, Eye, EyeOff, ArrowRight,
  Coffee, ArrowLeft, Sparkles, Activity
} from 'lucide-react';

export default function AdminLoginScreen({ onAdminLogin, onBackToUser }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');
    const ok = onAdminLogin(username.trim(), password);
    if (!ok) {
      setError('Username atau password Admin salah. Silakan periksa kembali.');
    }
  };

  return (
    <div className="min-h-screen w-full senja-grid-bg relative flex flex-col justify-between overflow-hidden">
      {/* Ambient Glows */}
      <div className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full bg-indigo-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[480px] h-[480px] rounded-full bg-fuchsia-600/18 blur-[130px] pointer-events-none" />

      {/* Top Bar */}
      <header className="relative z-10 w-full px-6 sm:px-10 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-2xl holo-gradient-bg flex items-center justify-center text-white shadow-lg">
            <Coffee className="w-5 h-5" />
          </div>
          <div>
            <span className="font-display font-extrabold text-lg tracking-wider holo-text block leading-none">
              SENJA DISEDUH
            </span>
            <span className="text-[11px] text-cyan-300 font-semibold">
              Executive Admin & POS Command Center
            </span>
          </div>
        </div>

        <button
          onClick={onBackToUser}
          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-2"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Kembali ke Laman Pembeli
        </button>
      </header>

      {/* Center Login Panel */}
      <main className="relative z-10 flex-1 flex items-center justify-center px-4 py-8">
        <div className="w-full max-w-4xl grid md:grid-cols-12 holo-glass-strong rounded-[2.25rem] overflow-hidden border border-white/15">
          {/* Left Executive Info Panel */}
          <div className="md:col-span-5 p-8 bg-gradient-to-br from-fuchsia-950/60 via-indigo-950/60 to-slate-950/80 border-b md:border-b-0 md:border-r border-white/10 flex flex-col justify-between space-y-6">
            <div className="space-y-4">
              <div className="w-12 h-12 rounded-2xl bg-cyan-500/20 border border-cyan-400/40 flex items-center justify-center text-cyan-300">
                <ShieldCheck className="w-6 h-6" />
              </div>
              <h1 className="font-display text-2xl font-extrabold text-white leading-snug">
                Portal Khusus Admin, Kasir & Manager AI
              </h1>
              <p className="text-xs text-slate-300 leading-relaxed">
                Pantau pesanan masuk dari laman pembeli secara real-time, kelola kasir POS, buku kas
                keuangan, stok logistik, reservasi meja, dan laporan Multi-Agent AI.
              </p>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center gap-2.5 text-emerald-300 bg-emerald-500/10 border border-emerald-400/25 rounded-xl px-3.5 py-2.5">
                <Activity className="w-4 h-4 shrink-0" />
                <span>Sinkronisasi Live dengan Laman Pembeli</span>
              </div>
              <div className="flex items-center gap-2.5 text-pink-200 bg-pink-500/10 border border-pink-400/25 rounded-xl px-3.5 py-2.5">
                <Sparkles className="w-4 h-4 shrink-0" />
                <span>Akses Terproteksi Staff & Manager</span>
              </div>
            </div>
          </div>

          {/* Right Form */}
          <div className="md:col-span-7 p-8 sm:p-10 flex flex-col justify-center space-y-6">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-widest text-cyan-300">
                Otorisasi Admin
              </span>
              <h2 className="font-display text-2xl font-bold text-white mt-1">
                Login Administrator
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                Masukkan kredensial admin untuk membuka Command Center.
              </p>
            </div>

            {error && (
              <div className="px-4 py-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200 font-medium">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Username Admin
                </label>
                <div className="relative">
                  <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Masukkan username admin"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Masukkan password admin"
                    className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-10 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-400"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    aria-label="Toggle password visibility"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-3.5 rounded-2xl holo-gradient-bg text-white font-bold text-sm shadow-[0_12px_30px_rgba(56,189,248,0.3)] hover:opacity-95 transition flex items-center justify-center gap-2"
              >
                Masuk Dashboard Admin
                <ArrowRight className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-6 sm:px-10 py-4 text-center text-[11px] text-slate-500">
        © 2026 SENJA DISEDUH • Secure Admin Gateway (`/admin`)
      </footer>
    </div>
  );
}
