/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { BlueprintsView } from './components/BlueprintsView';
import { CheatsheetsView } from './components/CheatsheetsView';
import { LearnView } from './components/LearnView';
import { PracticeView } from './components/PracticeView';
import { SearchModal } from './components/SearchModal';
import { TopNav } from './components/TopNav';
import { BLUEPRINTS, FULL_LESSONS_LIST, FULL_LESSONS_MAP, PRACTICE_DRILLS } from './data';
import { useProgress } from './hooks/useProgress';
import { DeepLinkTarget, TabId } from './types/schema';
import { GeminiChatMessage, geminiChat } from './lib/gemini';
import { Bot, X, Send, Sparkles } from 'lucide-react';
import { RichText } from './components/RichText';

export default function App() {
  const { visitedSteps, solvedDrills, trackFilter, markStepVisited, markDrillSolved, setTrackFilter } =
    useProgress();

  const [activeTab, setActiveTab] = useState<TabId>('learn');
  const [lessonId, setLessonId] = useState<string>('m02-l3');
  const [stepIndex, setStepIndex] = useState<number>(0);
  const [selectedDrillId, setSelectedDrillId] = useState<string | null>(null);
  const [selectedBlueprintId, setSelectedBlueprintId] = useState<string | null>(null);
  const [stageIndex, setStageIndex] = useState<number>(0);
  const [selectedCheatsheetId, setSelectedCheatsheetId] = useState<string | null>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const [aiChatOpen, setAiChatOpen] = useState(false);
  const [aiChat, setAiChat] = useState<{
    messages: GeminiChatMessage[];
    loading: boolean;
    input: string;
  }>({ messages: [], loading: false, input: '' });

  // Mark active interactive lesson step visited (clamped safely to valid step bounds)
  useEffect(() => {
    const full = FULL_LESSONS_MAP[lessonId];
    if (activeTab === 'learn' && full) {
      const clamped = Math.max(0, Math.min(stepIndex, full.steps.length - 1));
      markStepVisited(lessonId, clamped);
    }
  }, [activeTab, lessonId, stepIndex, markStepVisited]);

  const handleJumpToLesson = useCallback((nextLessonId: string, nextStep = 0) => {
    const full = FULL_LESSONS_MAP[nextLessonId];
    const clamped = full ? Math.max(0, Math.min(nextStep, full.steps.length - 1)) : 0;
    setActiveTab('learn');
    setLessonId(nextLessonId);
    setStepIndex(clamped);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback((target: DeepLinkTarget) => {
    setActiveTab(target.tab);
    if (target.lessonId) {
      const full = FULL_LESSONS_MAP[target.lessonId];
      const clamped = full ? Math.max(0, Math.min(target.stepIndex ?? 0, full.steps.length - 1)) : 0;
      setLessonId(target.lessonId);
      setStepIndex(clamped);
    }
    if (target.tab === 'practice') {
      setSelectedDrillId(target.drillId ?? null);
    }
    if (target.tab === 'blueprints') {
      setSelectedBlueprintId(target.blueprintId ?? null);
      setStageIndex(target.stageIndex ?? 0);
    }
    if (target.tab === 'cheatsheets') {
      setSelectedCheatsheetId(target.cheatsheetId ?? null);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Global keyboard shortcuts: Cmd/Ctrl+K for search, Left/Right arrows for Learn steps & Blueprint stages
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
        return;
      }

      if (searchOpen) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || target?.isContentEditable) {
        return;
      }

      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        const dir = e.key === 'ArrowRight' ? 1 : -1;
        if (activeTab === 'learn') {
          const full = FULL_LESSONS_MAP[lessonId];
          if (full) {
            setStepIndex((prev) => Math.max(0, Math.min(full.steps.length - 1, prev + dir)));
          }
        } else if (activeTab === 'blueprints' && selectedBlueprintId) {
          const bp = BLUEPRINTS.find((b) => b.id === selectedBlueprintId);
          if (bp && bp.isFull && bp.stages.length > 0) {
            setStageIndex((prev) => Math.max(0, Math.min(bp.stages.length - 1, prev + dir)));
          }
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeTab, lessonId, searchOpen, selectedBlueprintId]);

  const progressTotals = useMemo(() => {
    const totalSteps = FULL_LESSONS_LIST.reduce((acc, l) => acc + l.steps.length, 0);
    const doneSteps = FULL_LESSONS_LIST.reduce(
      (acc, l) => acc + Math.min((visitedSteps[l.id] ?? []).length, l.steps.length),
      0
    );
    return {
      completed: doneSteps + solvedDrills.length,
      total: totalSteps + PRACTICE_DRILLS.filter((d) => d.isInteractive).length,
    };
  }, [visitedSteps, solvedDrills]);

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#1F2421]">
      <TopNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'learn' && !lessonId) {
            setLessonId('m02-l3');
            setStepIndex(0);
          }
        }}
        onOpenSearch={() => setSearchOpen(true)}
        onOpenAI={() => setAiChatOpen(true)}
        trackFilter={trackFilter}
        onChangeTrack={setTrackFilter}
        completedCount={progressTotals.completed}
        totalCount={progressTotals.total}
      />

      <div className="flex-1 flex flex-col">
        {activeTab === 'learn' && (
          <LearnView
            lessonId={lessonId}
            stepIndex={stepIndex}
            trackFilter={trackFilter}
            visitedSteps={visitedSteps}
            onSelectLesson={(nextId, nextStep = 0) => {
              setLessonId(nextId);
              setStepIndex(nextStep);
            }}
            onSelectStep={setStepIndex}
            onSelectDrill={(drillId) => {
              setActiveTab('practice');
              setSelectedDrillId(drillId);
            }}
          />
        )}

        {activeTab === 'practice' && (
          <PracticeView
            selectedDrillId={selectedDrillId}
            solvedDrills={solvedDrills}
            onSelectDrill={setSelectedDrillId}
            onMarkSolved={markDrillSolved}
            onJumpToLesson={handleJumpToLesson}
          />
        )}

        {activeTab === 'blueprints' && (
          <BlueprintsView
            selectedBlueprintId={selectedBlueprintId}
            stageIndex={stageIndex}
            onSelectBlueprint={(id, idx = 0) => {
              setSelectedBlueprintId(id);
              setStageIndex(idx);
            }}
            onSelectStage={setStageIndex}
            onJumpToLesson={handleJumpToLesson}
            onSelectDrill={(drillId) => {
              setActiveTab('practice');
              setSelectedDrillId(drillId);
            }}
          />
        )}

        {activeTab === 'cheatsheets' && (
          <CheatsheetsView
            selectedCheatsheetId={selectedCheatsheetId}
            onSelectCheatsheet={setSelectedCheatsheetId}
            onJumpToLesson={handleJumpToLesson}
          />
        )}
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
      />

      {/* Global AI Chat Button */}
      {!aiChatOpen && (
        <button
          type="button"
          onClick={() => setAiChatOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-14 h-14 rounded-full border-[2px] border-[#5B3A9B] bg-[#E9E1F8]/90 shadow-[0_10px_30px_rgba(91,58,155,0.3)] flex items-center justify-center transition-all hover:scale-110 hover:bg-[#E9E1F8] cursor-pointer"
          aria-label="Open AI assistant"
        >
          <Sparkles className="w-7 h-7 text-[#5B3A9B]" />
        </button>
      )}

      {/* AI Chat Panel */}
      {aiChatOpen && (
        <div
          className="fixed inset-0 z-50 flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-label="AI Data Engineering Assistant"
        >
          <div className="absolute inset-0 bg-[#1F2421]/40 backdrop-blur-sm" onClick={() => setAiChatOpen(false)} />
          <div className="flex-1 flex flex-col border-l border-[#1F2421] bg-[#FAF8F3] shadow-2xl transform transition-transform duration-300 ease-out">
            <div className="flex items-center justify-between px-5 py-4 border-b border-[#E2DBD0] bg-[#FFFFFF] shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 rounded-xl bg-[#E9E1F8]/40 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-[#5B3A9B]" />
                </div>
                <div className="space-y-0.5">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#525954]">
                    AI Assistant
                  </div>
                  <h2 className="font-display text-[16px] font-bold text-[#1F2421]">Ask Anything</h2>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAiChatOpen(false)}
                className="p-1.5 rounded hover:bg-[#F3EFE6] text-[#525954] cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-4">
              {aiChat.messages.map((m, i) => (
                <div key={i} className={`flex gap-3 ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div
                    className={`max-w-[85%] rounded-xl p-3.5 text-[12.5px] leading-relaxed ${
                      m.role === 'user'
                        ? 'bg-[#D9EFE0] text-[#1E6B43] ml-auto rounded-tr-none'
                        : 'bg-[#FFFFFF] text-[#1F2421] rounded-tl-none border border-[#E2DBD0] shadow-sm'
                    }`}
                  >
                    <RichText text={m.content} />
                  </div>
                </div>
              ))}
              {aiChat.loading && (
                <div className="flex gap-3">
                  <div className="h-6 w-16 rounded-full bg-[#F3EFE6] animate-pulse" />
                </div>
              )}
            </div>

            <div className="p-4 border-t border-[#E2DBD0] bg-[#FFFFFF] shrink-0">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!aiChat.input.trim()) return;
                  const userMsg: GeminiChatMessage = { role: 'user', content: aiChat.input };
                  setAiChat((prev) => ({
                    ...prev,
                    messages: [...prev.messages, userMsg],
                    input: '',
                    loading: true,
                  }));
                  geminiChat([...aiChat.messages, userMsg]).then((reply) => {
                    setAiChat((prev) => ({
                      ...prev,
                      messages: [...prev.messages, { role: 'model', content: reply }],
                      loading: false,
                    }));
                  });
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={aiChat.input}
                  onChange={(e) => setAiChat((prev) => ({ ...prev, input: e.target.value }))}
                  placeholder="Ask about Spark, Delta Lake, Unity Catalog, or any diagram…"
                  className="flex-1 px-3.5 py-2.5 rounded-lg border border-[#E2DBD0] bg-[#FFFFFF] text-[13px] text-[#1F2421] focus:outline-none focus:border-[#5B3A9B] disabled:opacity-60"
                  disabled={aiChat.loading}
                />
                <button
                  type="submit"
                  disabled={!aiChat.input.trim() || aiChat.loading}
                  className="px-4 py-2.5 rounded-lg border-[1.5px] border-[#5B3A9B] bg-[#5B3A9B] text-[#FFFFFF] text-[13px] font-semibold disabled:opacity-60 disabled:cursor-not-allowed hover:bg-[#4a2e80] transition-colors shrink-0"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>
              <p className="pt-2 text-[10px] text-[#525954] font-mono">
                Powered by Gemini 3.5 Flash Lite &bull; AI explanations are generated&mdash;verify critical details.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
