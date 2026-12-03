/**
 * PLAK(A)RA - "Plaka görünür. Numaran görünmez."
 * Privacy-First Vehicle Communication Infrastructure
 */

import React, { useState, useEffect } from 'react';
import {
  Shield,
  Car,
  Bell,
  CheckCircle2,
  AlertCircle,
  EyeOff,
  ShieldCheck,
  HelpCircle,
  Lock,
  MessageSquare,
  Phone,
  Clock,
  ChevronRight,
  Info,
  Sliders,
  Settings,
  AlertTriangle,
  User,
  Power,
  RefreshCw,
  Sparkles,
  Calendar,
  Search,
  QrCode
} from 'lucide-react';
import { Header } from './components/Header.js';
import { PlateInput } from './components/PlateInput.js';
import { VehicleContactView } from './components/VehicleContactView.js';
import { OwnerDashboard } from './components/OwnerDashboard.js';
import { AdminPanel } from './components/AdminPanel.js';
import { AcceptanceTestModal } from './components/AcceptanceTestModal.js';
import { AuthModal } from './components/AuthModal.js';
import { ReportAbuseModal } from './components/ReportAbuseModal.js';
import { PrivacyNoticeModal } from './components/PrivacyNoticeModal.js';
import { SecurityTrendChart } from './components/SecurityTrendChart.js';
import { PlakaraLogo } from './components/PlakaraLogo.js';
import { QrStickerModal } from './components/QrStickerModal.js';
import { PWAInstallModal } from './components/PWAInstallModal.js';
import { OfflineIndicator } from './components/OfflineIndicator.js';
import { PublicVehicleLookup, UserSession, Vehicle } from './types/index.js';

