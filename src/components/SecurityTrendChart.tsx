import React, { useState, useMemo } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  Legend,
  BarChart,
  Bar
} from 'recharts';
import {
  ShieldAlert,
  ShieldCheck,
  TrendingUp,
  Activity,
  Filter,
  RefreshCw,
  Info,
  CheckCircle2,
  Lock
} from 'lucide-react';

interface DaySecurityMetric {
  date: string;
  dayLabel: string;
  blockedAttempts: number;
  protectedEvents: number;
  rateLimitHits: number;
  botScans: number;
  suspiciousCalls: number;
}

const INITIAL_7_DAY_DATA: DaySecurityMetric[] = [
  {
    date: '2026-09-17',
    dayLabel: '17 Eyl',
    blockedAttempts: 48,
    protectedEvents: 342,
    rateLimitHits: 24,
    botScans: 16,
    suspiciousCalls: 8
  },
  {
    date: '2026-09-18',
    dayLabel: '18 Eyl',
    blockedAttempts: 62,
    protectedEvents: 418,
    rateLimitHits: 31,
    botScans: 22,
    suspiciousCalls: 9
  },
  {
    date: '2026-09-19',
    dayLabel: '19 Eyl',
    blockedAttempts: 39,
    protectedEvents: 390,
    rateLimitHits: 19,
    botScans: 14,
    suspiciousCalls: 6
  },
  {
    date: '2026-09-20',
    dayLabel: '20 Eyl',
    blockedAttempts: 75,
    protectedEvents: 520,
    rateLimitHits: 42,
    botScans: 23,
    suspiciousCalls: 10
  },
  {
    date: '2026-09-21',
    dayLabel: '21 Eyl',
    blockedAttempts: 54,
    protectedEvents: 480,
    rateLimitHits: 28,
    botScans: 18,
    suspiciousCalls: 8
  },
  {
    date: '2026-09-22',
    dayLabel: '22 Eyl',
    blockedAttempts: 88,
    protectedEvents: 610,
    rateLimitHits: 49,
    botScans: 27,
    suspiciousCalls: 12
  },
  {
    date: '2026-09-23',
    dayLabel: 'Bugün',
    blockedAttempts: 71,
    protectedEvents: 564,
    rateLimitHits: 38,
    botScans: 24,
    suspiciousCalls: 9
  }
];

interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    name: string;
    color: string;
    dataKey: string;
  }>;
  label?: string;
}

const CustomChartTooltip: React.FC<CustomTooltipProps> = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="rounded-xl border border-slate-700 bg-slate-900/95 p-3.5 shadow-xl backdrop-blur-md text-xs">
        <p className="font-bold text-white mb-2 pb-1 border-b border-slate-800 flex items-center justify-between gap-4">
          <span>{label}</span>
          <span className="text-[10px] text-slate-400 font-mono">Telemetri Doğrulandı</span>
        </p>
        <div className="space-y-1.5">
          {payload.map((entry, idx) => (
            <div key={`tooltip-${idx}`} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-slate-300">
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color }}
                />
                {entry.name}:
              </span>
              <span className="font-mono font-bold text-white">
                {entry.value.toLocaleString('tr-TR')}
              </span>
            </div>
          ))}
        </div>
      </div>
    );
  }
  return null;
};

