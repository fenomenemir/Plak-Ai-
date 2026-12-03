import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2 rounded-full bg-amber-500/90 border border-amber-400/40 backdrop-blur-md px-4 py-2 text-xs font-semibold text-slate-950 shadow-2xl animate-bounce">
      <WifiOff className="h-4 w-4" />
      <span>Çevrimdışı Mod — Önbellekteki veriler ve yerel koruma devrede.</span>
    </div>
  );
};