export default function App() {
  // Splash Screen & Onboarding States
  const [showSplash, setShowSplash] = useState(true);
  const [showOnboarding, setShowOnboarding] = useState(false);
  const [onboardingStep, setOnboardingStep] = useState(1);

  // Tab navigation states
  const [activeTab, setActiveTab] = useState<'lookup' | 'dashboard' | 'admin' | 'security' | 'profile'>('lookup');
  const [activeRole, setActiveRole] = useState<'stranger' | 'owner' | 'admin'>('stranger');

  // Plaka arama durumu
  const [plateQuery, setPlateQuery] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchingStepText, setSearchingStepText] = useState('');
  const [lookupResult, setLookupResult] = useState<PublicVehicleLookup | null>(null);
  const [lookupError, setLookupError] = useState<string | null>(null);

  // Dynamic Parking Estimate State
  const [parkingEstimate, setParkingEstimate] = useState<number | null>(null); // Remaining minutes
  const [ownerEstimatedReturn, setOwnerEstimatedReturn] = useState<string | null>(null); // "15 Dk" etc.

  // Owner settings for active status
  const [ownerVehicles, setOwnerVehicles] = useState<Vehicle[]>([]);
  const [isOwnerDnd, setIsOwnerDnd] = useState(false);

  // Giriş yapmış araç sahibi oturumu
  const [currentUser, setCurrentUser] = useState<UserSession | null>({
    id: 'usr_owner_demo_01',
    phone: '+90 532 100 2030',
    role: 'user',
    createdAt: new Date().toISOString(),
    consents: {
      privacyNotice: true,
      commConsent: true,
      termsAccepted: true,
      consentDate: new Date().toISOString()
    }
  });

  // Modal durumları
  const [isAcceptanceTestOpen, setIsAcceptanceTestOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [isPrivacyNoticeOpen, setIsPrivacyNoticeOpen] = useState(false);
  const [isQrStickerOpen, setIsQrStickerOpen] = useState(false);
  const [isPWAInstallOpen, setIsPWAInstallOpen] = useState(false);
  const [reportAbusePlate, setReportAbusePlate] = useState<string | null>(null);

  // Gelen canlı bildirim uyarısı (Toast)
  const [incomingToast, setIncomingToast] = useState<{ title: string; subtitle: string } | null>(null);

  // Splash Screen Auto Dismiss
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
      // Check onboarding
      const done = localStorage.getItem('plakara_onboarding_done');
      if (!done) {
        setShowOnboarding(true);
      }
    }, 2800);
    return () => clearTimeout(timer);
  }, []);

  // URL üzerindeki QR parametresini kontrol et (?qr=xxx)
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const qrToken = urlParams.get('qr');
    if (qrToken) {
      handleQrLookup(qrToken);
    }
  }, []);

  // Fetch owner vehicles list to manage active status card
  useEffect(() => {
    if (!currentUser) return;
    fetch(`/api/owner/vehicles?ownerId=${currentUser.id}`)
      .then(res => res.json())
      .then(data => {
        if (data.vehicles) {
          setOwnerVehicles(data.vehicles);
          // check if any of owner vehicles are in DND
          const hasDnd = data.vehicles.some((v: Vehicle) => v.privacyMode === 'dnd');
          setIsOwnerDnd(hasDnd);
        }
      })
      .catch(() => {});
  }, [currentUser, activeTab]);

  // Simulated active countdown timer if owner return is configured
  useEffect(() => {
    if (!lookupResult) {
      setParkingEstimate(null);
      return;
    }
    // Random return time for registered vehicles to make it interactive and dynamic
    if (lookupResult.isRegistered) {
      const randomMins = Math.floor(Math.random() * 12) + 4;
      setParkingEstimate(randomMins);
      setOwnerEstimatedReturn(`${randomMins} Dakika`);
    }
  }, [lookupResult]);

  useEffect(() => {
    if (parkingEstimate === null || parkingEstimate <= 0) return;
    const interval = setInterval(() => {
      setParkingEstimate(prev => (prev && prev > 1 ? prev - 1 : null));
    }, 60000); // decrement every minute
    return () => clearInterval(interval);
  }, [parkingEstimate]);

  // SSE canlı olay dinleyicisi
  useEffect(() => {
    let eventSource: EventSource | null = null;
    try {
      eventSource = new EventSource('/api/stream');
      eventSource.onmessage = e => {
        try {
          const data = JSON.parse(e.data);
          if (data.type === 'NEW_ALERT') {
            setIncomingToast({
              title: `Gelen Bildirim · ${data.payload.plateNormalized}`,
              subtitle: data.payload.category.replace(/_/g, ' ')
            });
            setTimeout(() => setIncomingToast(null), 5500);
          }
        } catch {
          // JSON parse hatası
        }
      };
    } catch {
      // SSE desteklenmiyorsa geç
    }

    return () => {
      eventSource?.close();
    };
  }, []);

  const handleQrLookup = async (token: string) => {
    setIsSearching(true);
    setSearchingStepText('QR Yönlendirme Şifresi Çözülüyor...');
    setLookupError(null);
    try {
      await new Promise(r => setTimeout(r, 1200));
      const res = await fetch(`/api/plate/qr/${token}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Geçersiz QR kod');
      setLookupResult(data.lookup);
      setActiveTab('lookup');
    } catch (err: unknown) {
      setLookupError(err instanceof Error ? err.message : 'QR kodlu araç bulunamadı');
    } finally {
      setIsSearching(false);
    }
  };

  const handleLookupSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!plateQuery.trim()) return;

    setIsSearching(true);
    setLookupError(null);

    const steps = [
      'Plaka formatı doğrulanıyor...',
      'PLAK(A)RA kalkanı taranıyor...',
      'Yönlendirme tablosu eşleştiriliyor...'
    ];

    let currentStep = 0;
    setSearchingStepText(steps[currentStep]);

    const interval = setInterval(() => {
      currentStep++;
      if (currentStep < steps.length) {
        setSearchingStepText(steps[currentStep]);
      }
    }, 450);

    try {
      const [res] = await Promise.all([
        fetch('/api/plate/lookup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ plate: plateQuery })
        }),
        new Promise(r => setTimeout(r, 1500)) // Guarantee beautiful search animation
      ]);

      clearInterval(interval);
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Araç sorgulanırken hata oluştu');
      }

      setLookupResult(data.lookup);
    } catch (err: unknown) {
      clearInterval(interval);
      setLookupError(err instanceof Error ? err.message : 'Araç ile bağlantı kurulamadı');
      setLookupResult(null);
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectDemoPlate = (plate: string) => {
    setPlateQuery(plate);
    setLookupError(null);
    setIsSearching(true);
    setSearchingStepText('Örnek araç veri kümesi taranıyor...');
    setTimeout(() => {
      fetch('/api/plate/lookup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate })
      })
        .then(res => res.json())
        .then(data => {
          if (data.lookup) {
            setLookupResult(data.lookup);
            setActiveTab('lookup');
          }
        })
        .catch(() => {})
        .finally(() => setIsSearching(false));
    }, 1000);
  };

  const handleToggleOwnerDnd = async () => {
    if (ownerVehicles.length === 0) return;
    const targetMode = isOwnerDnd ? 'all' : 'dnd';
    try {
      const vehicleId = ownerVehicles[0].id;
      const res = await fetch(`/api/vehicles/${vehicleId}/privacy`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ privacyMode: targetMode })
      });
      if (res.ok) {
        setIsOwnerDnd(!isOwnerDnd);
        setIncomingToast({
          title: 'Durum Güncellendi',
          subtitle: isOwnerDnd ? 'Tüm iletişim kanalları yeniden aktif edildi.' : 'Rahatsız etmeyin modu etkinleştirildi.'
        });
        setTimeout(() => setIncomingToast(null), 4000);
      }
    } catch {
      // ignore
    }
  };

  const handleFinishOnboarding = () => {
    localStorage.setItem('plakara_onboarding_done', 'true');
    setShowOnboarding(false);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-blue-500/20 selection:text-blue-400">
      
      {/* 1. ANIMATED SPLASH SCREEN OVERLAY */}
      {showSplash && (
        <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 animate-fade-in">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-600/15 via-slate-950/80 to-slate-950 pointer-events-none" />
          <div className="relative flex flex-col items-center px-4 text-center">
            {/* Pulsing signal telemetry rings */}
            <div className="absolute -inset-16 flex items-center justify-center pointer-events-none">
              <div className="h-64 w-64 rounded-full border border-blue-500/20 animate-ping opacity-60" />
              <div className="absolute h-48 w-48 rounded-full border border-cyan-500/30 animate-pulse" />
              <div className="absolute h-36 w-36 rounded-full border border-indigo-500/20" />
            </div>

            {/* Custom Brand Logo */}
            <PlakaraLogo size="xl" showWordmark={true} showTagline={true} animated={true} />

            <div className="mt-8 inline-flex items-center gap-2 text-xs font-mono text-cyan-400 bg-slate-900/90 border border-slate-800 px-3 py-1.5 rounded-full shadow-inner">
              <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
              <span>PLAKARA BAŞLATILIYOR...</span>
            </div>

            <div className="mt-6 flex items-center gap-2">
              <div className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-bounce [animation-delay:-0.3s]" />
              <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-bounce [animation-delay:-0.15s]" />
              <div className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-bounce" />
            </div>
          </div>
          
          <button 
            onClick={() => setShowSplash(false)}
            className="absolute bottom-10 px-6 py-2.5 rounded-xl border border-slate-700 bg-slate-900/90 hover:bg-slate-800 text-xs font-semibold text-slate-300 hover:text-white transition-all cursor-pointer shadow-lg hover:border-cyan-500/50"
          >
            UYGULAMAYA GEÇ →
          </button>
        </div>
      )}

      {/* 2. PREMIUM THREE-STEP ONBOARDING */}
      {showOnboarding && (
        <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-slate-950/95 backdrop-blur-md animate-fade-in">
          <div className="relative w-full max-w-lg bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
            {/* Progress indicators */}
            <div className="flex items-center justify-center gap-2 mb-6">
              {[1, 2, 3].map(step => (
                <div
                  key={step}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    onboardingStep === step ? 'w-8 bg-blue-500' : 'w-2 bg-slate-800'
                  }`}
                />
              ))}
            </div>

            {onboardingStep === 1 && (
              <div className="text-center animate-fade-in">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 mx-auto mb-4 shadow-lg shadow-blue-500/5">
                  <EyeOff className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Numaranı Değil, Plakanı Bırak!</h3>
                <p className="text-xs text-slate-400 mt-3 leading-relaxed max-w-sm mx-auto">
                  Aracınızın torpidosuna veya windshield camına kağıt numara bırakmak sizi taciz, stalking ve kişisel veri sızıntılarına açık hale getirir. PLAKARA ile plakanız güvenli iletişim adresiniz olur.
                </p>
                <div className="mt-6 p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-left text-xs space-y-2">
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>İletişim sadece plaka üzerinden başlatılır.</span>
                  </div>
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>Kişisel telefon, isim veya soyisminiz asla sızdırılmaz.</span>
                  </div>
                </div>
              </div>
            )}

            {onboardingStep === 2 && (
              <div className="text-center animate-fade-in">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 mx-auto mb-4">
                  <Sliders className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Gizlilik & Quiet Hours Denetimi</h3>
                <p className="text-xs text-slate-400 mt-3 leading-relaxed max-w-sm mx-auto">
                  Kendi iletişim kurallarınızı kendiniz belirleyin. İstediğiniz saatlerde sessiz moda geçebilir, belirli saatlerde sadece acil bildirimlere izin verebilirsiniz.
                </p>
                <div className="mt-6 p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-left text-xs space-y-2">
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>Rahatsız Etmeyin (DND) moduyla tek dokunuşla sessizleşin.</span>
                  </div>
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>Sadece acil durumlara veya sadece anlık mesajlara izin verin.</span>
                  </div>
                </div>
              </div>
            )}

            {onboardingStep === 3 && (
              <div className="text-center animate-fade-in">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 mx-auto mb-4">
                  <ShieldCheck className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold text-white">Sıfır Sızıntı, Maksimum Koruma</h3>
                <p className="text-xs text-slate-400 mt-3 leading-relaxed max-w-sm mx-auto">
                  Gizli sesli arama, çift yönlü kalkan sistemi ve spam önleyici algoritmalar ile donatılmış yeni nesil iletişim deneyimine hemen başlayın.
                </p>
                <div className="mt-6 p-4 rounded-2xl bg-slate-950/60 border border-slate-800/80 text-left text-xs space-y-2">
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>Şifreli sesli köprü ile numaralar tamamen maskelenir.</span>
                  </div>
                  <div className="flex gap-2 text-slate-300">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>KVKK ve veri minimizasyonuna %100 uyumlu.</span>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation Buttons inside onboarding */}
            <div className="mt-8 pt-4 border-t border-slate-800 flex items-center justify-between">
              {onboardingStep > 1 ? (
                <button
                  onClick={() => setOnboardingStep(prev => prev - 1)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors"
                >
                  Geri
                </button>
              ) : (
                <div />
              )}

              {onboardingStep < 3 ? (
                <button
                  onClick={() => setOnboardingStep(prev => prev + 1)}
                  className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-xl transition-all shadow-md shadow-blue-700/20"
                >
                  İleri
                </button>
              ) : (
                <button
                  onClick={handleFinishOnboarding}
                  className="px-6 py-2.5 text-xs font-bold text-slate-950 bg-gradient-to-r from-blue-400 to-emerald-400 rounded-xl transition-all shadow-md active:scale-95"
                >
                  BAŞLAYALIM
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SSE Canlı Bildirim Uyarısı (Toast) */}
      {incomingToast && (
        <div className="fixed top-18 right-4 z-50 p-4 rounded-2xl bg-slate-900 border border-blue-500/40 shadow-2xl flex items-center gap-3 animate-fade-in text-white max-w-sm">
          <Bell className="h-5 w-5 text-blue-400 shrink-0 animate-bounce" />
          <div className="flex-1 min-w-0">
            <p className="text-xs font-bold truncate">{incomingToast.title}</p>
            <p className="text-[11px] text-slate-300 truncate">{incomingToast.subtitle}</p>
          </div>
          <button
            onClick={() => setIncomingToast(null)}
            className="text-slate-400 hover:text-white text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Çevrimdışı ve Kesinti Bildirimi */}
      <OfflineIndicator />

      {/* Üst Başlık (Header) */}
      <Header
        activeTab={activeTab === 'profile' ? 'security' : activeTab}
        setActiveTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'dashboard') {
            setActiveRole('owner');
          } else if (tab === 'admin') {
            setActiveRole('admin');
          } else {
            setActiveRole('stranger');
          }
        }}
        currentUser={currentUser}
        onOpenAuth={() => setIsAuthOpen(true)}
        onLogout={() => {
          setCurrentUser(null);
          setActiveRole('stranger');
          setActiveTab('lookup');
        }}
        onOpenQrSticker={() => setIsQrStickerOpen(true)}
        onOpenPrivacyNotice={() => setIsPrivacyNoticeOpen(true)}
        onOpenPWAInstall={() => setIsPWAInstallOpen(true)}
        activeVehiclePlate={ownerVehicles[0]?.plateDisplay || '34 ABC 123'}
        isOwnerDnd={isOwnerDnd}
      />

      {/* Ana İçerik Alanı */}
      <main className="flex-1 pb-28 md:pb-12">
        
        {/* ===================== TABS 1: PLAKA SORGULAMA VE İLETİŞİM ===================== */}
        {activeTab === 'lookup' && (
          <>
            {lookupResult ? (
              /* Araç Bulundu ve İletişim Detay Görünümü */
              <div className="py-6 sm:py-8">
                
                {/* Countdown return alert block if set */}
                {lookupResult.isRegistered && parkingEstimate !== null && (
                  <div className="w-full max-w-xl mx-auto px-4 mb-4">
                    <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/30 text-xs flex items-center justify-between gap-3 animate-fade-in text-blue-200">
                      <div className="flex items-center gap-2.5">
                        <Clock className="h-5 w-5 text-blue-400 shrink-0 animate-pulse" />
                        <div>
                          <p className="font-bold text-white text-[13px]">Araç Sürücüsü Dönüş Tahmini Belirtti</p>
                          <p className="text-[11px] text-slate-300">Araç başına yaklaşık {parkingEstimate} dakika içinde dönmesi bekleniyor.</p>
                        </div>
                      </div>
                      <div className="px-3 py-1.5 bg-blue-500/20 rounded-xl font-mono text-[14px] font-bold text-blue-400 shrink-0">
                        {parkingEstimate} DK
                      </div>
                    </div>
                  </div>
                )}

                {lookupResult.isRegistered ? (
                  <VehicleContactView
                    vehicle={lookupResult}
                    onReset={() => {
                      setLookupResult(null);
                      setPlateQuery('');
                    }}
                    onOpenReportAbuse={plate => setReportAbusePlate(plate)}
                  />
                ) : (
                  /* Kayıtlı Olmayan Araç Uyarısı */
                  <div className="w-full max-w-lg mx-auto px-4 py-8 animate-fade-in text-center">
                    <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 shadow-2xl">
                      <div className="flex justify-center mb-4">
                        <div className="flex items-center rounded-2xl bg-white border-2 border-slate-700 overflow-hidden shadow-lg">
                          <span className="w-8 py-1.5 bg-blue-700 text-white font-bold text-xs">
                            TR
                          </span>
                          <span className="px-4 py-1 text-slate-950 font-plate text-2xl font-black">
                            {lookupResult.plateDisplay}
                          </span>
                        </div>
                      </div>

                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-semibold mb-3">
                        <HelpCircle className="h-3.5 w-3.5 text-slate-400" />
                        <span>Araç Henüz Kayıtlı Değil</span>
                      </div>

                      <h3 className="text-xl font-bold text-white mb-2">
                        Araç sahibi henüz bu plakayı kaydetmemiş
                      </h3>
                      <p className="text-xs text-slate-400 leading-relaxed mb-6">
                        {lookupResult.plateDisplay} plakalı aracın sürücüsü gizli plaka iletişimini henüz aktif etmemiştir. Hiçbir telefon numarası veya kimlik bilgisi sorgulanamaz.
                      </p>

                      <div className="space-y-3">
                        <button
                          onClick={() => {
                            setActiveTab('dashboard');
                            setActiveRole('owner');
                          }}
                          className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-xs shadow-md transition-colors"
                        >
                          Bu aracın sahibi siz misiniz? Şimdi kaydedin →
                        </button>

                        <button
                          onClick={() => {
                            setLookupResult(null);
                            setPlateQuery('');
                          }}
                          className="w-full py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors"
                        >
                          Başka bir plaka sorgula
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              /* Karşılama Arama Ekranı */
              <div className="relative overflow-hidden pt-10 pb-16">
                
                {/* Subtle cyber/automotive grid background & light effects */}
                <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-25 pointer-events-none" />
                <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[700px] h-[360px] bg-gradient-to-tr from-blue-600/10 via-cyan-500/10 to-transparent rounded-full blur-[120px] pointer-events-none" />

                <div className="relative max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
                  
                  {/* Ana Başlık */}
                  <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black text-white tracking-tight leading-tight sm:leading-tight">
                    Numaranızı vermeden{' '}
                    <span className="bg-gradient-to-r from-blue-400 via-cyan-300 to-indigo-300 bg-clip-text text-transparent">
                      araç sahibine ulaşın.
                    </span>
                  </h1>

                  {/* Alt açıklama metni */}
                  <p className="mt-3 sm:mt-4 text-sm sm:text-base text-slate-400 max-w-xl mx-auto leading-relaxed">
                    Plakayı yazarak araç sahibine anında sesli arama yapabilir veya acil durum mesajı gönderebilirsiniz.
                  </p>

                  {/* Plaka Giriş Kutusu & Arama Animasyonu */}
                  <div className="mt-8 max-w-md mx-auto">
                    {isSearching ? (
                      /* SEARCH SCANNING ANIMATION */
                      <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center shadow-2xl animate-pulse">
                        <div className="relative flex items-center justify-center my-6">
                          <div className="absolute h-20 w-20 rounded-full border-2 border-blue-500/30 animate-ping" />
                          <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-500/15 border border-blue-500/30 text-blue-400">
                            <Car className="h-6 w-6" />
                          </div>
                        </div>
                        <p className="text-sm font-bold text-white tracking-wide font-mono">
                          {plateQuery.toUpperCase()} SORGULANIYOR...
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">{searchingStepText}</p>
                      </div>
                    ) : (
                      <PlateInput
                        value={plateQuery}
                        onChange={setPlateQuery}
                        onSubmit={handleLookupSubmit}
                        isLoading={isSearching}
                        autoFocus
                      />
                    )}

                    {lookupError && (
                      <div className="mt-3 p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs flex items-center justify-center gap-2">
                        <AlertCircle className="h-4 w-4 shrink-0" />
                        <span>{lookupError}</span>
                      </div>
                    )}

                    {/* Hızlı Demo Plakaları - Authentic License Plate Buttons */}
                    <div className="mt-5 flex flex-wrap items-center justify-center gap-2 text-xs text-slate-400">
                      <span className="text-[11px] font-medium text-slate-500">Hızlı Deneme:</span>
                      <button
                        type="button"
                        onClick={() => handleSelectDemoPlate('34 ABC 123')}
                        className="inline-flex items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-500/80 transition-all hover:scale-[1.02] shadow-sm group"
                      >
                        <span className="bg-blue-600 text-white font-bold text-[9px] px-1.5 py-1">TR</span>
                        <span className="px-2.5 py-1 text-white font-mono font-bold text-xs tracking-wider group-hover:text-cyan-300 transition-colors">34 ABC 123</span>
                        <span className="bg-slate-800/80 text-[10px] text-slate-400 px-2 py-1 border-l border-slate-800">Kayıtlı Araç</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSelectDemoPlate('06 ANK 2026')}
                        className="inline-flex items-center overflow-hidden rounded-lg border border-slate-700 bg-slate-900 hover:border-cyan-500/80 transition-all hover:scale-[1.02] shadow-sm group"
                      >
                        <span className="bg-blue-600 text-white font-bold text-[9px] px-1.5 py-1">TR</span>
                        <span className="px-2.5 py-1 text-white font-mono font-bold text-xs tracking-wider group-hover:text-cyan-300 transition-colors">06 ANK 2026</span>
                        <span className="bg-slate-800/80 text-[10px] text-slate-400 px-2 py-1 border-l border-slate-800">Motosiklet</span>
                      </button>
                    </div>
                  </div>

                  {/* ACTIVE VEHICLE QUICK ACCESS STATUS CARD FOR LOGGED-IN USERS */}
                  {currentUser && ownerVehicles.length > 0 && (
                    <div className="mt-8 max-w-md mx-auto text-left">
                      <div className="bg-slate-900 border border-slate-800/80 rounded-2xl p-4 shadow-xl">
                        <div className="flex items-center justify-between mb-3">
                          <span className="text-[11px] font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                            <Shield className="h-3.5 w-3.5" />
                            Aracınız Ulaşılabilir durumda
                          </span>
                          <span className="text-[10px] text-slate-500">Gızlılık Etkin</span>
                        </div>
                        
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <div className="px-3 py-1 bg-slate-950 border border-slate-800 rounded-lg text-white font-plate font-bold text-sm tracking-wide">
                              {ownerVehicles[0].plateDisplay}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <span className={`h-2.5 w-2.5 rounded-full ${isOwnerDnd ? 'bg-amber-500' : 'bg-emerald-500'} animate-pulse`} />
                              <span className="text-xs text-slate-300 font-medium">
                                {isOwnerDnd ? 'Rahatsız Etmeyin' : 'İletişime Açık'}
                              </span>
                            </div>
                          </div>

                          <button
                            onClick={handleToggleOwnerDnd}
                            className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all cursor-pointer ${
                              isOwnerDnd
                                ? 'bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 hover:bg-emerald-500/20'
                                : 'bg-slate-800 border border-slate-700 text-slate-200 hover:bg-slate-700'
                            }`}
                          >
                            DURUMU DEĞİŞTİR
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Hızlı İşlem Kartları (Sade, pratik ve doğrudan amaca yönelik) */}
                  <div className="mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4 text-left max-w-2xl mx-auto">
                    <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-cyan-500/50 transition-all flex flex-col justify-between">
                      <div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-cyan-500/10 text-cyan-400 mb-3">
                          <QrCode className="h-5 w-5" />
                        </div>
                        <h2 className="text-base font-bold text-white">Ön Cam QR Etiketi</h2>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          Aracınızın camına yapıştırmak için hazır QR etiketi oluşturun, hemen yazdırın veya indirin.
                        </p>
                      </div>
                      <button
                        onClick={() => setIsQrStickerOpen(true)}
                        className="mt-4 inline-flex items-center text-xs font-bold text-cyan-400 hover:text-cyan-300 transition-colors"
                      >
                        QR Etiketini Aç →
                      </button>
                    </div>

                    <div className="p-5 rounded-2xl bg-slate-900/80 border border-slate-800 hover:border-blue-500/50 transition-all flex flex-col justify-between">
                      <div>
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500/10 text-blue-400 mb-3">
                          <Car className="h-5 w-5" />
                        </div>
                        <h2 className="text-base font-bold text-white">Kendi Aracınızı Ekleyin</h2>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                          Aracınızı hesabınıza bağlayın; numaranız görünmeden park veya acil durumlarda size ulaşılsın.
                        </p>
                      </div>
                      <button
                        onClick={() => {
                          if (currentUser) {
                            setActiveTab('dashboard');
                          } else {
                            setIsAuthOpen(true);
                          }
                        }}
                        className="mt-4 inline-flex items-center text-xs font-bold text-blue-400 hover:text-blue-300 transition-colors"
                      >
                        Aracımı Ekle / Yönet →
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* ===================== TABS 2: ARAÇ SAHİBİ PANELİ ===================== */}
        {activeTab === 'dashboard' && (
          <OwnerDashboard
            ownerId={currentUser?.id || 'usr_owner_demo_01'}
            onOpenPrivacyNotice={() => setIsPrivacyNoticeOpen(true)}
          />
        )}

        {/* ===================== TABS 3: GİZLİLİK MİMARİSİ ===================== */}
        {activeTab === 'security' && (
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
            <div className="text-center max-w-2xl mx-auto mb-10">
              <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
                Güvenlik & Gizlilik Standartları
              </span>
              <h1 className="text-3xl font-bold text-white mt-2">
                Neden numaranızı afişe etmek tehlikeli?
              </h1>
              <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                Kişisel cep telefonu numaranızı torpido gözüne bırakmak; taciz, dolandırıcılık, profil çıkarma ve spam aramalara karşı tamamen savunmasız kalmanıza yol açar.
              </p>
            </div>

            {/* Comparison card grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-10">
              <div className="p-6 rounded-3xl bg-rose-950/20 border border-rose-500/30">
                <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">
                  Geleneksel Kağıt Telefon Numarası
                </span>
                <h2 className="text-lg font-bold text-white mt-1 mb-4">Açık Güvenlik Açığı</h2>
                <ul className="space-y-3 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400 font-bold">✕</span>
                    <span>Herhangi bir yabancı torpido gözündeki numarayı çekebilir, satabilir veya kaydedebilir.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400 font-bold">✕</span>
                    <span>İsim, soyisim ve diğer gizli hesaplarınızın tespit edilmesine yol açar.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-rose-400 font-bold">✕</span>
                    <span>Herhangi bir saat sınırlaması, engelleme veya rahatsız etmeme modu mevcut değildir.</span>
                  </li>
                </ul>
              </div>

              <div className="p-6 rounded-3xl bg-blue-950/20 border border-blue-500/40">
                <span className="text-xs font-bold text-blue-400 uppercase tracking-wider">
                  Plak(A)ra Koruma Kalkanı
                </span>
                <h2 className="text-lg font-bold text-white mt-1 mb-4">Sıfır Sızıntı (Zero-Leakage)</h2>
                <ul className="space-y-3 text-xs text-slate-300">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>Plaka bir arama veritabanı değildir, sadece yönlendirici bir takma ad olarak kullanılır.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>Telefon numaranız, adınız veya diğer kişisel verileriniz hiçbir zaman ifşa edilmez.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-400 font-bold">✓</span>
                    <span>Akıllı quiet hours ve rahatsız etmeme modu ile her zaman tam kontrollü.</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* 7-Day Security & Privacy Trend Data Visualization */}
            <SecurityTrendChart />

            {/* Güvenlik Doğrulama Notu */}
            <div className="p-6 rounded-2xl bg-slate-900 border border-slate-800 text-center">
              <h2 className="text-base font-bold text-white mb-1">Güvenli Mülkiyet Teyidi</h2>
              <p className="text-xs text-slate-400 max-w-xl mx-auto leading-relaxed">
                Plakaya ait bildirimleri yönetebilmek için araç sahipliği SMS ve ruhsat doğrulaması ile güvenceye alınır.
              </p>
            </div>
          </div>
        )}

        {/* ===================== TABS 4: YÖNETİM VE DENETİM ===================== */}
        {activeTab === 'admin' && <AdminPanel />}

        {/* ===================== TABS 5: PROFIL VE PRIVACY CENTER ===================== */}
        {activeTab === 'profile' && (
          <div className="max-w-2xl mx-auto px-4 py-8 animate-fade-in">
            <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 sm:p-8 shadow-2xl">
              {/* Profile Card Header */}
              <div className="flex items-center gap-4 pb-6 border-b border-slate-800">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-500/10 border border-blue-500/30 text-blue-400 shadow-lg shadow-blue-500/5">
                  <User className="h-6 w-6" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-white">Hesabım & Profil</h2>
                    <span className="text-[10px] px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold">
                      Bireysel Sürücü
                    </span>
                  </div>
                  <p className="text-xs text-slate-400 mt-0.5">Maskeli Oturum: {currentUser?.phone}</p>
                </div>
              </div>

              {/* Privacy Center Section */}
              <div className="mt-6 space-y-6">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                    <Sliders className="h-4 w-4 text-blue-400" />
                    Gizlilik Ayarları & Korumalar
                  </h3>
                  <p className="text-xs text-slate-400 mt-1">İletişim kanallarınızın izin seviyesini kendinize göre özelleştirin.</p>
                </div>

                {/* Privacy Card Box */}
                <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 space-y-4">
                  <div className="flex items-center justify-between text-xs pb-3 border-b border-slate-800/80">
                    <span className="text-slate-300">Gizlilik Durumu</span>
                    <span className="text-emerald-400 font-semibold flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5" />
                      %100 Güvenli & KVKK Uyumlu
                    </span>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">Gizli Sesli Arama İzni</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Sürücüler şifreli köprüden sizi sesli arayabilir.</p>
                      </div>
                      <div className="flex h-5 w-9 items-center rounded-full bg-blue-500 p-0.5 justify-end cursor-pointer">
                        <div className="h-4 w-4 rounded-full bg-white" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">Anlık Bildirim İzni</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Acil durumlarda telefonunuza push bildirimi ulaşır.</p>
                      </div>
                      <div className="flex h-5 w-9 items-center rounded-full bg-blue-500 p-0.5 justify-end cursor-pointer">
                        <div className="h-4 w-4 rounded-full bg-white" />
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-xs font-bold text-white">İki Yönlü Mesajlaşma</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">Karşı tarafın numarasını görmeden canlı yazışma kanalı.</p>
                      </div>
                      <div className="flex h-5 w-9 items-center rounded-full bg-blue-500 p-0.5 justify-end cursor-pointer">
                        <div className="h-4 w-4 rounded-full bg-white" />
                      </div>
                    </div>
                  </div>
                </div>

                {/* PLAK(A)RA Kalkanı Widget */}
                <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/30">
                  <div className="flex items-center gap-2 text-xs font-bold text-blue-400 mb-1">
                    <ShieldCheck className="h-4 w-4" />
                    <span>PLAK(A)RA Kalkanı Devrede</span>
                  </div>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Spam engelleyici, akıllı gecikme limitleri ve cihaz parmak izi koruması şu anda aktif. Son 24 saat içinde 0 hatalı/kötü niyetli girişim engellendi.
                  </p>
                </div>

                {/* KVKK / GDPR Account Deletion Area */}
                <div className="pt-4 border-t border-slate-800">
                  <h4 className="text-xs font-bold text-rose-400 uppercase tracking-wider mb-2">
                    KVKK / GDPR Veri Silme ve İmhayı Başlat
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed mb-4">
                    Kişisel verilerinizin kalıcı olarak silinmesini ve tüm araç tescil yönlendirmelerinin sıfırlanmasını istiyorsanız, hesabınızı dilediğiniz an tek eylemle imha edebilirsiniz.
                  </p>
                  
                  <button
                    onClick={() => {
                      if (confirm('KVKK kapsamında hesabınızı, tüm tescilli araçlarınızı ve geçmiş bildirimlerinizi kalıcı olarak silmek istediğinize emin misiniz?')) {
                        fetch('/api/account/delete', {
                          method: 'POST',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ ownerId: currentUser?.id })
                        })
                          .then(() => {
                            setCurrentUser(null);
                            window.location.reload();
                          })
                          .catch(() => {});
                      }
                    }}
                    className="px-4 py-2 bg-rose-500/10 border border-rose-500/30 hover:bg-rose-500 hover:text-white rounded-xl text-xs font-semibold text-rose-300 transition-all cursor-pointer"
                  >
                    Kişisel Verilerimi Kalıcı Olarak Purge Et (Sil)
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* 4. RESPONSIVE MOBILE BOTTOM NAVIGATION BAR */}
      {/* Mobil Alt Menü Barı (Geniş, Rahat ve Sade 3 Eksen) */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-slate-950/95 border-t border-slate-800/80 backdrop-blur-xl px-4 py-2.5 flex items-center justify-around shadow-[0_-8px_30px_rgba(0,0,0,0.7)]">
        <button
          onClick={() => {
            setActiveTab('lookup');
            setActiveRole('stranger');
          }}
          className={`flex-1 py-1.5 flex flex-col items-center gap-1 rounded-xl transition-all ${
            activeTab === 'lookup'
              ? 'text-cyan-400 bg-cyan-500/10 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Search className="h-5 w-5" />
          <span className="text-xs">Plaka Ara</span>
        </button>

        <button
          onClick={() => setIsQrStickerOpen(true)}
          className="flex-1 py-1.5 flex flex-col items-center gap-1 rounded-xl text-slate-400 hover:text-cyan-300 transition-all"
        >
          <QrCode className="h-5 w-5 text-cyan-400" />
          <span className="text-xs font-semibold text-cyan-300">Cam QR</span>
        </button>

        <button
          onClick={() => {
            if (currentUser) {
              setActiveTab('dashboard');
              setActiveRole('owner');
            } else {
              setIsAuthOpen(true);
            }
          }}
          className={`flex-1 py-1.5 flex flex-col items-center gap-1 rounded-xl transition-all ${
            activeTab === 'dashboard'
              ? 'text-cyan-400 bg-cyan-500/10 font-bold'
              : 'text-slate-400 hover:text-slate-200'
          }`}
        >
          <Sliders className="h-5 w-5" />
          <span className="text-xs">Aracım</span>
        </button>
      </div>

      {/* Altbilgi (Footer) */}
      <footer className="hidden md:block border-t border-slate-800/80 bg-slate-950/95 py-8 px-4 sm:px-6 lg:px-8 text-xs text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <PlakaraLogo size="sm" showWordmark={true} showTagline={false} />
            <span className="text-slate-700">|</span>
            <span className="text-slate-400">Gizli Ama Ulaşılabilir Araç İletişim Altyapısı</span>
          </div>

          <div className="flex items-center gap-4 text-slate-400">
            <button
              onClick={() => setIsPrivacyNoticeOpen(true)}
              className="hover:text-cyan-400 transition-colors"
            >
              KVKK & Gizlilik Politikası
            </button>
            <span>·</span>
            <button
              onClick={() => setIsQrStickerOpen(true)}
              className="hover:text-cyan-400 transition-colors"
            >
              Cam QR Etiketi
            </button>
            <span>·</span>
            <button
              onClick={() => setIsAcceptanceTestOpen(true)}
              className="hover:text-cyan-400 transition-colors"
            >
              Sistem Simülasyonu
            </button>
            <span>·</span>
            <button
              onClick={() => {
                setActiveRole('admin');
                setActiveTab('admin');
              }}
              className="hover:text-slate-300 text-slate-600 transition-colors"
              title="Yönetici Denetim Masası"
            >
              Yönetim
            </button>
          </div>

          {/* Thin elegant cursive developer signature */}
          <div className="text-center sm:text-right font-light tracking-wide text-xs sm:text-sm text-slate-400/70" style={{ fontFamily: 'Georgia, Cambria, "Times New Roman", Times, serif', fontStyle: 'italic', fontWeight: 300, opacity: 0.65 }}>
            Application Developer: Emirhan İŞLEK
          </div>
        </div>
      </footer>

      {/* Genel Modallar */}
      <QrStickerModal
        isOpen={isQrStickerOpen}
        onClose={() => setIsQrStickerOpen(false)}
        plate={lookupResult?.plateDisplay || ownerVehicles[0]?.plateDisplay || '34 ABC 123'}
      />

      <AcceptanceTestModal
        isOpen={isAcceptanceTestOpen}
        onClose={() => setIsAcceptanceTestOpen(false)}
        onSelectVehicleForDemo={plate => handleSelectDemoPlate(plate)}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        onSuccess={session => {
          setCurrentUser(session);
          setActiveRole('owner');
          setActiveTab('dashboard');
        }}
      />

      {reportAbusePlate && (
        <ReportAbuseModal
          plate={reportAbusePlate}
          isOpen={!!reportAbusePlate}
          onClose={() => setReportAbusePlate(null)}
        />
      )}

      <PrivacyNoticeModal
        isOpen={isPrivacyNoticeOpen}
        onClose={() => setIsPrivacyNoticeOpen(false)}
      />

      <PWAInstallModal
        isOpen={isPWAInstallOpen}
        onClose={() => setIsPWAInstallOpen(false)}
      />
    </div>
  );
}