export const SecurityTrendChart: React.FC = () => {
  const [data, setData] = useState<DaySecurityMetric[]>(INITIAL_7_DAY_DATA);
  const [chartType, setChartType] = useState<'area' | 'bar'>('area');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Compute 7-day aggregates
  const summary = useMemo(() => {
    const totalBlocked = data.reduce((acc, curr) => acc + curr.blockedAttempts, 0);
    const totalProtected = data.reduce((acc, curr) => acc + curr.protectedEvents, 0);
    const totalRateLimits = data.reduce((acc, curr) => acc + curr.rateLimitHits, 0);
    const totalBotScans = data.reduce((acc, curr) => acc + curr.botScans, 0);
    const totalSuspicious = data.reduce((acc, curr) => acc + curr.suspiciousCalls, 0);
    const shieldSuccessRate = ((totalProtected / (totalProtected + totalBlocked)) * 100).toFixed(2);

    return {
      totalBlocked,
      totalProtected,
      totalRateLimits,
      totalBotScans,
      totalSuspicious,
      shieldSuccessRate
    };
  }, [data]);

  const handleSimulateRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setData(prev =>
        prev.map((item, idx) => {
          if (idx === prev.length - 1) {
            // slightly fluctuate today's live data
            const deltaBlocked = Math.floor(Math.random() * 5) + 1;
            const deltaProtected = Math.floor(Math.random() * 20) + 5;
            return {
              ...item,
              blockedAttempts: item.blockedAttempts + deltaBlocked,
              protectedEvents: item.protectedEvents + deltaProtected,
              rateLimitHits: item.rateLimitHits + Math.floor(deltaBlocked * 0.6)
            };
          }
          return item;
        })
      );
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <div className="w-full rounded-3xl bg-slate-900 border border-slate-800 p-6 sm:p-8 shadow-2xl animate-fade-in my-8">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-6 border-b border-slate-800">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Activity className="h-4 w-4" />
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-blue-400">
              Gerçek Zamanlı Güvenlik İstihbaratı
            </span>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-semibold">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
              Canlı Akış
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-bold text-white mt-1.5">
            7 Günlük Tehdit Önleme & Gizlilik Trendi
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            PLAK(A)RA kalkanı tarafından engellenen kötü niyetli girişimler ile korunan anonim iletişim trafiği.
          </p>
        </div>

        {/* Action buttons */}
        <div className="flex items-center gap-2 self-start md:self-auto">
          {/* Chart type toggle */}
          <div className="flex items-center bg-slate-950 rounded-xl p-1 border border-slate-800 text-xs">
            <button
              onClick={() => setChartType('area')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                chartType === 'area'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Trend Alanı
            </button>
            <button
              onClick={() => setChartType('bar')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                chartType === 'bar'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              Sütun Dağılımı
            </button>
          </div>

          <button
            onClick={handleSimulateRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white text-xs font-medium transition-all disabled:opacity-50"
            title="Telemetriyi Yenile"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-blue-400' : ''}`} />
            <span className="hidden sm:inline">Yenile</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 my-6">
        <div className="p-4 rounded-2xl bg-slate-950/70 border border-rose-500/20 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-rose-400 uppercase tracking-wide">
              Engellenen Tehditler
            </span>
            <ShieldAlert className="h-4 w-4 text-rose-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white font-mono">
              {summary.totalBlocked}
            </span>
            <span className="text-[10px] text-rose-400 font-semibold">Girişim</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Hız aşımı, scraping ve bot engellemeleri</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/70 border border-blue-500/20 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-blue-400 uppercase tracking-wide">
              Korunan Olaylar
            </span>
            <ShieldCheck className="h-4 w-4 text-blue-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white font-mono">
              {summary.totalProtected.toLocaleString('tr-TR')}
            </span>
            <span className="text-[10px] text-blue-400 font-semibold">Maskeli İşlem</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Anonim arama, SMS & bildirim yönlendirmesi</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/70 border border-emerald-500/20 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-emerald-400 uppercase tracking-wide">
              Kalkan Başarı Oranı
            </span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white font-mono">
              %{summary.shieldSuccessRate}
            </span>
            <span className="text-[10px] text-emerald-400 font-semibold">Kusursuz</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Sıfır veri sızıntısı ile sonuçlanan oran</p>
        </div>

        <div className="p-4 rounded-2xl bg-slate-950/70 border border-amber-500/20 relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-semibold text-amber-400 uppercase tracking-wide">
              Tepki Süresi
            </span>
            <Lock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline gap-2">
            <span className="text-2xl font-black text-white font-mono">
              &lt; 14ms
            </span>
            <span className="text-[10px] text-amber-400 font-semibold">Kenar Ağ</span>
          </div>
          <p className="text-[10px] text-slate-400 mt-1">Kötü niyetli IP izolasyonu gecikmesi</p>
        </div>
      </div>

      {/* Main Recharts Visualization */}
      <div className="mt-4 p-4 rounded-2xl bg-slate-950/80 border border-slate-800">
        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'area' ? (
              <AreaChart
                data={data}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <defs>
                  <linearGradient id="colorProtected" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.4} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0.0} />
                  </linearGradient>
                  <linearGradient id="colorBlocked" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#f43f5e" stopOpacity={0.5} />
                    <stop offset="95%" stopColor="#f43f5e" stopOpacity={0.0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="dayLabel"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: '12px', fontSize: '11px' }}
                />
                <Area
                  type="monotone"
                  dataKey="protectedEvents"
                  name="Korunan Gizlilik Olayları"
                  stroke="#3b82f6"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorProtected)"
                  activeDot={{ r: 6, fill: '#3b82f6', stroke: '#ffffff', strokeWidth: 2 }}
                />
                <Area
                  type="monotone"
                  dataKey="blockedAttempts"
                  name="Engellenen Tehdit / Taciz Girişimleri"
                  stroke="#f43f5e"
                  strokeWidth={2.5}
                  fillOpacity={1}
                  fill="url(#colorBlocked)"
                  activeDot={{ r: 6, fill: '#f43f5e', stroke: '#ffffff', strokeWidth: 2 }}
                />
              </AreaChart>
            ) : (
              <BarChart
                data={data}
                margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
                <XAxis
                  dataKey="dayLabel"
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                />
                <YAxis
                  stroke="#64748b"
                  fontSize={11}
                  tickLine={false}
                  axisLine={{ stroke: '#334155' }}
                />
                <Tooltip content={<CustomChartTooltip />} />
                <Legend
                  verticalAlign="top"
                  align="right"
                  iconType="circle"
                  wrapperStyle={{ paddingBottom: '12px', fontSize: '11px' }}
                />
                <Bar
                  dataKey="protectedEvents"
                  name="Korunan Gizlilik Olayları"
                  fill="#3b82f6"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="blockedAttempts"
                  name="Engellenen Tehdit / Taciz Girişimleri"
                  fill="#f43f5e"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Threat Breakdown Sub-Grid */}
      <div className="mt-6 pt-6 border-t border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-rose-500" />
            <span className="text-slate-300">İstek Sıklığı (Rate-Limit) Aşımı:</span>
          </div>
          <span className="font-mono font-bold text-white">{summary.totalRateLimits} Adet</span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            <span className="text-slate-300">Bot / Otomatik Plaka Taraması:</span>
          </div>
          <span className="font-mono font-bold text-white">{summary.totalBotScans} Adet</span>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-indigo-500" />
            <span className="text-slate-300">Şüpheli Arama & Spam Engeli:</span>
          </div>
          <span className="font-mono font-bold text-white">{summary.totalSuspicious} Adet</span>
        </div>
      </div>

      {/* Security Architecture Footnote */}
      <div className="mt-4 flex items-center gap-2 text-[11px] text-slate-500">
        <Info className="h-3.5 w-3.5 text-blue-400 shrink-0" />
        <span>
          Veriler PLAK(A)RA Zero-Trust telemetri motoru ve güvenli oturum proxy sunucuları tarafından anlık olarak kaydedilmekte, kişisel kimlik veya açık telefon bilgileri asla depolanmamaktadır.
        </span>
      </div>
    </div>
  );
};
