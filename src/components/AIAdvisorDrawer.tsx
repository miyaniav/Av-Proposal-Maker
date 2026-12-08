import React, { useState } from 'react';
import {
  Sparkles,
  X,
  Send,
  RefreshCw,
  Copy,
  Check,
  Bot,
  Lightbulb,
  LogIn,
} from 'lucide-react';
import { EventProject } from '../types/project';
import { auth } from '../lib/firebase';

interface AIAdvisorDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  project: EventProject;
  initialQuery?: string;
  isAuthenticated?: boolean;
  onSignIn?: () => void;
  onAiConsumed?: () => void;
}

export const AIAdvisorDrawer: React.FC<AIAdvisorDrawerProps> = ({
  isOpen,
  onClose,
  project,
  initialQuery = '',
  isAuthenticated = false,
  onSignIn,
  onAiConsumed,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [isLoading, setIsLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [modelUsed, setModelUsed] = useState<string>('gemini-4-argon');
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAskAI = React.useCallback(async (textToAsk?: string) => {
    const q = textToAsk || query;
    if (!q.trim()) return;

    const currentUser = auth.currentUser;
    if (!currentUser) {
      setError('Sign in with your Google workspace account to run AI Production Advisor queries.');
      return;
    }

    setIsLoading(true);
    setError(null);
    setAnswer(null);

    try {
      const idToken = await currentUser.getIdToken();
      const response = await fetch('/api/ai-assist', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({
          project,
          query: q,
          action: 'general',
        }),
      });

      const rawText = await response.text();
      let data: any = {};
      try {
        data = rawText ? JSON.parse(rawText) : {};
      } catch {
        data = { error: rawText || 'Failed to parse AI advisor response.' };
      }

      if (!response.ok) {
        throw new Error(data.error || 'Failed to get AI advisor response.');
      }

      setAnswer(data.answer);
      if (data.modelUsed) {
        setModelUsed(data.modelUsed);
      }
      if (onAiConsumed) {
        onAiConsumed();
      }
    } catch (err: any) {
      console.error('Advisor error:', err);
      setError(err.message || 'AI advisor request failed.');
    } finally {
      setIsLoading(false);
    }
  }, [query, project, onAiConsumed]);

  React.useEffect(() => {
    if (isOpen && initialQuery && isAuthenticated) {
      setQuery(initialQuery);
      handleAskAI(initialQuery);
    } else if (initialQuery) {
      setQuery(initialQuery);
    }
  }, [isOpen, initialQuery, isAuthenticated]);

  if (!isOpen) return null;

  const handleCopy = () => {
    if (!answer) return;
    navigator.clipboard.writeText(answer);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const quickPrompts = [
    'Analyze whether we should Sub-Rent, Buy (CapEx), or deploy Inventory for our highest-cost equipment.',
    'Review our W-2 vs 1099 labor classification, overtime risk, and statutory payroll burden.',
    'Recommend pricing adjustments to achieve a 45% net profit margin on this event.',
    'How can we mitigate the venue commission kickback without sacrificing audio-visual quality?',
  ];

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/50 backdrop-blur-sm transition-opacity">
      <div className="w-full max-w-xl bg-white border-l border-[var(--ink-faint)] h-full flex flex-col shadow-2xl">
        {/* Header */}
        <div className="p-6 border-b border-[var(--ink-faint)] flex items-center justify-between bg-white">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-full bg-[var(--ink)] flex items-center justify-center text-white">
              <Sparkles className="w-4 h-4 text-amber-300" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="serif text-xl font-semibold text-[var(--ink)]">AI Production Advisor</h3>
                <span className="mono text-[10px] text-[var(--accent)]">
                  {modelUsed} · High Thinking
                </span>
              </div>
              <p className="sans text-xs text-[var(--ink-muted)]">
                Senior live event CTO & production accounting specialist
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 text-slate-500 hover:text-slate-900 rounded-full transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">
          {!isAuthenticated && (
            <div className="p-4 bg-[var(--bg)] border border-[var(--ink-faint)] rounded space-y-3">
              <p className="sans text-xs text-slate-700 leading-relaxed">
                AI Production Advisor requires an authenticated workspace session so usage can be tracked under your studio plan.
              </p>
              {onSignIn && (
                <button onClick={onSignIn} className="accent-btn text-xs">
                  <LogIn className="w-3.5 h-3.5" />
                  <span>Sign In with Google</span>
                </button>
              )}
            </div>
          )}

          {/* Presets */}
          <div className="space-y-2">
            <span className="mono text-[10px] font-bold text-[var(--ink-muted)] flex items-center gap-1.5">
              <Lightbulb className="w-3.5 h-3.5 text-amber-500" />
              STRATEGIC ADVISORY PRESETS:
            </span>
            <div className="space-y-1.5">
              {quickPrompts.map((qp, idx) => (
                <button
                  key={idx}
                  onClick={() => {
                    setQuery(qp);
                    handleAskAI(qp);
                  }}
                  className="w-full text-left p-2.5 text-xs text-slate-700 bg-[var(--bg)] hover:bg-slate-100 border border-[var(--ink-faint)] rounded transition sans cursor-pointer"
                >
                  {qp}
                </button>
              ))}
            </div>
          </div>

          {/* Thinking Status */}
          {isLoading && (
            <div className="p-4 bg-indigo-50 rounded border border-indigo-200 space-y-2">
              <div className="flex items-center gap-2 text-[var(--accent)] mono text-xs font-bold">
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>GEMINI 4 ARGON HIGH THINKING ACTIVE...</span>
              </div>
              <p className="sans text-xs text-slate-700 leading-relaxed">
                Analyzing gear depreciation schedules, {project.state} tax rules, W-2 payroll burden allocations, and trucking fuel economics...
              </p>
            </div>
          )}

          {error && (
            <div className="p-3 bg-rose-50 rounded border border-rose-200 text-xs text-rose-800">
              {error}
            </div>
          )}

          {answer && (
            <div className="bg-[var(--bg)] rounded border border-[var(--ink-faint)] p-5 space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[var(--ink-faint)] text-xs">
                <span className="mono font-bold text-[var(--accent)] flex items-center gap-1.5">
                  <Bot className="w-4 h-4" /> STRATEGIC ASSESSMENT
                </span>
                <button
                  onClick={handleCopy}
                  className="flex items-center gap-1 mono text-[10px] text-[var(--ink-muted)] hover:text-[var(--ink)] transition"
                >
                  {copied ? <Check className="w-3 h-3 text-emerald-600" /> : <Copy className="w-3 h-3" />}
                  <span>{copied ? 'Copied' : 'Copy'}</span>
                </button>
              </div>

              <div className="prose max-w-none text-xs text-slate-800 leading-relaxed whitespace-pre-wrap sans">
                {answer}
              </div>
            </div>
          )}
        </div>

        {/* Input */}
        <div className="p-4 border-t border-[var(--ink-faint)] bg-white">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleAskAI();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Ask anything about gear ROI, labor burden, or proposal strategy..."
              className="flex-1 sans text-xs text-[var(--ink)] bg-[var(--bg)] rounded px-3 py-2.5 border border-[var(--ink-faint)] focus:outline-none focus:border-[var(--accent)]"
            />
            <button
              type="submit"
              disabled={isLoading || !query.trim()}
              className="accent-btn py-2 px-4"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
