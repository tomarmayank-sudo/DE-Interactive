import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  ChevronRight,
  Lightbulb,
  ListChecks,
  PanelLeftClose,
  PanelLeftOpen,
  Scale,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { CURRICULUM_MODULES, FULL_LESSONS_LIST, FULL_LESSONS_MAP } from '../data';
import { CurriculumModule, DiagramNode, FullLesson, LessonStep, LessonSummary, TrackFilter } from '../types/schema';
import { CodeBlock } from './CodeBlock';
import { IsometricCanvas } from './IsometricCanvas';
import { RichText } from './RichText';
import { NodeInspector } from './NodeInspector';

interface LearnViewProps {
  lessonId: string;
  stepIndex: number;
  trackFilter: TrackFilter;
  visitedSteps: Record<string, number[]>;
  onSelectLesson: (lessonId: string, stepIndex?: number) => void;
  onSelectStep: (stepIndex: number) => void;
  onSelectDrill?: (drillId: string) => void;
  onAskAI?: (prompt: string) => void;
}

const STEP_KIND_META: Record<NonNullable<LessonStep['stepKind']>, { label: string; cls: string }> = {
  problem: { label: 'Problem', cls: 'bg-[#F9D6D5] text-[#B91C1C] border-[#B91C1C]/40' },
  concept: { label: 'Concept', cls: 'bg-[#D8E8F8] text-[#2B5B84] border-[#2B5B84]/40' },
  process: { label: 'Process', cls: 'bg-[#D9EFE0] text-[#1E6B43] border-[#1E6B43]/40' },
  tradeoff: { label: 'Trade-offs', cls: 'bg-[#FBE8C8] text-[#B45309] border-[#B45309]/40' },
  'best-practice': { label: 'Best Practice', cls: 'bg-[#E9E1F8] text-[#5B3A9B] border-[#5B3A9B]/40' },
  recap: { label: 'Recap', cls: 'bg-[#F3EFE6] text-[#1F2421] border-[#1F2421]/30' },
};

function matchesTrack(examTag: string, filter: TrackFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'associate') return examTag.includes('Associate');
  return examTag.includes('Pro');
}

function kpiToneClass(tone?: 'default' | 'good' | 'warn' | 'bad'): string {
  switch (tone) {
    case 'good':
      return 'text-[#1E6B43]';
    case 'warn':
      return 'text-[#B45309]';
    case 'bad':
      return 'text-[#B91C1C]';
    default:
      return 'text-[#1F2421]';
  }
}

