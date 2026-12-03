import React, { useState, useEffect } from 'react';
import {
  Bell,
  Phone,
  MessageSquare,
  ShieldCheck,
  CheckCircle2,
  Clock,
  AlertCircle,
  Flag
} from 'lucide-react';
import { PublicVehicleLookup, AlertCategory } from '../types/index.js';
import { QuickAlertModal } from './QuickAlertModal.js';
import { PrivateCallModal } from './PrivateCallModal.js';
import { PrivateChatModal } from './PrivateChatModal.js';
import { playNotificationSound } from '../utils/audio.js';

interface VehicleContactViewProps {
  vehicle: PublicVehicleLookup;
  onReset: () => void;
  onOpenReportAbuse: (plate: string) => void;
}

export const VehicleContactView: React.FC<VehicleContactViewProps> = ({
  vehicle,
  onReset,
  onOpenReportAbuse
}) => {
  const [isAlertModalOpen, setIsAlertModalOpen] = useState(false);
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [isChatModalOpen, setIsChatModalOpen] = useState(false);

  const [activeAlertId, setActiveAlertId] = useState<string | null>(null);
  const [, setAlertCategory] = useState<AlertCategory | null>(null);
  const [ownerResponse, setOwnerResponse] = useState<string | null>(null);
  const [ownerRespondedAt, setOwnerRespondedAt] = useState<string | null>(null);
  const [alertSentTime, setAlertSentTime] = useState<string | null>(null);

  // Aktif bildirim gönderildiyse araç sahibi yanıtını kontrol et
  useEffect(() => {
    if (!activeAlertId) return;

    let isMounted = true;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(`/api/alerts/${activeAlertId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.ownerResponse && isMounted) {
            playNotificationSound();
            setOwnerResponse(data.ownerResponse);
            setOwnerRespondedAt(data.ownerRespondedAt || new Date().toISOString());
          }
        }
      } catch {
        // Devam et
      }
    }, 2000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [activeAlertId]);

  const handleAlertSuccess = (alertId: string, category: AlertCategory) => {
    setIsAlertModalOpen(false);
    setActiveAlertId(alertId);
    setAlertCategory(category);
    setAlertSentTime(new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  };

  return (
    <div className="w-full max-w-xl mx-auto px-4 py-6 animate-fade-in">
      {/* Başka araç arama butonu */}
      <button
        onClick={onReset}
        className="text-xs font-medium text-slate-400 hover:text-emerald-400 mb-4 inline-flex items-center gap-1 transition-colors"
      >
        ← Başka bir araç plakası ara
      </button>

      {/* Ana Araç İletişim Kartı */}
      <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-48 h-48 bg-emerald-500/5 rounded-full blur-3xl pointer-events-none" />

        {/* Plaka Görseli */}
        <div className="flex flex-col items-center text-center">
          <div className="flex items-center rounded-2xl bg-white border-2 border-slate-300 dark:border-slate-700 shadow-xl overflow-hidden mb-4">
            <div className="flex flex-col items-center justify-between w-10 h-14 py-1 bg-blue-700 text-white font-bold select-none shrink-0">
              <span className="text-[8px]">★</span>
              <span className="font-plate text-xs font-black">TR</span>
            </div>
            <div className="px-5 py-2 bg-white text-slate-950 font-plate text-2xl sm:text-3xl font-black tracking-widest">
              {vehicle.plateDisplay}
            </div>
          </div>

          {/* Doğrulama Durumu */}
          <div className="flex items-center gap-2 mt-1">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
              <span>{vehicle.verificationBadge === 'verified' ? 'Doğrulanmış Araç' : 'Kayıtlı Araç'}</span>
            </span>

            <span className="text-xs text-slate-500">·</span>
            <span className="text-xs text-slate-400">İletişime Hazır</span>
          </div>

          {/* Gizlilik Güvencesi Metni */}
          <p className="text-xs text-slate-400 mt-3 max-w-md text-center leading-relaxed">
            Bu araç gizli bildirim alabilir. Araç sahibinin cep telefonu numarası, adı, soyadı ve kişisel bilgileri tamamen gizlidir.
          </p>
        </div>

        {/* Gönderilen Bildirim Durum Kartı */}
        {activeAlertId && (
          <div className="mt-6 p-4 rounded-2xl bg-emerald-950/30 border border-emerald-500/30 transition-all animate-fade-in">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-ping" />
                <p className="text-xs font-bold uppercase tracking-wider text-emerald-400">
                  Bildirim Araç Sahibine İletildi
                </p>
              </div>
              <span className="text-[11px] text-slate-400 font-mono tabular-nums">
                {alertSentTime}
              </span>
            </div>

            <p className="text-sm text-slate-200 mt-1">
              Park bildiriminiz araç sahibinin cihazına anlık iletildi.
            </p>

            {/* Araç Sahibi Hızlı Yanıt Kartı */}
            {ownerResponse ? (
              <div className="mt-3 p-3.5 rounded-xl bg-emerald-500/15 border border-emerald-500/40 text-emerald-100 animate-fade-in">
                <div className="flex items-center justify-between text-xs text-emerald-400 font-semibold mb-1">
                  <span>🚗 Araç Sahibi Yanıtı:</span>
                  <span className="text-[10px] text-emerald-400/80">
                    {ownerRespondedAt ? new Date(ownerRespondedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Şimdi'}
                  </span>
                </div>
                <p className="text-base font-bold text-white tracking-wide">
                  &ldquo;{ownerResponse}&rdquo;
                </p>
              </div>
            ) : (
              <div className="mt-3 flex items-center gap-2 text-xs text-slate-400 bg-slate-900/60 p-2.5 rounded-xl border border-slate-800">
                <Clock className="h-4 w-4 text-emerald-400 animate-spin" />
                <span>Araç sahibinin hızlı yanıtı bekleniyor (&quot;Geliyorum - 2 dakika&quot;)...</span>
              </div>
            )}

            {/* Bildirim Sonrası Eylemler */}
            <div className="mt-3 pt-3 border-t border-emerald-500/20 flex gap-2">
              <button
                onClick={() => setIsChatModalOpen(true)}
                className="flex-1 py-2 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
              >
                <MessageSquare className="h-3.5 w-3.5" />
                <span>Sohbeti Aç</span>
              </button>

              {vehicle.acceptsCalls && (
                <button
                  onClick={() => setIsCallModalOpen(true)}
                  className="flex-1 py-2 px-3 rounded-xl bg-emerald-600/30 hover:bg-emerald-600/40 border border-emerald-500/40 text-emerald-300 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>Sahibi Gizli Ara</span>
                </button>
              )}
            </div>
          </div>
        )}

        {/* 3 Temel İletişim Eylemi */}
        <div className="mt-6 space-y-3">
          {/* Eylem 1: Acil Bildirim Gönder */}
          <button
            onClick={() => setIsAlertModalOpen(true)}
            className="w-full flex items-center justify-between p-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base shadow-xl shadow-emerald-700/25 active:scale-[0.99] transition-all group"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/20 text-white group-hover:scale-105 transition-transform">
                <Bell className="h-5 w-5" />
              </div>
              <div className="text-left">
                <div className="leading-tight">Acil Bildirim Gönder</div>
                <div className="text-xs text-emerald-100/80 font-normal mt-0.5">
                  Çıkış engeli, garaj önü, far açık veya çekici uyarısı
                </div>
              </div>
            </div>
            <span className="text-xs bg-black/20 px-2.5 py-1 rounded-lg">Anlık</span>
          </button>

          {/* Eylem 2: Araç Sahibini Gizli Ara */}
          <button
            onClick={() => setIsCallModalOpen(true)}
            disabled={!vehicle.acceptsCalls}
            className={`w-full flex items-center justify-between p-4 rounded-2xl border font-bold text-sm transition-all ${
              vehicle.acceptsCalls
                ? 'bg-slate-800/80 hover:bg-slate-800 border-slate-700 text-white hover:border-slate-600 active:scale-[0.99]'
                : 'bg-slate-900/50 border-slate-800/50 text-slate-500 cursor-not-allowed'
            }`}
          >
            <div className="flex items-center gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  vehicle.acceptsCalls ? 'bg-slate-700 text-emerald-400' : 'bg-slate-800 text-slate-600'
                }`}
              >
                <Phone className="h-4 w-4" />
              </div>
              <div className="text-left">
                <div>Araç Sahibini Gizli Ara</div>
                <div className="text-xs font-normal text-slate-400">
                  {vehicle.acceptsCalls
                    ? 'Numaranız görünmeden doğrudan arayın'
                    : vehicle.reasonUnavailable || 'Sesli arama şu anda kapalı'}
                </div>
              </div>
            </div>
            <span className="text-[11px] text-emerald-400 font-semibold">Korumalı</span>
          </button>

          {/* Eylem 3: Özel Mesaj Gönder */}
          <button
            onClick={() => {
              if (!activeAlertId) {
                setIsAlertModalOpen(true);
              } else {
                setIsChatModalOpen(true);
              }
            }}
            className="w-full flex items-center justify-between p-3.5 rounded-2xl bg-slate-800/40 hover:bg-slate-800/80 border border-slate-800 text-slate-300 hover:text-white transition-all text-xs font-semibold"
          >
            <div className="flex items-center gap-2.5">
              <MessageSquare className="h-4 w-4 text-slate-400" />
              <span>Özel Mesaj Gönder</span>
            </div>
            <span className="text-[11px] text-slate-500">2 Yönlü Sohbet</span>
          </button>
        </div>

        {/* Alt Güvenlik & 112 Bağlantısı */}
        <div className="mt-6 pt-4 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
            <span>Anti-Stalking Kalkanı Devrede</span>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={() => onOpenReportAbuse(vehicle.plateNormalized)}
              className="hover:text-slate-400 transition-colors inline-flex items-center gap-1"
            >
              <Flag className="h-3 w-3" />
              <span>Kötüye Kullanım Bildir</span>
            </button>
            <span>·</span>
            <a
              href="tel:112"
              className="text-amber-500/80 hover:text-amber-400 transition-colors inline-flex items-center gap-1"
            >
              <AlertCircle className="h-3 w-3" />
              <span>Acil: 112</span>
            </a>
          </div>
        </div>
      </div>

      {/* Modallar */}
      <QuickAlertModal
        vehicle={vehicle}
        isOpen={isAlertModalOpen}
        onClose={() => setIsAlertModalOpen(false)}
        onSuccess={handleAlertSuccess}
      />

      <PrivateCallModal
        vehicle={vehicle}
        isOpen={isCallModalOpen}
        onClose={() => setIsCallModalOpen(false)}
      />

      {activeAlertId && (
        <PrivateChatModal
          vehicle={vehicle}
          alertId={activeAlertId}
          isOpen={isChatModalOpen}
          onClose={() => setIsChatModalOpen(false)}
          senderRole="stranger"
        />
      )}
    </div>
  );
};
