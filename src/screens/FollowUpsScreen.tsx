import { type FormEvent, useMemo, useState } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { FollowUpStatus, JarvisAppState } from '../data/repository';

interface FollowUpsScreenProps {
  state: JarvisAppState;
  onToggleDone: (id: string) => Promise<void>;
  onAddFollowUp: (input: {
    contactName: string;
    company: string;
    location: string;
    phone: string;
    nextAction: string;
    dueDate: string;
    equipmentRef: string;
    notes: string;
  }) => Promise<void>;
  onNotify: (message: string) => void;
}

type FollowUpFilter = 'open' | 'overdue' | 'due_today' | 'upcoming' | 'done';

export function FollowUpsScreen({
  state,
  onToggleDone,
  onAddFollowUp,
  onNotify,
}: FollowUpsScreenProps) {
  const [filter, setFilter] = useState<FollowUpFilter>('open');
  const [showAdd, setShowAdd] = useState(false);

  const [contactName, setContactName] = useState('');
  const [company, setCompany] = useState('');
  const [location, setLocation] = useState('');
  const [phone, setPhone] = useState('');
  const [nextAction, setNextAction] = useState('');
  const [dueDate, setDueDate] = useState(new Date().toISOString().slice(0, 10));
  const [equipmentRef, setEquipmentRef] = useState('');
  const [notes, setNotes] = useState('');

  const counts = useMemo(
    () => ({
      open: state.followUps.filter((f) => f.status !== 'done').length,
      overdue: state.followUps.filter((f) => f.status === 'overdue').length,
      due_today: state.followUps.filter((f) => f.status === 'due_today').length,
      upcoming: state.followUps.filter((f) => f.status === 'upcoming').length,
      done: state.followUps.filter((f) => f.status === 'done').length,
    }),
    [state.followUps]
  );

  const visibleItems = useMemo(() => {
    const filtered = state.followUps.filter((f) => {
      if (filter === 'open') return f.status !== 'done';
      return f.status === filter;
    });
    const order: Record<FollowUpStatus, number> = {
      overdue: 0,
      due_today: 1,
      upcoming: 2,
      done: 3,
    };
    return [...filtered].sort((a, b) => {
      const rankDiff = order[a.status] - order[b.status];
      if (rankDiff !== 0) return rankDiff;
      return a.dueDate.localeCompare(b.dueDate);
    });
  }, [state.followUps, filter]);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!contactName.trim() || !company.trim() || !nextAction.trim()) return;
    await onAddFollowUp({
      contactName,
      company,
      location,
      phone,
      nextAction,
      dueDate,
      equipmentRef,
      notes,
    });
    setContactName('');
    setCompany('');
    setLocation('');
    setPhone('');
    setNextAction('');
    setEquipmentRef('');
    setNotes('');
    setShowAdd(false);
    onNotify('Added sample follow-up locally');
  };

  const statusTone = (status: FollowUpStatus) => {
    switch (status) {
      case 'overdue':
        return 'text-rose-300';
      case 'due_today':
        return 'text-amber-300';
      case 'upcoming':
        return 'text-cyan-300';
      default:
        return 'text-emerald-300';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-slate-400">
            Contacts, next actions &amp; due dates · Sample data
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Follow-ups
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowAdd(true)}
          className="inline-flex items-center justify-center gap-2 min-h-[44px] px-4 rounded-lg bg-cyan-400 text-[#080B10] text-sm font-semibold hover:bg-cyan-300 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add follow-up</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {(
          [
            { id: 'open', label: `Open (${counts.open})` },
            { id: 'overdue', label: `Overdue (${counts.overdue})` },
            { id: 'due_today', label: `Today (${counts.due_today})` },
            { id: 'upcoming', label: `Upcoming (${counts.upcoming})` },
            { id: 'done', label: `Done (${counts.done})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setFilter(tab.id)}
            className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              filter === tab.id
                ? 'bg-[#182230] text-cyan-200 border border-cyan-400/30'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Follow-up List */}
      {visibleItems.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-8 text-center">
          <p className="text-sm font-medium text-slate-200">No follow-ups in this view</p>
          <p className="mt-1 text-xs text-slate-400">
            Add a new sample follow-up or switch to another filter.
          </p>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] divide-y divide-slate-800/80 overflow-hidden">
          {visibleItems.map((fu) => {
            const isDone = fu.status === 'done';
            return (
              <div
                key={fu.id}
                className="p-4 sm:p-5 flex items-start gap-3.5 hover:bg-[#111822] transition-colors"
              >
                <button
                  type="button"
                  onClick={() => {
                    void onToggleDone(fu.id);
                    onNotify(
                      isDone
                        ? `Reopened follow-up for ${fu.company}`
                        : `Marked done: ${fu.company}`
                    );
                  }}
                  aria-label={isDone ? `Reopen ${fu.company} follow-up` : `Complete ${fu.company} follow-up`}
                  className={`mt-0.5 min-h-[28px] min-w-[28px] h-7 w-7 rounded-lg border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                    isDone
                      ? 'bg-emerald-400/20 border-emerald-400/60 text-emerald-300'
                      : 'border-slate-600 bg-[#080B10] text-transparent hover:border-cyan-400'
                  }`}
                >
                  <Check className="w-4 h-4" />
                </button>

                <div className="min-w-0 flex-1 space-y-1">
                  <div className="flex flex-col sm:flex-row sm:items-baseline sm:justify-between gap-1">
                    <p
                      className={`font-display text-base font-semibold ${
                        isDone ? 'text-slate-400 line-through' : 'text-slate-100'
                      }`}
                    >
                      {fu.contactName}{' '}
                      <span className="font-normal text-slate-400">· {fu.company}</span>
                    </p>
                    <span className={`font-mono text-xs tabular-nums shrink-0 ${statusTone(fu.status)}`}>
                      {fu.dueLabel} · {fu.dueDate}
                    </span>
                  </div>

                  <p className={`text-sm ${isDone ? 'text-slate-500' : 'text-slate-200'}`}>
                    {fu.nextAction}
                  </p>

                  <p className="text-xs text-slate-400">
                    {fu.equipmentRef} · {fu.location} ·{' '}
                    <span className="font-mono">{fu.phone}</span>
                  </p>

                  {fu.notes && (
                    <p className="pt-1 text-xs text-slate-500 leading-relaxed">
                      {fu.notes}
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add Follow-up Modal */}
      {showAdd && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Add sample follow-up"
        >
          <form
            onSubmit={handleCreate}
            className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-700/80 bg-[#0E131B] p-6 space-y-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-lg font-semibold text-slate-100">
                  Add follow-up
                </h2>
                <p className="text-xs text-slate-400 mt-0.5">
                  Saved locally in your browser (sample data only).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                aria-label="Close modal"
                className="min-h-[40px] min-w-[40px] -mr-2 -mt-2 inline-flex items-center justify-center rounded-lg text-slate-400 hover:bg-slate-800 hover:text-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Contact name *</span>
                <input
                  required
                  value={contactName}
                  onChange={(e) => setContactName(e.target.value)}
                  placeholder="e.g. Sarah Nakato"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Company *</span>
                <input
                  required
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="e.g. Nile Pure Packs"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs text-slate-300">
              <span>Next action *</span>
              <input
                required
                value={nextAction}
                onChange={(e) => setNextAction(e.target.value)}
                placeholder="e.g. Send quotation for FR-900 band sealer"
                className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Due date *</span>
                <input
                  type="date"
                  required
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
                />
              </label>
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Equipment / Order ref</span>
                <input
                  value={equipmentRef}
                  onChange={(e) => setEquipmentRef(e.target.value)}
                  placeholder="e.g. CIJ Date Coder"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Location</span>
                <input
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  placeholder="Kampala / Jinja / Mbarara"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
                />
              </label>
              <label className="block space-y-1 text-xs text-slate-300">
                <span>Phone (sample)</span>
                <input
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="+256 700 000 000"
                  className="w-full min-h-[44px] rounded-lg border border-slate-700 bg-[#080B10] px-3 text-sm text-slate-100 focus:outline-none focus:border-cyan-400 font-mono"
                />
              </label>
            </div>

            <label className="block space-y-1 text-xs text-slate-300">
              <span>Notes</span>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional context..."
                className="w-full rounded-lg border border-slate-700 bg-[#080B10] px-3 py-2.5 text-sm text-slate-100 focus:outline-none focus:border-cyan-400"
              />
            </label>

            <div className="flex items-center gap-2.5 pt-2">
              <button
                type="submit"
                className="flex-1 min-h-[44px] rounded-lg bg-cyan-400 text-[#080B10] text-sm font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
              >
                Save follow-up
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="min-h-[44px] px-4 rounded-lg border border-slate-700 text-slate-300 text-sm font-medium hover:text-white cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
