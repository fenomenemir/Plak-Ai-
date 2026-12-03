import React, { useRef } from 'react';
import { Search, X, ClipboardCopy } from 'lucide-react';
import { formatPlateInput } from '../utils/plate.js';

interface PlateInputProps {
  value: string;
  onChange: (val: string) => void;
  onSubmit: (e?: React.FormEvent) => void;
  isLoading?: boolean;
  autoFocus?: boolean;
  placeholder?: string;
  size?: 'normal' | 'large';
}

export const PlateInput: React.FC<PlateInputProps> = ({
  value,
  onChange,
  onSubmit,
  isLoading = false,
  autoFocus = false,
  placeholder = '34 ABC 123',
  size = 'large'
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatPlateInput(e.target.value);
    onChange(formatted);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        onChange(formatPlateInput(text));
        inputRef.current?.focus();
      }
    } catch {
      // Panodan okuma kısıtlıysa sessizce devam et
    }
  };

  const handleClear = () => {
    onChange('');
    inputRef.current?.focus();
  };

  const isLarge = size === 'large';

  return (
    <form onSubmit={onSubmit} className="w-full">
      <div className="relative group">
        {/* Otomotiv Plaka Kutusu */}
        <div
          className={`flex items-center w-full rounded-2xl bg-white border-2 transition-all shadow-xl ${
            value.length >= 5
              ? 'border-emerald-500 shadow-emerald-500/10'
              : 'border-slate-300 dark:border-slate-700 shadow-black/20 focus-within:border-emerald-400'
          } overflow-hidden`}
        >
          {/* TR Avrupa Mavi Şeridi */}
          <div
            className={`flex flex-col items-center justify-between bg-blue-700 text-white font-bold select-none shrink-0 ${
              isLarge ? 'w-12 h-16 py-1.5' : 'w-10 h-12 py-1'
            }`}
          >
            <div className="flex gap-0.5 opacity-90">
              <span className="text-[9px] leading-none">★</span>
            </div>
            <span
              className={`font-plate font-black tracking-tighter ${
                isLarge ? 'text-sm' : 'text-xs'
              }`}
            >
              TR
            </span>
          </div>

          {/* Plaka Giriş Alanı */}
          <input
            ref={inputRef}
            type="text"
            value={value}
            onChange={handleInputChange}
            autoFocus={autoFocus}
            maxLength={14}
            placeholder={placeholder}
            aria-label="Araç Plakası"
            className={`w-full bg-white text-slate-950 font-plate font-bold tracking-widest uppercase outline-none px-4 ${
              isLarge ? 'text-2xl sm:text-3xl h-16' : 'text-lg sm:text-xl h-12'
            } placeholder:text-slate-300`}
          />

          {/* Plaka İçi Eylemler */}
          <div className="flex items-center gap-1 pr-2 shrink-0 bg-white">
            {value && (
              <button
                type="button"
                onClick={handleClear}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors"
                title="Plakayı Temizle"
                aria-label="Plakayı Temizle"
              >
                <X className="h-4 w-4" />
              </button>
            )}

            {!value && (
              <button
                type="button"
                onClick={handlePaste}
                className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                title="Panodan Yapıştır"
              >
                <ClipboardCopy className="h-3 w-3" />
                <span>Yapıştır</span>
              </button>
            )}

            <button
              type="submit"
              disabled={isLoading || value.trim().length < 4}
              className={`flex items-center justify-center font-semibold rounded-xl text-white transition-all whitespace-nowrap ${
                isLarge ? 'px-6 h-12 text-sm' : 'px-4 h-9 text-xs'
              } ${
                isLoading || value.trim().length < 4
                  ? 'bg-slate-300 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                  : 'bg-emerald-600 hover:bg-emerald-500 shadow-md shadow-emerald-700/20 active:scale-[0.98]'
              }`}
            >
              {isLoading ? (
                <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <div className="flex items-center gap-1.5">
                  <Search className="h-4 w-4" />
                  <span>Ulaş</span>
                </div>
              )}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
};
