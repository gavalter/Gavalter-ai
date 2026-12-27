import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CalendarClock,
  Inbox,
  LayoutDashboard,
  MessageSquare,
  Package,
  RefreshCw,
} from 'lucide-react';
import {
  type ApprovalStatus,
  type JarvisAppState,
  type MessageStatus,
  type OrderItem,
  type OrderStatus,
  type ScreenId,
  computeTodaySummary,
  jarvisRepository,
} from './data/repository';
import { PWAInstallButton } from './components/PWAInstallButton';
import { OfflineBanner } from './components/OfflineBanner';
import { TodayScreen } from './screens/TodayScreen';
import { MessagesScreen } from './screens/MessagesScreen';
import { FollowUpsScreen } from './screens/FollowUpsScreen';
import { OrdersScreen } from './screens/OrdersScreen';
import { AskJarvisScreen } from './screens/AskJarvisScreen';

interface NavItem {
  id: ScreenId;
  label: string;
  shortLabel: string;
  icon: typeof LayoutDashboard;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'today', label: 'Today', shortLabel: 'Today', icon: LayoutDashboard },
  { id: 'messages', label: 'Messages', shortLabel: 'Messages', icon: Inbox },
  { id: 'followups', label: 'Follow-ups', shortLabel: 'Follow-ups', icon: CalendarClock },
  { id: 'orders', label: 'Orders', shortLabel: 'Orders', icon: Package },
  { id: 'ask', label: 'Ask JARVIS', shortLabel: 'Ask', icon: MessageSquare },
];

