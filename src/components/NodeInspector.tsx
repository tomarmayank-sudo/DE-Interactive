import {
  AlertTriangle,
  ArrowDownRight,
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Check,
  Code,
  Database,
  Lightbulb,
  Scale,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { PRACTICE_DRILLS } from '../data';
import { buildEnrichedNode } from '../data/knowledge/nodeKnowledge';
import { DiagramNode, DiagramScene, LessonStep, PracticeDrill } from '../types/schema';
import { CodeBlock } from './CodeBlock';
import { RichText } from './RichText';

const TONE_BG: Record<string, string> = {
  sage: 'bg-[#D9EFE0]/65 border-[#1E6B43]/40 text-[#1E6B43]',
  sky: 'bg-[#D8E8F8]/65 border-[#2B5B84]/40 text-[#2B5B84]',
  amber: 'bg-[#FBE8C8]/65 border-[#B45309]/40 text-[#B45309]',
  coral: 'bg-[#F9D6D5]/65 border-[#B91C1C]/40 text-[#B91C1C]',
  lavender: 'bg-[#E9E1F8]/65 border-[#5B3A9B]/40 text-[#5B3A9B]',
  neutral: 'bg-[#F3EFE6] border-[#E2DBD0] text-[#1F2421]',
};

function relatedDrills(practiceRefs: string[] | undefined): PracticeDrill[] {
  if (!practiceRefs || practiceRefs.length === 0) return [];
  return PRACTICE_DRILLS.filter((d) => practiceRefs.includes(d.id));
}

type InspectorTab = 'story' | 'code' | 'tradeoffs' | 'senior' | 'practice';
type MentorMode = 'beginner' | 'architect';

interface NodeInspectorProps {
  node: DiagramNode | null;
  scene?: DiagramScene;
  stepContext?: Pick<
    LessonStep,
    'headline' | 'definition' | 'paragraphs' | 'processSteps' | 'keyInsight' | 'watchOut' | 'bestPractices' | 'code'
  >;
  onClose: () => void;
  onSelectNode?: (nextNode: DiagramNode) => void;
  onJumpToLesson: (lessonId: string, stepIndex: number) => void;
  onSelectDrill: (drillId: string) => void;
  onAskAI?: (prompt: string) => void;
}

export function NodeInspector({
  node,
  scene,
  stepContext,
  onClose,
  onSelectNode,
  onJumpToLesson,
  onSelectDrill,
  onAskAI,
}: NodeInspectorProps) {
  const [activeTab, setActiveTab] = useState<InspectorTab>('story');
  const [mode, setMode] = useState<MentorMode>('beginner');

  useEffect(() => {
    setActiveTab('story');
  }, [node?.id]);

  useEffect(() => {
    if (!node) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [node, onClose]);

  const enriched = useMemo(() => {
    if (!node) return null;
    return buildEnrichedNode(node, scene, stepContext);
  }, [node, scene, stepContext]);

  if (!node || !enriched) return null;

  const drills = relatedDrills(node.practiceRefs);
  const incoming = enriched.connections.filter((c) => c.direction === 'incoming');
  const outgoing = enriched.connections.filter((c) => c.direction === 'outgoing');

  const tabBtn = (id: InspectorTab, label: string, Icon: typeof Zap, activeCls: string) => (
    <button
      key={id}
      type="button"
      onClick={() => setActiveTab(id)}
      className={`inline-flex items-center gap-1.5 px-3 py-2.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider border-b-2 transition-colors shrink-0 whitespace-nowrap cursor-pointer ${
        activeTab === id
          ? activeCls
          : 'border-transparent text-[#525954] hover:text-[#1F2421] hover:bg-[#F3EFE6]'
      }`}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" />
      <span>{label}</span>
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Component mentor: ${node.label}`}
    >
      <div
        className="absolute inset-0 bg-[#1F2421]/35 backdrop-blur-[2px]"
        onClick={onClose}
      />
      <div className="relative w-full max-w-[560px] h-full flex flex-col border-l-[1.5px] border-[#1F2421] bg-[#FAF8F3] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-[#E2DBD0] bg-[#FFFFFF] shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`w-11 h-11 rounded-xl border-[1.5px] flex items-center justify-center shrink-0 ${
                TONE_BG[node.tone ?? 'neutral']
              }`}
            >
              <Database className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1E6B43]">
                {enriched.category}
              </div>
              <h2 className="font-display text-[19px] font-bold text-[#1F2421] leading-snug truncate">
                {node.label}
              </h2>
              {node.sublabel && (
                <div className="font-mono text-[11px] text-[#525954] truncate">{node.sublabel}</div>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Beginner / Architect toggle */}
            <div
              className="hidden sm:inline-flex rounded-lg border border-[#E2DBD0] bg-[#FAF8F3] p-0.5 text-[10.5px] font-mono"
              role="group"
              aria-label="Explanation depth"
            >
              <button
                type="button"
                onClick={() => {
                  setMode('beginner');
                  setActiveTab('story');
                }}
                className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  mode === 'beginner'
                    ? 'bg-[#D9EFE0] text-[#1E6B43]'
                    : 'text-[#525954] hover:text-[#1F2421]'
                }`}
              >
                Beginner
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode('architect');
                  setActiveTab('senior');
                }}
                className={`px-2 py-1 rounded-md font-semibold transition-colors cursor-pointer ${
                  mode === 'architect'
                    ? 'bg-[#E9E1F8] text-[#5B3A9B]'
                    : 'text-[#525954] hover:text-[#1F2421]'
                }`}
              >
                Architect
              </button>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-md hover:bg-[#F3EFE6] text-[#525954] hover:text-[#1F2421] cursor-pointer transition-colors"
              aria-label="Close inspector"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex border-b border-[#E2DBD0] bg-[#FFFFFF] shrink-0 overflow-x-auto">
          {tabBtn('story', 'Story', BookOpen, 'border-[#1E6B43] text-[#1E6B43] bg-[#D9EFE0]/45')}
          {enriched.codeExamples.length > 0 &&
            tabBtn('code', `Code (${enriched.codeExamples.length})`, Code, 'border-[#2B5B84] text-[#2B5B84] bg-[#D8E8F8]/45')}
          {enriched.alternatives.length > 0 &&
            tabBtn('tradeoffs', `Trade-offs (${enriched.alternatives.length})`, Scale, 'border-[#B45309] text-[#B45309] bg-[#FBE8C8]/45')}
          {tabBtn('senior', 'Senior Tips', ShieldCheck, 'border-[#5B3A9B] text-[#5B3A9B] bg-[#E9E1F8]/45')}
          {drills.length > 0 &&
            tabBtn('practice', `Labs (${drills.length})`, Wrench, 'border-[#1F2421] text-[#1F2421] bg-[#F3EFE6]')}
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {activeTab === 'story' && (
            <div className="space-y-4">
              {/* Plain-English Analogy (Lead element for beginners!) */}
              <div className="rounded-xl border-[1.5px] border-[#1E6B43]/45 bg-[#D9EFE0]/45 p-4 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1E6B43]">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Plain-English Analogy</span>
                </div>
                <p className="text-[13.5px] leading-relaxed text-[#1F2421]">
                  <RichText text={enriched.analogy} />
                </p>
              </div>

              {/* Clear Definition */}
              <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 space-y-1.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                  What It Is
                </div>
                <p className="text-[13px] leading-relaxed text-[#1F2421]">
                  <RichText text={enriched.definition} />
                </p>
                {enriched.description && (
                  <p className="text-[12.5px] leading-relaxed text-[#525954] pt-1 border-t border-[#F3EFE6]">
                    <RichText text={enriched.description} />
                  </p>
                )}
              </div>

              {/* Live Upstream / Downstream Connections — Click to Walk the Pipeline! */}
              {(incoming.length > 0 || outgoing.length > 0) && (
                <div className="rounded-xl border border-[#E2DBD0] bg-[#FFFFFF] p-4 space-y-3">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                    Walk This Pipeline (Click Any Connected Node)
                  </div>
                  <div className="grid sm:grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1 font-mono text-[10px] text-[#2B5B84] font-semibold">
                        <ArrowDownRight className="w-3 h-3" />
                        <span>Comes From ({incoming.length})</span>
                      </div>
                      {incoming.length === 0 ? (
                        <div className="text-[11.5px] text-[#7A746A] italic">Entry point of this view</div>
                      ) : (
                        incoming.map(({ edge, peer }) => (
                          <button
                            key={edge.id}
                            type="button"
                            onClick={() => onSelectNode?.(peer)}
                            className="w-full text-left px-2.5 py-2 rounded-lg border border-[#E2DBD0] hover:border-[#2B5B84] bg-[#FAF8F3] hover:bg-[#D8E8F8]/40 transition-colors cursor-pointer flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[12px] font-semibold text-[#1F2421] truncate">{peer.label}</div>
                              {edge.label && (
                                <div className="font-mono text-[9.5px] text-[#2B5B84] truncate">{edge.label}</div>
                              )}
                            </div>
                            <ArrowLeft className="w-3.5 h-3.5 text-[#7A746A] shrink-0" />
                          </button>
                        ))
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <div className="inline-flex items-center gap-1 font-mono text-[10px] text-[#1E6B43] font-semibold">
                        <ArrowUpRight className="w-3 h-3" />
                        <span>Flows Into ({outgoing.length})</span>
                      </div>
                      {outgoing.length === 0 ? (
                        <div className="text-[11.5px] text-[#7A746A] italic">Final output of this view</div>
                      ) : (
                        outgoing.map(({ edge, peer }) => (
                          <button
                            key={edge.id}
                            type="button"
                            onClick={() => onSelectNode?.(peer)}
                            className="w-full text-left px-2.5 py-2 rounded-lg border border-[#E2DBD0] hover:border-[#1E6B43] bg-[#FAF8F3] hover:bg-[#D9EFE0]/40 transition-colors cursor-pointer flex items-center justify-between gap-2"
                          >
                            <div className="min-w-0">
                              <div className="text-[12px] font-semibold text-[#1F2421] truncate">{peer.label}</div>
                              {edge.label && (
                                <div className="font-mono text-[9.5px] text-[#1E6B43] truncate">{edge.label}</div>
                              )}
                            </div>
                            <ArrowRight className="w-3.5 h-3.5 text-[#7A746A] shrink-0" />
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* Step-by-Step Behind the Scenes */}
              <div className="rounded-xl border border-[#E2DBD0] bg-[#FFFFFF] p-4 space-y-2.5">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                  How It Works Behind the Scenes
                </div>
                <ol className="space-y-2 text-[12.5px] text-[#2F3531]">
                  {enriched.howItWorks.map((step, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <span className="font-mono text-[10.5px] font-bold text-[#2B5B84] bg-[#D8E8F8] rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="leading-snug"><RichText text={step} /></span>
                    </li>
                  ))}
                </ol>
              </div>

              {/* Why It Matters */}
              <div className="rounded-xl border-[1.5px] border-[#5B3A9B]/35 bg-[#E9E1F8]/40 p-4 space-y-1">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#5B3A9B]">
                  Why Senior Engineers Care
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                  <RichText text={enriched.whyItMatters} />
                </p>
              </div>

              {enriched.relatedConcepts.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {enriched.relatedConcepts.map((c) => (
                    <span
                      key={c}
                      className="px-2 py-0.5 rounded-full border border-[#E2DBD0] bg-[#FFFFFF] font-mono text-[10.5px] text-[#525954]"
                    >
                      {c}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'code' && (
            <div className="space-y-4">
              {enriched.codeExamples.map((ex, i) => (
                <div key={i} className="space-y-1.5">
                  <CodeBlock title={ex.title} language={ex.language} snippet={ex.snippet} />
                  {ex.note && (
                    <p className="text-[11.5px] text-[#525954] px-1">
                      <RichText text={ex.note} />
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'tradeoffs' && (
            <div className="space-y-3">
              {enriched.alternatives.map((alt, i) => (
                <div
                  key={i}
                  className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-4 space-y-2"
                >
                  <div className="flex items-start gap-2.5">
                    <span className="w-6 h-6 rounded-full border border-[#1F2421] bg-[#FBE8C8] font-mono text-[10.5px] font-bold text-[#B45309] flex items-center justify-center shrink-0 mt-0.5">
                      {String.fromCharCode(65 + i)}
                    </span>
                    <div className="min-w-0 flex-1 space-y-1.5">
                      <h3 className="font-display text-[14.5px] font-bold text-[#1F2421]">
                        {alt.title}
                      </h3>
                      <p className="text-[12.5px] text-[#2F3531] leading-relaxed">
                        <strong className="text-[#1E6B43]">When to use: </strong>
                        <RichText text={alt.whenToUse} />
                      </p>
                      <p className="text-[12.5px] text-[#2F3531] leading-relaxed">
                        <strong className="text-[#B45309]">Trade-off: </strong>
                        <RichText text={alt.tradeOff} />
                      </p>
                    </div>
                  </div>
                  {alt.codeSnippet && (
                    <CodeBlock
                      language={alt.language ?? 'sql'}
                      title="Example"
                      snippet={alt.codeSnippet}
                    />
                  )}
                </div>
              ))}
            </div>
          )}

          {activeTab === 'senior' && (
            <div className="space-y-4">
              {/* Common Beginner Mistake */}
              <div className="rounded-xl border-[1.5px] border-[#B91C1C]/40 bg-[#F9D6D5]/50 p-4 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B91C1C]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Common Beginner Mistake</span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                  <RichText text={enriched.commonMistake} />
                </p>
              </div>

              {/* Best Practices */}
              <div className="rounded-xl border-[1.5px] border-[#1E6B43]/40 bg-[#FFFFFF] p-4 space-y-2">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#1E6B43]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Senior Architect Checklist</span>
                </div>
                <ul className="space-y-2 text-[12.5px] text-[#2F3531]">
                  {enriched.bestPractices.map((bp, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#1E6B43] shrink-0 mt-0.5" />
                      <span className="leading-snug"><RichText text={bp} /></span>
                    </li>
                  ))}
                </ul>
              </div>

              {enriched.specs && (
                <div className="rounded-xl border-[1.5px] border-[#2B5B84]/40 bg-[#D8E8F8]/40 p-4 space-y-1">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                    Architecture Specs
                  </div>
                  <div className="font-mono text-[11.5px] text-[#1F2421] leading-relaxed whitespace-pre-wrap">
                    {enriched.specs}
                  </div>
                </div>
              )}

              {enriched.costNote && (
                <div className="flex items-start gap-2.5 rounded-xl border-[1.5px] border-[#B45309]/40 bg-[#FBE8C8]/45 p-4">
                  <Terminal className="w-4 h-4 mt-0.5 shrink-0 text-[#B45309]" />
                  <div className="space-y-1">
                    <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#B45309]">
                      FinOps & Cost Note
                    </div>
                    <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                      <RichText text={enriched.costNote} />
                    </p>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'practice' && (
            <div className="space-y-3">
              {drills.map((drill) => (
                <button
                  key={drill.id}
                  type="button"
                  onClick={() => {
                    onSelectDrill(drill.id);
                    onClose();
                  }}
                  className="w-full text-left p-4 rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] hover:bg-[#FBE8C8]/45 transition-colors cursor-pointer space-y-1.5"
                >
                  <div className="flex items-center justify-between font-mono text-[10.5px] text-[#525954]">
                    <span>{drill.topic}</span>
                    <span className="text-[#1E6B43] font-semibold">Open Lab →</span>
                  </div>
                  <div className="font-display text-[15px] font-bold text-[#1F2421]">
                    {drill.title}
                  </div>
                  <div className="font-mono text-[10.5px] text-[#6B655B]">
                    {drill.difficulty} · {drill.duration} · {drill.examTag}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3 border-t border-[#E2DBD0] bg-[#FFFFFF] shrink-0 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {enriched.learnRef && (
              <button
                type="button"
                onClick={() => {
                  onJumpToLesson(enriched.learnRef!.lessonId, enriched.learnRef!.stepIndex);
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border-[1.5px] border-[#1E6B43] bg-[#D9EFE0] text-[#1E6B43] font-mono text-[11px] font-semibold hover:bg-[#C6E7D1] transition-colors cursor-pointer"
              >
                <span>Open Lesson</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            )}
            {onAskAI && (
              <button
                type="button"
                onClick={() => {
                  const styleLine =
                    mode === 'beginner'
                      ? 'Teach me like I am a complete beginner using a simple everyday analogy, plain English, step-by-step flow, and a minimal example.'
                      : 'Go deep as a Principal Databricks Architect: internals, sizing math, production code, trade-offs, and failure modes.';
                  onAskAI(
                    `Explain "${node.label}"${node.sublabel ? ` (${node.sublabel})` : ''} in the Databricks Lakehouse stack. ${styleLine}`
                  );
                  onClose();
                }}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border-[1.5px] border-[#5B3A9B] bg-[#E9E1F8]/75 text-[#5B3A9B] font-mono text-[11px] font-semibold hover:bg-[#E9E1F8] transition-colors cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Ask AI Tutor</span>
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#1F2421] text-[#FAF8F3] font-mono text-[11px] font-semibold hover:bg-[#3C423E] transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
