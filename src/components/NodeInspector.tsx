import {
  ArrowUpRight,
  ChevronLeft,
  Code,
  Database,
  Play,
  Terminal,
  Zap,
  X,
  Sparkles,
  Bot,
  Copy,
} from 'lucide-react';
import { useCallback, useState } from 'react';
import { DiagramNode, CodeExample, Alternative } from '../types/schema';
import { CodeBlock } from './CodeBlock';
import { RichText } from './RichText';
import { PRACTICE_DRILLS } from '../data';
import { PracticeDrill } from '../types/schema';
import { explainComponent, generateCodeExample, geminiChat, GeminiChatMessage } from '../lib/gemini';

const TONE_BG: Record<string, string> = {
  sage: 'bg-[#D9EFE0]/40 border-[#1E6B43]/40',
  sky: 'bg-[#D8E8F8]/40 border-[#2B5B84]/40',
  amber: 'bg-[#FBE8C8]/40 border-[#B45309]/40',
  coral: 'bg-[#F9D6D5]/40 border-[#B91C1C]/40',
  lavender: 'bg-[#E9E1F8]/40 border-[#5B3A9B]/40',
  neutral: 'bg-[#FFFFFF] border-[#E2DBD0]',
};

const TONE_TEXT: Record<string, string> = {
  sage: 'text-[#1E6B43]',
  sky: 'text-[#2B5B84]',
  amber: 'text-[#B45309]',
  coral: 'text-[#B91C1C]',
  lavender: 'text-[#5B3A9B]',
  neutral: 'text-[#1F2421]',
};

function relatedDrills(practiceRefs: string[] | undefined): PracticeDrill[] {
  if (!practiceRefs || practiceRefs.length === 0) return [];
  return PRACTICE_DRILLS.filter((d) => practiceRefs.includes(d.id));
}

interface NodeInspectorProps {
  node: DiagramNode | null;
  onClose: () => void;
  onJumpToLesson: (lessonId: string, stepIndex: number) => void;
  onSelectDrill: (drillId: string) => void;
}

