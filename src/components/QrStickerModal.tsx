import React, { useState } from 'react';
import { X, Printer, Copy, Check, ShieldCheck, Download, Sparkles } from 'lucide-react';
import { PlakaraLogo } from './PlakaraLogo.js';

interface QrStickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  plate: string;
  qrUrl?: string;
}

export const QrStickerModal: React.FC<QrStickerModalProps> = ({
  isOpen,
  onClose,
  plate,
  qrUrl
}) => {
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const targetPlate = plate || '34 ABC 123';
  const directLink = qrUrl || `${window.location.origin}/?plate=${encodeURIComponent(targetPlate.replace(/\s+/g, ''))}`;
  const qrImageSrc = `https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(directLink)}&margin=10`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(directLink).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/85 backdrop-blur-md animate-fade-in overflow-y-auto">
      <div className="relative w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl my-8">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-bold text-white">Araç Camı QR Etiketi</h3>
              <p className="text-[11px] text-slate-400">Numaranı değil, plakanı bırak</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Printable Card Preview */}
        <div className="my-6">
          <div
            id="printable-sticker-card"
            className="p-6 rounded-2xl bg-white text-slate-900 shadow-2xl text-center border-4 border-slate-950 select-none print:m-0 print:border-2"
          >
            {/* Brand Logo in Sticker */}
            <div className="flex justify-center mb-3">
              <PlakaraLogo size="sm" showWordmark={true} showTagline={false} theme="light" />
            </div>

            {/* License Plate Graphic */}
            <div className="inline-flex items-center overflow-hidden rounded-md border-2 border-slate-900 bg-white font-mono shadow-sm my-2">
              <span className="bg-blue-600 text-white font-bold text-xs px-2 py-1">TR</span>
              <span className="px-3 py-1 font-black text-lg tracking-widest text-slate-900">
                {targetPlate.toUpperCase()}
              </span>
            </div>

            {/* QR Code */}
            <div className="my-3 flex justify-center">
              <div className="p-2 bg-white rounded-xl border border-slate-200 shadow-inner">
                <img
                  src={qrImageSrc}
                  alt={`QR Code for ${targetPlate}`}
                  className="w-36 h-36 mx-auto"
                />
              </div>
            </div>

            {/* Call to action & zero PII guarantee */}
            <p className="text-[12px] font-bold text-slate-900 leading-snug">
              Bu araca acil ulaşmak için kameranızla tarayın
            </p>
            <p className="text-[10px] text-slate-600 mt-1 font-medium">
              veya <strong className="text-blue-700">plakara.com</strong> adresinden plakayı aratın.
            </p>

            <div className="mt-3 pt-2 border-t border-slate-200 flex items-center justify-center gap-1.5 text-[9px] font-bold text-slate-700 uppercase tracking-wider">
              <ShieldCheck className="h-3 w-3 text-emerald-600" />
              <span>Sıfır Numara İfşası · Güvenli İletişim</span>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-2.5">
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={handlePrint}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-all shadow-md active:scale-95"
            >
              <Printer className="h-4 w-4" />
              <span>Yazdır (A4 / Cam)</span>
            </button>

            <button
              onClick={handleCopyLink}
              className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-semibold transition-all active:scale-95"
            >
              {copied ? <Check className="h-4 w-4 text-emerald-400" /> : <Copy className="h-4 w-4" />}
              <span>{copied ? 'Kopyalandı!' : 'Linki Kopyala'}</span>
            </button>
          </div>

          <a
            href={qrImageSrc}
            download={`plakara_${targetPlate.replace(/\s+/g, '_')}_qr.png`}
            target="_blank"
            rel="noreferrer"
            className="w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-slate-900 hover:bg-slate-800 border border-slate-800 text-[11px] font-medium text-slate-400 hover:text-white transition-all text-center"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Karekod Görselini Kaydet (PNG)</span>
          </a>
        </div>

      </div>
    </div>
  );
};
