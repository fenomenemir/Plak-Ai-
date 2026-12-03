import React, { useState } from 'react';
import { UserSession } from '../types/index.js';
import { PlakaraLogo } from './PlakaraLogo.js';
import {
  LogOut,
  QrCode,
  Search,
  Sliders,
  Shield,
  User,
  Menu,
  X,
  Download
} from 'lucide-react';

interface HeaderProps {
  activeTab: 'lookup' | 'dashboard' | 'admin' | 'security' | 'profile';
  setActiveTab: (tab: 'lookup' | 'dashboard' | 'admin' | 'security' | 'profile') => void;
  currentUser: UserSession | null;
  onOpenAuth: () => void;
  onLogout: () => void;
  onOpenQrSticker: () => void;
  onOpenPrivacyNotice?: () => void;
  onOpenPWAInstall?: () => void;
  activeVehiclePlate?: string;
  isOwnerDnd?: boolean;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  currentUser,
  onOpenAuth,
  onLogout,
  onOpenQrSticker,
  onOpenPrivacyNotice,
  onOpenPWAInstall,
  activeVehiclePlate = '34 ABC 123',
  isOwnerDnd = false
}) => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleNav = (tab: 'lookup' | 'dashboard' | 'admin' | 'security' | 'profile') => {
    setActiveTab(tab);
    setIsMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-slate-800/80 bg-slate-950/95 backdrop-blur-xl transition-all">
      <div className="mx-auto flex h-16 sm:h-20 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        
        {/* Sol: PLAKARA Logo */}
        <div className="flex items-center">
          <button
            onClick={() => handleNav('lookup')}
            className="flex items-center text-left transition-transform hover:opacity-90 active:scale-95"
            aria-label="PLAKARA Ana Sayfa"
          >
            <PlakaraLogo size="md" showWordmark={true} showTagline={false} animated={true} />
          </button>
        </div>

        {/* Orta: Sade Masaüstü Menü (Ana Sayfa & Aracım) */}
        <nav className="hidden md:flex items-center gap-2 p-1.5 bg-slate-900/90 rounded-2xl border border-slate-800">
          <button
            onClick={() => handleNav('lookup')}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'lookup'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
            }`}
          >
            Ana Sayfa
          </button>

          <button
            onClick={() => {
              if (currentUser) {
                handleNav('dashboard');
              } else {
                onOpenAuth();
              }
            }}
            className={`px-5 py-2 rounded-xl text-sm font-semibold transition-all ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-300 hover:text-white hover:bg-slate-800/80'
            }`}
          >
            Aracım
          </button>
        </nav>

        {/* Sağ: Rahat, Geniş ve Net Eylemler (Cam QR & Giriş/Profil) */}
        <div className="flex items-center gap-3 sm:gap-4">
          
          {/* Cam QR Etiketi Butonu (Geniş, net, rahat tıklanır) */}
          <button
            onClick={onOpenQrSticker}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30 hover:bg-cyan-500/20 hover:border-cyan-400 transition-all shadow-sm active:scale-95 cursor-pointer"
            title="Aracınız için cama yapıştırılabilir QR kartı yazdırın"
          >
            <QrCode className="h-4 w-4 text-cyan-400 shrink-0" />
            <span className="hidden sm:inline">Cam QR Etiketi</span>
            <span className="sm:hidden text-xs">Cam QR</span>
          </button>

          {/* Giriş / Kullanıcı Durumu */}
          {currentUser ? (
            <div className="flex items-center gap-2">
              <button
                onClick={() => handleNav('dashboard')}
                className="hidden sm:inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-mono font-bold text-white bg-slate-900 border border-slate-700/80 rounded-xl hover:border-cyan-500 transition-all shadow-sm"
              >
                <span className={`h-2.5 w-2.5 rounded-full ${isOwnerDnd ? 'bg-amber-400' : 'bg-emerald-400'} animate-pulse`} />
                <span>{activeVehiclePlate}</span>
              </button>

              <button
                onClick={onLogout}
                className="p-2 text-slate-400 hover:text-rose-400 rounded-xl hover:bg-slate-900 transition-colors"
                title="Çıkış Yap"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              onClick={onOpenAuth}
              className="px-4 py-2 text-xs sm:text-sm font-bold text-white bg-blue-600 hover:bg-blue-500 rounded-xl shadow-md transition-all active:scale-95 cursor-pointer"
            >
              Giriş
            </button>
          )}

          {/* Mobil Menü Butonu (Sadece küçük ekranda ek seçenekler için) */}
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            className="md:hidden p-2 text-slate-300 hover:text-white rounded-xl bg-slate-900 border border-slate-800 focus:outline-none transition-colors"
            aria-label="Menü"
          >
            {isMobileMenuOpen ? <X className="h-5 w-5 text-cyan-400" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

      </div>

      {/* Mobil Menü Çekmecesi (Sade ve Geniş) */}
      {isMobileMenuOpen && (
        <div className="md:hidden border-t border-slate-800 bg-slate-950/98 px-5 py-4 space-y-3 animate-fade-in shadow-2xl">
          <button
            onClick={() => handleNav('lookup')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-sm font-bold transition-all ${
              activeTab === 'lookup'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:bg-slate-900'
            }`}
          >
            <Search className="h-5 w-5" />
            <span>Ana Sayfa (Plaka Ara)</span>
          </button>

          <button
            onClick={() => {
              if (currentUser) {
                handleNav('dashboard');
              } else {
                onOpenAuth();
                setIsMobileMenuOpen(false);
              }
            }}
            className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-sm font-bold transition-all ${
              activeTab === 'dashboard'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:bg-slate-900'
            }`}
          >
            <Sliders className="h-5 w-5" />
            <span>Aracım & Bildirimler</span>
          </button>

          <button
            onClick={() => {
              onOpenQrSticker();
              setIsMobileMenuOpen(false);
            }}
            className="w-full flex items-center gap-3 p-3 rounded-xl text-left text-sm font-bold text-cyan-300 bg-cyan-500/10 border border-cyan-500/30"
          >
            <QrCode className="h-5 w-5 text-cyan-400" />
            <span>Ön Cam QR Etiketi Yazdır</span>
          </button>

          <button
            onClick={() => handleNav('security')}
            className={`w-full flex items-center gap-3 p-3 rounded-xl text-left text-sm font-bold transition-all ${
              activeTab === 'security'
                ? 'bg-blue-600 text-white'
                : 'text-slate-300 hover:bg-slate-900'
            }`}
          >
            <Shield className="h-5 w-5" />
            <span>Nasıl Çalışır?</span>
          </button>

          {currentUser && (
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between">
              <span className="text-xs font-mono text-slate-400 flex items-center gap-2">
                <User className="h-4 w-4 text-cyan-400" />
                {activeVehiclePlate}
              </span>
              <button
                onClick={() => {
                  onLogout();
                  setIsMobileMenuOpen(false);
                }}
                className="text-xs text-rose-400 font-bold hover:underline"
              >
                Çıkış Yap
              </button>
            </div>
          )}
        </div>
      )}
    </header>
  );
};
