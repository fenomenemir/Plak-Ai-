import React, { useState, useEffect, useRef } from 'react';
import { Phone, PhoneOff, Mic, MicOff, Volume2, ShieldCheck, Lock } from 'lucide-react';
import { PublicVehicleLookup, CallSession } from '../types/index.js';
import { playRingbackBeep, playNotificationSound } from '../utils/audio.js';

interface PrivateCallModalProps {
  vehicle: PublicVehicleLookup;
  isOpen: boolean;
  onClose: () => void;
}

export const PrivateCallModal: React.FC<PrivateCallModalProps> = ({
  vehicle,
  isOpen,
  onClose
}) => {
  const [callSession, setCallSession] = useState<CallSession | null>(null);
  const [callStatus, setCallStatus] = useState<'initiating' | 'ringing' | 'connected' | 'ended' | 'failed'>('initiating');
  const [callDuration, setCallDuration] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeaker, setIsSpeaker] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const durationTimerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    if (!isOpen) {
      setCallSession(null);
      setCallStatus('initiating');
      setCallDuration(0);
      if (durationTimerRef.current) clearInterval(durationTimerRef.current);
      return;
    }

    let isMounted = true;

    async function startCall() {
      try {
        setCallStatus('initiating');
        setErrorMessage(null);

        const res = await fetch('/api/calls/initiate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            plateNormalized: vehicle.plateNormalized,
            callerSessionId: `caller_${Date.now()}`
          })
        });

        const data = await res.json();
        if (!res.ok) {
          throw new Error(data.error || 'Gizli sesli arama köprüsü başlatılamadı');
        }

        if (isMounted) {
          setCallSession(data.session);
          setCallStatus('ringing');
          playRingbackBeep();

          // Demo ortamında araç sahibinin yanıt vermesini simüle et
          setTimeout(() => {
            if (isMounted) {
              setCallStatus('connected');
              playNotificationSound();
              durationTimerRef.current = setInterval(() => {
                setCallDuration(prev => prev + 1);
              }, 1000);
            }
          }, 3500);
        }
      } catch (err: unknown) {
        if (isMounted) {
          const msg = err instanceof Error ? err.message : 'Sesli köprü bağlantısı kurulamadı';
          setErrorMessage(msg);
          setCallStatus('failed');
        }
      }
    }

    startCall();

    return () => {
      isMounted = false;
      if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    };
  }, [isOpen, vehicle.plateNormalized]);

  const handleEndCall = async () => {
    if (durationTimerRef.current) clearInterval(durationTimerRef.current);
    if (callSession) {
      try {
        await fetch(`/api/calls/${callSession.id}/action`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ action: 'end' })
        });
      } catch {
        // Hata durumunda yut
      }
    }
    setCallStatus('ended');
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  if (!isOpen) return null;

  const formatSeconds = (sec: number) => {
    const mins = Math.floor(sec / 60);
    const secs = sec % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 text-center shadow-2xl overflow-hidden">
        {/* Gizlilik Rozeti */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-medium mb-6">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Şifreli Sesli Köprü · Sıfır Numara Paylaşımı</span>
        </div>

        {/* Hedef Araç Plakası */}
        <div className="mb-6">
          <div className="inline-block px-4 py-2 bg-slate-950 border border-slate-800 rounded-2xl shadow-inner">
            <span className="font-plate text-2xl font-black text-white tracking-widest">
              {vehicle.plateDisplay}
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-2">Araç Sahibi · Gizli Sesli İletişim Kanalı</p>
        </div>

        {/* Ses Dalgaları / Çalma Animasyonu */}
        <div className="my-8 flex items-center justify-center">
          <div className="relative flex items-center justify-center">
            {callStatus === 'connected' && (
              <>
                <div className="absolute h-36 w-36 rounded-full bg-emerald-500/20 animate-ping" />
                <div className="absolute h-28 w-28 rounded-full bg-emerald-500/30 animate-pulse" />
              </>
            )}
            {callStatus === 'ringing' && (
              <div className="absolute h-28 w-28 rounded-full bg-blue-500/20 animate-pulse" />
            )}

            <div
              className={`relative z-10 flex h-24 w-24 items-center justify-center rounded-full border-2 transition-all ${
                callStatus === 'connected'
                  ? 'bg-emerald-500/20 border-emerald-400 text-emerald-400 shadow-lg shadow-emerald-500/20'
                  : callStatus === 'ringing'
                  ? 'bg-blue-500/20 border-blue-400 text-blue-400'
                  : callStatus === 'failed'
                  ? 'bg-rose-500/20 border-rose-400 text-rose-400'
                  : 'bg-slate-800 border-slate-700 text-slate-300'
              }`}
            >
              <Phone className="h-10 w-10 animate-bounce" />
            </div>
          </div>
        </div>

        {/* Arama Durumu & Sayaç */}
        <div className="mb-6">
          {callStatus === 'initiating' && (
            <p className="text-sm font-medium text-slate-300 animate-pulse">
              Sanal sesli köprü kuruluyor...
            </p>
          )}
          {callStatus === 'ringing' && (
            <p className="text-base font-semibold text-blue-400 animate-pulse">
              Araç sahibi aranıyor...
            </p>
          )}
          {callStatus === 'connected' && (
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Bağlandı
              </p>
              <p className="text-2xl font-mono font-bold text-white mt-1 tabular-nums">
                {formatSeconds(callDuration)}
              </p>
            </div>
          )}
          {callStatus === 'ended' && (
            <p className="text-sm font-semibold text-slate-400">Görüşme Sonlandırıldı</p>
          )}
          {callStatus === 'failed' && (
            <p className="text-xs text-rose-400 bg-rose-500/10 p-2.5 rounded-xl border border-rose-500/20">
              {errorMessage || 'Arama gerçekleştirilemedi.'}
            </p>
          )}
        </div>

        {/* Sanal Köprü Detayları */}
        {callSession && (
          <div className="mb-6 px-3.5 py-2 rounded-xl bg-slate-950/60 border border-slate-800 text-[11px] text-slate-400 flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <Lock className="h-3 w-3 text-emerald-400" />
              <span>Köprü ID: {callSession.relayBridgeId}</span>
            </span>
            <span className="text-emerald-400 font-medium">Numaralar Maskeli</span>
          </div>
        )}

        {/* Arama Butonları */}
        <div className="flex items-center justify-center gap-4 pt-2">
          {callStatus === 'connected' && (
            <>
              <button
                type="button"
                onClick={() => setIsMuted(!isMuted)}
                className={`p-3.5 rounded-2xl border transition-all ${
                  isMuted
                    ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
                title={isMuted ? 'Mikrofonu Aç' : 'Sessize Al'}
              >
                {isMuted ? <MicOff className="h-5 w-5" /> : <Mic className="h-5 w-5" />}
              </button>

              <button
                type="button"
                onClick={() => setIsSpeaker(!isSpeaker)}
                className={`p-3.5 rounded-2xl border transition-all ${
                  isSpeaker
                    ? 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
                    : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                }`}
                title={isSpeaker ? 'Hoparlör Açık' : 'Hoparlör Kapalı'}
              >
                <Volume2 className="h-5 w-5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={handleEndCall}
            className="flex items-center gap-2 px-6 py-3.5 rounded-2xl bg-rose-600 hover:bg-rose-500 text-white font-semibold text-sm shadow-lg shadow-rose-600/30 active:scale-[0.98] transition-all"
          >
            <PhoneOff className="h-5 w-5" />
            <span>Görüşmeyi Kapat</span>
          </button>
        </div>
      </div>
    </div>
  );
};
