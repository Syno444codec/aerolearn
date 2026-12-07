import React, { useState } from 'react';
import {
  Send,
  Sparkles,
  BookOpen,
  Calculator,
  HelpCircle,
  ShieldAlert,
  ExternalLink,
  RefreshCw,
} from 'lucide-react';
import { motion, useReducedMotion } from 'motion/react';
import { Chapter } from '../types/aerolearn';
import { aeroAudio } from '../lib/audio';
import { getCurrentIdToken } from '../lib/firebase';
import {
  isPreviewCookieVerificationError,
  parseApiJsonResponse,
} from '../lib/apiResponse';
import {
  AERO_MOTION,
  AeroButton,
  AeroInput,
  AeroPageHeader,
  AeroPanel,
  AeroReveal,
  AeroSelect,
  AeroTabs,
  AeroTypingDots,
} from './ui';

interface AiAssistantViewProps {
  chapters: Chapter[];
  isDemoMode?: boolean;
  onGetAuthToken?: () => Promise<string | null>;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  level?: string;
}

export const AiAssistantView: React.FC<AiAssistantViewProps> = ({
  chapters,
  isDemoMode = false,
  onGetAuthToken = getCurrentIdToken,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [level, setLevel] = useState<'Beginner' | 'Intermediate' | 'Advanced'>('Intermediate');
  const [mode, setMode] = useState<'explain' | 'formula' | 'revision_questions' | 'summarize'>(
    'explain'
  );
  const [contextChapterId, setContextChapterId] = useState<string>('');
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needsCookieVerification, setNeedsCookieVerification] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      sender: 'assistant',
      text: 'Welcome to the AEROLEARN AI Study Assistant. Ask me about jet propulsion, compressor stall, Brayton cycle formulas, aircraft electrical buses, or select a chapter below to summarize or generate revision questions.',
    },
  ]);

  const sendPrompt = async (promptText: string) => {
    if (!promptText.trim() || loading) return;

    if (isDemoMode) {
      setError(
        'AI Study Assistant requires a signed-in Google account. Demo Mode cannot call protected AI APIs.'
      );
      return;
    }

    aeroAudio.playUiSound('click');
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      sender: 'user',
      text: promptText.trim(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);
    setError(null);
    setNeedsCookieVerification(false);

    const selectedChapter = chapters.find((c) => c.id === contextChapterId);
    const contextText = selectedChapter
      ? `${selectedChapter.number} - ${selectedChapter.title}\nSummary: ${selectedChapter.summary}\nSubchapters:\n${selectedChapter.subchapters
          .map((s) => `${s.title}: ${s.explanation} ${s.formula ? `Formula: ${s.formula}` : ''}`)
          .join('\n')}`
      : '';

    try {
      const token = await onGetAuthToken();
      if (!token) {
        throw new Error('Authentication session expired. Please sign in again with Google.');
      }

      const res = await fetch('/api/ai/tutor', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          question: promptText.trim(),
          level,
          mode,
          contextText,
        }),
      });
      const data = await parseApiJsonResponse<{ answer?: string }>(
        res,
        'Failed to get AI response.'
      );
      aeroAudio.playUiSound('success');
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          sender: 'assistant',
          text: data.answer || 'No response generated.',
          level,
        },
      ]);
    } catch (err) {
      aeroAudio.playUiSound('error');
      setNeedsCookieVerification(isPreviewCookieVerificationError(err));
      setError(err instanceof Error ? err.message : 'Unable to connect to AI Study Assistant.');
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    {
      label: 'Explain Compressor Surge vs Stall',
      prompt:
        'Explain the aerodynamic difference between compressor stall and compressor surge, and how VSVs prevent them.',
    },
    {
      label: 'Walk Through Thrust Formula',
      prompt:
        'Explain the net jet thrust equation F = m_dot * (Vj - V0) step by step with a numerical example.',
    },
    {
      label: 'Generate 3 Revision Questions',
      prompt:
        'Generate 3 AME-level revision questions with answers on High-Pressure Turbine cooling.',
    },
  ];

  return (
    <div className="space-y-6">
      <AeroPageHeader
        theme="community"
        eyebrow="Engineering Study Copilot"
        title="AI Aircraft Engineering Study Assistant"
        description="Step-by-step explanations, formula breakdowns, chapter summaries, and custom revision practice."
        actions={
          <AeroTabs
            ariaLabel="Explanation depth"
            value={level}
            onChange={setLevel}
            items={[
              { id: 'Beginner', label: 'Beginner' },
              { id: 'Intermediate', label: 'Intermediate' },
              { id: 'Advanced', label: 'Advanced' },
            ]}
          />
        }
      />

      {/* Controls Bar */}
      <AeroPanel
        padding="compact"
        className="flex flex-col md:flex-row md:items-center justify-between gap-3"
      >
        <div className="flex flex-wrap items-center gap-2">
          {[
            { id: 'explain', label: 'Explain Concept', icon: <Sparkles className="w-3.5 h-3.5" /> },
            { id: 'formula', label: 'Formula Guide', icon: <Calculator className="w-3.5 h-3.5" /> },
            {
              id: 'revision_questions',
              label: 'Revision Quiz',
              icon: <HelpCircle className="w-3.5 h-3.5" />,
            },
            { id: 'summarize', label: 'Summarize Note', icon: <BookOpen className="w-3.5 h-3.5" /> },
          ].map((m) => {
            const active = mode === m.id;
            return (
              <AeroButton
                key={m.id}
                variant={active ? 'navy' : 'secondary'}
                size="sm"
                leftIcon={m.icon}
                onClick={() => setMode(m.id as typeof mode)}
              >
                {m.label}
              </AeroButton>
            );
          })}
        </div>

        <AeroSelect
          aria-label="Chapter context"
          value={contextChapterId}
          onChange={(e) => setContextChapterId(e.target.value)}
          className="md:w-72"
        >
          <option value="">General Aviation Engineering Context</option>
          {chapters.map((ch) => (
            <option key={ch.id} value={ch.id}>
              Attach {ch.number}: {ch.title}
            </option>
          ))}
        </AeroSelect>
      </AeroPanel>

      {/* Chat Viewport */}
      <AeroPanel padding="none" className="flex flex-col h-[520px] overflow-hidden">
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18, ease: AERO_MOTION.easings.settle }}
              className={`flex ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-2xl rounded-[var(--aero-radius-xl)] px-4 py-3 text-sm whitespace-pre-wrap leading-relaxed ${
                  msg.sender === 'user'
                    ? 'bg-[#0B192C] dark:bg-[#172E4D] text-white border border-[#1E3352] dark:border-[#355480] shadow-[var(--aero-shadow-sm)]'
                    : 'bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)] text-[var(--aero-text-primary)]'
                }`}
              >
                {msg.level && (
                  <div className="text-[11px] font-semibold text-[var(--aero-accent-text)] mb-1">
                    {msg.level} Explanation
                  </div>
                )}
                {msg.text}
              </div>
            </motion.div>
          ))}
          {loading && (
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.14 }}
              className="inline-flex items-center gap-2.5 text-xs text-[var(--aero-text-muted)] px-3 py-2 rounded-[var(--aero-radius-lg)] bg-[var(--aero-surface-subtle)] border border-[var(--aero-border)]"
            >
              <AeroTypingDots />
              <span>Generating technical explanation...</span>
            </motion.div>
          )}
        </div>

        {/* Quick Prompts + Input */}
        <div className="border-t border-[var(--aero-border)] p-4 space-y-3 bg-[var(--aero-surface-subtle)]">
          <div className="flex flex-wrap gap-2">
            {quickPrompts.map((qp) => (
              <button
                key={qp.label}
                type="button"
                onClick={() => sendPrompt(qp.prompt)}
                className="px-3 py-1.5 text-[11px] font-medium bg-[var(--aero-surface)] border border-[var(--aero-border)] rounded-[var(--aero-radius-md)] text-[var(--aero-text-secondary)] hover:border-[var(--aero-secondary)] hover:text-[var(--aero-text-primary)] aero-transition cursor-pointer"
              >
                {qp.label}
              </button>
            ))}
          </div>

          {isDemoMode && (
            <div className="p-2.5 rounded-[var(--aero-radius-md)] bg-[var(--aero-warning-soft)] border border-[var(--aero-warning-border)] text-xs text-[var(--aero-warning-text)]">
              Sample Demo Mode: Live AI Tutor API calls are disabled for unauthenticated demo
              accounts. Sign in with Google to use AI Study Assistant.
            </div>
          )}

          <AeroReveal show={!!error}>
            {error && (
              <div className="p-3 rounded-[var(--aero-radius-lg)] bg-[var(--aero-error-soft)] border border-[var(--aero-error-border)] text-xs text-[var(--aero-error-text)] space-y-2">
                <div>{error}</div>
                {needsCookieVerification && (
                  <div className="flex flex-wrap items-center gap-2 pt-0.5">
                    <a
                      href={typeof window !== 'undefined' ? window.location.href : '/'}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[var(--aero-radius-md)] bg-[#0B192C] text-white text-xs font-medium hover:bg-[#172E4D] whitespace-nowrap shrink-0"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      Open Preview in New Tab
                    </a>
                    <AeroButton
                      variant="secondary"
                      size="sm"
                      onClick={() => window.location.reload()}
                      leftIcon={<RefreshCw className="w-3.5 h-3.5" />}
                    >
                      Refresh Page
                    </AeroButton>
                  </div>
                )}
              </div>
            )}
          </AeroReveal>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendPrompt(input);
            }}
            className="flex flex-col sm:flex-row gap-2"
          >
            <AeroInput
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Ask about turbofan cycles, borescope indicators, Ohm's law, or attach a chapter..."
              className="flex-1"
            />
            <AeroButton
              type="submit"
              variant="accent"
              loading={loading}
              disabled={loading || !input.trim()}
              leftIcon={<Send className="w-4 h-4" />}
            >
              Ask AI
            </AeroButton>
          </form>

          <div className="text-[11px] text-[var(--aero-text-muted)] flex items-center gap-1.5">
            <ShieldAlert className="w-3.5 h-3.5 text-[var(--aero-warning)] shrink-0" />
            <span>
              AI educational guidance only. Distinguish generated explanations from approved AMMs and
              training syllabi.
            </span>
          </div>
        </div>
      </AeroPanel>
    </div>
  );
};

