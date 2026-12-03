import React, { useState } from 'react';
import {
  Car,
  Home,
  Lightbulb,
  DoorOpen,
  AlertTriangle,
  Truck,
  Disc,
  Zap,
  Flame,
  MessageSquare,
  X,
  Send,
  ShieldCheck,
  AlertCircle
} from 'lucide-react';
import { PublicVehicleLookup, AlertCategory } from '../types/index.js';
import { ALERT_CATEGORIES } from '../utils/alertCategories.js';
import { playAlertSentSound } from '../utils/audio.js';

interface QuickAlertModalProps {
  vehicle: PublicVehicleLookup;
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (alertId: string, category: AlertCategory, note?: string) => void;
}

export const QuickAlertModal: React.FC<QuickAlertModalProps> = ({
  vehicle,
  isOpen,
  onClose,
  onSuccess
}) => {
  const [selectedCategory, setSelectedCategory] = useState<AlertCategory>('BLOCKING_CAR');
  const [customNote, setCustomNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const currentCategoryDef = ALERT_CATEGORIES.find(c => c.id === selectedCategory);
  const isEmergency = selectedCategory === 'EMERGENCY_SAFETY';

  const getCategoryIcon = (id: AlertCategory) => {
    switch (id) {
      case 'BLOCKING_CAR': return <Car className="h-5 w-5" />;
      case 'BLOCKING_ENTRANCE': return <Home className="h-5 w-5" />;
      case 'HEADLIGHTS_ON': return <Lightbulb className="h-5 w-5" />;
      case 'WINDOW_DOOR_OPEN': return <DoorOpen className="h-5 w-5" />;
      case 'POSSIBLE_DAMAGE': return <AlertTriangle className="h-5 w-5" />;
      case 'TOWING_RISK': return <Truck className="h-5 w-5" />;
      case 'FLAT_TIRE': return <Disc className="h-5 w-5" />;
      case 'COLLISION_SEEN': return <Zap className="h-5 w-5" />;
      case 'EMERGENCY_SAFETY': return <Flame className="h-5 w-5" />;
      default: return <MessageSquare className="h-5 w-5" />;
    }
  };

  const handleSendAlert = async () => {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const res = await fetch('/api/alerts/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plateNormalized: vehicle.plateNormalized,
          category: selectedCategory,
          customNote: customNote.trim() || undefined,
          urgency: currentCategoryDef?.urgency || 'normal'
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Bildirim gönderilemedi.');
      }

      playAlertSentSound();
      onSuccess(data.alertId, selectedCategory, customNote.trim() || undefined);
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Bildirim gönderilemedi';
      setErrorMessage(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl my-8">
        {/* Başlık */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Doğrudan Araç Bildirimi
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-plate text-sm font-bold text-white tracking-widest bg-slate-800 px-2 py-0.5 rounded">
                {vehicle.plateDisplay}
              </span>
            </div>
            <h2 className="text-xl font-bold text-white mt-1">Park durumunu seçin</h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
            aria-label="Kapat"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Acil Durum / 112 Bilgilendirme Uyarısı */}
        {isEmergency && (
          <div className="mt-4 p-3.5 rounded-2xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-2.5">
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-rose-200">112 Acil Çağrı Uyarısı</p>
              <p className="mt-0.5 text-rose-300/90 leading-relaxed">
                Plakapp resmi acil çağrı servislerinin (112) yerini ALMAZ. Can ve mal güvenliğine yönelik doğrudan tehlike (yangın, çocuk/hayvan kilitli kalması vb.) varsa vakit kaybetmeden 112&apos;yi arayınız.
              </p>
            </div>
          </div>
        )}

        {/* Hata Uyarısı */}
        {errorMessage && (
          <div className="mt-4 p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* 10 Tek Dokunuş Kategori Listesi */}
        <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[340px] overflow-y-auto pr-1">
          {ALERT_CATEGORIES.map(cat => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`flex items-start gap-3 p-3 text-left rounded-2xl border transition-all ${
                  isSelected
                    ? cat.isEmergency
                      ? 'bg-rose-500/20 border-rose-500/60 shadow-lg shadow-rose-500/10'
                      : 'bg-emerald-500/15 border-emerald-500 shadow-md shadow-emerald-500/10'
                    : 'bg-slate-800/40 border-slate-800 hover:bg-slate-800 hover:border-slate-700'
                }`}
              >
                <div
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                    isSelected
                      ? cat.isEmergency
                        ? 'bg-rose-500 text-white'
                        : 'bg-emerald-500 text-white'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {getCategoryIcon(cat.id)}
                </div>

                <div className="flex-1 min-w-0">
                  <p
                    className={`text-sm font-semibold truncate ${
                      isSelected ? 'text-white' : 'text-slate-200'
                    }`}
                  >
                    {cat.title}
                  </p>
                  <p className="text-xs text-slate-400 truncate mt-0.5">{cat.subtitle}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Opsiyonel Not Ekleme */}
        <div className="mt-4">
          <label htmlFor="custom-note" className="block text-xs font-medium text-slate-400 mb-1.5">
            Kısa detay ekleyin (Opsiyonel)
          </label>
          <input
            id="custom-note"
            type="text"
            value={customNote}
            onChange={e => setCustomNote(e.target.value)}
            maxLength={250}
            placeholder="Örn: Yanınızdaki beyaz Clio'da bekliyorum, garaj no 14"
            className="w-full bg-slate-800/60 border border-slate-700/80 rounded-xl px-3.5 py-2.5 text-sm text-white placeholder:text-slate-500 outline-none focus:border-emerald-500 transition-colors"
          />
        </div>

        {/* Gizlilik Güvencesi ve Gönder Butonu */}
        <div className="mt-5 pt-4 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>Kişisel telefon numaranız kesinlikle karşı tarafa iletilmez.</span>
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={onClose}
              className="w-1/2 sm:w-auto px-4 py-2.5 text-xs font-semibold text-slate-300 hover:text-white bg-slate-800 hover:bg-slate-700 rounded-xl transition-colors"
            >
              Vazgeç
            </button>

            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleSendAlert}
              className={`w-1/2 sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 text-xs font-semibold text-white rounded-xl shadow-lg transition-all active:scale-[0.98] ${
                isEmergency
                  ? 'bg-rose-600 hover:bg-rose-500 shadow-rose-600/20'
                  : 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-600/20'
              } disabled:opacity-50`}
            >
              {isSubmitting ? (
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="h-3.5 w-3.5" />
                  <span>Acil Bildirim Gönder</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