export default function App() {
  const [screen, setScreen] = useState<ScreenId>('today');
  const [appState, setAppState] = useState<JarvisAppState | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    let mounted = true;
    void jarvisRepository.getState().then((initial) => {
      if (mounted) setAppState(initial);
    });
    return () => {
      mounted = false;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const notify = (message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 3000);
  };

  const summary = useMemo(
    () => (appState ? computeTodaySummary(appState) : null),
    [appState]
  );

  const handleSetApprovalStatus = async (id: string, status: ApprovalStatus) => {
    const next = await jarvisRepository.updateApprovalStatus(id, status);
    setAppState(next);
  };

  const handleSaveApprovalDraft = async (
    id: string,
    draftBody: string,
    approveImmediately: boolean
  ) => {
    const next = await jarvisRepository.updateApprovalDraft(
      id,
      draftBody,
      approveImmediately
    );
    setAppState(next);
  };

  const handleSaveMessageDraft = async (id: string, draftReply: string) => {
    const next = await jarvisRepository.saveMessageDraft(id, draftReply);
    setAppState(next);
  };

  const handleUpdateMessageStatus = async (id: string, status: MessageStatus) => {
    const next = await jarvisRepository.updateMessageStatus(id, status);
    setAppState(next);
  };

  const handleToggleFollowUp = async (id: string) => {
    const next = await jarvisRepository.toggleFollowUpDone(id);
    setAppState(next);
  };

  const handleAddFollowUp = async (input: {
    contactName: string;
    company: string;
    location: string;
    phone: string;
    nextAction: string;
    dueDate: string;
    equipmentRef: string;
    notes: string;
  }) => {
    const next = await jarvisRepository.addFollowUp(input);
    setAppState(next);
  };

  const handleUpdateOrderStatus = async (id: string, status: OrderStatus) => {
    const next = await jarvisRepository.updateOrderStatus(id, status);
    setAppState(next);
  };

  const handleRecordPayment = async (id: string, amountUGX: number) => {
    const next = await jarvisRepository.recordOrderPayment(id, amountUGX);
    setAppState(next);
  };

  const handleAddOrder = async (input: {
    company: string;
    contactName: string;
    location: string;
    equipment: string;
    category: OrderItem['category'];
    totalPriceUGX: number;
    amountPaidUGX: number;
    equipmentCostUGX: number;
    freightClearingUGX: number;
    localDeliveryUGX: number;
    notes: string;
  }) => {
    const next = await jarvisRepository.addOrder(input);
    setAppState(next);
  };

  const handleSendAskPrompt = async (text: string) => {
    const next = await jarvisRepository.sendAskPrompt(text);
    setAppState(next);
  };

  const handleClearChat = async () => {
    const next = await jarvisRepository.clearChatHistory();
    setAppState(next);
  };

  const handleResetDemo = async () => {
    const next = await jarvisRepository.resetSampleData();
    setAppState(next);
    notify('Sample data reset to defaults');
  };

  const navBadgeCount = (id: ScreenId): number => {
    if (!summary) return 0;
    if (id === 'today') return summary.pendingApprovalsCount;
    if (id === 'followups') return summary.overdueFollowUpsCount;
    return 0;
  };

  return (
    <div className="min-h-dvh bg-[#080B10] text-slate-100 flex">
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 bg-[#0B0F16] border-r border-slate-800/80 z-30">
        <div className="h-16 px-6 flex items-center gap-3 border-b border-slate-800/80">
          <img
            src="/icon.svg"
            alt="JARVIS emblem"
            className="w-8 h-8 rounded-lg shrink-0"
            referrerPolicy="no-referrer"
          />
          <span className="font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap">
            JARVIS
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            const count = navBadgeCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center justify-between gap-3 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#141D29] text-cyan-200 border border-cyan-400/25'
                    : 'text-slate-400 hover:bg-[#101620] hover:text-slate-100 border border-transparent'
                }`}
              >
                <span className="flex items-center gap-3 min-w-0">
                  <Icon className="w-[18px] h-[18px] shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-cyan-300">
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800/80 space-y-3">
          <PWAInstallButton />
          <div className="space-y-1">
            <p className="text-xs font-medium text-slate-300">
              GAVALTER · Uganda B2B
            </p>
            <p className="text-[11px] leading-relaxed text-slate-500">
              Made-up sample data stored locally in this browser. No live AI, database, or sending.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void handleResetDemo()}
            className="w-full min-h-[40px] px-3 rounded-lg border border-slate-800 text-xs font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200 inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset sample data</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Compact Mobile Top Bar (< 15% cap combined with bottom nav) */}
        <header className="lg:hidden sticky top-0 z-30 h-14 pt-safe px-4 flex items-center justify-between gap-4 bg-[#080B10]/90 backdrop-blur-md border-b border-slate-800/80">
          <button
            type="button"
            onClick={() => setScreen('today')}
            className="font-display text-lg font-semibold tracking-tight text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            JARVIS
          </button>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => void handleResetDemo()}
              aria-label="Reset sample data"
              title="Reset sample data"
              className="min-h-[40px] min-w-[40px] rounded-lg border border-slate-800 text-slate-400 hover:text-slate-100 inline-flex items-center justify-center cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Scrollable Screen Container */}
        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-24 lg:py-8">
          {!appState ? (
            <div className="space-y-4">
              <div className="h-8 w-48 rounded-lg bg-slate-800/60" />
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[0, 1, 2, 3].map((k) => (
                  <div
                    key={k}
                    className="h-28 rounded-2xl border border-slate-800/70 bg-[#0E131B]"
                  />
                ))}
              </div>
            </div>
          ) : screen === 'today' ? (
            <TodayScreen
              state={appState}
              onNavigate={setScreen}
              onSetApprovalStatus={handleSetApprovalStatus}
              onSaveApprovalDraft={handleSaveApprovalDraft}
              onNotify={notify}
            />
          ) : screen === 'messages' ? (
            <MessagesScreen
              state={appState}
              onSaveDraft={handleSaveMessageDraft}
              onUpdateStatus={handleUpdateMessageStatus}
              onNotify={notify}
            />
          ) : screen === 'followups' ? (
            <FollowUpsScreen
              state={appState}
              onToggleDone={handleToggleFollowUp}
              onAddFollowUp={handleAddFollowUp}
              onNotify={notify}
            />
          ) : screen === 'orders' ? (
            <OrdersScreen
              state={appState}
              onUpdateStatus={handleUpdateOrderStatus}
              onRecordPayment={handleRecordPayment}
              onAddOrder={handleAddOrder}
              onNotify={notify}
            />
          ) : (
            <AskJarvisScreen
              state={appState}
              onSendPrompt={handleSendAskPrompt}
              onClearChat={handleClearChat}
              onNotify={notify}
            />
          )}
        </main>
      </div>

      {/* Fixed Mobile Bottom Tab Bar (64px + safe area) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0B0F16]/95 backdrop-blur-md border-t border-slate-800/80 pb-safe"
      >
        <div className="grid grid-cols-5 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            const count = navBadgeCount(item.id);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`relative min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors cursor-pointer ${
                  active ? 'text-cyan-300' : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <span className="relative">
                  <Icon className="w-[21px] h-[21px]" strokeWidth={active ? 2.25 : 1.75} />
                  {count > 0 && (
                    <span className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-cyan-400 text-[#080B10] font-mono text-[10px] font-semibold leading-4 text-center tabular-nums">
                      {count}
                    </span>
                  )}
                </span>
                <span className="text-[10px] font-medium tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Lightweight Action Toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-16 lg:top-6 right-4 left-4 sm:left-auto z-50 rounded-xl border border-cyan-400/35 bg-[#101824]/95 px-4 py-3 text-xs font-medium text-cyan-100 shadow-2xl backdrop-blur-md sm:max-w-sm"
        >
          {toast}
        </div>
      )}

      {/* Offline Mode Indicator */}
      <OfflineBanner />
    </div>
  );
}