export function LearnView({
  lessonId,
  stepIndex,
  trackFilter,
  visitedSteps,
  onSelectLesson,
  onSelectStep,
  onSelectDrill,
  onAskAI,
}: LearnViewProps) {
  const [sidebarOpen, setSidebarOpen] = useState(() =>
    typeof window === 'undefined' ? true : window.innerWidth >= 1024
  );
  const [inspectedNode, setInspectedNode] = useState<DiagramNode | null>(null);
  const [openModules, setOpenModules] = useState<Record<string, boolean>>(() => {
    const activeMod = lessonId.slice(1, 3);
    return { '01': true, '02': true, '03': true, [activeMod]: true };
  });

  useEffect(() => {
    const activeMod = lessonId.slice(1, 3);
    setOpenModules((prev) => ({ ...prev, [activeMod]: true }));
    setInspectedNode(null);
  }, [lessonId]);

  useEffect(() => {
    setInspectedNode(null);
  }, [stepIndex]);

  const activeFullLesson: FullLesson | undefined = FULL_LESSONS_MAP[lessonId];

  const activeMeta = useMemo<{ mod: CurriculumModule; lesson: LessonSummary }>(() => {
    for (const mod of CURRICULUM_MODULES) {
      const found = mod.lessons.find((l) => l.id === lessonId);
      if (found) return { mod, lesson: found };
    }
    return { mod: CURRICULUM_MODULES[0], lesson: CURRICULUM_MODULES[0].lessons[0] };
  }, [lessonId]);

  const orderedLessons = useMemo(
    () => CURRICULUM_MODULES.flatMap((m) => m.lessons.map((l) => ({ mod: m, lesson: l }))),
    []
  );
  const currentOrderIdx = orderedLessons.findIndex((item) => item.lesson.id === lessonId);
  const prevLessonEntry = currentOrderIdx > 0 ? orderedLessons[currentOrderIdx - 1] : undefined;
  const nextLessonEntry =
    currentOrderIdx >= 0 && currentOrderIdx < orderedLessons.length - 1
      ? orderedLessons[currentOrderIdx + 1]
      : undefined;

  // Overall progress across all interactive steps
  const totalInteractiveSteps = useMemo(
    () => FULL_LESSONS_LIST.reduce((acc, l) => acc + l.steps.length, 0),
    []
  );
  const visitedInteractiveSteps = useMemo(
    () =>
      FULL_LESSONS_LIST.reduce((acc, l) => {
        const v = visitedSteps[l.id] ?? [];
        return acc + Math.min(v.length, l.steps.length);
      }, 0),
    [visitedSteps]
  );
  const overallPct = Math.round((visitedInteractiveSteps / Math.max(1, totalInteractiveSteps)) * 100);

  const toggleModule = (num: string) => {
    setOpenModules((prev) => ({ ...prev, [num]: !prev[num] }));
  };

  const safeStepIdx = activeFullLesson
    ? Math.max(0, Math.min(stepIndex, activeFullLesson.steps.length - 1))
    : 0;
  const currentStep = activeFullLesson ? activeFullLesson.steps[safeStepIdx] : undefined;
  const visitedForLesson = visitedSteps[lessonId] ?? [];
  const trackMatchCount = useMemo(() => {
    if (trackFilter === 'all') return 0;
    return CURRICULUM_MODULES.reduce(
      (acc, mod) => acc + mod.lessons.filter((l) => matchesTrack(l.examTag, trackFilter)).length,
      0
    );
  }, [trackFilter]);

  return (
    <div className="flex flex-1 min-h-[calc(100vh-56px)]">
      {/* Left Sidebar: 10-module Courses Accordion */}
      {sidebarOpen ? (
        <aside className="w-[260px] shrink-0 border-r border-[#E2DBD0] bg-[#FAF8F3] flex flex-col max-h-[calc(100vh-56px)] sticky top-14">
          <div className="px-4 py-3 border-b border-[#E2DBD0] flex items-center justify-between">
            <h2 className="font-display text-[14px] font-bold text-[#1F2421]">Courses</h2>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="p-1 rounded hover:bg-[#F3EFE6] text-[#525954] cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse courses sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </div>

          {trackFilter !== 'all' && (
            <div className="mx-2 mt-2 px-2.5 py-1.5 rounded-md border border-[#5B3A9B]/35 bg-[#E9E1F8]/55 font-mono text-[10px] font-semibold text-[#5B3A9B] flex items-center justify-between">
              <span>{trackFilter === 'associate' ? 'Associate track' : 'Pro track'}</span>
              <span>{trackMatchCount} matched</span>
            </div>
          )}

          <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
            {CURRICULUM_MODULES.map((mod) => {
              const isOpen = Boolean(openModules[mod.number]);
              const doneInMod = mod.lessons.filter((l) => {
                const full = FULL_LESSONS_MAP[l.id];
                if (!full) return false;
                return (visitedSteps[l.id]?.length ?? 0) >= full.steps.length;
              }).length;

              return (
                <div key={mod.number} className="rounded-lg overflow-hidden">
                  <button
                    type="button"
                    onClick={() => toggleModule(mod.number)}
                    className="w-full px-2 py-2 flex items-center justify-between gap-2 text-left rounded-md hover:bg-[#F3EFE6] transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-1.5 min-w-0">
                      {isOpen ? (
                        <ChevronDown className="w-3.5 h-3.5 text-[#525954] shrink-0" />
                      ) : (
                        <ChevronRight className="w-3.5 h-3.5 text-[#525954] shrink-0" />
                      )}
                      <span className="font-mono text-[11px] font-semibold text-[#525954] shrink-0">
                        {mod.number}.
                      </span>
                      <span className="text-[12.5px] font-semibold text-[#1F2421] truncate">
                        {mod.shortTitle}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-[10.5px] text-[#7A746A] shrink-0">
                      {doneInMod}/{mod.lessons.length}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="pl-5 pr-1 pb-1.5 space-y-0.5">
                      {mod.lessons.map((lesson) => {
                        const isActive = lesson.id === lessonId;
                        const trackOk = matchesTrack(lesson.examTag, trackFilter);
                        const full = FULL_LESSONS_MAP[lesson.id];
                        const isDone = full ? (visitedSteps[lesson.id]?.length ?? 0) >= full.steps.length : false;
                        return (
                          <button
                            key={lesson.id}
                            type="button"
                            onClick={() => onSelectLesson(lesson.id, 0)}
                            className={`w-full px-2.5 py-1.5 rounded-md text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                              isActive
                                ? 'bg-[#D9EFE0] text-[#1E6B43] font-semibold border border-[#1F2421]/30'
                                : trackOk
                                ? 'text-[#3C423E] hover:bg-[#F3EFE6]'
                                : 'text-[#9E978B] hover:bg-[#F3EFE6]'
                            }`}
                          >
                            <span className="text-[12px] leading-snug truncate">{lesson.title}</span>
                            {isDone ? (
                              <Check className="w-3.5 h-3.5 text-[#1E6B43] shrink-0" />
                            ) : lesson.isFull ? (
                              <span
                                className="font-mono text-[9.5px] font-semibold uppercase tracking-wide text-[#1E6B43] shrink-0"
                                title="Full interactive animated lesson"
                              >
                                Lab
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="p-3.5 border-t border-[#E2DBD0] bg-[#F3EFE6]/60">
            <div className="flex items-center justify-between text-[11px] font-mono text-[#525954] mb-1.5">
              <span>Interactive progress</span>
              <span className="font-semibold text-[#1F2421] tabular-nums">{overallPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-[#E2DBD0] overflow-hidden border border-[#1F2421]/15">
              <div
                className="h-full bg-[#1E6B43] transition-all duration-300"
                style={{ width: `${overallPct}%` }}
              />
            </div>
            <div className="mt-1.5 text-[10.5px] text-[#6B655B]">
              {visitedInteractiveSteps} of {totalInteractiveSteps} animated steps visited
            </div>
          </div>
        </aside>
      ) : (
        <div className="w-11 shrink-0 border-r border-[#E2DBD0] bg-[#FAF8F3] flex flex-col items-center py-3 sticky top-14 h-[calc(100vh-56px)]">
          <button
            type="button"
            onClick={() => setSidebarOpen(true)}
            className="p-2 rounded-md hover:bg-[#F3EFE6] text-[#525954] cursor-pointer"
            title="Expand courses sidebar"
            aria-label="Expand courses sidebar"
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Content: Either Full 3-Pane Interactive Lesson OR Rich Syllabus Preview */}
      {activeFullLesson && currentStep ? (
        <div className="flex-1 flex flex-col xl:flex-row min-w-0">
          {/* Center Visual Stage */}
          <main className="flex-1 min-w-0 p-4 lg:p-6 flex flex-col gap-4">
            {/* Breadcrumb & Header */}
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-[12px] font-mono text-[#525954]">
                <span>
                  {activeFullLesson.moduleNumber}. {activeFullLesson.moduleTitle}
                </span>
                <span aria-hidden="true">/</span>
                <span>
                  Lesson {activeFullLesson.lessonNumber} of {activeFullLesson.totalInModule}
                </span>
              </div>
              <h1 className="font-display text-[24px] lg:text-[28px] font-bold tracking-tight text-[#1F2421] leading-tight text-balance">
                {activeFullLesson.title}
              </h1>
              <p className="text-[14px] text-[#525954] max-w-3xl leading-relaxed">
                {activeFullLesson.subtitle}
              </p>
              <div className="pt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] font-mono text-[#525954]">
                <span>{activeFullLesson.duration}</span>
                <span aria-hidden="true">·</span>
                <span>{activeFullLesson.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#5B3A9B] font-medium">{activeFullLesson.examTag}</span>
                <span aria-hidden="true">·</span>
                <span>{activeFullLesson.steps.length} animated steps</span>
              </div>
            </div>

            {/* Live Monospace KPI Metric Strip */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              {currentStep.kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] px-3 py-2.5 flex flex-col justify-between"
                >
                  <span className="font-mono text-[10px] font-semibold tracking-wider text-[#6B655B]">
                    {kpi.label}
                  </span>
                  <span className={`mt-1 font-mono-tabular text-[18px] font-semibold leading-none ${kpiToneClass(kpi.tone)}`}>
                    {kpi.value}
                  </span>
                  {kpi.note && (
                    <span className="mt-1 text-[11px] text-[#6B655B] truncate">{kpi.note}</span>
                  )}
                </div>
              ))}
            </div>

            {/* Interactive Isometric SVG Canvas */}
            <IsometricCanvas
              scene={currentStep.diagram}
              interactiveNodes
              interactiveHint="Click any node or arrow to explore"
              selectedNodeId={inspectedNode?.id ?? null}
              onNodeClick={(node) => setInspectedNode(node)}
              minHeightClass="min-h-[380px] flex-1"
            />

            {/* Quick-jump component pills so beginners immediately discover clickable nodes */}
            {currentStep.diagram.nodes.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#6B655B] mr-1">
                  Inspect Components:
                </span>
                {currentStep.diagram.nodes.map((node) => (
                  <button
                    key={node.id}
                    type="button"
                    onClick={() => setInspectedNode(node)}
                    className={`px-2.5 py-1 rounded-full border font-mono text-[10.5px] transition-colors cursor-pointer ${
                      inspectedNode?.id === node.id
                        ? 'border-[#1E6B43] bg-[#D9EFE0] text-[#1E6B43] font-semibold'
                        : 'border-[#E2DBD0] bg-[#FFFFFF] hover:border-[#1F2421] text-[#3C423E]'
                    }`}
                  >
                    {node.label}
                  </button>
                ))}
              </div>
            )}

            {/* Bottom Step Timeline with connected progress track */}
            <div className="rounded-xl border-[1.5px] border-[#E2DBD0] bg-[#FFFFFF] px-4 py-3">
              <div className="flex items-center justify-between mb-2.5">
                <span className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#525954]">
                  In This Lesson
                </span>
                <span className="font-mono text-[10.5px] text-[#7A746A]">
                  Step {safeStepIdx + 1} of {activeFullLesson.steps.length} · ← → keys
                </span>
              </div>
              <div className="relative flex items-start gap-2 overflow-x-auto pb-1">
                {activeFullLesson.steps.map((st, idx) => {
                  const isActive = idx === safeStepIdx;
                  const isVisited = visitedForLesson.includes(idx);
                  const hasNext = idx < activeFullLesson.steps.length - 1;
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => onSelectStep(idx)}
                      className="relative flex flex-col items-center gap-1.5 min-w-[96px] flex-1 max-w-[140px] shrink-0 group cursor-pointer"
                    >
                      {hasNext && (
                        <span
                          aria-hidden="true"
                          className={`absolute top-3.5 left-1/2 w-full h-[2px] ${
                            idx < safeStepIdx || isVisited ? 'bg-[#1E6B43]/50' : 'bg-[#E2DBD0]'
                          }`}
                        />
                      )}
                      <div
                        className={`relative z-10 w-7 h-7 rounded-full border-[1.5px] flex items-center justify-center font-mono-tabular text-[11.5px] font-semibold transition-all ${
                          isActive
                            ? 'bg-[#1F2421] text-[#FAF8F3] border-[#1F2421] scale-105'
                            : isVisited
                            ? 'bg-[#D9EFE0] text-[#1E6B43] border-[#1E6B43]'
                            : 'bg-[#FAF8F3] text-[#525954] border-[#C8C0B2] group-hover:border-[#1F2421]'
                        }`}
                      >
                        {isVisited && !isActive ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                      </div>
                      <span
                        className={`text-[11px] leading-tight text-center ${
                          isActive ? 'font-semibold text-[#1F2421]' : 'text-[#525954]'
                        }`}
                      >
                        {st.shortTitle}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Ordered Previous / Next Lesson Navigation */}
            <div className="grid sm:grid-cols-2 gap-3">
              {prevLessonEntry ? (
                <button
                  type="button"
                  onClick={() => onSelectLesson(prevLessonEntry.lesson.id, 0)}
                  className="text-left p-3 rounded-xl border border-[#E2DBD0] hover:border-[#1F2421] bg-[#FFFFFF] hover:bg-[#F3EFE6] transition-colors cursor-pointer flex items-center gap-3"
                >
                  <ArrowLeft className="w-4 h-4 text-[#525954] shrink-0" />
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] text-[#7A746A]">
                      Prev · Mod {prevLessonEntry.mod.number}
                    </div>
                    <div className="text-[12.5px] font-semibold text-[#1F2421] truncate">
                      {prevLessonEntry.lesson.title}
                    </div>
                  </div>
                </button>
              ) : (
                <div />
              )}
              {nextLessonEntry && (
                <button
                  type="button"
                  onClick={() => onSelectLesson(nextLessonEntry.lesson.id, 0)}
                  className="text-right p-3 rounded-xl border border-[#E2DBD0] hover:border-[#1E6B43] bg-[#FFFFFF] hover:bg-[#D9EFE0]/45 transition-colors cursor-pointer flex items-center justify-end gap-3"
                >
                  <div className="min-w-0">
                    <div className="font-mono text-[10px] text-[#1E6B43]">
                      Next · Mod {nextLessonEntry.mod.number}
                    </div>
                    <div className="text-[12.5px] font-semibold text-[#1F2421] truncate">
                      {nextLessonEntry.lesson.title}
                    </div>
                  </div>
                  <ArrowRight className="w-4 h-4 text-[#1E6B43] shrink-0" />
                </button>
              )}
            </div>
          </main>

          {/* Right Narrative Panel */}
          <aside className="w-full xl:w-[392px] shrink-0 border-t xl:border-t-0 xl:border-l border-[#E2DBD0] bg-[#FAF8F3] p-5 flex flex-col gap-4 xl:max-h-[calc(100vh-56px)] xl:sticky xl:top-14 xl:overflow-y-auto">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="font-mono text-[11px] font-semibold tracking-wider text-[#1E6B43]">
                  STEP {safeStepIdx + 1} / {activeFullLesson.steps.length}
                </div>
                {currentStep.stepKind && STEP_KIND_META[currentStep.stepKind] && (
                  <span
                    className={`px-2 py-0.5 rounded border font-mono text-[9.5px] font-semibold uppercase tracking-wider ${STEP_KIND_META[currentStep.stepKind].cls}`}
                  >
                    {STEP_KIND_META[currentStep.stepKind].label}
                  </span>
                )}
              </div>
              <h2 className="font-display text-[20px] font-bold text-[#1F2421] leading-snug text-balance">
                {currentStep.headline}
              </h2>
              {currentStep.definition && (
                <div className="rounded-lg border-[1.5px] border-[#2B5B84]/40 bg-[#D8E8F8]/45 p-3 space-y-1">
                  <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>Definition</span>
                  </div>
                  <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                    <RichText text={currentStep.definition} />
                  </p>
                </div>
              )}
              <div className="space-y-2.5 text-[13.5px] leading-[1.6] text-[#2F3531]">
                {currentStep.paragraphs.map((p, i) => (
                  <p key={i}>
                    <RichText text={p} />
                  </p>
                ))}
              </div>
            </div>

            {currentStep.processSteps && currentStep.processSteps.length > 0 && (
              <div className="rounded-lg border border-[#E2DBD0] bg-[#FFFFFF] p-3.5 space-y-2">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                  <ListChecks className="w-3.5 h-3.5" />
                  <span>Step-by-Step Process</span>
                </div>
                <ol className="space-y-1.5 text-[12.5px] text-[#2F3531]">
                  {currentStep.processSteps.map((ps, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="font-mono text-[10.5px] font-bold text-[#2B5B84] bg-[#D8E8F8] rounded px-1.5 py-0.5 shrink-0 mt-0.5">
                        {i + 1}
                      </span>
                      <span className="leading-snug">
                        <RichText text={ps} />
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {currentStep.keyInsight && (
              <div className="rounded-lg border-[1.5px] border-[#1E6B43]/50 bg-[#D9EFE0]/55 p-3.5 space-y-1">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#1E6B43]">
                  <Lightbulb className="w-3.5 h-3.5" />
                  <span>Key Insight</span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                  <RichText text={currentStep.keyInsight} />
                </p>
              </div>
            )}

            {currentStep.watchOut && (
              <div className="rounded-lg border-[1.5px] border-[#B91C1C]/45 bg-[#F9D6D5]/55 p-3.5 space-y-1">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#B91C1C]">
                  <AlertTriangle className="w-3.5 h-3.5" />
                  <span>Watch Out</span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                  <RichText text={currentStep.watchOut} />
                </p>
              </div>
            )}

            {currentStep.whatChanged && currentStep.whatChanged.length > 0 && (
              <div className="rounded-lg border border-[#E2DBD0] bg-[#FFFFFF] p-3.5 space-y-1.5">
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#2B5B84]">
                  What Changed
                </div>
                <ul className="space-y-1 text-[12.5px] text-[#2F3531]">
                  {currentStep.whatChanged.map((item, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <span className="text-[#1E6B43] font-bold mt-0.5">+</span>
                      <span>
                        <RichText text={item} />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {currentStep.code && (
              <CodeBlock
                title={currentStep.code.title}
                language={currentStep.code.language}
                snippet={currentStep.code.snippet}
              />
            )}

            {currentStep.tradeoffs && currentStep.tradeoffs.length > 0 && (
              <div className="rounded-lg border-[1.5px] border-[#B45309]/40 bg-[#FBE8C8]/40 p-3.5 space-y-2.5">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#B45309]">
                  <Scale className="w-3.5 h-3.5" />
                  <span>Trade-offs & Alternatives</span>
                </div>
                <div className="space-y-2">
                  {currentStep.tradeoffs.map((t, i) => (
                    <div key={i} className="rounded-md bg-[#FFFFFF] border border-[#E2DBD0] p-2.5 space-y-1 text-[12px]">
                      <div className="font-semibold text-[#1F2421]">{t.option}</div>
                      <div><span className="font-semibold text-[#1E6B43]">Pros:</span> <RichText text={t.pros} /></div>
                      <div><span className="font-semibold text-[#B91C1C]">Cons:</span> <RichText text={t.cons} /></div>
                      <div className="text-[#525954]"><span className="font-semibold text-[#2B5B84]">Use when:</span> <RichText text={t.whenToUse} /></div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentStep.bestPractices && currentStep.bestPractices.length > 0 && (
              <div className="rounded-lg border-[1.5px] border-[#1E6B43]/35 bg-[#FFFFFF] p-3.5 space-y-1.5">
                <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#1E6B43]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  <span>Best Practices</span>
                </div>
                <ul className="space-y-1.5 text-[12.5px] text-[#2F3531]">
                  {currentStep.bestPractices.map((bp, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <Check className="w-3.5 h-3.5 text-[#1E6B43] shrink-0 mt-0.5" />
                      <span className="leading-snug"><RichText text={bp} /></span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {currentStep.examTip && (
              <div
                className={`rounded-lg border-[1.5px] p-3.5 space-y-1 transition-colors ${
                  trackFilter !== 'all' && matchesTrack(activeFullLesson.examTag, trackFilter)
                    ? 'border-[#5B3A9B] bg-[#E9E1F8]/80'
                    : 'border-[#5B3A9B]/40 bg-[#E9E1F8]/55'
                }`}
              >
                <div className="inline-flex items-center gap-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#5B3A9B]">
                  <Award className="w-3.5 h-3.5" />
                  <span>Exam & Interview Tip</span>
                </div>
                <p className="text-[12.5px] leading-relaxed text-[#1F2421]">
                  <RichText text={currentStep.examTip} />
                </p>
              </div>
            )}

            {/* Back / Next Step Navigation */}
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safeStepIdx === 0}
                  onClick={() => onSelectStep(Math.max(0, safeStepIdx - 1))}
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] hover:bg-[#F3EFE6] disabled:opacity-40 disabled:cursor-not-allowed text-[12.5px] font-medium text-[#1F2421] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Back</span>
                </button>

                {safeStepIdx < activeFullLesson.steps.length - 1 ? (
                  <button
                    type="button"
                    onClick={() => onSelectStep(safeStepIdx + 1)}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#D9EFE0] hover:bg-[#C6E7D1] text-[12.5px] font-semibold text-[#1E6B43] transition-colors cursor-pointer min-w-0"
                  >
                    <span className="truncate">
                      Next: {activeFullLesson.steps[safeStepIdx + 1].shortTitle}
                    </span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      const currentFullIdx = FULL_LESSONS_LIST.findIndex((l) => l.id === activeFullLesson.id);
                      const nextLesson = FULL_LESSONS_LIST[(currentFullIdx + 1) % FULL_LESSONS_LIST.length];
                      onSelectLesson(nextLesson.id, 0);
                    }}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-lg border-[1.5px] border-[#1F2421] bg-[#D9EFE0] hover:bg-[#C6E7D1] text-[12.5px] font-semibold text-[#1E6B43] transition-colors cursor-pointer min-w-0"
                  >
                    <span className="truncate">Next Lesson</span>
                    <ArrowRight className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
              <div className="text-center font-mono text-[10px] text-[#7A746A]">
                ← → step · R replay · Space pause
              </div>
            </div>

            {/* You'll Learn Checklist */}
            <div className="pt-2 border-t border-[#E2DBD0] space-y-2">
              <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wider text-[#525954]">
                You’ll Learn
              </div>
              <ul className="space-y-1.5">
                {activeFullLesson.youWillLearn.map((item, i) => {
                  const checked =
                    i <= Math.floor((safeStepIdx / Math.max(1, activeFullLesson.steps.length - 1)) * (activeFullLesson.youWillLearn.length - 1)) ||
                    visitedForLesson.length >= activeFullLesson.steps.length;
                  return (
                    <li key={i} className="flex items-start gap-2 text-[12px] leading-snug">
                      <span
                        className={`w-4 h-4 rounded border flex items-center justify-center shrink-0 mt-0.5 ${
                          checked
                            ? 'bg-[#D9EFE0] border-[#1E6B43] text-[#1E6B43]'
                            : 'bg-[#FFFFFF] border-[#C8C0B2] text-transparent'
                        }`}
                      >
                        <Check className="w-2.5 h-2.5" />
                      </span>
                      <span className={checked ? 'text-[#1F2421] font-medium' : 'text-[#525954]'}>{item}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          </aside>
        </div>
      ) : (
        /* Clean Syllabus Preview for companion lessons */
        <main className="flex-1 p-6 lg:p-10 max-w-4xl">
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="font-mono text-[12px] text-[#525954]">
                {activeMeta.mod.number}. {activeMeta.mod.title} / Lesson {activeMeta.lesson.lessonNumber}
              </div>
              <h1 className="font-display text-[30px] font-bold text-[#1F2421] tracking-tight">
                {activeMeta.lesson.title}
              </h1>
              <p className="text-[15px] text-[#525954] leading-relaxed max-w-2xl">
                {activeMeta.lesson.subtitle}
              </p>
              <div className="pt-1 flex flex-wrap items-center gap-2 font-mono text-[12px] text-[#525954]">
                <span>{activeMeta.lesson.duration}</span>
                <span aria-hidden="true">·</span>
                <span>{activeMeta.lesson.difficulty}</span>
                <span aria-hidden="true">·</span>
                <span className="text-[#5B3A9B]">{activeMeta.lesson.examTag}</span>
                <span aria-hidden="true">·</span>
                <span>Concept Brief & Code Reference</span>
              </div>
            </div>

            {activeMeta.lesson.keyConcepts && (
              <div className="rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] p-5 space-y-3">
                <h2 className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#525954]">
                  Core Concepts Covered
                </h2>
                <ul className="space-y-2">
                  {activeMeta.lesson.keyConcepts.map((c, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-[14px] text-[#1F2421]">
                      <Check className="w-4 h-4 text-[#1E6B43] shrink-0 mt-0.5" />
                      <span>{c}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeMeta.lesson.sampleCode && (
              <CodeBlock
                title={activeMeta.lesson.sampleCode.title}
                language={activeMeta.lesson.sampleCode.language}
                snippet={activeMeta.lesson.sampleCode.snippet}
              />
            )}

            <div className="rounded-xl border-[1.5px] border-[#E2DBD0] bg-[#F3EFE6] p-5 space-y-3">
              <div className="inline-flex items-center gap-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#1E6B43]">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Jump to a Full Animated Lab</span>
              </div>
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {FULL_LESSONS_LIST.map((fl) => (
                  <button
                    key={fl.id}
                    type="button"
                    onClick={() => onSelectLesson(fl.id, 0)}
                    className="p-3 rounded-lg border-[1.5px] border-[#1F2421] bg-[#FFFFFF] hover:bg-[#D9EFE0] text-left transition-colors cursor-pointer"
                  >
                    <div className="font-mono text-[10px] text-[#525954]">Module {fl.moduleNumber}</div>
                    <div className="text-[13px] font-semibold text-[#1F2421] mt-0.5 leading-snug">
                      {fl.title}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </main>
      )}

      {/* Component Inspector Panel (appears when clicking any node) */}
      {inspectedNode && (
        <NodeInspector
          node={inspectedNode}
          scene={currentStep?.diagram}
          stepContext={currentStep}
          onClose={() => setInspectedNode(null)}
          onSelectNode={(nextNode) => setInspectedNode(nextNode)}
          onJumpToLesson={(lid, sid) => {
            setInspectedNode(null);
            onSelectLesson(lid, sid);
          }}
          onSelectDrill={(drillId) => {
            setInspectedNode(null);
            onSelectDrill?.(drillId);
          }}
          onAskAI={onAskAI}
        />
      )}

    </div>
  );
}
