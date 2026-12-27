import { useMemo, useState } from 'react';
import { ArrowLeft, Check, Save, Search } from 'lucide-react';
import {
  type JarvisAppState,
  type MessageEnquiry,
  type MessageStatus,
  formatUGX,
} from '../data/repository';

interface MessagesScreenProps {
  state: JarvisAppState;
  onSaveDraft: (id: string, draftReply: string) => Promise<void>;
  onUpdateStatus: (id: string, status: MessageStatus) => Promise<void>;
  onNotify: (message: string) => void;
}

type MsgFilter = 'all' | 'new' | 'draft_ready' | 'approved';

export function MessagesScreen({
  state,
  onSaveDraft,
  onUpdateStatus,
  onNotify,
}: MessagesScreenProps) {
  const [filter, setFilter] = useState<MsgFilter>('all');
  const [search, setSearch] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(
    state.messages[0]?.id ?? null
  );
  const [mobileShowDetail, setMobileShowDetail] = useState(false);
  const [draftBuffer, setDraftBuffer] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.messages.filter((m) => {
      if (filter !== 'all' && m.status !== filter) return false;
      if (!q) return true;
      return (
        m.company.toLowerCase().includes(q) ||
        m.contactName.toLowerCase().includes(q) ||
        m.subject.toLowerCase().includes(q) ||
        m.equipmentCategory.toLowerCase().includes(q) ||
        m.location.toLowerCase().includes(q)
      );
    });
  }, [state.messages, filter, search]);

  const activeMessage: MessageEnquiry | null =
    filtered.find((m) => m.id === selectedId) ?? filtered[0] ?? null;

  const currentDraft = activeMessage
    ? draftBuffer[activeMessage.id] ?? activeMessage.draftReply
    : '';

  const selectThread = (msg: MessageEnquiry) => {
    setSelectedId(msg.id);
    setMobileShowDetail(true);
  };

  const handleSaveDraft = async () => {
    if (!activeMessage) return;
    await onSaveDraft(activeMessage.id, currentDraft);
    setDraftBuffer((prev) => {
      const next = { ...prev };
      delete next[activeMessage.id];
      return next;
    });
    onNotify(`Draft saved for ${activeMessage.company} (sample only — not sent)`);
  };

  const handleApproveDraft = async () => {
    if (!activeMessage) return;
    await onSaveDraft(activeMessage.id, currentDraft);
    await onUpdateStatus(activeMessage.id, 'approved');
    onNotify(`Draft marked approved for ${activeMessage.company} (no real sending)`);
  };

  const statusText = (status: MessageStatus) => {
    switch (status) {
      case 'new':
        return { label: 'New', className: 'text-cyan-300' };
      case 'draft_ready':
        return { label: 'Draft ready', className: 'text-amber-300' };
      case 'approved':
        return { label: 'Approved', className: 'text-emerald-300' };
      default:
        return { label: 'Archived', className: 'text-slate-400' };
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs text-slate-400">
            Enquiries &amp; draft replies · Sample data · No real sending
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Messages
          </h1>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search company, city, machine..."
            className="w-full min-h-[44px] rounded-xl border border-slate-800/80 bg-[#0E131B] pl-10 pr-3.5 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
          />
        </div>
      </div>

      {/* Filter Segmented Tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {(
          [
            { id: 'all', label: `All (${state.messages.length})` },
            {
              id: 'new',
              label: `New (${state.messages.filter((m) => m.status === 'new').length})`,
            },
            {
              id: 'draft_ready',
              label: `Draft ready (${state.messages.filter((m) => m.status === 'draft_ready').length})`,
            },
            {
              id: 'approved',
              label: `Approved (${state.messages.filter((m) => m.status === 'approved').length})`,
            },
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

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-800/80 bg-[#0E131B] p-8 text-center">
          <p className="text-sm font-medium text-slate-200">No enquiries match your filter</p>
          <button
            type="button"
            onClick={() => {
              setFilter('all');
              setSearch('');
            }}
            className="mt-4 min-h-[40px] px-4 rounded-lg border border-slate-700 text-xs font-medium text-slate-200 hover:border-cyan-400/50 cursor-pointer"
          >
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* List Pane */}
          <div
            className={`lg:col-span-5 rounded-2xl border border-slate-800/80 bg-[#0E131B] divide-y divide-slate-800/80 overflow-hidden ${
              mobileShowDetail ? 'hidden lg:block' : 'block'
            }`}
          >
            {filtered.map((msg) => {
              const isSelected = activeMessage?.id === msg.id;
              const st = statusText(msg.status);
              return (
                <button
                  key={msg.id}
                  type="button"
                  onClick={() => selectThread(msg)}
                  className={`w-full text-left p-4 transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#141D29]' : 'hover:bg-[#111822]'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-display text-sm font-semibold text-slate-100 truncate">
                      {msg.company}
                    </span>
                    <span className="font-mono text-[11px] text-slate-500 shrink-0 tabular-nums">
                      {msg.receivedAt}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-400 truncate">
                    {msg.subject}
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-2 text-xs">
                    <span className="text-slate-500 truncate">
                      {msg.equipmentCategory} · {msg.location} · {msg.channel}
                    </span>
                    <span className={`font-medium shrink-0 ${st.className}`}>
                      {st.label}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detail & Draft Reply Pane */}
          {activeMessage && (
            <section
              className={`lg:col-span-7 rounded-2xl border border-slate-800/80 bg-[#0E131B] overflow-hidden ${
                mobileShowDetail ? 'block' : 'hidden lg:block'
              }`}
            >
              <div className="p-4 sm:p-6 space-y-5">
                <button
                  type="button"
                  onClick={() => setMobileShowDetail(false)}
                  className="lg:hidden inline-flex items-center gap-1.5 min-h-[40px] -ml-1 px-2 text-sm text-cyan-300 font-medium cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>Back to enquiries</span>
                </button>

                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 pb-4 border-b border-slate-800/80">
                  <div>
                    <p className="text-xs text-slate-400">
                      {activeMessage.channel} · {activeMessage.equipmentCategory} ·{' '}
                      {activeMessage.location}
                    </p>
                    <h2 className="mt-1 font-display text-xl font-semibold text-slate-100">
                      {activeMessage.company}
                    </h2>
                    <p className="mt-0.5 text-sm text-slate-400">
                      {activeMessage.contactName} ·{' '}
                      <span className="font-mono text-xs">{activeMessage.phone}</span>
                    </p>
                  </div>
                  <div className="sm:text-right shrink-0">
                    <p className="text-xs text-slate-400">Estimated value</p>
                    <p className="font-mono text-sm font-semibold tabular-nums text-slate-100 mt-0.5">
                      {formatUGX(activeMessage.estimatedValueUGX)}
                    </p>
                  </div>
                </div>

                {/* Incoming Customer Enquiry */}
                <div className="space-y-1.5">
                  <p className="text-xs font-medium text-slate-400">
                    Customer enquiry · {activeMessage.receivedAt}
                  </p>
                  <p className="text-sm font-medium text-slate-200">
                    {activeMessage.subject}
                  </p>
                  <p className="rounded-xl bg-[#080B10] border border-slate-800/80 p-4 text-sm leading-relaxed text-slate-200">
                    {activeMessage.incomingText}
                  </p>
                </div>

                {/* Draft Reply Editor */}
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor="message-draft-editor"
                      className="text-xs font-medium text-slate-300"
                    >
                      Draft reply (sample only — never sent)
                    </label>
                    <span className={`text-xs font-medium ${statusText(activeMessage.status).className}`}>
                      {statusText(activeMessage.status).label}
                    </span>
                  </div>
                  <textarea
                    id="message-draft-editor"
                    rows={6}
                    value={currentDraft}
                    onChange={(e) =>
                      setDraftBuffer((prev) => ({
                        ...prev,
                        [activeMessage.id]: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-slate-700/80 bg-[#080B10] px-4 py-3 text-sm leading-relaxed text-slate-100 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
                  />

                  <div className="flex flex-wrap items-center gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => void handleApproveDraft()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg bg-cyan-400 text-[#080B10] text-sm font-semibold hover:bg-cyan-300 transition-colors cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Approve draft</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleSaveDraft()}
                      className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-lg border border-slate-700 text-slate-100 text-sm font-medium hover:border-cyan-400/50 transition-colors cursor-pointer"
                    >
                      <Save className="w-4 h-4" />
                      <span>Save edits</span>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
