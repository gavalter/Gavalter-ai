import { useMemo, useState } from 'react';
import {
  ArrowRight,
  Check,
  Pencil,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  type ApprovalItem,
  type ApprovalStatus,
  type JarvisAppState,
  type ScreenId,
  computeTodaySummary,
  formatUGX,
  formatUGXCompact,
} from '../data/repository';

interface TodayScreenProps {
  state: JarvisAppState;
  onNavigate: (screen: ScreenId) => void;
  onSetApprovalStatus: (id: string, status: ApprovalStatus) => Promise<void>;
  onSaveApprovalDraft: (
    id: string,
    draftBody: string,
    approveImmediately: boolean
  ) => Promise<void>;
  onNotify: (message: string) => void;
}

type QueueFilter = 'pending' | 'all' | 'decided';

export function TodayScreen({
  state,
  onNavigate,
  onSetApprovalStatus,
  onSaveApprovalDraft,
  onNotify,
}: TodayScreenProps) {
  const [filter, setFilter] = useState<QueueFilter>('pending');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftText, setDraftText] = useState('');

  const summary = useMemo(() => computeTodaySummary(state), [state]);

  const filteredApprovals = useMemo(() => {
    if (filter === 'pending') {
      return state.approvals.filter((a) => a.status === 'pending');
    }
    if (filter === 'decided') {
      return state.approvals.filter((a) => a.status !== 'pending');
    }
    return state.approvals;
  }, [state.approvals, filter]);

  const openEdit = (item: ApprovalItem) => {
    setEditingId(item.id);
    setDraftText(item.draftBody);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setDraftText('');
  };

  const handleSaveEdit = async (item: ApprovalItem, approveAfter: boolean) => {
    await onSaveApprovalDraft(item.id, draftText, approveAfter);
    setEditingId(null);
    setDraftText('');
    onNotify(
      approveAfter
        ? `Draft edited & approved for ${item.company} (sample only — not sent)`
        : `Draft saved for ${item.company}`
    );
  };

  const handleDecision = async (item: ApprovalItem, status: ApprovalStatus) => {
    await onSetApprovalStatus(item.id, status);
    if (status === 'approved') {
      onNotify(`Approved for ${item.company} (sample only — nothing sent)`);
    } else if (status === 'rejected') {
      onNotify(`Rejected draft for ${item.company}`);
    } else {
      onNotify(`Moved ${item.company} back to pending`);
    }
  };

  const urgentFollowUps = useMemo(
    () =>
      state.followUps
        .filter((f) => f.status === 'overdue' || f.status === 'due_today')
        .slice(0, 3),
    [state.followUps]
  );

  const recentDateLabel = new Date().toLocaleDateString('en-UG', {
    weekday: 'long',
    day: 'numeric',
    month: 'short',
  });

  return (
    <div className="space-y-8">
      {/* Header Intro */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-slate-400">
            GAVALTER Uganda · {recentDateLabel} · Sample data
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100 text-balance">
            Today at a glance
          </h1>
        </div>
        <p className="text-sm text-slate-400 max-w-md">
          {summary.pendingApprovalsCount > 0
            ? `${summary.pendingApprovalsCount} draft${summary.pendingApprovalsCount === 1 ? '' : 's'} waiting for your review before sending.`
            : 'All queued drafts have been reviewed.'}
        </p>
      </div>

      {/* Primary KPI Grid — 2 cols on mobile, 4 cols on desktop */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <button
          type="button"
          onClick={() => onNavigate('messages')}
          className="group text-left rounded-2xl border border-slate-800/80 bg-[#0E131B] p-4 sm:p-5 transition-colors hover:border-cyan-400/40 hover:bg-[#111822] focus-visible:outline-2 focus-visible:outline-cyan-400 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>New messages</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300" />
          </div>
          <p className="mt-3 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-slate-100">
            {summary.newMessagesCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            {state.messages.length} total enquiries
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('followups')}
          className="group text-left rounded-2xl border border-slate-800/80 bg-[#0E131B] p-4 sm:p-5 transition-colors hover:border-cyan-400/40 hover:bg-[#111822] focus-visible:outline-2 focus-visible:outline-cyan-400 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Follow-ups due</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300" />
          </div>
          <p className="mt-3 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-slate-100">
            {summary.followUpsDueCount}
          </p>
          <p
            className={`mt-1.5 text-xs ${
              summary.overdueFollowUpsCount > 0 ? 'text-rose-300' : 'text-slate-400'
            }`}
          >
            {summary.overdueFollowUpsCount > 0
              ? `${summary.overdueFollowUpsCount} overdue`
              : 'None overdue'}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="group text-left rounded-2xl border border-slate-800/80 bg-[#0E131B] p-4 sm:p-5 transition-colors hover:border-cyan-400/40 hover:bg-[#111822] focus-visible:outline-2 focus-visible:outline-cyan-400 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Active orders</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300" />
          </div>
          <p className="mt-3 font-mono text-2xl sm:text-3xl font-semibold tabular-nums text-slate-100">
            {summary.activeOrdersCount}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            Profit {formatUGXCompact(summary.totalProfitUGX)}
          </p>
        </button>

        <button
          type="button"
          onClick={() => onNavigate('orders')}
          className="group text-left rounded-2xl border border-slate-800/80 bg-[#0E131B] p-4 sm:p-5 transition-colors hover:border-cyan-400/40 hover:bg-[#111822] focus-visible:outline-2 focus-visible:outline-cyan-400 cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2 text-xs text-slate-400">
            <span>Money received</span>
            <ArrowRight className="w-3.5 h-3.5 text-slate-500 transition-transform group-hover:translate-x-0.5 group-hover:text-cyan-300" />
          </div>
          <p className="mt-3 font-mono text-xl sm:text-2xl font-semibold tabular-nums text-emerald-300">
            {formatUGXCompact(summary.moneyReceivedTodayUGX)}
          </p>
          <p className="mt-1.5 text-xs text-slate-400">
            Today · Total {formatUGXCompact(summary.totalCollectedUGX)}
          </p>
        </button>
      </div>

      {/* Main Split on Desktop: Approval Queue + Urgent Follow-ups Rail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
        {/* Approval Queue */}
        <section className="lg:col-span-8 space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-100">
                Approval queue
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Review drafts locally — approving does not send any real message.
              </p>
            </div>

            <div className="inline-flex items-center gap-1 rounded-xl bg-[#0E131B] border border-slate-800/80 p-1 self-start">
              {(
                [
                  { id: 'pending', label: `Pending (${summary.pendingApprovalsCount})` },
                  { id: 'all', label: `All (${state.approvals.length})` },
                  {
                    id: 'decided',
                    label: `Decided (${state.approvals.length - summary.pendingApprovalsCount})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[36px] px-3 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    filter === tab.id
                      ? 'bg-[#182230] text-cyan-200'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {filteredApprovals.length === 0 ? (
            <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-8 text-center">
              <p className="text-sm font-medium text-slate-200">
                No {filter === 'pending' ? 'pending' : 'matching'} approvals
              </p>
              <p className="mt-1 text-xs text-slate-400">
                Switch filter to review decided drafts or reopen an item.
              </p>
              {filter !== 'all' && (
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className="mt-4 min-h-[40px] px-4 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
                >
                  View all drafts
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              {filteredApprovals.map((item) => {
                const isEditing = editingId === item.id;
                const statusLabel =
                  item.status === 'approved'
                    ? 'Approved'
                    : item.status === 'rejected'
                    ? 'Rejected'
                    : 'Pending review';
                const statusTone =
                  item.status === 'approved'
                    ? 'text-emerald-300'
                    : item.status === 'rejected'
                    ? 'text-rose-300'
                    : 'text-amber-300';

                return (
                  <article
                    key={item.id}
                    className="rounded-2xl border border-slate-800/80 bg-[#0E131B] overflow-hidden"
                  >
                    <div className="p-4 sm:p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-400">
                            <span>{item.kind}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.channel}</span>
                            <span aria-hidden="true">·</span>
                            <span className={statusTone}>{statusLabel}</span>
                          </div>
                          <h3 className="mt-1 font-display text-base font-semibold text-slate-100">
                            {item.company}
                          </h3>
                          <p className="text-xs text-slate-400">
                            {item.contactName} · {item.location} · {item.subject}
                          </p>
                        </div>

                        <div className="sm:text-right shrink-0">
                          <p className="font-mono text-sm font-semibold tabular-nums text-slate-100">
                            {formatUGX(item.estimatedValueUGX)}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {item.createdAt}
                            {item.decidedAt ? ` → ${item.decidedAt}` : ''}
                          </p>
                        </div>
                      </div>

                      {isEditing ? (
                        <div className="space-y-3 pt-1">
                          <label htmlFor={`draft-${item.id}`} className="sr-only">
                            Edit draft for {item.company}
                          </label>
                          <textarea
                            id={`draft-${item.id}`}
                            rows={5}
                            value={draftText}
                            onChange={(e) => setDraftText(e.target.value)}
                            className="w-full rounded-xl border border-cyan-400/50 bg-[#080B10] px-3.5 py-3 text-sm leading-relaxed text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-400/30"
                          />
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void handleSaveEdit(item, true)}
                              className="min-h-[44px] px-4 rounded-lg bg-cyan-400 text-[#080B10] text-sm font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
                            >
                              Save &amp; Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleSaveEdit(item, false)}
                              className="min-h-[44px] px-4 rounded-lg border border-slate-700 text-slate-200 text-sm font-medium hover:border-slate-500 transition-colors cursor-pointer"
                            >
                              Save Draft
                            </button>
                            <button
                              type="button"
                              onClick={cancelEdit}
                              className="min-h-[44px] px-4 rounded-lg text-slate-400 text-sm font-medium hover:text-slate-200 transition-colors cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <p className="text-sm leading-relaxed text-slate-300 whitespace-pre-line">
                          {item.draftBody}
                        </p>
                      )}
                    </div>

                    {!isEditing && (
                      <div className="border-t border-slate-800/80 px-4 py-3 sm:px-5 flex flex-wrap items-center gap-2 bg-[#0B0F16]">
                        {item.status === 'pending' ? (
                          <>
                            <button
                              type="button"
                              onClick={() => void handleDecision(item, 'approved')}
                              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-cyan-400 text-[#080B10] text-sm font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
                            >
                              <Check className="w-4 h-4" />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-slate-700 text-slate-100 text-sm font-medium hover:border-cyan-400/50 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-4 h-4" />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDecision(item, 'rejected')}
                              className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-slate-800 text-rose-300 text-sm font-medium hover:border-rose-400/40 hover:bg-rose-500/10 transition-colors cursor-pointer"
                            >
                              <X className="w-4 h-4" />
                              <span>Reject</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(item)}
                              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-lg border border-slate-700 text-slate-200 text-xs font-medium hover:border-slate-500 transition-colors cursor-pointer"
                            >
                              <Pencil className="w-3.5 h-3.5" />
                              <span>Edit text</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleDecision(item, 'pending')}
                              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-3.5 rounded-lg text-slate-400 text-xs font-medium hover:text-slate-200 transition-colors cursor-pointer"
                            >
                              <RotateCcw className="w-3.5 h-3.5" />
                              <span>Move to pending</span>
                            </button>
                          </>
                        )}
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Right Rail: Priority Follow-ups + Quick Cash Snapshot */}
        <aside className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Due follow-ups
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('followups')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                See all
              </button>
            </div>

            {urgentFollowUps.length === 0 ? (
              <p className="mt-4 text-sm text-slate-400">
                No urgent follow-ups left for today.
              </p>
            ) : (
              <ul className="mt-4 divide-y divide-slate-800/80">
                {urgentFollowUps.map((fu) => (
                  <li key={fu.id} className="py-3 first:pt-0 last:pb-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="text-sm font-medium text-slate-100 truncate">
                        {fu.company}
                      </p>
                      <span
                        className={`text-xs font-mono shrink-0 ${
                          fu.status === 'overdue' ? 'text-rose-300' : 'text-amber-300'
                        }`}
                      >
                        {fu.dueLabel}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-slate-400 leading-relaxed">
                      {fu.contactName} — {fu.nextAction}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold text-slate-100">
                Order ledger
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('orders')}
                className="text-xs font-medium text-cyan-300 hover:text-cyan-200 cursor-pointer"
              >
                Open orders
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">Total quoted &amp; active</span>
                <span className="font-mono tabular-nums text-slate-100">
                  {formatUGX(summary.totalRevenueUGX)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <span className="text-slate-400">Collected to date</span>
                <span className="font-mono tabular-nums text-emerald-300">
                  {formatUGX(summary.totalCollectedUGX)}
                </span>
              </div>
              <div className="h-2 rounded-full bg-slate-800 overflow-hidden">
                <div
                  className="h-full rounded-full bg-cyan-400 transition-all duration-300"
                  style={{
                    width: `${
                      summary.totalRevenueUGX > 0
                        ? Math.min(
                            100,
                            Math.round((summary.totalCollectedUGX / summary.totalRevenueUGX) * 100)
                          )
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between gap-4">
                <span className="text-slate-300 font-medium">Projected profit</span>
                <span className="font-mono font-semibold tabular-nums text-cyan-300">
                  {formatUGX(summary.totalProfitUGX)}
                </span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
