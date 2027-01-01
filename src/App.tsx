/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AITutorView } from './components/AITutorView';
import { BlueprintsView } from './components/BlueprintsView';
import { CheatsheetsView } from './components/CheatsheetsView';
import { LearnView } from './components/LearnView';
import { PracticeView } from './components/PracticeView';
import { SearchModal } from './components/SearchModal';
import { TopNav } from './components/TopNav';
import { BLUEPRINTS, CHEATSHEETS, FULL_LESSONS_LIST, FULL_LESSONS_MAP, PRACTICE_DRILLS } from './data';
import { useProgress } from './hooks/useProgress';
import { DeepLinkTarget, TabId } from './types/schema';

interface RouteState {
  tab: TabId;
  lessonId: string;
  stepIndex: number;
  drillId: string | null;
  blueprintId: string | null;
  stageIndex: number;
  cheatsheetId: string | null;
}

const DEFAULT_LESSON_ID = 'm01-l1';

function clampStep(lessonId: string, stepIndex: number): number {
  const full = FULL_LESSONS_MAP[lessonId];
  if (!full || full.steps.length === 0) return 0;
  return Math.max(0, Math.min(stepIndex, full.steps.length - 1));
}

function clampStage(blueprintId: string | null, stageIndex: number): number {
  if (!blueprintId) return 0;
  const bp = BLUEPRINTS.find((b) => b.id === blueprintId);
  if (!bp || bp.stages.length === 0) return 0;
  return Math.max(0, Math.min(stageIndex, bp.stages.length - 1));
}

