import React, { useState } from 'react';
import { Download, Smartphone, CheckCircle, ExternalLink, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallModal: React.FC<{ isOpen: boolean; onClose: () => void }> = ({
  isOpen,
  onClose
}) => {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const [installing, setInstalling] = useState(false);

  if (!isOpen) return null;

  const handleInstallClick = async () => {
    setInstalling(true);
    try {
      await install();
      onClose();
    } catch {
      // Ignore
    } finally {
      setInstalling(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-7 shadow-[0_20px_50px_rgba(0,0,0,0.8)] overflow-hidden">
        {/* Glow Accent */}
        <div className="absolute -top-24 -right-24 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
              <Smartphone className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-wide">PLAKARA Uygulaması</h3>
              <p className="text-xs text-slate-400">Google Play & PWA Mobil Kurulum</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Content */}
        <div className="mt-5 space-y-4">
          <div className="p-4 rounded-2xl bg-slate-950/70 border border-slate-800/80 space-y-2">
            <div className="flex items-center gap-2 text-emerald-400 text-xs font-semibold">
              <CheckCircle className="h-4 w-4" />
              <span>%100 Ücretsiz & Reklamsız Açık Altyapı</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Herhangi bir üçüncü parti ücretli servis bağımlılığı yoktur. Yerel ve şifreli veri saklama teknolojisiyle kesintisiz, sıfır veri kaybı güvencesiyle çalışır.
            </p>
          </div>

          {isInstalled ? (
            <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-center">
              <p className="text-sm font-semibold text-emerald-300">
                PLAKARA cihazınıza zaten yüklü!
              </p>
              <p className="text-xs text-slate-400 mt-1">
                Ana ekranınızdaki PLAKARA ikonuna dokunarak doğrudan tam ekran kullanabilirsiniz.
              </p>
            </div>
          ) : isInstallable ? (
            <div className="space-y-3">
              <p className="text-xs text-slate-300">
                Uygulamayı telefonunuzun ana ekranına bir tıkla yükleyin; internet bağlantınız kopsa bile plakara anında açılır.
              </p>
              <button
                onClick={handleInstallClick}
                disabled={installing}
                className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white font-bold text-sm flex items-center justify-center gap-2 shadow-[0_0_20px_rgba(6,182,212,0.4)] transition"
              >
                <Download className="h-4 w-4" />
                {installing ? 'Kuruluyor...' : 'Telefona / Cihaza Yükle'}
              </button>
            </div>
          ) : isIOS ? (
            <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-2.5">
              <p className="font-semibold text-cyan-400">iOS (iPhone & iPad) Kurulumu:</p>
              <ol className="list-decimal list-inside space-y-1.5 text-slate-400">
                <li>Safari tarayıcınızın alt çubuğundaki <strong className="text-white">Paylaş (Kare + Ok)</strong> simgesine dokunun.</li>
                <li>Menüyü aşağı kaydırıp <strong className="text-white">Ana Ekrana Ekle</strong> seçeneğini seçin.</li>
                <li>Sağ üstteki <strong className="text-cyan-400">Ekle</strong> butonuna basın.</li>
              </ol>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="p-4 rounded-2xl bg-slate-950 border border-slate-800 text-xs text-slate-300 space-y-2">
                <p className="font-semibold text-cyan-400">Play Store & Web APK Hazırlığı (TWA):</p>
                <p className="text-slate-400 leading-relaxed">
                  PLAKARA, Google Play Store standartlarında bir <strong>Trusted Web Activity (TWA)</strong> ve PWA olarak paketlenmeye hazır yapıdadır. Tarayıcı menünüzden (<strong className="text-white">⋮</strong>) <strong className="text-white">Uygulamayı Yükle</strong> veya <strong className="text-white">Ana Ekrana Ekle</strong> diyerek hemen kurabilirsiniz.
                </p>
              </div>

              {isAndroid && (
                <button
                  onClick={() => {
                    alert('Tarayıcınızın sağ üstündeki 3 nokta (⋮) menüsüne basarak "Uygulamayı Yükle" veya "Ana Ekrana Ekle" seçeneğini kullanabilirsiniz.');
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-cyan-300 font-semibold text-xs flex items-center justify-center gap-2 transition"
                >
                  <ExternalLink className="h-4 w-4" />
                  Yükleme Rehberini Gör
                </button>
              )}
            </div>
          )}

          {/* Backup & Persistence Guarantee Note */}
          <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Disk Yedekleme: <strong className="text-cyan-400">Çift Katmanlı</strong></span>
            <a
              href="/api/backup/export"
              download="plakara_backup.json"
              className="text-cyan-400 hover:underline flex items-center gap-1"
            >
              <span>Yedek İndir (JSON)</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
};
