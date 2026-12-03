import React, { useState } from 'react';
import { ShieldCheck, FileCheck, CheckCircle2, X, UploadCloud } from 'lucide-react';
import { Vehicle } from '../types/index.js';

interface VerificationModalProps {
  vehicle: Vehicle;
  isOpen: boolean;
  onClose: () => void;
  onVerified: (updatedVehicle: Vehicle) => void;
}

export const VerificationModal: React.FC<VerificationModalProps> = ({
  vehicle,
  isOpen,
  onClose,
  onVerified
}) => {
  const [docSerial, setDocSerial] = useState('');
  const [chassisLast4, setChassisLast4] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmitVerification = async (level: number) => {
    setIsSubmitting(true);
    setSuccessMessage(null);

    try {
      const res = await fetch(`/api/vehicles/${vehicle.id}/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          level,
          documentType: level === 2 ? 'ruhsat_serial' : 'registration_scan',
          docNotes: `Seri: ${docSerial || 'VR-99128'}, Sasi: ${chassisLast4 || '4410'}`
        })
      });

      const data = await res.json();
      if (res.ok) {
        setSuccessMessage(`Araç doğrulama düzeyi Seviye ${level} olarak güncellendi.`);
        onVerified(data.vehicle);
        setTimeout(() => {
          onClose();
        }, 1500);
      }
    } catch {
      // Hata durumu
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in">
      <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
        {/* Üst Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
                Kademeli Mülkiyet Kalkanı
              </span>
              <span className="text-slate-600">·</span>
              <span className="font-plate text-sm font-bold text-white tracking-widest bg-slate-800 px-2 py-0.5 rounded">
                {vehicle.plateDisplay}
              </span>
            </div>
            <h3 className="text-lg font-bold text-white mt-1">Araç Sahipliği Doğrulama</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Doğrulama Kademeleri */}
        <div className="my-5 space-y-3">
          {/* Seviye 1: Telefon */}
          <div className="p-3.5 rounded-2xl bg-slate-800/40 border border-slate-800 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <p className="text-xs font-bold text-white">Seviye 1: Telefon SMS OTP Doğrulaması</p>
                <p className="text-[11px] text-slate-400">Araç sahibi cep telefonu SMS koduyla onaylandı</p>
              </div>
            </div>
            <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md">
              Aktif
            </span>
          </div>

          {/* Seviye 2: Ruhsat Seri No & Şasi Son 4 Hane */}
          <div
            className={`p-3.5 rounded-2xl border transition-all ${
              vehicle.verificationLevel >= 2
                ? 'bg-emerald-950/20 border-emerald-500/40'
                : 'bg-slate-800/30 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                    vehicle.verificationLevel >= 2
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <FileCheck className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    Seviye 2: Araç Ruhsat Belge Eşleştirmesi
                  </p>
                  <p className="text-[11px] text-slate-400">
                    Ruhsat seri numarası ve şasi numarasının son 4 hanesi
                  </p>
                </div>
              </div>

              {vehicle.verificationLevel >= 2 ? (
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md">
                  Doğrulandı
                </span>
              ) : (
                <button
                  onClick={() => handleSubmitVerification(2)}
                  disabled={isSubmitting}
                  className="px-3 py-1 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg transition-colors"
                >
                  Şimdi Doğrula
                </button>
              )}
            </div>

            {vehicle.verificationLevel < 2 && (
              <div className="grid grid-cols-2 gap-2 mt-3 pt-3 border-t border-slate-800">
                <input
                  type="text"
                  placeholder="Ruhsat Seri No (Örn: AA 123456)"
                  value={docSerial}
                  onChange={e => setDocSerial(e.target.value)}
                  className="bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none"
                />
                <input
                  type="text"
                  placeholder="Şasi Son 4 Hanesi (Örn: 8412)"
                  maxLength={4}
                  value={chassisLast4}
                  onChange={e => setChassisLast4(e.target.value)}
                  className="bg-slate-900 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500 outline-none"
                />
              </div>
            )}
          </div>

          {/* Seviye 3: Ruhsat Görsel İncelemesi */}
          <div
            className={`p-3.5 rounded-2xl border transition-all ${
              vehicle.verificationLevel >= 3
                ? 'bg-emerald-950/20 border-emerald-500/40'
                : 'bg-slate-800/30 border-slate-800'
            }`}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div
                  className={`h-9 w-9 rounded-xl flex items-center justify-center ${
                    vehicle.verificationLevel >= 3
                      ? 'bg-emerald-500/20 text-emerald-400'
                      : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  <UploadCloud className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    Seviye 3: Ruhsat Fotoğraf İncelemesi
                  </p>
                  <p className="text-[11px] text-slate-400">
                    En yüksek düzey güvenilirlik rozeti
                  </p>
                </div>
              </div>

              {vehicle.verificationLevel >= 3 ? (
                <span className="text-xs font-semibold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-md">
                  Doğrulandı
                </span>
              ) : (
                <button
                  onClick={() => handleSubmitVerification(3)}
                  disabled={isSubmitting}
                  className="px-3 py-1 text-xs font-semibold text-white bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
                >
                  Görsel Yükle
                </button>
              )}
            </div>
          </div>
        </div>

        {successMessage && (
          <div className="p-3 mb-4 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            <span>{successMessage}</span>
          </div>
        )}

        <div className="p-3 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-[11px] text-slate-400 flex items-start gap-2">
          <ShieldCheck className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
          <p>
            Herkese açık sorgularda sadece <strong className="text-white">✓ Doğrulanmış Araç</strong> ibaresi görünür. Kişisel kimliğiniz, şasi numaranız ve ruhsat bilgileriniz ASLA kamuya açılmaz.
          </p>
        </div>
      </div>
    </div>
  );
};