export function NodeInspector({
  node,
  onClose,
  onJumpToLesson,
  onSelectDrill,
}: NodeInspectorProps) {
  if (!node) return null;

  const [activeTab, setActiveTab] = useState<'what' | 'code' | 'practice' | 'alternatives' | 'ai'>('what');
  const [aiChat, setAiChat] = useState<{ messages: GeminiChatMessage[]; loading: boolean; input: string }>({
    messages: [],
    loading: false,
    input: '',
  });
  const [aiGeneratedContent, setAiGeneratedContent] = useState<{ explanation: string; code: string } | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  const drills = relatedDrills(node.practiceRefs);
  const hasCode = node.codeExamples && node.codeExamples.length > 0;
  const hasAlt = node.alternatives && node.alternatives.length > 0;
  const hasPractice = drills.length > 0;
  const hasLearnRef = Boolean(node.learnRef);

  // Merge legacy details into flat fields
  const definition = node.definition ?? node.details?.role;
  const description = node.description ?? node.details?.specs;
  const specs = node.specs ?? node.details?.specs;
  const costNote = node.costNote ?? node.details?.costNote;

  const handleAiExplain = useCallback(async () => {
    setAiLoading(true);
    try {
      const context = `Data engineering architecture component: ${node.label}. ${node.sublabel ?? ''}`;
      const text = await explainComponent(node.label, definition, context);
      setAiGeneratedContent((prev) => ({
        ...(prev ?? { explanation: '', code: '' }),
        explanation: text,
      }));
    } catch {
      setAiGeneratedContent((prev) => ({
        ...(prev ?? { explanation: '', code: '' }),
        explanation: 'AI explanation unavailable.',
      }));
    } finally {
      setAiLoading(false);
    }
  }, [node, definition]);

  const handleAiCode = useCallback(async () => {
    setAiLoading(true);
    try {
      const code = await generateCodeExample(node.label, 'python');
      setAiGeneratedContent((prev) => ({
        ...(prev ?? { explanation: '', code: '' }),
        code,
      }));
    } catch {
      setAiGeneratedContent((prev) => ({
        ...(prev ?? { explanation: '', code: '' }),
        code: '// Code generation unavailable.',
      }));
    } finally {
      setAiLoading(false);
    }
  }, [node]);

  const handleAiChat = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!aiChat.input.trim()) return;
    const userMsg: GeminiChatMessage = { role: 'user', content: aiChat.input };
    setAiChat((prev) => ({
      ...prev,
      messages: [...prev.messages, userMsg],
      input: '',
      loading: true,
    }));
    try {
      const reply = await geminiChat([...aiChat.messages, userMsg]);
      setAiChat((prev) => ({
        ...prev,
        messages: [...prev.messages, { role: 'model', content: reply }],
        loading: false,
      }));
    } catch {
      setAiChat((prev) => ({
        ...prev,
        messages: [...prev.messages, { role: 'model', content: 'AI error occurred.' }],
        loading: false,
      }));
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex"
      role="dialog"
      aria-modal="true"
      aria-label={`Component inspector: ${node.label}`}
    >
      <div className="absolute inset-0 bg-[#1F2421]/45 backdrop-blur-md" onClick={onClose} />
      <div className="relative w-full max-w-[560px] h-full flex flex-col border-l border-[#1F2421] bg-[#FAF8F3] shadow-2xl transform transition-transform duration-300 ease-out">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2DBD0] bg-[#FFFFFF] shrink-0">
          <div className="flex items-center gap-2.5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${TONE_BG[node.tone ?? 'neutral']}`}>
              <Database className="w-5 h-5" fill={TONE_TEXT[node.tone ?? 'neutral']} />
            </div>
            <div className="space-y-0.5">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                COMPONENT INSPECTOR
              </div>
              <h2 className="font-display text-[18px] font-bold text-[#1F2421] leading-snug">
                {node.label}
              </h2>
              {node.sublabel && (
                <div className="font-mono text-[11px] text-[#525954]">{node.sublabel}</div>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded hover:bg-[#F3EFE6] text-[#525954] cursor-pointer transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Bar */}
        <div className="flex border-b border-[#E2DBD0] bg-[#FFFFFF]/80 shrink-0 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveTab('what')}
            className={`px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wired border-b-2 transition-all shrink-0 whitespace-nowrap ${
              activeTab === 'what'
                ? 'border-[#1E6B43] text-[#1E6B43] bg-[#D9EFE0]/50'
                : 'border-transparent text-[#525954] hover:text-[#1F2421] hover:bg-[#F3EFE6]'
            }`}
          >
            <Zap className="w-3 h-3 mr-1.5 shrink-0" />
            What It Does
          </button>
          {hasCode && (
            <button
              type="button"
              onClick={() => setActiveTab('code')}
              className={`px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wired border-b-2 transition-all shrink-0 whitespace-nowrap ${
                activeTab === 'code'
                  ? 'border-[#2B5B84] text-[#2B5B84] bg-[#D8E8F8]/50'
                  : 'border-transparent text-[#525954] hover:text-[#1F2421] hover:bg-[#F3EFE6]'
              }`}
            >
              <Code className="w-3 h-3 mr-1.5 shrink-0" />
              Code Examples
            </button>
          )}
          {hasPractice && (
            <button
              type="button"
              onClick={() => setActiveTab('practice')}
              className={`px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wired border-b-2 transition-all shrink-0 whitespace-nowrap ${
                activeTab === 'practice'
                  ? 'border-[#B45309] text-[#B45309] bg-[#FBE8C8]/50'
                  : 'border-transparent text-[#525954] hover:text-[#1F2421] hover:bg-[#F3EFE6]'
              }}`}
            >
              <Terminal className="w-3 h-3 mr-1.5 shrink-0" />
              Practice Drills
            </button>
          )}
          {hasAlt && (
            <button
              type="button"
              onClick={() => setActiveTab('alternatives')}
              className={`px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wired border-b-2 transition-all shrink-0 whitespace-nowrap ${
                activeTab === 'alternatives'
                  ? 'border-[#5B3A9B] text-[#5B3A9B] bg-[#E9E1F8]/50'
                  : 'border-transparent text-[#525954] hover:text-[#1F2421] hover:bg-[#F3EFE6]'
              }}`}
            >
              <Play className="w-3 h-3 mr-1.5 shrink-0" />
              Alternatives
            </button>
          )}
          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className={`px-4 py-3 font-mono text-[11px] font-semibold uppercase tracking-wired border-b-2 transition-all shrink-0 whitespace-nowrap ${
              activeTab === 'ai'
                ? 'border-[#5B3A9B] text-[#5B3A9B] bg-[#E9E1F8]/50'
                : 'border-transparent text-[#525954] hover:text-[#1F2421] hover:bg-[#F3EFE6]'
            }`}
          >
            <Sparkles className="w-3 h-3 mr-1.5 shrink-0" />
            AI Explain
          </button>
          {hasLearnRef && (
            <button
              type="button"
              onClick={() => {
                onJumpToLesson(node.learnRef!.lessonId, node.learnRef!.stepIndex);
                onClose();
              }}
              className="ml-auto px-4 py-3 font-mono text-[11px] font-semibold text-[#1E6B43] hover:underline cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ArrowUpRight className="w-3 h-3 mr-1.5 shrink-0" />
              Open Lesson
            </button>
          )}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-5 space-y-6">
          {/* === WHAT IT DOES === */}
          {activeTab === 'what' && (
            <div className="space-y-5">
              {definition && (
                <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <Database className="w-4 h-4 text-[#1E6B43]" />
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                      Definition
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#2F3531]">
                    <RichText text={definition} />
                  </p>
                </div>
              )}
              {description && (
                <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                      Description
                    </span>
                  </div>
                  <p className="text-[13px] leading-relaxed text-[#2F3531]">
                    <RichText text={description} />
                  </p>
                </div>
              )}
              {node.role && (
                <div className="flex items-start gap-3 rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 shadow-sm">
                  <Database className="w-5 h-5 mt-0.5 shrink-0 text-[#5B3A9B]" />
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                      Role in Pipeline
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-[#2F3531]">
                      <RichText text={node.role} />
                    </p>
                  </div>
                </div>
              )}
              {specs && (
                <div className="rounded-xl border-[1.5px] border-[#2B5B84]/40 bg-[#D8E8F8]/40 p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                      Technical Specs
                    </span>
                  </div>
                  <div className="font-mono text-[11px] text-[#2B5B84] whitespace-pre-wrap break-words">
                    {specs}
                  </div>
                </div>
              )}
              {costNote && (
                <div className="flex items-start gap-3 rounded-xl border-[1.5px] border-[#B45309]/40 bg-[#FBE8C8]/40 p-4 shadow-sm">
                  <Terminal className="w-5 h-5 mt-0.5 shrink-0 text-[#B45309]" />
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
                      Estimated Cost
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-[#2F3531]">
                      <RichText text={costNote} />
                    </p>
                  </div>
                </div>
              )}
              {node.relatedConcepts && node.relatedConcepts.length > 0 && (
                <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 shadow-sm">
                  <div className="flex items-center gap-2 mb-3">
                    <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                      Related Concepts
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {node.relatedConcepts.map((c) => (
                      <span
                        key={c}
                        className="px-2 py-1 rounded border border-[#1F2421]/30 bg-[#FAF8F3] font-mono text-[10.5px] text-[#1F2421]"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {!definition && !description && !node.role && !specs && !costNote && (
                <div className="rounded-xl border border-[#E2DBD0] bg-[#F3EFE6] p-6 text-center">
                  <span className="font-mono text-[11px] text-[#525954]">
                    No detailed description for this component yet.
                  </span>
                </div>
              )}
            </div>
          )}

          {/* === CODE EXAMPLES === */}
          {activeTab === 'code' && (
            <div className="space-y-4">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                Code Examples
              </div>
              {hasCode && (
                <div className="space-y-4">
                  {node.codeExamples!.map((ex, i) => (
                    <div key={i} className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] overflow-hidden shadow-sm">
                      <div className="px-3 py-2 bg-[#F3EFE6] border-b border-[#E2DBD0] flex items-center justify-between">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#525954]">
                            {ex.language}
                          </span>
                          {ex.title && (
                            <>
                              <span className="text-[#C8C0B2]" aria-hidden="true">·</span>
                              <span className="text-[11px] font-medium text-[#1F2421] truncate">{ex.title}</span>
                            </>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => navigator.clipboard?.writeText(ex.snippet)}
                          className="px-2 py-1 rounded text-[10px] font-mono text-[#525954] hover:text-[#1F2421] hover:bg-[#EAE4D8] cursor-pointer shrink-0"
                          aria-label="Copy snippet"
                        >
                          <Copy className="w-3 h-3" />
                        </button>
                      </div>
                      <pre className="p-3 overflow-x-auto text-[11.5px] leading-[1.55] font-mono text-[#1F2421] bg-[#FFFEFB]">
                        <code>
                          {ex.snippet.split('\n').map((line, idx) => (
                            <div key={idx} className="whitespace-pre">
                              {line}
                            </div>
                          ))}
                        </code>
                      </pre>
                      {ex.note && (
                        <div className="px-3 py-2 text-[11px] text-[#525954] bg-[#FAF8F3] border-t border-[#EAE4D8]">
                          <RichText text={ex.note} />
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
              <button
                type="button"
                onClick={handleAiCode}
                disabled={aiLoading}
                className="w-full py-3 rounded-lg border-[1.5px] border-[#2B5B84] bg-[#D8E8F8]/60 hover:bg-[#D8E8F8] text-[12px] font-semibold text-[#2B5B84] transition-colors cursor-pointer flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {aiLoading ? (
                  <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Generating with AI…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    Generate AI Code Example
                  </>
                )}
              </button>
              {aiGeneratedContent?.code && (
                <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] overflow-hidden shadow-sm mt-4">
                  <div className="px-3 py-2 bg-[#F3EFE6] border-b border-[#E2DBD0] flex items-center justify-between">
                    <span className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                      AI Generated · python
                    </span>
                    <button
                      type="button"
                      onClick={() => navigator.clipboard?.writeText(aiGeneratedContent.code)}
                      className="px-2 py-1 rounded text-[10px] font-mono text-[#525954] hover:text-[#1F2421] hover:bg-[#EAE4D8] cursor-pointer shrink-0"
                    >
                      <Copy className="w-3 h-3" />
                    </button>
                  </div>
                  <pre className="p-3 overflow-x-auto text-[11.5px] leading-[1.55] font-mono text-[#1F2421] bg-[#FFFEFB]">
                    <code>
                      {aiGeneratedContent.code.split('\n').map((line, idx) => (
                        <div key={idx} className="whitespace-pre">{line}</div>
                      ))}
                    </code>
                  </pre>
                </div>
              )}
            </div>
          )}

          {/* === PRACTICE DRILLS === */}
          {activeTab === 'practice' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#B45309]">
                  Practice Drills
                </div>
                <span className="ml-auto font-mono text-[10px] text-[#525954]">
                  {drills.length} related lab
                </span>
              </div>
              {drills.map((drill) => (
                <button
                  key={drill.id}
                  type="button"
                  onClick={() => {
                    onSelectDrill(drill.id);
                    onClose();
                  }}
                  className="w-full text-left p-3.5 rounded-xl border-[1.5px] transition-all cursor-pointer flex items-center justify-between gap-3 border-[#1F2421] bg-[#FFFFFF] hover:bg-[#F3EFE6] hover:-translate-y-0.5 shadow-sm"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] text-[#525954]">
                      <span>{drill.topic}</span>
                      <span className="text-[#2B5B84] font-semibold">Interactive</span>
                    </div>
                    <h3 className="font-display text-[14px] font-bold text-[#1F2421] leading-snug">
                      {drill.title}
                    </h3>
                    <div className="flex flex-wrap gap-1.5 mt-1.5">
                      <span className="px-2 py-0.5 rounded border border-[#1F2421]/20 bg-[#FAF8F3] font-mono text-[9.5px] text-[#1F2421]">
                        {drill.difficulty}
                      </span>
                      <span className="px-2 py-0.5 rounded border border-[#1F2421]/20 bg-[#FAF8F3] font-mono text-[9.5px] text-[#1F2421]">
                        {drill.duration}
                      </span>
                      <span className="px-2 py-0.5 rounded border border-[#1F2421]/20 bg-[#FAF8F3] font-mono text-[9.5px] text-[#1F2421]">
                        {drill.examTag}
                      </span>
                    </div>
                  </div>
                  <ChevronLeft className="w-3 h-3 text-[#525954] shrink-0" />
                </button>
              ))}
              {drills.length === 0 && (
                <div className="rounded-xl border border-[#E2DBD0] bg-[#F3EFE6] p-6 text-center">
                  <span className="font-mono text-[11px] text-[#525954]">No practice drills linked yet.</span>
                </div>
              )}
            </div>
          )}

          {/* === ALTERNATIVES === */}
          {activeTab === 'alternatives' && (
            <div className="space-y-4">
              <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5B3A9B]">
                Alternative Approaches & Trade-offs
              </div>
              {hasAlt ? (
                node.alternatives!.map((alt, i) => (
                  <div key={i} className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 shadow-sm">
                    <div className="flex items-start gap-3">
                      <div className="w-6 h-6 rounded-full border border-[#1F2421] bg-[#FAF8F3] font-mono text-[10px] font-bold text-[#1F2421] flex items-center justify-center shrink-0 mt-0.5">
                        {String.fromCharCode(65 + i)}
                      </div>
                      <div className="flex-1 space-y-2">
                        <div className="font-display text-[14px] font-bold text-[#1F2421] leading-snug">
                          {alt.title}
                        </div>
                        <p className="text-[12.5px] leading-relaxed text-[#2F3531]">
                          <RichText text={alt.whenToUse} />
                        </p>
                        <div className="flex items-start gap-1 text-[11.5px] text-[#525954] leading-relaxed">
                          <span className="text-[#B45309] font-bold">Trade-off: </span>
                          <span>
                            <RichText text={alt.tradeOff} />
                          </span>
                        </div>
                        {alt.codeSnippet && (
                          <div className="mt-3 rounded-lg border border-[#E2DBD0] bg-[#F3EFE6] p-3">
                            <div className="font-mono text-[9.5px] font-semibold uppercase tracking-wider text-[#525954] mb-1.5">
                              Example
                            </div>
                            <pre className="overflow-x-auto text-[10.5px] leading-[1.5] font-mono text-[#1F2421]">
                              <code>{alt.codeSnippet}</code>
                            </pre>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="rounded-xl border border-[#E2DBD0] bg-[#F3EFE6] p-6 text-center">
                  <span className="font-mono text-[11px] text-[#525954]">No alternatives documented yet.</span>
                </div>
              )}
            </div>
          )}

          {/* === AI EXPLAIN === */}
          {activeTab === 'ai' && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[#5B3A9B]" />
                <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#5B3A9B]">
                  AI-Powered Explanation
                </div>
              </div>
              <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Bot className="w-4 h-4 text-[#5B3A9B]" />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                    Gemini 3.5 Flash Lite
                  </span>
                </div>
                <div className="space-y-3">
                  {aiLoading && (
                    <div className="h-32 rounded-lg border border-[#E2DBD0] bg-[#F3EFE6] flex items-center justify-center text-[11px] text-[#525954]">
                      AI is thinking…
                    </div>
                  )}
                  {aiGeneratedContent?.explanation && (
                    <div className="text-[12.5px] leading-relaxed text-[#2F3531] whitespace-pre-wrap break-words">
                      <RichText text={aiGeneratedContent.explanation} />
                    </div>
                  )}
                  {!aiLoading && !aiGeneratedContent?.explanation && (
                    <div className="rounded-lg border border-[#E2DBD0] bg-[#F3EFE6] p-4 text-center text-[11px] text-[#525954]">
                      Click "Explain with AI" to generate a detailed explanation.
                    </div>
                  )}
                </div>
                <div className="flex gap-2 mt-4">
                  <button
                    type="button"
                    onClick={handleAiExplain}
                    disabled={aiLoading}
                    className="flex-1 py-2.5 rounded-lg border-[1.5px] border-[#5B3A9B] bg-[#E9E1F8]/60 hover:bg-[#E9E1F8] text-[12px] font-semibold text-[#5B3A9B] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {aiLoading ? 'Thinking…' : 'Explain with AI'}
                  </button>
                  <button
                    type="button"
                    onClick={handleAiCode}
                    disabled={aiLoading}
                    className="flex-1 py-2.5 rounded-lg border-[1.5px] border-[#2B5B84] bg-[#D8E8F8]/60 hover:bg-[#D8E8F8] text-[12px] font-semibold text-[#2B5B84] transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {aiLoading ? 'Generating…' : 'Generate Code'}
                  </button>
                </div>
              </div>

              {/* AI Chat */}
              <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 shadow-sm">
                <div className="flex items-center gap-2 mb-3">
                  <Bot className="w-4 h-4 text-[#5B3A9B]" />
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                    Ask AI Anything
                  </span>
                </div>
                <div className="h-48 overflow-y-auto border border-[#E2DBD0] rounded-lg bg-[#FAF8F3] p-3 mb-3 space-y-3">
                  {aiChat.messages.map((m, i) => (
                    <div key={i} className={`flex gap-3 ${
                      m.role === 'user' ? 'flex-row-reverse' : ''
                    }`}>
                      <div
                        className={`max-w-[80%] rounded-lg p-2.5 text-[12px] leading-relaxed ${
                          m.role === 'user'
                            ? 'bg-[#D9EFE0] text-[#1E6B43] ml-auto rounded-tr-none'
                            : 'bg-[#FFFFFF] text-[#1F2421] rounded-tl-none border border-[#E2DBD0]'
                        }`}
                      >
                        <RichText text={m.content} />
                      </div>
                    </div>
                  ))}
                  {aiChat.loading && (
                    <div className="flex gap-3">
                      <div className="h-6 w-12 rounded-full bg-[#F3EFE6] animate-pulse" />
                    </div>
                  )}
                </div>
                <form onSubmit={handleAiChat} className="flex gap-2">
                  <input
                    type="text"
                    value={aiChat.input}
                    onChange={(e) => setAiChat((prev) => ({ ...prev, input: e.target.value }))}
                    placeholder="Ask about this component…"
                    className="flex-1 px-3 py-2 rounded-lg border border-[#E2DBD0] bg-[#FFFFFF] text-[12px] text-[#1F2421] focus:outline-none focus:border-[#5B3A9B] disabled:opacity-60"
                    disabled={aiChat.loading}
                  />
                  <button
                    type="submit"
                    disabled={!aiChat.input.trim() || aiChat.loading}
                    className="px-4 py-2 rounded-lg border-[1.5px] border-[#5B3A9B] bg-[#5B3A9B] text-[#FFFFFF] text-[12px] font-semibold disabled:opacity-60 disabled:cursor-not-allowed hover:bg-[#4a2e80] transition-colors"
                  >
                    Ask
                  </button>
                </form>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#E2DBD0] bg-[#FFFFFF] shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-2 text-[10px] font-mono text-[#525954]">
            <span className={`w-1.5 h-1.5 rounded-full ${TONE_TEXT[node.tone ?? 'neutral']}`} />
            <span>Click any node on the canvas to inspect it</span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#1F2421] text-[#FAF8F3] font-mono text-[11px] font-semibold hover:bg-[#D9EFE0] hover:text-[#1E6B43] hover:border-[#1E6B43] transition-colors cursor-pointer shrink-0"
          >
            Close Inspector
          </button>
        </div>
      </div>
    </div>
  );
}
