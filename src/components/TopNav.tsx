import { BookOpen, FileText, GitBranch, RotateCcw, Search, Sparkles, Wrench } from 'lucide-react';
import { useState } from 'react';
import { TabId, TrackFilter } from '../types/schema';

interface TopNavProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenSearch: () => void;
  trackFilter: TrackFilter;
  onChangeTrack: (track: TrackFilter) => void;
  completedCount: number;
  totalCount: number;
  onResetProgress: () => void;
}

const TABS: { id: TabId; label: string; icon: typeof BookOpen }[] = [
  { id: 'learn', label: 'Learn', icon: BookOpen },
  { id: 'practice', label: 'Practice', icon: Wrench },
  { id: 'blueprints', label: 'Blueprints', icon: GitBranch },
  { id: 'cheatsheets', label: 'Cheatsheets', icon: FileText },
  { id: 'ai', label: 'AI Tutor', icon: Sparkles },
];

export function TopNav({
  activeTab,
  onSelectTab,
  onOpenSearch,
  trackFilter,
  onChangeTrack,
  completedCount,
  totalCount,
  onResetProgress,
}: TopNavProps) {
  const [progressMenuOpen, setProgressMenuOpen] = useState(false);
  const pct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <header className="sticky top-0 z-30 h-14 bg-[#FAF8F3]/95 backdrop-blur-sm border-b border-[#E2DBD0] px-4 lg:px-5 flex items-center justify-between gap-3">
      {/* Left: Custom isometric lakehouse cube logo + title */}
      <button
        type="button"
        onClick={() => onSelectTab('learn')}
        className="flex items-center gap-2.5 shrink-0 cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] rounded-md"
        aria-label="Lakehouse to Scale home"
      >
        <svg
          width="28"
          height="28"
          viewBox="0 0 32 32"
          fill="none"
          aria-hidden="true"
          className="shrink-0 transition-transform duration-150 group-hover:-translate-y-0.5"
        >
          <polygon points="16,4 28,10 16,16 4,10" fill="#D9EFE0" stroke="#1F2421" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="4,10 16,16 16,28 4,22" fill="#D8E8F8" stroke="#1F2421" strokeWidth="1.6" strokeLinejoin="round" />
          <polygon points="16,16 28,10 28,22 16,28" fill="#E9E1F8" stroke="#1F2421" strokeWidth="1.6" strokeLinejoin="round" />
          <path d="M4 16 L16 22 L28 16" stroke="#1F2421" strokeWidth="1.1" strokeOpacity="0.45" strokeLinejoin="round" />
        </svg>
        <span className="font-display text-[15px] font-bold tracking-tight text-[#1F2421] whitespace-nowrap shrink-0">
          Lakehouse to Scale
        </span>
      </button>

      {/* Center: 5 section tabs (AI strictly isolated inside AI Tutor tab) */}
      <nav className="flex items-center gap-1 overflow-x-auto no-scrollbar" aria-label="Primary navigation">
        {TABS.map(({ id, label, icon: Icon }) => {
          const isActive = activeTab === id;
          const isAi = id === 'ai';
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-[1.5px] ${
                isActive
                  ? isAi
                    ? 'bg-[#E9E1F8] text-[#5B3A9B] border-[#1F2421]'
                    : 'bg-[#D9EFE0] text-[#1E6B43] border-[#1F2421]'
                  : isAi
                  ? 'bg-transparent text-[#5B3A9B] border-transparent hover:bg-[#E9E1F8]/50'
                  : 'bg-transparent text-[#525954] border-transparent hover:bg-[#F3EFE6] hover:text-[#1F2421]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* Right: Search, Track Filter, Progress Counter */}
      <div className="flex items-center gap-2 shrink-0 relative">
        <button
          type="button"
          onClick={onOpenSearch}
          className="inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border-[1.5px] border-[#E2DBD0] hover:border-[#1F2421] bg-[#FFFFFF] text-[12px] text-[#525954] hover:text-[#1F2421] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          aria-label="Search curriculum"
        >
          <Search className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Search</span>
          <kbd className="hidden md:inline font-mono text-[10px] px-1 py-0.5 rounded bg-[#F3EFE6] text-[#525954] border border-[#E2DBD0]">
            Ctrl K
          </kbd>
        </button>

        <select
          aria-label="Filter by Databricks track"
          value={trackFilter}
          onChange={(e) => onChangeTrack(e.target.value as TrackFilter)}
          className="hidden md:block px-2.5 py-1.5 rounded-lg border-[1.5px] border-[#E2DBD0] hover:border-[#1F2421] bg-[#FFFFFF] text-[12px] font-medium text-[#1F2421] focus:outline-none focus:border-[#1F2421] cursor-pointer"
        >
          <option value="all">All DE</option>
          <option value="associate">Associate</option>
          <option value="pro">Databricks Pro</option>
        </select>

        <button
          type="button"
          onClick={() => setProgressMenuOpen((v) => !v)}
          className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#F3EFE6] hover:bg-[#EAE4D8] border border-[#E2DBD0] font-mono-tabular text-[11px] font-medium text-[#1F2421] whitespace-nowrap shrink-0 cursor-pointer"
          title="Progress saved locally in your browser"
        >
          <span className="text-[#1E6B43] font-semibold">{completedCount}</span>
          <span className="text-[#8B8579]">/</span>
          <span>{totalCount}</span>
        </button>

        {progressMenuOpen && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setProgressMenuOpen(false)} />
            <div className="absolute right-0 top-11 z-40 w-60 rounded-xl border-[1.5px] border-[#1F2421] bg-[#FFFFFF] shadow-lg p-3.5 space-y-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between font-mono text-[10.5px] text-[#525954]">
                  <span>Saved Progress</span>
                  <span className="font-semibold text-[#1E6B43]">{pct}%</span>
                </div>
                <div className="h-2 rounded-full bg-[#E2DBD0] overflow-hidden">
                  <div className="h-full bg-[#1E6B43] transition-all" style={{ width: `${pct}%` }} />
                </div>
                <div className="text-[11px] text-[#6B655B]">
                  {completedCount} of {totalCount} steps & drills completed
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  onResetProgress();
                  setProgressMenuOpen(false);
                }}
                className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DBD0] hover:border-[#B91C1C] hover:bg-[#F9D6D5]/45 text-[11.5px] font-mono text-[#525954] hover:text-[#B91C1C] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset Progress</span>
              </button>
            </div>
          </>
        )}
      </div>
    </header>
  );
}
