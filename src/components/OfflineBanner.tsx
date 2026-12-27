import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 lg:bottom-5 left-4 right-4 sm:right-auto z-50 inline-flex items-center gap-2.5 rounded-xl border border-amber-400/40 bg-[#1A160B]/95 px-4 py-2.5 text-xs font-medium text-amber-200 shadow-xl backdrop-blur-md"
    >
      <WifiOff className="w-4 h-4 shrink-0 text-amber-300" />
      <span>Offline mode — viewing cached local sample data</span>
    </div>
  );
}
