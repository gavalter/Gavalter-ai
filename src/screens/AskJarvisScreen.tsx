import { type FormEvent, useEffect, useRef, useState } from 'react';
import { Mic, MicOff, RotateCcw, Send } from 'lucide-react';
import type { JarvisAppState } from '../data/repository';

interface AskJarvisScreenProps {
  state: JarvisAppState;
  onSendPrompt: (text: string) => Promise<void>;
  onClearChat: () => Promise<void>;
  onNotify: (message: string) => void;
}

const QUICK_PROMPTS = [
  'What needs approval?',
  'How much money was received?',
  'Show overdue follow-ups',
  'Which order has highest profit?',
  'How is data stored offline?',
];

export function AskJarvisScreen({
  state,
  onSendPrompt,
  onClearChat,
  onNotify,
}: AskJarvisScreenProps) {
  const [input, setInput] = useState('');
  const [listening, setListening] = useState(false);
  const micTimerRef = useRef<number | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [state.chatMessages.length]);

  useEffect(() => {
    return () => {
      if (micTimerRef.current !== null) {
        window.clearTimeout(micTimerRef.current);
      }
    };
  }, []);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const text = input.trim();
    if (!text) return;
    setInput('');
    await onSendPrompt(text);
  };

  const handleQuickPrompt = async (prompt: string) => {
    await onSendPrompt(prompt);
  };

  const handleMicToggle = () => {
    if (listening) {
      if (micTimerRef.current !== null) {
        window.clearTimeout(micTimerRef.current);
        micTimerRef.current = null;
      }
      setListening(false);
      return;
    }

    setListening(true);
    onNotify('Simulated voice input — no audio recorded or sent');

    // Demo placeholder voice capture (no external speech API or network call)
    micTimerRef.current = window.setTimeout(() => {
      const sampleVoiceQueries = [
        'What needs approval?',
        'How much money was received?',
        'Show overdue follow-ups',
      ];
      const chosen =
        sampleVoiceQueries[state.chatMessages.length % sampleVoiceQueries.length];
      setInput(chosen);
      setListening(false);
      micTimerRef.current = null;
    }, 1400);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-10.5rem)] lg:h-[calc(100dvh-5.5rem)] max-w-4xl">
      {/* Header */}
      <div className="flex items-end justify-between gap-4 pb-4 border-b border-slate-800/80 shrink-0">
        <div>
          <p className="text-xs text-slate-400">
            Placeholder replies only · No AI API or live audio calls
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-slate-100">
            Ask Neon
          </h1>
        </div>
        <button
          type="button"
          onClick={() => {
            void onClearChat();
            onNotify('Reset sample conversation');
          }}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3 rounded-lg border border-slate-800 text-xs font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200 transition-colors shrink-0 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Reset chat</span>
        </button>
      </div>

      {/* Scrollable Transcript */}
      <div className="flex-1 overflow-y-auto py-5 space-y-4">
        {state.chatMessages.map((msg) => {
          const isUser = msg.sender === 'user';
          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] sm:max-w-[78%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-line ${
                  isUser
                    ? 'bg-cyan-400 text-[#080B10] font-medium'
                    : 'bg-[#0E131B] border border-slate-800/80 text-slate-200'
                }`}
              >
                {msg.text}
              </div>
              <p className="mt-1 px-1 text-[11px] font-mono tabular-nums text-slate-500">
                {isUser ? 'You' : 'Neon (placeholder)'} · {msg.timestamp}
              </p>
            </div>
          );
        })}
        <div ref={endRef} />
      </div>

      {/* Quick Prompts */}
      <div className="flex items-center gap-2 overflow-x-auto py-2.5 shrink-0">
        {QUICK_PROMPTS.map((prompt) => (
          <button
            key={prompt}
            type="button"
            onClick={() => void handleQuickPrompt(prompt)}
            className="min-h-[38px] px-3.5 rounded-lg border border-slate-800 bg-[#0E131B] text-xs font-medium text-slate-300 hover:border-cyan-400/50 hover:text-cyan-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="pt-2.5 border-t border-slate-800/80 shrink-0 flex items-center gap-2"
      >
        <button
          type="button"
          onClick={handleMicToggle}
          aria-label={listening ? 'Stop simulated microphone' : 'Tap simulated microphone'}
          aria-pressed={listening}
          className={`min-h-[48px] min-w-[48px] h-12 w-12 rounded-xl border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
            listening
              ? 'border-rose-400/70 bg-rose-500/20 text-rose-200'
              : 'border-slate-700 bg-[#0E131B] text-cyan-300 hover:border-cyan-400/60'
          }`}
        >
          {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={
            listening
              ? 'Simulating voice phrase...'
              : 'Ask Neon about approvals, cash, orders...'
          }
          className="flex-1 min-h-[48px] rounded-xl border border-slate-700/90 bg-[#0E131B] px-4 text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/20"
        />

        <button
          type="submit"
          aria-label="Send message"
          disabled={!input.trim()}
          className="min-h-[48px] min-w-[48px] h-12 w-12 rounded-xl bg-cyan-400 text-[#080B10] flex items-center justify-center shrink-0 transition-colors hover:bg-cyan-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
}
