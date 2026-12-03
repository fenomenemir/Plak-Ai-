import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { X, Download, Printer, ShieldCheck, Copy, Check } from 'lucide-react';
import { Vehicle } from '../types/index.js';
import { PlakaraLogo } from './PlakaraLogo.js';

interface QrCodeModalProps {
  vehicle: Vehicle;
  isOpen: boolean;
  onClose: () => void;
}

export const QrCodeModal: React.FC<QrCodeModalProps> = ({ vehicle, isOpen, onClose }) => {
  const [qrDataUrl, setQrDataUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  const contactUrl = `${window.location.origin}/?qr=${vehicle.qrToken}`;

  useEffect(() => {
    if (!isOpen) return;

    QRCode.toDataURL(contactUrl, {
      width: 360,
      margin: 2,
      color: {
        dark: '#030712',
        light: '#ffffff'
      }
    })
      .then(url => setQrDataUrl(url))
      .catch(err => console.error('QR kod oluşturulamadı:', err));
  }, [isOpen, contactUrl]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `plakara-cam-etiketi-${vehicle.plateNormalized}.png`;
    a.click();
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(contactUrl).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl text-center my-8">
        
        {/* Üst Bar */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="text-left">
            <span className="text-[11px] font-mono font-bold uppercase tracking-wider text-cyan-400">
              Araç Ön Cam Etiketi
            </span>
            <h3 className="text-base font-bold text-white mt-0.5">Yazdırılabilir QR Kartı</h3>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* QR Yazdırılabilir Kart Tasarımı */}
        <div className="my-5 p-6 rounded-2xl bg-white text-slate-950 shadow-2xl border-4 border-slate-950 text-center">
          <div className="flex justify-center mb-3">
            <PlakaraLogo size="sm" showWordmark={true} showTagline={false} theme="light" />
          </div>

          {/* Plaka Grafiği */}
          <div className="inline-flex items-center overflow-hidden rounded-md border-2 border-slate-900 bg-white font-mono shadow-sm my-2">
            <span className="bg-blue-600 text-white font-bold text-xs px-2 py-1">TR</span>
            <span className="px-3 py-1 font-black text-lg tracking-widest text-slate-900">
              {vehicle.plateDisplay}
            </span>
          </div>

          <div className="flex justify-center my-3">
            {qrDataUrl ? (
              <div className="p-2 bg-white rounded-xl border border-slate-200 shadow-inner">
                <img
                  src={qrDataUrl}
                  alt={`${vehicle.plateDisplay} plakalı araç için QR kod`}
                  className="w-44 h-44 rounded-lg"
                />
              </div>
            ) : (
              <div className="w-44 h-44 bg-slate-100 animate-pulse rounded-lg flex items-center justify-center text-xs text-slate-400">
                QR kod hazırlanıyor...
              </div>
            )}
          </div>

          <p className="text-xs font-bold text-slate-900">
            Bu araca acil ulaşmak için kameranızla tarayın
          </p>
          <p className="text-[11px] text-slate-600 mt-1">
            Numaranı değil, plakanı bırak. Sıfır numara ifşası.
          </p>

          <div className="mt-4 pt-3 border-t border-slate-200 flex items-center justify-center gap-1.5 text-[10px] font-bold text-slate-700 uppercase tracking-wider">
            <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
            <span>%100 Gizlilik Korumalı İletişim</span>
          </div>
        </div>

        {/* Butonlar */}
        <div className="grid grid-cols-2 gap-2 mb-3">
          <button
            onClick={handlePrint}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md active:scale-95"
          >
            <Printer className="h-4 w-4" />
            <span>Yazdır (A4)</span>
          </button>

          <button
            onClick={handleDownload}
            className="flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition-all active:scale-95"
          >
            <Download className="h-4 w-4" />
            <span>PNG İndir</span>
          </button>
        </div>

        <button
          onClick={handleCopyLink}
          className="w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-950 border border-slate-800 text-[11px] font-medium text-slate-400 hover:text-white transition-all"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'Direkt Bağlantı Kopyalandı' : 'Karekod Direkt Bağlantısını Kopyala'}</span>
        </button>

      </div>
    </div>
  );
};
