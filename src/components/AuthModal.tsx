import React, { useState } from 'react';
import { X, ShieldCheck } from 'lucide-react';
import { UserSession } from '../types/index.js';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (session: UserSession) => void;
}

export const AuthModal: React.FC<AuthModalProps> = ({ isOpen, onClose, onSuccess }) => {
  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [phone, setPhone] = useState('+90 532 100 2030');
  const [otpCode, setOtpCode] = useState('');
  const [mockHint, setMockHint] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/request-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Doğrulama SMS kodu gönderilemedi');

      setMockHint(data.mockCode);
      setOtpCode(data.mockCode || ''); // Test için otomatik doldur
      setStep('otp');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Kod gönderilirken hata oluştu');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setError(null);

    try {
      const res = await fetch('/api/auth/verify-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, code: otpCode })
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Geçersiz doğrulama kodu');

      onSuccess(data.user);
      onClose();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Doğrulama başarısız oldu');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Araç Sahibi Girişi
            </span>
            <h3 className="text-lg font-bold text-white mt-0.5">
              {step === 'phone' ? 'Giriş Yap / Kayıt Ol' : 'SMS Kodunu Girin'}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
            {error}
          </div>
        )}

        {step === 'phone' ? (
          <form onSubmit={handleRequestOtp} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Cep Telefonu Numaranız
              </label>
              <div className="relative">
                <input
                  type="tel"
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+90 5XX XXX XX XX"
                  required
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-sm text-white placeholder:text-slate-500 outline-none focus:border-emerald-500 transition-colors"
                />
              </div>
              <p className="text-[11px] text-slate-500 mt-1.5 flex items-center gap-1.5">
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
                <span>Telefon numaranız plakanızı sorgulayan kişilere ASLA gösterilmez.</span>
              </p>
            </div>

            <button
              type="submit"
              disabled={isSubmitting || phone.length < 8}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-700/20 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {isSubmitting ? 'Doğrulama kodu gönderiliyor...' : 'Telefon ile Devam Et'}
            </button>
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                6 Haneli SMS Doğrulama Kodu
              </label>
              <input
                type="text"
                value={otpCode}
                onChange={e => setOtpCode(e.target.value)}
                maxLength={6}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 text-center text-xl font-mono tracking-widest text-white outline-none focus:border-emerald-500"
              />
              {mockHint && (
                <p className="text-xs text-emerald-400 mt-2 text-center bg-emerald-500/10 p-2 rounded-lg">
                  Test SMS Kodu: <strong className="font-mono">{mockHint}</strong> (kolay test için dolduruldu)
                </p>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting || otpCode.length < 4}
              className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-700/20 transition-all active:scale-[0.98] disabled:opacity-50"
            >
              {isSubmitting ? 'Doğrulanıyor...' : 'Doğrula ve Panele Gir'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
