import React, { useState, useEffect } from 'react';
import {
  Coffee, Mail, Phone, Lock, User, Eye, EyeOff,
  Sparkles, ArrowRight, CheckCircle2, ShieldCheck,
  MessageCircle, ExternalLink, RefreshCw, Link2
} from 'lucide-react';

export default function UserAuthScreen({
  onLogin,
  onRegister,
  onResendActivation,
  onActivateToken,
  activationNotice,
  prefillIdentifier,
  onNavigateAdmin
}) {
  const [mode, setMode] = useState('login'); // 'login' | 'register' | 'pending_activation'
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [identifier, setIdentifier] = useState(prefillIdentifier || '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [unverifiedUserEmail, setUnverifiedUserEmail] = useState('');
  const [pendingActivationInfo, setPendingActivationInfo] = useState(null);

  useEffect(() => {
    if (prefillIdentifier) {
      setIdentifier(prefillIdentifier);
      setMode('login');
    }
  }, [prefillIdentifier]);

  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;
  const passwordsMismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setUnverifiedUserEmail('');

    if (mode === 'register') {
      if (!name.trim() || !phone.trim() || !email.trim() || !password) {
        setError('Nama lengkap, nomor WhatsApp, email, dan password wajib diisi.');
        return;
      }
      if (password.length < 6) {
        setError('Password minimal 6 karakter.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Password dan Konfirmasi Password tidak sama. Silakan periksa kembali.');
        return;
      }

      setIsSubmitting(true);
      const res = await onRegister({
        name: name.trim(),
        phone: phone.trim(),
        email: email.trim().toLowerCase(),
        password
      });
      setIsSubmitting(false);

      if (!res.ok) {
        setError(res.message);
        return;
      }

      setPendingActivationInfo(res);
      setPassword('');
      setConfirmPassword('');
      setMode('pending_activation');
      return;
    }

    // Login Mode
    if (!identifier.trim() || !password) {
      setError('Masukkan email atau nomor telepon beserta password.');
      return;
    }
    const res = onLogin(identifier.trim(), password);
    if (!res.ok) {
      setError(res.message);
      if (res.needsActivation && res.email) {
        setUnverifiedUserEmail(res.email);
      }
    }
  };

  const handleResend = async (targetIdentifier) => {
    setIsSubmitting(true);
    const res = await onResendActivation(targetIdentifier);
    setIsSubmitting(false);
    if (res.ok) {
      setPendingActivationInfo(res);
      setError('');
      setUnverifiedUserEmail('');
      setMode('pending_activation');
    } else {
      setError(res.message);
    }
  };

  const handleClickActivationLink = () => {
    if (!pendingActivationInfo?.activationToken) return;
    const activated = onActivateToken(pendingActivationInfo.activationToken);
    if (activated.ok) {
      setPendingActivationInfo(null);
      setIdentifier(activated.email || '');
      setPassword('');
      setMode('login');
    }
  };

  const fillDemoUser = () => {
    setMode('login');
    setIdentifier('nadia@senjadiseduh.id');
    setPassword('password123');
    setError('');
    setUnverifiedUserEmail('');
  };

  return (
    <div className="min-h-screen w-full senja-grid-bg relative flex flex-col justify-between overflow-hidden">
      {/* Ambient Full-Screen Glows */}
      <div className="absolute -top-40 -left-32 w-[520px] h-[520px] rounded-full bg-fuchsia-600/20 blur-[130px] pointer-events-none" />
      <div className="absolute -bottom-40 -right-32 w-[560px] h-[560px] rounded-full bg-cyan-500/20 blur-[130px] pointer-events-none" />

      {/* Minimal Top Bar */}
      <header className="relative z-10 w-full px-6 sm:px-10 py-5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl holo-gradient-bg flex items-center justify-center text-white shadow-lg animate-pulse-glow">
            <Coffee className="w-6 h-6" />
          </div>
          <div>
            <span className="font-display font-extrabold text-xl tracking-wider holo-text block leading-none">
              SENJA DISEDUH
            </span>
            <span className="text-[11px] text-slate-400 italic">
              “Sejenak nikmati senja sambil nyeduh kopi”
            </span>
          </div>
        </div>

        <button
          onClick={onNavigateAdmin}
          className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-semibold text-slate-300 hover:text-white transition flex items-center gap-2"
        >
          <ShieldCheck className="w-4 h-4 text-cyan-300" />
          Portal Staff & Admin
        </button>
      </header>

      {/* Main Full-Screen Split Layout */}
      <main className="relative z-10 flex-1 w-full px-6 sm:px-10 lg:px-16 py-6 flex items-center">
        <div className="w-full max-w-7xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
          {/* Left Hero Showcase */}
          <div className="lg:col-span-7 space-y-7">
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/10 border border-pink-400/30 text-xs font-semibold text-pink-200">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              Member & Customer Experience Portal
            </div>

            <h1 className="font-display text-4xl sm:text-5xl xl:text-6xl font-extrabold leading-tight tracking-tight">
              Nikmati Racikan Kopi & Kuliner{' '}
              <span className="holo-text">Tiga Benua</span> di Jam Senja
            </h1>

            <p className="text-slate-300 text-sm sm:text-base max-w-2xl leading-relaxed">
              Buat akun member Senja Diseduh dengan verifikasi WhatsApp instan untuk memesan
              langsung dari 73 menu pilihan, mengumpulkan poin <strong className="text-pink-300">Membership</strong>,
              memantau riwayat pesanan real-time, serta reservasi meja Rooftop Senja.
            </p>

            <div className="grid sm:grid-cols-3 gap-4 pt-2 max-w-2xl">
              <div className="holo-glass rounded-2xl p-4 space-y-1.5">
                <div className="text-xl">📲🔐</div>
                <div className="font-display font-bold text-sm text-white">Aktivasi via WhatsApp</div>
                <p className="text-[11px] text-slate-400">Link aktivasi otomatis dikirim ke nomor WA terdaftar</p>
              </div>
              <div className="holo-glass rounded-2xl p-4 space-y-1.5">
                <div className="text-xl">💳⚡</div>
                <div className="font-display font-bold text-sm text-white">Pembayaran Fleksibel</div>
                <p className="text-[11px] text-slate-400">QRIS Instant, Bank Virtual Account & Cash Kasir</p>
              </div>
              <div className="holo-glass rounded-2xl p-4 space-y-1.5">
                <div className="text-xl">👑🌅</div>
                <div className="font-display font-bold text-sm text-white">Senja Membership</div>
                <p className="text-[11px] text-slate-400">Poin loyalitas, diskon member & reservasi VIP</p>
              </div>
            </div>
          </div>

          {/* Right Auth Card */}
          <div className="lg:col-span-5">
            <div className="holo-glass-strong rounded-[2rem] p-7 sm:p-9 space-y-5 border border-white/15">
              {/* Pending WhatsApp Activation Screen */}
              {mode === 'pending_activation' && pendingActivationInfo ? (
                <div className="space-y-5">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                      <MessageCircle className="w-6 h-6" />
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                        {pendingActivationInfo.deliveryMode === 'whatsapp_cloud_api'
                          ? 'Terkirim via WhatsApp Cloud API'
                          : 'Notifikasi WhatsApp Dikirim'}
                      </span>
                      <h2 className="font-display text-xl font-bold text-white">
                        Aktivasi Akun via WhatsApp
                      </h2>
                    </div>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed">
                    Link aktivasi sudah dikirim ke nomor WhatsApp{' '}
                    <strong className="text-cyan-300">{pendingActivationInfo.phone}</strong>.
                    Klik link aktivasi di bawah ini agar akun Anda aktif dan bisa digunakan untuk login.
                  </p>

                  {/* Simulated / Live WhatsApp Notification Card */}
                  <div className="rounded-2xl bg-[#0d1f18] border border-emerald-500/35 p-4 space-y-3 text-xs">
                    <div className="flex items-center justify-between text-[11px] text-emerald-300 font-bold border-b border-emerald-500/20 pb-2">
                      <span className="flex items-center gap-1.5">
                        <MessageCircle className="w-3.5 h-3.5" /> WhatsApp — SENJA DISEDUH Official
                      </span>
                      <span className="text-slate-400 font-normal">Baru saja</span>
                    </div>

                    <p className="text-slate-200 whitespace-pre-line leading-relaxed text-[11px]">
                      {pendingActivationInfo.waMessage}
                    </p>

                    <button
                      type="button"
                      onClick={handleClickActivationLink}
                      className="w-full py-2.5 px-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 transition shadow-lg"
                    >
                      <Link2 className="w-4 h-4" />
                      Klik Link Aktivasi Akun Sekarang
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-xs">
                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => handleResend(pendingActivationInfo.email)}
                      className="px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 font-semibold flex items-center gap-1.5 transition"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSubmitting ? 'animate-spin' : ''}`} />
                      Kirim Ulang WA
                    </button>

                    {pendingActivationInfo.waUrl && (
                      <a
                        href={pendingActivationInfo.waUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="px-3.5 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/30 text-emerald-300 font-semibold flex items-center gap-1.5 transition"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Buka di WhatsApp
                      </a>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setMode('login');
                      setIdentifier(pendingActivationInfo.email || '');
                    }}
                    className="w-full py-2.5 rounded-xl bg-white/5 hover:bg-white/10 text-xs font-semibold text-slate-300 hover:text-white transition"
                  >
                    Kembali ke Halaman Login
                  </button>
                </div>
              ) : (
                <>
                  {/* Toggle Login / Register */}
                  <div className="grid grid-cols-2 gap-2 bg-black/40 p-1.5 rounded-2xl border border-white/10">
                    <button
                      type="button"
                      onClick={() => {
                        setMode('login');
                        setError('');
                        setUnverifiedUserEmail('');
                      }}
                      className={`py-2.5 rounded-xl text-xs font-bold transition ${
                        mode === 'login' ? 'holo-gradient-bg text-white shadow-lg' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Masuk Akun
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setMode('register');
                        setError('');
                        setUnverifiedUserEmail('');
                      }}
                      className={`py-2.5 rounded-xl text-xs font-bold transition ${
                        mode === 'register' ? 'holo-gradient-bg text-white shadow-lg' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      Buat Akun Baru
                    </button>
                  </div>

                  <div>
                    <h2 className="font-display text-2xl font-bold text-white">
                      {mode === 'login' ? 'Selamat Datang Kembali' : 'Registrasi Member Baru'}
                    </h2>
                    <p className="text-xs text-slate-400 mt-1">
                      {mode === 'login'
                        ? 'Masuk dengan email atau nomor WhatsApp yang sudah aktif.'
                        : 'Lengkapi data & konfirmasi password. Link aktivasi akan dikirim ke WhatsApp Anda.'}
                    </p>
                  </div>

                  {activationNotice && mode === 'login' && (
                    <div className="px-4 py-3 rounded-2xl bg-emerald-500/15 border border-emerald-400/40 text-xs text-emerald-200 font-medium flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{activationNotice}</span>
                    </div>
                  )}

                  {error && (
                    <div className="px-4 py-3 rounded-2xl bg-rose-500/15 border border-rose-400/40 text-xs text-rose-200 font-medium space-y-2">
                      <div>{error}</div>
                      {unverifiedUserEmail && (
                        <button
                          type="button"
                          onClick={() => handleResend(unverifiedUserEmail)}
                          className="px-3 py-1.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 font-bold text-[11px] flex items-center gap-1.5 hover:bg-emerald-500/30 transition"
                        >
                          <MessageCircle className="w-3.5 h-3.5" />
                          Kirim / Buka Link Aktivasi WhatsApp
                        </button>
                      )}
                    </div>
                  )}

                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    {mode === 'register' ? (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1">
                            Nama Lengkap <span className="text-pink-400">*</span>
                          </label>
                          <div className="relative">
                            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              required
                              value={name}
                              onChange={(e) => setName(e.target.value)}
                              placeholder="Contoh: Desyka Widya"
                              className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1">
                            Nomor Telepon / WhatsApp <span className="text-pink-400">*</span>
                          </label>
                          <div className="relative">
                            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="tel"
                              required
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="0812xxxxxxxx (untuk link aktivasi WA)"
                              className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-slate-300 mb-1">
                            Email Aktif <span className="text-pink-400">*</span>
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="email"
                              required
                              value={email}
                              onChange={(e) => setEmail(e.target.value)}
                              placeholder="nama@email.com"
                              className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
                            />
                          </div>
                        </div>
                      </>
                    ) : (
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1.5">
                          Email atau Nomor WhatsApp
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            required
                            value={identifier}
                            onChange={(e) => setIdentifier(e.target.value)}
                            placeholder="nadia@senjadiseduh.id atau 0812..."
                            className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
                          />
                        </div>
                      </div>
                    )}

                    <div>
                      <label className="block text-xs font-medium text-slate-300 mb-1">
                        Password <span className="text-pink-400">*</span>
                      </label>
                      <div className="relative">
                        <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                        <input
                          type={showPassword ? 'text' : 'password'}
                          required
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Minimal 6 karakter"
                          className="w-full bg-white/5 border border-white/15 rounded-2xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-pink-400"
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

                    {mode === 'register' && (
                      <div>
                        <label className="block text-xs font-medium text-slate-300 mb-1">
                          Konfirmasi Password <span className="text-pink-400">*</span>
                        </label>
                        <div className="relative">
                          <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type={showConfirmPassword ? 'text' : 'password'}
                            required
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            placeholder="Ketik ulang password Anda"
                            className={`w-full bg-white/5 border rounded-2xl pl-10 pr-10 py-2.5 text-xs text-white placeholder-slate-500 focus:outline-none ${
                              passwordsMismatch
                                ? 'border-rose-400 focus:border-rose-400'
                                : passwordsMatch
                                ? 'border-emerald-400 focus:border-emerald-400'
                                : 'border-white/15 focus:border-pink-400'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                            aria-label="Toggle confirm password visibility"
                          >
                            {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                          </button>
                        </div>
                        {passwordsMismatch && (
                          <p className="text-[11px] text-rose-300 mt-1">Password belum cocok.</p>
                        )}
                        {passwordsMatch && (
                          <p className="text-[11px] text-emerald-300 mt-1">✓ Password cocok.</p>
                        )}
                      </div>
                    )}

                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3.5 rounded-2xl holo-gradient-bg text-white font-bold text-sm shadow-[0_12px_30px_rgba(236,72,153,0.35)] hover:opacity-95 disabled:opacity-50 transition flex items-center justify-center gap-2"
                    >
                      {isSubmitting
                        ? 'Mengirim Link Aktivasi ke WhatsApp...'
                        : mode === 'login'
                        ? 'Masuk ke Senja Diseduh'
                        : 'Daftar & Kirim Link Aktivasi WA'}
                      <ArrowRight className="w-4 h-4" />
                    </button>
                  </form>

                  {mode === 'login' && (
                    <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                      <span className="text-slate-400 flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        Ingin coba cepat?
                      </span>
                      <button
                        type="button"
                        onClick={fillDemoUser}
                        className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-pink-200 font-semibold transition"
                      >
                        Isi Akun Demo
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <footer className="relative z-10 px-6 sm:px-10 py-4 text-center sm:text-left text-[11px] text-slate-500 flex flex-col sm:flex-row justify-between items-center gap-2">
        <span>© 2026 SENJA DISEDUH — Coffee & Culinary Experience</span>
        <span>Terintegrasi Real-Time dengan Kasir, Logistik & WhatsApp Cloud API</span>
      </footer>
    </div>
  );
}
