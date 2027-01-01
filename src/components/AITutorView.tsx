import {
  ArrowLeft,
  Bot,
  KeyRound,
  Send,
  Sparkles,
  Trash2,
  User,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import {
  AiStatus,
  checkAiStatus,
  GeminiChatMessage,
  geminiChat,
  getSavedApiKey,
  saveApiKey,
} from '../lib/gemini';
import { FullLesson } from '../types/schema';
import { MarkdownPreviewer } from './MarkdownPreviewer';

interface AITutorViewProps {
  activeLesson?: FullLesson;
  activeStepIndex: number;
  queuedPrompt?: string | null;
  onConsumeQueuedPrompt: () => void;
  onBackToLesson: () => void;
}

const DEFAULT_PROMPTS = [
  {
    title: 'Explain trade-offs',
    prompt:
      'Compare Liquid Clustering vs Hive Partitioning vs Z-Ordering in Delta Lake using a comparison table, trade-offs, and a SQL example.',
  },
  {
    title: 'Debug Spark skew',
    prompt:
      'Walk me step by step through diagnosing and fixing a 199/200 Spark straggler task using Spark UI, AQE, and key salting with PySpark code.',
  },
  {
    title: 'CDC architecture',
    prompt:
      'Explain end-to-end CDC ingestion from Kafka/Debezium into Silver SCD Type 2 using Auto Loader and APPLY CHANGES INTO, including pitfalls.',
  },
  {
    title: 'Unity Catalog security',
    prompt:
      'Give me a production blueprint for Unity Catalog 3-level namespace, Volumes, Row Filters, Column Masks, and least-privilege RBAC grants.',
  },
];

export function AITutorView({
  activeLesson,
  activeStepIndex,
  queuedPrompt,
  onConsumeQueuedPrompt,
  onBackToLesson,
}: AITutorViewProps) {
  const [messages, setMessages] = useState<GeminiChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [useLessonContext, setUseLessonContext] = useState(true);
  const [showKeyPanel, setShowKeyPanel] = useState(false);
  const [keyDraft, setKeyDraft] = useState(() => getSavedApiKey());
  const [aiStatus, setAiStatus] = useState<AiStatus>({ configured: false, source: 'none' });
  const endRef = useRef<HTMLDivElement>(null);
  const consumedRef = useRef<string | null>(null);

  useEffect(() => {
    void checkAiStatus().then(setAiStatus);
  }, []);

  const currentStep = activeLesson?.steps[activeStepIndex];
  const lessonContext =
    useLessonContext && activeLesson
      ? `Lesson "${activeLesson.title}" (Module ${activeLesson.moduleNumber}: ${activeLesson.moduleTitle})${
          currentStep ? `, Step ${activeStepIndex + 1}: "${currentStep.headline}"` : ''
        }`
      : undefined;

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || loading) return;
    const userMsg: GeminiChatMessage = { role: 'user', content: trimmed };
    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput('');
    setLoading(true);
    const reply = await geminiChat(nextHistory, lessonContext);
    setMessages((prev) => [...prev, { role: 'model', content: reply }]);
    setLoading(false);
  };

  useEffect(() => {
    if (queuedPrompt && queuedPrompt !== consumedRef.current) {
      consumedRef.current = queuedPrompt;
      onConsumeQueuedPrompt();
      void sendMessage(queuedPrompt);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queuedPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  const contextPrompts = activeLesson
    ? [
        {
          title: 'Deep-dive this lesson',
          prompt: `Give me a complete deep-dive on "${activeLesson.title}" (${activeLesson.moduleTitle}): definition, step-by-step internal process, a production code example, trade-offs vs alternatives, and best practices.`,
        },
        {
          title: 'Interview / exam quiz',
          prompt: `Quiz me with 3 tricky Databricks Certification questions on "${activeLesson.title}" with concise answers and explanations.`,
        },
        ...DEFAULT_PROMPTS.slice(0, 2),
      ]
    : DEFAULT_PROMPTS;

  return (
    <div className="flex-1 flex flex-col max-w-5xl w-full mx-auto px-4 lg:px-6 py-5 gap-4 min-h-[calc(100vh-56px)]">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E2DBD0]">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl border-[1.5px] border-[#5B3A9B] bg-[#E9E1F8] flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-[#5B3A9B]" />
          </div>
          <div className="min-w-0">
            <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#5B3A9B]">
              Dedicated AI Workspace
            </div>
            <h1 className="font-display text-[22px] font-bold text-[#1F2421] leading-tight">
              Lakehouse AI Tutor
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onBackToLesson}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-[1.5px] border-[#E2DBD0] hover:border-[#1F2421] bg-[#FFFFFF] text-[12px] font-medium text-[#1F2421] transition-colors cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Lesson</span>
          </button>

          <button
            type="button"
            onClick={() => setShowKeyPanel((v) => !v)}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-[1.5px] text-[12px] font-medium transition-colors cursor-pointer ${
              aiStatus.configured
                ? 'border-[#1E6B43]/50 bg-[#D9EFE0]/60 text-[#1E6B43]'
                : 'border-[#B45309]/60 bg-[#FBE8C8]/70 text-[#B45309]'
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>
              {aiStatus.source === 'server'
                ? 'Server Key Ready'
                : aiStatus.source === 'browser'
                ? 'Local Key Active'
                : 'Key Settings'}
            </span>
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setMessages([]);
                consumedRef.current = null;
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-[1.5px] border-[#E2DBD0] hover:border-[#B91C1C] bg-[#FFFFFF] hover:bg-[#F9D6D5]/40 text-[12px] font-medium text-[#525954] hover:text-[#B91C1C] transition-colors cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional local API Key panel */}
      {showKeyPanel && (
        <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 space-y-2.5">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#525954]">
            Gemini API Key (Stored Only in Your Browser)
          </div>
          <p className="text-[12.5px] text-[#525954] leading-relaxed">
            <strong>Recommended for Vercel (most secure):</strong> Add{' '}
            <code className="font-mono text-[11px] bg-[#D9EFE0] text-[#1E6B43] px-1.5 py-0.5 rounded">GEMINI_API_KEY</code>{' '}
            in Vercel → Settings → Environment Variables (NOT <code className="font-mono text-[11px]">VITE_GEMINI_API_KEY</code>). Requests proxy securely through <code className="font-mono text-[11px]">/api/ai</code> so your key never touches the browser.
            For plain local <code className="font-mono text-[11px]">npm run dev</code>, you can optionally paste a key from{' '}
            <a
              href="https://aistudio.google.com/"
              target="_blank"
              rel="noopener noreferrer"
              className="text-[#2B5B84] underline"
            >
              Google AI Studio
            </a>{' '}
            below (stored only in your browser).
          </p>
          <div className="flex flex-wrap gap-2">
            <input
              type="password"
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              placeholder="AIza..."
              className="flex-1 min-w-[220px] px-3 py-2 rounded-lg border-[1.5px] border-[#E2DBD0] focus:border-[#5B3A9B] focus:outline-none text-[13px] font-mono"
            />
            <button
              type="button"
              onClick={() => {
                saveApiKey(keyDraft);
                void checkAiStatus().then(setAiStatus);
                setShowKeyPanel(false);
              }}
              className="px-4 py-2 rounded-lg border-[1.5px] border-[#1F2421] bg-[#D9EFE0] text-[#1E6B43] text-[12.5px] font-semibold hover:bg-[#C6E7D1] cursor-pointer"
            >
              Save Local Key
            </button>
            {keyDraft && (
              <button
                type="button"
                onClick={() => {
                  setKeyDraft('');
                  saveApiKey('');
                  void checkAiStatus().then(setAiStatus);
                }}
                className="px-3 py-2 rounded-lg border border-[#E2DBD0] text-[12.5px] text-[#525954] hover:text-[#B91C1C] cursor-pointer"
              >
                Remove
              </button>
            )}
          </div>
        </div>
      )}

      {/* Context bar */}
      {activeLesson && (
        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-lg border border-[#E2DBD0] bg-[#FFFFFF]">
          <div className="text-[12px] text-[#525954] min-w-0 truncate">
            <span className="font-mono text-[10.5px] uppercase tracking-wider text-[#5B3A9B] font-semibold mr-2">
              Context
            </span>
            <span className="font-medium text-[#1F2421]">{activeLesson.title}</span>
            {currentStep && (
              <span className="text-[#7A746A]"> · Step {activeStepIndex + 1}: {currentStep.shortTitle}</span>
            )}
          </div>
          <label className="inline-flex items-center gap-2 text-[11.5px] font-mono text-[#525954] cursor-pointer shrink-0">
            <input
              type="checkbox"
              checked={useLessonContext}
              onChange={(e) => setUseLessonContext(e.target.checked)}
              className="accent-[#5B3A9B]"
            />
            <span>Attach to prompt</span>
          </label>
        </div>
      )}

      {/* Conversation Surface */}
      <div className="flex-1 rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] flex flex-col overflow-hidden min-h-[420px]">
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-8 gap-6">
              <div className="max-w-md space-y-2">
                <div className="w-12 h-12 rounded-2xl bg-[#E9E1F8] border-[1.5px] border-[#5B3A9B]/40 flex items-center justify-center mx-auto">
                  <Bot className="w-6 h-6 text-[#5B3A9B]" />
                </div>
                <h2 className="font-display text-[20px] font-bold text-[#1F2421]">
                  Ask anything about Data Engineering
                </h2>
                <p className="text-[13.5px] text-[#525954] leading-relaxed">
                  Responses render right here with formatted Markdown, comparison tables, and copyable SQL/PySpark code blocks—never leaking onto the lesson canvas.
                </p>
              </div>

              <div className="grid sm:grid-cols-2 gap-3 w-full max-w-2xl text-left">
                {contextPrompts.map((item) => (
                  <button
                    key={item.title}
                    type="button"
                    onClick={() => void sendMessage(item.prompt)}
                    className="p-3.5 rounded-xl border-[1.5px] border-[#E2DBD0] hover:border-[#5B3A9B] bg-[#FAF8F3] hover:bg-[#E9E1F8]/35 transition-colors cursor-pointer space-y-1"
                  >
                    <div className="font-display text-[13.5px] font-bold text-[#1F2421]">
                      {item.title}
                    </div>
                    <div className="text-[12px] text-[#525954] line-clamp-2 leading-snug">
                      {item.prompt}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}
              >
                <div
                  className={`w-8 h-8 rounded-lg border flex items-center justify-center shrink-0 mt-0.5 ${
                    m.role === 'user'
                      ? 'bg-[#D9EFE0] border-[#1E6B43]/40 text-[#1E6B43]'
                      : 'bg-[#E9E1F8] border-[#5B3A9B]/40 text-[#5B3A9B]'
                  }`}
                >
                  {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                </div>
                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 border ${
                    m.role === 'user'
                      ? 'bg-[#D9EFE0]/60 border-[#1E6B43]/30 text-[#1F2421] text-[13.5px] leading-relaxed'
                      : 'bg-[#FAF8F3] border-[#E2DBD0] text-[#1F2421] w-full'
                  }`}
                >
                  {m.role === 'user' ? (
                    <div className="whitespace-pre-wrap break-words">{m.content}</div>
                  ) : (
                    <MarkdownPreviewer text={m.content} />
                  )}
                </div>
              </div>
            ))
          )}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-lg border bg-[#E9E1F8] border-[#5B3A9B]/40 text-[#5B3A9B] flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4" />
              </div>
              <div className="rounded-xl px-4 py-3 bg-[#FAF8F3] border border-[#E2DBD0] text-[13px] font-mono text-[#525954]">
                Thinking through the Lakehouse stack…
              </div>
            </div>
          )}
          <div ref={endRef} />
        </div>

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendMessage(input);
          }}
          className="p-3.5 border-t border-[#E2DBD0] bg-[#FAF8F3] flex items-end gap-2"
        >
          <textarea
            rows={1}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                void sendMessage(input);
              }
            }}
            placeholder="Ask about Spark internals, Delta Lake, Liquid Clustering, Auto Loader, Unity Catalog, DABs, FinOps…"
            disabled={loading}
            className="flex-1 resize-none px-3.5 py-2.5 rounded-lg border-[1.5px] border-[#E2DBD0] focus:border-[#5B3A9B] bg-[#FFFFFF] text-[13.5px] text-[#1F2421] focus:outline-none disabled:opacity-60 max-h-32"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#5B3A9B] text-[#FFFFFF] text-[13px] font-semibold hover:bg-[#4A2E80] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