function parseHash(hash: string): RouteState {
  const clean = hash.replace(/^#\/?/, '').trim();
  const parts = clean ? clean.split('/').filter(Boolean) : [];
  const head = parts[0]?.toLowerCase();

  const base: RouteState = {
    tab: 'learn',
    lessonId: DEFAULT_LESSON_ID,
    stepIndex: 0,
    drillId: null,
    blueprintId: null,
    stageIndex: 0,
    cheatsheetId: null,
  };

  if (!head) return base;

  if (head === 'practice') {
    const candidate = parts[1] ?? null;
    const validDrill = candidate && PRACTICE_DRILLS.some((d) => d.id === candidate) ? candidate : null;
    return { ...base, tab: 'practice', drillId: validDrill };
  }

  if (head === 'blueprints') {
    const candidate = parts[1] ?? null;
    const validBp = candidate && BLUEPRINTS.some((b) => b.id === candidate) ? candidate : null;
    const rawStage = parts[2] ? parseInt(parts[2], 10) - 1 : 0;
    return {
      ...base,
      tab: 'blueprints',
      blueprintId: validBp,
      stageIndex: Number.isNaN(rawStage) ? 0 : clampStage(validBp, rawStage),
    };
  }

  if (head === 'cheatsheets') {
    const candidate = parts[1] ?? null;
    const validCs = candidate && CHEATSHEETS.some((c) => c.id === candidate) ? candidate : null;
    return { ...base, tab: 'cheatsheets', cheatsheetId: validCs };
  }

  if (head === 'ai') {
    return { ...base, tab: 'ai' };
  }

  if (head === 'learn') {
    const candidate = parts[1] && FULL_LESSONS_MAP[parts[1]] ? parts[1] : DEFAULT_LESSON_ID;
    const rawStep = parts[2] ? parseInt(parts[2], 10) - 1 : 0;
    return {
      ...base,
      tab: 'learn',
      lessonId: candidate,
      stepIndex: Number.isNaN(rawStep) ? 0 : clampStep(candidate, rawStep),
    };
  }

  // Shorthand support: #/m02-l3/2
  if (FULL_LESSONS_MAP[head]) {
    const rawStep = parts[1] ? parseInt(parts[1], 10) - 1 : 0;
    return {
      ...base,
      tab: 'learn',
      lessonId: head,
      stepIndex: Number.isNaN(rawStep) ? 0 : clampStep(head, rawStep),
    };
  }

  return base;
}

function buildHash(state: RouteState): string {
  switch (state.tab) {
    case 'practice':
      return state.drillId ? `#/practice/${state.drillId}` : '#/practice';
    case 'blueprints':
      return state.blueprintId
        ? `#/blueprints/${state.blueprintId}/${state.stageIndex + 1}`
        : '#/blueprints';
    case 'cheatsheets':
      return state.cheatsheetId ? `#/cheatsheets/${state.cheatsheetId}` : '#/cheatsheets';
    case 'ai':
      return '#/ai';
    case 'learn':
    default:
      return `#/learn/${state.lessonId}/${state.stepIndex + 1}`;
  }
}

export default function App() {
  const {
    visitedSteps,
    solvedDrills,
    trackFilter,
    markStepVisited,
    markDrillSolved,
    setTrackFilter,
    resetProgress,
  } = useProgress();

  const [route, setRoute] = useState<RouteState>(() => parseHash(window.location.hash));
  const [searchOpen, setSearchOpen] = useState(false);
  const [queuedAiPrompt, setQueuedAiPrompt] = useState<string | null>(null);

  // Sync URL hash -> state on browser Back/Forward or manual hash edits
  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash(window.location.hash));
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  // Sync state -> URL hash (replace initial empty hash so refresh lands cleanly)
  useEffect(() => {
    const nextHash = buildHash(route);
    if (window.location.hash !== nextHash) {
      if (!window.location.hash) {
        window.history.replaceState(null, '', nextHash);
      } else {
        window.history.pushState(null, '', nextHash);
      }
    }
  }, [route]);

  // Keep document.title synced with current view
  useEffect(() => {
    const baseTitle = 'Lakehouse to Scale';
    if (route.tab === 'learn') {
      const lesson = FULL_LESSONS_MAP[route.lessonId];
      document.title = lesson ? `${lesson.title} · ${baseTitle}` : baseTitle;
    } else if (route.tab === 'practice') {
      const drill = route.drillId ? PRACTICE_DRILLS.find((d) => d.id === route.drillId) : undefined;
      document.title = drill ? `${drill.title} · Practice · ${baseTitle}` : `Practice · ${baseTitle}`;
    } else if (route.tab === 'blueprints') {
      const bp = route.blueprintId ? BLUEPRINTS.find((b) => b.id === route.blueprintId) : undefined;
      document.title = bp ? `${bp.title} · Blueprints · ${baseTitle}` : `Blueprints · ${baseTitle}`;
    } else if (route.tab === 'cheatsheets') {
      const cs = route.cheatsheetId ? CHEATSHEETS.find((c) => c.id === route.cheatsheetId) : undefined;
      document.title = cs ? `${cs.title} · Cheatsheets · ${baseTitle}` : `Cheatsheets · ${baseTitle}`;
    } else {
      document.title = `AI Tutor · ${baseTitle}`;
    }
  }, [route]);

  // Mark active interactive lesson step visited
  useEffect(() => {
    const full = FULL_LESSONS_MAP[route.lessonId];
    if (route.tab === 'learn' && full) {
      markStepVisited(route.lessonId, clampStep(route.lessonId, route.stepIndex));
    }
  }, [route.tab, route.lessonId, route.stepIndex, markStepVisited]);

  const handleSelectTab = useCallback((tab: TabId) => {
    setRoute((prev) => ({
      ...prev,
      tab,
      lessonId: prev.lessonId || DEFAULT_LESSON_ID,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleJumpToLesson = useCallback((nextLessonId: string, nextStep = 0) => {
    const safeId = FULL_LESSONS_MAP[nextLessonId] ? nextLessonId : DEFAULT_LESSON_ID;
    setRoute((prev) => ({
      ...prev,
      tab: 'learn',
      lessonId: safeId,
      stepIndex: clampStep(safeId, nextStep),
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleAskAI = useCallback((prompt: string) => {
    setQueuedAiPrompt(prompt);
    setRoute((prev) => ({ ...prev, tab: 'ai' }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const handleNavigate = useCallback((target: DeepLinkTarget) => {
    setRoute((prev) => {
      const next: RouteState = { ...prev, tab: target.tab };
      if (target.lessonId) {
        const safeId = FULL_LESSONS_MAP[target.lessonId] ? target.lessonId : DEFAULT_LESSON_ID;
        next.lessonId = safeId;
        next.stepIndex = clampStep(safeId, target.stepIndex ?? 0);
      }
      if (target.tab === 'practice') {
        next.drillId = target.drillId ?? null;
      }
      if (target.tab === 'blueprints') {
        next.blueprintId = target.blueprintId ?? null;
        next.stageIndex = clampStage(next.blueprintId, target.stageIndex ?? 0);
      }
      if (target.tab === 'cheatsheets') {
        next.cheatsheetId = target.cheatsheetId ?? null;
      }
      return next;
    });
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
        if (route.tab === 'learn') {
          setRoute((prev) => ({
            ...prev,
            stepIndex: clampStep(prev.lessonId, prev.stepIndex + dir),
          }));
        } else if (route.tab === 'blueprints' && route.blueprintId) {
          setRoute((prev) => ({
            ...prev,
            stageIndex: clampStage(prev.blueprintId, prev.stageIndex + dir),
          }));
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [route.tab, route.blueprintId, searchOpen]);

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

  const activeLesson = FULL_LESSONS_MAP[route.lessonId];

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F3] text-[#1F2421]">
      <TopNav
        activeTab={route.tab}
        onSelectTab={handleSelectTab}
        onOpenSearch={() => setSearchOpen(true)}
        trackFilter={trackFilter}
        onChangeTrack={setTrackFilter}
        completedCount={progressTotals.completed}
        totalCount={progressTotals.total}
        onResetProgress={resetProgress}
      />

      <div className="flex-1 flex flex-col">
        {route.tab === 'learn' && (
          <LearnView
            lessonId={route.lessonId}
            stepIndex={route.stepIndex}
            trackFilter={trackFilter}
            visitedSteps={visitedSteps}
            onSelectLesson={(nextId, nextStep = 0) => handleJumpToLesson(nextId, nextStep)}
            onSelectStep={(nextStep) =>
              setRoute((prev) => ({ ...prev, stepIndex: clampStep(prev.lessonId, nextStep) }))
            }
            onSelectDrill={(drillId) =>
              setRoute((prev) => ({ ...prev, tab: 'practice', drillId }))
            }
            onAskAI={handleAskAI}
          />
        )}

        {route.tab === 'practice' && (
          <PracticeView
            selectedDrillId={route.drillId}
            solvedDrills={solvedDrills}
            onSelectDrill={(drillId) => setRoute((prev) => ({ ...prev, drillId }))}
            onMarkSolved={markDrillSolved}
            onJumpToLesson={handleJumpToLesson}
            onAskAI={handleAskAI}
          />
        )}

        {route.tab === 'blueprints' && (
          <BlueprintsView
            selectedBlueprintId={route.blueprintId}
            stageIndex={route.stageIndex}
            onSelectBlueprint={(id, idx = 0) =>
              setRoute((prev) => ({
                ...prev,
                blueprintId: id,
                stageIndex: clampStage(id, idx),
              }))
            }
            onSelectStage={(idx) =>
              setRoute((prev) => ({
                ...prev,
                stageIndex: clampStage(prev.blueprintId, idx),
              }))
            }
            onJumpToLesson={handleJumpToLesson}
            onSelectDrill={(drillId) =>
              setRoute((prev) => ({ ...prev, tab: 'practice', drillId }))
            }
            onAskAI={handleAskAI}
          />
        )}

        {route.tab === 'cheatsheets' && (
          <CheatsheetsView
            selectedCheatsheetId={route.cheatsheetId}
            onSelectCheatsheet={(id) => setRoute((prev) => ({ ...prev, cheatsheetId: id }))}
            onJumpToLesson={handleJumpToLesson}
          />
        )}

        {route.tab === 'ai' && (
          <AITutorView
            activeLesson={activeLesson}
            activeStepIndex={route.stepIndex}
            queuedPrompt={queuedAiPrompt}
            onConsumeQueuedPrompt={() => setQueuedAiPrompt(null)}
            onBackToLesson={() => handleSelectTab('learn')}
          />
        )}
      </div>

      <SearchModal
        open={searchOpen}
        onClose={() => setSearchOpen(false)}
        onNavigate={handleNavigate}
      />
    </div>
  );
}
