import React, { useState, useEffect } from 'react';
import {
  Car,
  Bell,
  Clock,
  Shield,
  QrCode,
  Users,
  Ban,
  Plus,
  CheckCircle2,
  ShieldAlert
} from 'lucide-react';
import { Vehicle, Alert, PrivacyMode, AuthorizedDriver, BlockedEntity, VehicleType } from '../types/index.js';
import { OWNER_QUICK_RESPONSES } from '../utils/alertCategories.js';
import { QrCodeModal } from './QrCodeModal.js';
import { VerificationModal } from './VerificationModal.js';
import { formatPlateInput } from '../utils/plate.js';

interface OwnerDashboardProps {
  ownerId: string;
  onOpenPrivacyNotice: () => void;
}

export const OwnerDashboard: React.FC<OwnerDashboardProps> = ({ ownerId, onOpenPrivacyNotice }) => {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [activeTab, setActiveTab] = useState<'vehicles' | 'alerts' | 'history' | 'drivers' | 'shield' | 'kvkk'>('vehicles');
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  // Modal durumları
  const [qrVehicle, setQrVehicle] = useState<Vehicle | null>(null);
  const [verifyVehicle, setVerifyVehicle] = useState<Vehicle | null>(null);
  const [isAddVehicleOpen, setIsAddVehicleOpen] = useState(false);

  // Yeni araç formu
  const [newPlate, setNewPlate] = useState('');
  const [newType, setNewType] = useState<VehicleType>('car');
  const [newNickname, setNewNickname] = useState('');
  const [isAdding, setIsAdding] = useState(false);
  const [addError, setAddError] = useState<string | null>(null);

  // Sürücüler & Engellenenler
  const [drivers, setDrivers] = useState<AuthorizedDriver[]>([]);
  const [newDriverName, setNewDriverName] = useState('');
  const [newDriverPhone, setNewDriverPhone] = useState('');
  const [newDriverRole, setNewDriverRole] = useState<'spouse' | 'family' | 'employee'>('spouse');

  const [blockedList, setBlockedList] = useState<BlockedEntity[]>([]);

  // Verileri yenile
  const refreshData = async () => {
    try {
      const [vehRes, altRes] = await Promise.all([
        fetch(`/api/owner/vehicles?ownerId=${ownerId}`),
        fetch(`/api/owner/alerts?ownerId=${ownerId}`)
      ]);

      if (vehRes.ok) {
        const vData = await vehRes.json();
        setVehicles(vData.vehicles || []);
        if (vData.vehicles?.length > 0 && !selectedVehicle) {
          setSelectedVehicle(vData.vehicles[0]);
        }
      }

      if (altRes.ok) {
        const aData = await altRes.json();
        setAlerts(aData.alerts || []);
      }
    } catch (err) {
      console.error('Veri yenilenirken hata:', err);
    }
  };

  useEffect(() => {
    refreshData();
    const interval = setInterval(refreshData, 3000);
    return () => clearInterval(interval);
  }, [ownerId]);

  useEffect(() => {
    if (!selectedVehicle) return;

    fetch(`/api/vehicles/${selectedVehicle.id}/drivers`)
      .then(res => res.json())
      .then(data => setDrivers(data.drivers || []))
      .catch(() => {});

    fetch(`/api/vehicles/${selectedVehicle.id}/blocked`)
      .then(res => res.json())
      .then(data => setBlockedList(data.blocked || []))
      .catch(() => {});
  }, [selectedVehicle?.id]);

  const handleSendResponse = async (alertId: string, responseText: string) => {
    try {
      const res = await fetch('/api/alerts/owner-response', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ alertId, responseText })
      });

      if (res.ok) {
        refreshData();
      }
    } catch (err) {
      console.error('Yanıt iletilirken hata:', err);
    }
  };

  const handleUpdatePrivacyMode = async (vehicleId: string, mode: PrivacyMode) => {
    try {
      const res = await fetch(`/api/vehicles/${vehicleId}/privacy`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ privacyMode: mode })
      });

      if (res.ok) {
        refreshData();
      }
    } catch (err) {
      console.error('Gizlilik modu güncellenemedi:', err);
    }
  };

  const handleAddVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsAdding(true);
    setAddError(null);

    try {
      const res = await fetch('/api/vehicles/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          plate: newPlate,
          vehicleType: newType,
          nickname: newNickname.trim() || undefined,
          ownerId
        })
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Araç kaydedilemedi');
      }

      setIsAddVehicleOpen(false);
      setNewPlate('');
      setNewNickname('');
      refreshData();
    } catch (err: unknown) {
      setAddError(err instanceof Error ? err.message : 'Araç eklenirken hata oluştu');
    } finally {
      setIsAdding(false);
    }
  };

  const handleAddDriver = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedVehicle || !newDriverName.trim()) return;

    try {
      const res = await fetch(`/api/vehicles/${selectedVehicle.id}/drivers`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newDriverName.trim(),
          phone: newDriverPhone.trim() || '+90 533 000 0000',
          role: newDriverRole
        })
      });

      if (res.ok) {
        setNewDriverName('');
        setNewDriverPhone('');
        const dRes = await fetch(`/api/vehicles/${selectedVehicle.id}/drivers`);
        const data = await dRes.json();
        setDrivers(data.drivers || []);
      }
    } catch (err) {
      console.error('Sürücü eklenemedi:', err);
    }
  };

  const handleDeleteAccount = async () => {
    if (!confirm('KVKK kapsamında hesabınızı, tüm araçlarınızı ve iletişim kayıtlarınızı kalıcı olarak silmek istediğinize emin misiniz?')) {
      return;
    }

    try {
      await fetch('/api/account/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ownerId })
      });
      window.location.reload();
    } catch {
      // Hata durumu
    }
  };

  const pendingAlerts = alerts.filter(a => a.status !== 'resolved' && a.status !== 'dismissed');

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Üst Karşılama ve Durum Çubuğu */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Araç Güvenlik Kontrolü
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-xs text-slate-400">Gizli İletişim Aktif</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">Araç Sahibi Paneli</h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsAddVehicleOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-700/20 active:scale-[0.98] transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>Yeni Araç Ekle</span>
          </button>
        </div>
      </div>

      {/* Alt Sekmeler */}
      <div className="flex items-center gap-2 my-6 overflow-x-auto pb-2 border-b border-slate-800/80">
        <button
          onClick={() => setActiveTab('vehicles')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
            activeTab === 'vehicles'
              ? 'bg-slate-800 text-white font-semibold border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Car className="h-4 w-4 text-emerald-400" />
          <span>Araçlarım ({vehicles.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('alerts')}
          className={`relative flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
            activeTab === 'alerts'
              ? 'bg-slate-800 text-white font-semibold border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Bell className="h-4 w-4 text-emerald-400" />
          <span>Gelen Bildirimler</span>
          {pendingAlerts.length > 0 && (
            <span className="ml-1 px-1.5 py-0.2 rounded-full bg-emerald-500 text-slate-950 font-bold text-[10px]">
              {pendingAlerts.length}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
            activeTab === 'history'
              ? 'bg-slate-800 text-white font-semibold border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Clock className="h-4 w-4 text-emerald-400" />
          <span>İletişim Geçmişi</span>
        </button>

        <button
          onClick={() => setActiveTab('drivers')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
            activeTab === 'drivers'
              ? 'bg-slate-800 text-white font-semibold border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Users className="h-4 w-4 text-emerald-400" />
          <span>Aile & Sürücü Yönlendirmesi</span>
        </button>

        <button
          onClick={() => setActiveTab('shield')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
            activeTab === 'shield'
              ? 'bg-slate-800 text-white font-semibold border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ShieldAlert className="h-4 w-4 text-emerald-400" />
          <span>Taciz Kalkanı & Engellenenler</span>
        </button>

        <button
          onClick={() => setActiveTab('kvkk')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium rounded-xl transition-colors whitespace-nowrap ${
            activeTab === 'kvkk'
              ? 'bg-slate-800 text-white font-semibold border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Shield className="h-4 w-4 text-emerald-400" />
          <span>KVKK & Veri Hakları</span>
        </button>
      </div>

      {/* ---------------- SEKME 1: ARAÇLARIM ---------------- */}
      {activeTab === 'vehicles' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {vehicles.map(v => {
              const isSelected = selectedVehicle?.id === v.id;
              return (
                <div
                  key={v.id}
                  onClick={() => setSelectedVehicle(v)}
                  className={`relative p-5 rounded-3xl border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-slate-900 border-emerald-500 shadow-xl shadow-emerald-500/10 ring-1 ring-emerald-500/20'
                      : 'bg-slate-900/60 border-slate-800 hover:border-slate-700 hover:bg-slate-900'
                  }`}
                >
                  {/* Plaka ve Araç Tipi */}
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center rounded-xl bg-white border border-slate-300 overflow-hidden shadow-sm">
                        <span className="w-6 py-1 bg-blue-700 text-white font-bold text-[9px] text-center">
                          TR
                        </span>
                        <span className="px-2.5 py-1 text-slate-950 font-plate text-base font-black tracking-wider">
                          {v.plateDisplay}
                        </span>
                      </div>
                      {v.nickname && (
                        <p className="text-xs text-slate-400 mt-1.5 font-medium">{v.nickname}</p>
                      )}
                    </div>

                    <span className="text-[11px] font-semibold capitalize text-slate-400 bg-slate-800 px-2 py-0.5 rounded-md">
                      {v.vehicleType === 'car' ? 'Otomobil' : v.vehicleType === 'motorcycle' ? 'Motosiklet' : v.vehicleType === 'commercial' ? 'Ticari' : 'Filo'}
                    </span>
                  </div>

                  {/* Doğrulama Durumu */}
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5 text-emerald-400 font-medium">
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Seviye {v.verificationLevel} Doğrulandı</span>
                    </div>

                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setVerifyVehicle(v);
                      }}
                      className="text-[11px] font-semibold text-emerald-400 hover:underline"
                    >
                      Seviye Yükselt
                    </button>
                  </div>

                  {/* Gizlilik Modu Seçimi */}
                  <div className="mt-4">
                    <label className="block text-[11px] font-medium text-slate-400 mb-1">
                      İletişim Gizlilik Modu:
                    </label>
                    <select
                      value={v.privacyMode}
                      onClick={e => e.stopPropagation()}
                      onChange={e => handleUpdatePrivacyMode(v.id, e.target.value as PrivacyMode)}
                      className="w-full bg-slate-800 border border-slate-700 rounded-xl px-2.5 py-1.5 text-xs text-white outline-none focus:border-emerald-500"
                    >
                      <option value="all">Tüm Aramalar + Acil Bildirimler</option>
                      <option value="alerts_only">Yalnızca Acil Bildirimler (Arama Kapalı)</option>
                      <option value="emergency_only">Yalnızca Hayati Tehlike / Acil Durumlar</option>
                      <option value="dnd">Rahatsız Etme (Tamamen Sessiz)</option>
                    </select>
                  </div>

                  {/* Hızlı Kart Eylemleri */}
                  <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between">
                    <button
                      onClick={e => {
                        e.stopPropagation();
                        setQrVehicle(v);
                      }}
                      className="inline-flex items-center gap-1.5 text-xs text-slate-300 hover:text-white font-medium py-1 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 transition-colors"
                    >
                      <QrCode className="h-3.5 w-3.5 text-emerald-400" />
                      <span>QR Ön Cam Kartı</span>
                    </button>

                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Shield className="h-3 w-3 text-emerald-400" />
                      <span>Numara Maskeli</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ---------------- SEKME 2: GELEN BİLDİRİMLER ---------------- */}
      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {pendingAlerts.length === 0 ? (
            <div className="p-12 text-center bg-slate-900/40 border border-slate-800 rounded-3xl">
              <CheckCircle2 className="h-10 w-10 text-emerald-400 mx-auto mb-3" />
              <h3 className="text-base font-bold text-white">Harika! Bekleyen park bildirimi yok.</h3>
              <p className="text-xs text-slate-400 mt-1 max-w-sm mx-auto">
                Biri aracınızla ilgili acil bildirim gönderdiğinde burada anlık olarak görünecektir.
              </p>
            </div>
          ) : (
            pendingAlerts.map(alert => (
              <div
                key={alert.id}
                className="p-5 rounded-3xl bg-slate-900 border border-emerald-500/40 shadow-xl shadow-emerald-500/5 relative"
              >
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-slate-800">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-emerald-500/20 text-emerald-400">
                      <Bell className="h-4 w-4" />
                    </span>
                    <div>
                      <span className="text-xs font-bold text-white uppercase tracking-wider">
                        {alert.category.replace(/_/g, ' ')}
                      </span>
                      <span className="text-slate-600 mx-1.5">·</span>
                      <span className="font-plate text-xs font-bold text-emerald-400">
                        {alert.plateNormalized}
                      </span>
                    </div>
                  </div>

                  <span className="text-xs text-slate-400 font-mono">
                    {new Date(alert.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </span>
                </div>

                {alert.customNote && (
                  <div className="mt-3 p-3 rounded-xl bg-slate-950/60 border border-slate-800 text-xs text-slate-300">
                    <span className="text-slate-500 font-medium">Sürücünün Notu: </span>
                    {alert.customNote}
                  </div>
                )}

                {/* 1 Dokunuş Hızlı Yanıtlar */}
                <div className="mt-4">
                  <p className="text-xs font-semibold text-slate-400 mb-2">
                    Sürücüye Tek Dokunuşla Yanıt Gönder:
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {OWNER_QUICK_RESPONSES.map(resp => (
                      <button
                        key={resp}
                        type="button"
                        onClick={() => handleSendResponse(alert.id, resp)}
                        className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-medium shadow-sm transition-all active:scale-[0.98]"
                      >
                        {resp}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* ---------------- SEKME 3: İLETİŞİM GEÇMİŞİ ---------------- */}
      {activeTab === 'history' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl overflow-hidden">
          <h3 className="text-base font-bold text-white mb-4">Geçmiş Araç İletişim Kayıtları</h3>

          {alerts.length === 0 ? (
            <p className="text-xs text-slate-400 text-center py-8">Henüz kaydedilmiş iletişim geçmişi bulunmuyor.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-300">
                <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                  <tr>
                    <th className="py-3 px-4">Plaka</th>
                    <th className="py-3 px-4">Bildirim Nedeni</th>
                    <th className="py-3 px-4">Tarih & Saat</th>
                    <th className="py-3 px-4">Sahip Yanıtı</th>
                    <th className="py-3 px-4">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60">
                  {alerts.map(a => (
                    <tr key={a.id} className="hover:bg-slate-800/30">
                      <td className="py-3 px-4 font-plate font-bold text-white">{a.plateNormalized}</td>
                      <td className="py-3 px-4">{a.category.replace(/_/g, ' ')}</td>
                      <td className="py-3 px-4 text-slate-400 font-mono">
                        {new Date(a.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                      </td>
                      <td className="py-3 px-4 text-emerald-400 font-medium">
                        {a.ownerResponse || '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-semibold">
                          {a.status === 'resolved' ? 'Çözüldü' : 'İletildi'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* ---------------- SEKME 4: YETKİLİ SÜRÜCÜLER ---------------- */}
      {activeTab === 'drivers' && selectedVehicle && (
        <div className="space-y-6">
          <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800 mb-4">
              <div>
                <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
                  Akıllı Yönlendirme
                </span>
                <h3 className="text-lg font-bold text-white mt-0.5">
                  {selectedVehicle.plateDisplay} İçin Yetkili Sürücüler
                </h3>
                <p className="text-xs text-slate-400 mt-1">
                  Eşinizi, aile bireyinizi veya şirket şoförünüzü yetkilendirin. Gelen acil bildirimler kimsenin telefon numarasını ifşa etmeden sırayla yönlendirilir.
                </p>
              </div>
            </div>

            {/* Mevcut Sürücüler */}
            <div className="space-y-3 mb-6">
              {drivers.length === 0 ? (
                <p className="text-xs text-slate-500">Henüz ikincil bir sürücü eklenmedi.</p>
              ) : (
                drivers.map(d => (
                  <div
                    key={d.id}
                    className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800"
                  >
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-xl bg-slate-800 text-emerald-400 flex items-center justify-center">
                        <Users className="h-4 w-4" />
                      </div>
                      <div>
                        <p className="text-xs font-bold text-white">{d.name}</p>
                        <p className="text-[11px] text-slate-400 capitalize">
                          Rol: {d.role === 'spouse' ? 'Eş' : d.role === 'family' ? 'Aile Bireyi' : 'Çalışan / Şoför'}
                        </p>
                      </div>
                    </div>
                    <span className="text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded">
                      Öncelik {d.notifyPriority}
                    </span>
                  </div>
                ))
              )}
            </div>

            {/* Sürücü Ekleme Formu */}
            <form onSubmit={handleAddDriver} className="p-4 rounded-2xl bg-slate-800/40 border border-slate-800">
              <h4 className="text-xs font-bold text-white mb-3">Güvenilir Sürücü Ekle</h4>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  placeholder="Sürücü Adı (Örn: Eşim / Ahmet)"
                  value={newDriverName}
                  onChange={e => setNewDriverName(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                />
                <input
                  type="text"
                  placeholder="Telefon (Şifreli saklanır)"
                  value={newDriverPhone}
                  onChange={e => setNewDriverPhone(e.target.value)}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                />
                <select
                  value={newDriverRole}
                  onChange={e => setNewDriverRole(e.target.value as 'spouse' | 'family' | 'employee')}
                  className="bg-slate-900 border border-slate-700 rounded-xl px-3 py-2 text-xs text-white outline-none focus:border-emerald-500"
                >
                  <option value="spouse">Eş</option>
                  <option value="family">Aile Bireyi</option>
                  <option value="employee">Çalışan / Şoför</option>
                </select>
              </div>

              <div className="mt-3 flex justify-end">
                <button
                  type="submit"
                  disabled={!newDriverName.trim()}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs transition-colors disabled:opacity-50"
                >
                  Sürücüyü Yetkilendir
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ---------------- SEKME 5: TACİZ KALKANI & ENGELLENENLER ---------------- */}
      {activeTab === 'shield' && selectedVehicle && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <div className="pb-4 border-b border-slate-800 mb-4">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              Taciz Koruması
            </span>
            <h3 className="text-lg font-bold text-white mt-0.5">
              Taciz Kalkanı & Engellenenler ({selectedVehicle.plateDisplay})
            </h3>
            <p className="text-xs text-slate-400 mt-1">
              Plakapp peş peşe gelen spam bildirimleri otomatik soğutma süresine sokar. Rahatsız edici cihazları tek tuşla engelleyebilirsiniz.
            </p>
          </div>

          <div className="space-y-3">
            {blockedList.length === 0 ? (
              <p className="text-xs text-slate-500 py-4">Şu anda engellenmiş bir gönderici yok. Aracınız otomatik frekans kalkanı ile korunmaktadır.</p>
            ) : (
              blockedList.map(b => (
                <div
                  key={b.id}
                  className="flex items-center justify-between p-3.5 rounded-2xl bg-slate-950/60 border border-slate-800"
                >
                  <div className="flex items-center gap-3">
                    <Ban className="h-4 w-4 text-rose-400" />
                    <div>
                      <p className="text-xs font-bold text-white">Engelli Cihaz: {b.fingerprint.slice(0, 14)}...</p>
                      <p className="text-[11px] text-slate-400">{new Date(b.blockedAt).toLocaleDateString()} tarihinde engellendi</p>
                    </div>
                  </div>
                  <span className="text-xs text-rose-400 bg-rose-500/10 px-2 py-0.5 rounded font-semibold">
                    Engellendi
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* ---------------- SEKME 6: KVKK & VERİ HAKLARI ---------------- */}
      {activeTab === 'kvkk' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <div className="pb-4 border-b border-slate-800">
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-wider">
              Veri Gizliliği & Rıza Yönetimi
            </span>
            <h3 className="text-lg font-bold text-white mt-0.5">KVKK & GDPR Hakları Merkezi</h3>
            <p className="text-xs text-slate-400 mt-1">
              6698 Sayılı Kişisel Verilerin Korunması Kanunu uyarınca verileriniz size aittir. Cep telefonu numaranız hiçbir sorgulamada dışarıya açılmaz.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
              <h4 className="text-xs font-bold text-white mb-1">Açık Rıza & Bildirim Durumu</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed mb-3">
                Anonim plaka yönlendirmesi ve maskeli sesli köprü kullanımı için açık rızanız mevcuttur.
              </p>
              <button
                onClick={onOpenPrivacyNotice}
                className="text-xs font-semibold text-emerald-400 hover:underline"
              >
                KVKK Aydınlatma Metnini İncele →
              </button>
            </div>

            <div className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800">
              <h4 className="text-xs font-bold text-white mb-1">Veri Minimizasyonu Güvencesi</h4>
              <p className="text-[11px] text-slate-400 leading-relaxed">
                Plakapp ev adresi, T.C. kimlik numarası veya doğum tarihi gibi gereksiz verileri ASLA toplamaz. Yönlendirme sadece standartlaştırılmış plaka üzerinden yapılır.
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-800 flex items-center justify-between">
            <div>
              <h4 className="text-xs font-bold text-rose-400">Hesabı ve Araç Kayıtlarını Kalıcı Olarak Sil</h4>
              <p className="text-[11px] text-slate-500">
                Telefon numaranızı, araçlarınızı ve geçmiş bildirim kayıtlarınızı tüm yönlendiricilerden kalıcı olarak temizleyin.
              </p>
            </div>

            <button
              onClick={handleDeleteAccount}
              className="px-4 py-2 rounded-xl bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/40 text-rose-300 font-semibold text-xs transition-colors"
            >
              Tüm Verileri Sil
            </button>
          </div>
        </div>
      )}

      {/* Modal: Araç Ekle */}
      {isAddVehicleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
          <div className="w-full max-w-md bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-2xl">
            <h3 className="text-lg font-bold text-white mb-4">Yeni Araç Kaydet</h3>

            {addError && (
              <div className="p-3 mb-4 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-300 text-xs">
                {addError}
              </div>
            )}

            <form onSubmit={handleAddVehicle} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Araç Plakası
                </label>
                <input
                  type="text"
                  placeholder="34 ABC 123"
                  value={newPlate}
                  onChange={e => setNewPlate(formatPlateInput(e.target.value))}
                  required
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-base font-plate font-bold uppercase text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Araç Türü
                </label>
                <select
                  value={newType}
                  onChange={e => setNewType(e.target.value as VehicleType)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white outline-none focus:border-emerald-500"
                >
                  <option value="car">Otomobil (Sedan / SUV / Hatchback)</option>
                  <option value="motorcycle">Motosiklet</option>
                  <option value="commercial">Ticari Araç / Minibüs</option>
                  <option value="fleet">Şirket Filosu</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-400 mb-1.5">
                  Özel İsim / Lakap (Opsiyonel, sadece siz görürsünüz)
                </label>
                <input
                  type="text"
                  placeholder="Örn: Günlük Araç"
                  value={newNickname}
                  onChange={e => setNewNickname(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-slate-500 outline-none focus:border-emerald-500"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAddVehicleOpen(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white"
                >
                  İptal
                </button>
                <button
                  type="submit"
                  disabled={isAdding || newPlate.trim().length < 4}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md disabled:opacity-50 transition-colors"
                >
                  {isAdding ? 'Kaydediliyor...' : 'Aracı Kaydet'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* QR Kod Modalı */}
      {qrVehicle && (
        <QrCodeModal
          vehicle={qrVehicle}
          isOpen={!!qrVehicle}
          onClose={() => setQrVehicle(null)}
        />
      )}

      {/* Mülkiyet Doğrulama Modalı */}
      {verifyVehicle && (
        <VerificationModal
          vehicle={verifyVehicle}
          isOpen={!!verifyVehicle}
          onClose={() => setVerifyVehicle(null)}
          onVerified={() => refreshData()}
        />
      )}
    </div>
  );
};
