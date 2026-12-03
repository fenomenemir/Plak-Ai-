import React from 'react';
import { X, ShieldCheck, EyeOff, CheckCircle2 } from 'lucide-react';

interface PrivacyNoticeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const PrivacyNoticeModal: React.FC<PrivacyNoticeModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-sm animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-2xl bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl my-8">
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-emerald-500/10 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">KVKK Aydınlatma Metni & Gizlilik Mimarisi</h3>
              <p className="text-xs text-slate-400">Veri minimizasyonu ve sıfır kişisel kimlik paylaşımı</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="my-6 space-y-4 text-xs text-slate-300 leading-relaxed max-h-[440px] overflow-y-auto pr-2">
          <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
            <h4 className="font-bold text-white text-sm flex items-center gap-2 mb-1.5">
              <EyeOff className="h-4 w-4 text-emerald-400" />
              <span>Temel İlke: Gizli Ama Ulaşılabilir (Private But Reachable)</span>
            </h4>
            <p className="text-slate-400">
              6698 sayılı Kişisel Verilerin Korunması Kanunu (KVKK) ve uluslararası veri koruma standartları (GDPR) kapsamında araç ön camına açıkça cep telefonu numarası bırakmak ciddi kişisel güvenlik, takip (stalking) ve dolandırıcılık riskleri barındırır. PLAKARA, araç plakasını bir arama veritabanı değil, yalnızca güvenli bir yönlendirme adresi olarak kullanır; telefon numaranız, adınız veya adresiniz hiçbir sorgulayıcıya ASLA verilmez.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Anti-Stalking ve Toplu Sorgu Engeli:</strong>
                <p className="text-slate-400 mt-0.5">
                  Sistem otomatik botları, sırayla plaka taramalarını ve kötü niyetli sorgulamaları IP hız limitleri ve cihaz parmak izi denetimi ile engeller.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Maskeli Sesli Köprü (Private Call Relay):</strong>
                <p className="text-slate-400 mt-0.5">
                  Sesli aramalar şifrelenmiş sanal santral üzerinden gerçekleşir. Arayan da araç sahibi de birbirlerinin gerçek telefon numarasını görmez.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Unutulma ve Veri Silme Hakkı (KVKK Md. 11):</strong>
                <p className="text-slate-400 mt-0.5">
                  Araç Sahibi Panelinizden dilediğiniz an tek tıkla hesabınızı, araç plakalarınızı ve geçmiş bildirim loglarınızı kalıcı olarak silebilirsiniz.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
              <div>
                <strong className="text-white">Resmi Acil Durum Sorumluluk Reddi (112):</strong>
                <p className="text-slate-400 mt-0.5">
                  Plakapp bir otopark ve park iletişimi altyapısıdır. Yangın, kaza, sağlık sorunları gibi hayati acil durumlarda derhal resmi acil çağrı servisi olan 112 Acil Çağrı Merkezi aranmalıdır.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-800 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors"
          >
            Anladım & Kabul Ediyorum
          </button>
        </div>
      </div>
    </div>
  );
};
