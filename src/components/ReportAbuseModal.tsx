import React, { useState } from 'react';
import { X, Flag, CheckCircle2 } from 'lucide-react';

interface ReportAbuseModalProps {
  plate: string;
  isOpen: boolean;
  onClose: () => void;
}

export const ReportAbuseModal: React.FC<ReportAbuseModalProps> = ({ plate, isOpen, onClose }) => {
  const [reason, setReason] = useState('repeated_harassment');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      await fetch('/api/reports/abuse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plateNormalized: plate,
          reason,
          details
        })
      });
      setIsSubmitted(true);
      setTimeout(() => {
        setIsSubmitted(false);
        onClose();
      }, 1500);
    } catch {
      // Hata durumu
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Flag className="h-4 w-4 text-amber-400" />
            <h3 className="text-base font-bold text-white">Kötüye Kullanım / Taciz Bildir</h3>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-xl">
            <X className="h-5 w-5" />
          </button>
        </div>

        {isSubmitted ? (
          <div className="my-8 text-center">
            <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-2" />
            <p className="text-sm font-bold text-white">Bildirim Güvenlik İncelemesine Alındı</p>
            <p className="text-xs text-slate-400 mt-1">
              Topluluk güvenliğini koruduğunuz için teşekkür ederiz.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Araç Plakası
              </label>
              <input
                type="text"
                disabled
                value={plate}
                className="w-full bg-slate-950 border border-slate-800 rounded-xl px-3.5 py-2 text-xs font-plate font-bold text-white"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">İhlal Türü</label>
              <select
                value={reason}
                onChange={e => setReason(e.target.value)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-500"
              >
                <option value="repeated_harassment">Sürekli Spam / Rahatsız Edici Bildirim</option>
                <option value="fraudulent_claim">Gerçek Dışı Engel Bildirimi</option>
                <option value="inappropriate_language">Uygunsuz / Hakaret İçerikli Mesaj</option>
                <option value="commercial_spam">Reklam ve Ticari İleti</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-400 mb-1.5">
                Açıklama (Opsiyonel)
              </label>
              <textarea
                value={details}
                onChange={e => setDetails(e.target.value)}
                rows={3}
                placeholder="Yaşanan durumu kısaca özetleyin..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-xs text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
              />
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-400 hover:text-white"
              >
                Vazgeç
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-semibold text-xs transition-colors"
              >
                {isSubmitting ? 'Gönderiliyor...' : 'Bildirimi İlet'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
