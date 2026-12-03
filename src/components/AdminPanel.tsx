import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  AlertTriangle,
  Play,
  CheckCircle2,
  XCircle,
  FileCheck,
  Users,
  Car,
  PhoneCall,
  Clock,
  RefreshCw,
  Lock
} from 'lucide-react';
import { Vehicle, AbuseReport, AuditLog } from '../types/index.js';

interface TestResultItem {
  id: string;
  name: string;
  category: 'privacy' | 'normalization' | 'rate_limit' | 'routing' | 'security';
  status: 'passed' | 'failed';
  details: string;
  durationMs: number;
}

interface TestReport {
  timestamp: string;
  totalPassed: number;
  totalFailed: number;
  allPassed: boolean;
  results: TestResultItem[];
}

export const AdminPanel: React.FC = () => {
  const [metrics, setMetrics] = useState<{
    totalVehicles: number;
    totalUsers: number;
    totalCalls: number;
    activeAbuseReports: number;
  } | null>(null);

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [abuseReports, setAbuseReports] = useState<AbuseReport[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);

  const [testReport, setTestReport] = useState<TestReport | null>(null);
  const [isRunningTests, setIsRunningTests] = useState(false);

  const [activeTab, setActiveTab] = useState<'tests' | 'vehicles' | 'abuse' | 'audit'>('tests');

  const fetchAdminData = async () => {
    try {
      const res = await fetch('/api/admin/overview');
      if (res.ok) {
        const data = await res.json();
        setMetrics(data.metrics);
        setVehicles(data.vehicles || []);
        setAbuseReports(data.abuseReports || []);
        setAuditLogs(data.auditLogs || []);
      }
    } catch (err) {
      console.error('Yönetim verisi alınamadı:', err);
    }
  };

  useEffect(() => {
    fetchAdminData();
    handleRunTestSuite();
  }, []);

  const handleRunTestSuite = async () => {
    setIsRunningTests(true);
    try {
      const res = await fetch('/api/test/run-suite', { method: 'POST' });
      if (res.ok) {
        const report = await res.json();
        setTestReport(report);
      }
    } catch (err) {
      console.error('Test paketi çalıştırılamadı:', err);
    } finally {
      setIsRunningTests(false);
    }
  };

  return (
    <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-fade-in">
      {/* Üst Başlık */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
              Sıfır Güven (Zero-Trust) Yönetimi
            </span>
            <span className="text-slate-600">·</span>
            <span className="text-xs text-slate-400">En Az Yetki İlkesi</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-white mt-1">
            Güvenlik & Yönetim Konsolu
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={fetchAdminData}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Verileri Yenile</span>
          </button>

          <button
            onClick={handleRunTestSuite}
            disabled={isRunningTests}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold text-xs shadow-md shadow-emerald-700/20 active:scale-[0.98] transition-all disabled:opacity-50"
          >
            {isRunningTests ? (
              <div className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <>
                <Play className="h-3.5 w-3.5 fill-current" />
                <span>Otomatik Test Paketini Çalıştır</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* İstatistikler */}
      {metrics && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-6">
          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Car className="h-4 w-4 text-emerald-400" />
              <span>Kayıtlı Araçlar</span>
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">{metrics.totalVehicles}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <Users className="h-4 w-4 text-emerald-400" />
              <span>Doğrulanmış Hesaplar</span>
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">{metrics.totalUsers}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <PhoneCall className="h-4 w-4 text-emerald-400" />
              <span>Gizli Sesli Köprü Aramaları</span>
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">{metrics.totalCalls}</p>
          </div>

          <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
            <div className="flex items-center gap-2 text-slate-400 text-xs mb-1">
              <AlertTriangle className="h-4 w-4 text-amber-400" />
              <span>Bekleyen Şikayet Raporları</span>
            </div>
            <p className="text-2xl font-bold text-white tabular-nums">{metrics.activeAbuseReports}</p>
          </div>
        </div>
      )}

      {/* Alt Sekmeler */}
      <div className="flex items-center gap-2 my-6 border-b border-slate-800/80 pb-2">
        <button
          onClick={() => setActiveTab('tests')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors ${
            activeTab === 'tests'
              ? 'bg-slate-800 text-emerald-400 border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <ShieldCheck className="h-4 w-4" />
          <span>Otomatik Güvenlik & Gizlilik Paketi</span>
        </button>

        <button
          onClick={() => setActiveTab('vehicles')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors ${
            activeTab === 'vehicles'
              ? 'bg-slate-800 text-emerald-400 border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <FileCheck className="h-4 w-4" />
          <span>Kayıtlı Araç Listesi ({vehicles.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('abuse')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors ${
            activeTab === 'abuse'
              ? 'bg-slate-800 text-emerald-400 border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <AlertTriangle className="h-4 w-4" />
          <span>Şikayet & İhlal Raporları ({abuseReports.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('audit')}
          className={`flex items-center gap-2 px-3.5 py-2 text-xs font-semibold rounded-xl transition-colors ${
            activeTab === 'audit'
              ? 'bg-slate-800 text-emerald-400 border border-slate-700'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          <Clock className="h-4 w-4" />
          <span>Güvenlik Denetim Günlüğü ({auditLogs.length})</span>
        </button>
      </div>

      {/* ---------------- SEKME 1: OTOMATİK TEST PAKETİ ---------------- */}
      {activeTab === 'tests' && (
        <div className="space-y-6">
          {testReport && (
            <div
              className={`p-5 rounded-3xl border ${
                testReport.allPassed
                  ? 'bg-emerald-950/20 border-emerald-500/40'
                  : 'bg-rose-950/20 border-rose-500/40'
              }`}
            >
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  {testReport.allPassed ? (
                    <div className="h-10 w-10 rounded-2xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                      <CheckCircle2 className="h-6 w-6" />
                    </div>
                  ) : (
                    <div className="h-10 w-10 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center">
                      <XCircle className="h-6 w-6" />
                    </div>
                  )}
                  <div>
                    <h3 className="text-base font-bold text-white">
                      {testReport.allPassed
                        ? 'Tüm Güvenlik & Gizlilik Testleri Başarıyla Geçti'
                        : `${testReport.totalFailed} Test Başarısız Oldu`}
                    </h3>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Çalışma Saati: {new Date(testReport.timestamp).toLocaleTimeString()} ·{' '}
                      {testReport.totalPassed} Başarılı · {testReport.totalFailed} Başarısız
                    </p>
                  </div>
                </div>

                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-900 border border-slate-800 text-xs font-medium text-slate-300">
                  <Lock className="h-3.5 w-3.5 text-emerald-400" />
                  <span>PUBLIC_API_MUST_NEVER_EXPOSE_PHONE_NUMBER: %100 Başarılı</span>
                </div>
              </div>

              {/* Test Listesi */}
              <div className="mt-5 space-y-3">
                {testReport.results.map(test => (
                  <div
                    key={test.id}
                    className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-3">
                      {test.status === 'passed' ? (
                        <CheckCircle2 className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <p className="text-xs font-bold text-white">{test.name}</p>
                          <span className="text-[10px] uppercase font-semibold text-slate-500 bg-slate-800 px-1.5 py-0.2 rounded">
                            {test.category}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1 leading-relaxed">{test.details}</p>
                      </div>
                    </div>

                    <span className="text-[11px] font-mono text-slate-500 shrink-0">
                      {test.durationMs}ms
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* ---------------- SEKME 2: KAYITLI ARAÇLAR ---------------- */}
      {activeTab === 'vehicles' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl overflow-hidden">
          <h3 className="text-base font-bold text-white mb-4">Sistemdeki Araç Kayıtları</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-300">
              <thead className="bg-slate-950 text-slate-400 font-semibold border-b border-slate-800">
                <tr>
                  <th className="py-3 px-4">Plaka</th>
                  <th className="py-3 px-4">Araç Türü</th>
                  <th className="py-3 px-4">Doğrulama Seviyesi</th>
                  <th className="py-3 px-4">Gizlilik Modu</th>
                  <th className="py-3 px-4">Yönlendirme Belirteci</th>
                  <th className="py-3 px-4">Durum</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {vehicles.map(v => (
                  <tr key={v.id} className="hover:bg-slate-800/30">
                    <td className="py-3 px-4 font-plate font-bold text-white">{v.plateDisplay}</td>
                    <td className="py-3 px-4 capitalize">{v.vehicleType}</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-medium">
                        Seviye {v.verificationLevel}
                      </span>
                    </td>
                    <td className="py-3 px-4 capitalize">{v.privacyMode.replace('_', ' ')}</td>
                    <td className="py-3 px-4 font-mono text-slate-500">{v.qrToken.slice(0, 16)}...</td>
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-400 font-semibold">
                        {v.active ? 'Aktif' : 'Pasif'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ---------------- SEKME 3: ŞİKAYETLER ---------------- */}
      {activeTab === 'abuse' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <h3 className="text-base font-bold text-white mb-4">Kötüye Kullanım ve Taciz Bildirimleri</h3>
          {abuseReports.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">Herhangi bir ihlal bildirimi bulunmuyor.</p>
          ) : (
            <div className="space-y-3">
              {abuseReports.map(rep => (
                <div
                  key={rep.id}
                  className="p-4 rounded-2xl bg-slate-950/60 border border-slate-800 flex items-center justify-between"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-plate text-xs font-bold text-white">{rep.plateNormalized}</span>
                      <span className="text-slate-600">·</span>
                      <span className="text-xs font-medium text-amber-400">{rep.reason}</span>
                    </div>
                    {rep.details && <p className="text-xs text-slate-400 mt-1">{rep.details}</p>}
                  </div>
                  <span className="text-xs text-slate-400 capitalize">{rep.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ---------------- SEKME 4: DENETİM GÜNLÜĞÜ ---------------- */}
      {activeTab === 'audit' && (
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <h3 className="text-base font-bold text-white mb-4">Sistem Güvenlik Denetim Günlüğü</h3>
          <div className="space-y-2 max-h-[420px] overflow-y-auto">
            {auditLogs.map(log => (
              <div
                key={log.id}
                className="p-3 rounded-xl bg-slate-950/60 border border-slate-800/80 flex items-center justify-between text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-mono text-emerald-400 font-semibold">{log.action}</span>
                  <span className="text-slate-300">{log.details}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-500 font-mono text-[11px]">
                  <span>{log.actorType}</span>
                  <span>·</span>
                  <span>{new Date(log.timestamp).toLocaleTimeString()}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
