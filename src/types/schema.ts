export type SemanticTone = 'sage' | 'sky' | 'amber' | 'coral' | 'lavender' | 'neutral';

export type NodeShape =
  | 'block'
  | 'cylinder'
  | 'hexagon'
  | 'stack'
  | 'grid'
  | 'diamond';

export type PacketColor = 'green' | 'blue' | 'amber' | 'red' | 'purple';

export type TabId = 'learn' | 'practice' | 'blueprints' | 'cheatsheets' | 'ai';

export type TrackFilter = 'all' | 'associate' | 'pro';

export interface DiagramNode {
  id: string;
  label: string;
  sublabel?: string;
  shape: NodeShape;
  tone: SemanticTone;
  /** Logical canvas coordinates (0..920 x 0..500) */
  x: number;
  y: number;
  /** Optional width/depth/height overrides */
  w?: number;
  h?: number;
  badge?: string;
  badgeTone?: SemanticTone;
  pulse?: boolean;
  dimmed?: boolean;
  /** Human-readable definition of what this component does */
  definition?: string;
  /** Longer plain-English description with context */
  description?: string;
  /** What this component is responsible for (short role line) */
  role?: string;
  /** Technical specs string */
  specs?: string;
  /** Estimated cost note */
  costNote?: string;
  /** Deep link to a lesson step */
  learnRef?: { lessonId: string; stepIndex: number; label: string };
  /** Live code examples the user can copy */
  codeExamples?: CodeExample[];
  /** Alternative approaches with pros/cons */
  alternatives?: Alternative[];
  /** Related practice drill IDs */
  practiceRefs?: string[];
  /** Related concept keywords for search/cross-reference */
  relatedConcepts?: string[];
  /** Legacy nested details object (kept for backward compatibility) */
  details?: {
    role: string;
    specs?: string;
    costNote?: string;
    learnRef?: { lessonId: string; stepIndex: number; label: string };
  };
  /** When true, this node is the current inspection focus */
  inspected?: boolean;
}

export interface CodeExample {
  language: 'sql' | 'python' | 'yaml' | 'json' | 'scala' | 'bash';
  title: string;
  snippet: string;
  note?: string;
}

export interface Alternative {
  title: string;
  whenToUse: string;
  tradeOff: string;
  codeSnippet?: string;
  language?: 'sql' | 'python' | 'yaml' | 'json' | 'scala' | 'bash';
}

export interface DiagramEdge {
  id: string;
  from: string;
  to: string;
  color: PacketColor;
  label?: string;
  dashed?: boolean;
  speed?: 'slow' | 'normal' | 'fast';
  /** Number of animated moving packet dots along this path */
  packets?: number;
  /** Optional curve offset for clean routing without overlapping */
  curveOffset?: number;
  bidirectional?: boolean;
  /** Human-readable description of what flows across this edge */
  definition?: string;
  /** Volume / data size note */
  volumeNote?: string;
}

export interface DiagramBoundary {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  tone?: SemanticTone;
}

export interface DiagramCallout {
  id: string;
  x: number;
  y: number;
  title: string;
  lines: string[];
  tone?: SemanticTone;
  anchorTo?: { x: number; y: number };
}

export interface DiagramLegendItem {
  color: PacketColor;
  label: string;
}

export interface DiagramScene {
  viewBox?: string;
  boundaries?: DiagramBoundary[];
  nodes: DiagramNode[];
  edges: DiagramEdge[];
  callouts?: DiagramCallout[];
  legend?: DiagramLegendItem[];
}

export interface KpiMetric {
  label: string;
  value: string;
  tone?: 'default' | 'good' | 'warn' | 'bad';
  note?: string;
}

export interface LessonTradeoff {
  option: string;
  pros: string;
  cons: string;
  whenToUse: string;
}

export interface LessonStep {
  id: string;
  shortTitle: string;
  stepKind?: 'problem' | 'concept' | 'process' | 'tradeoff' | 'best-practice' | 'recap';
  headline: string;
  definition?: string;
  paragraphs: string[];
  processSteps?: string[];
  keyInsight?: string;
  watchOut?: string;
  whatChanged?: string[];
  tradeoffs?: LessonTradeoff[];
  bestPractices?: string[];
  code?: {
    language: 'sql' | 'python' | 'yaml' | 'json' | 'scala' | 'bash';
    title: string;
    snippet: string;
  };
  examTip?: string;
  kpis: KpiMetric[];
  diagram: DiagramScene;
}

export interface FullLesson {
  id: string;
  moduleNumber: string;
  moduleTitle: string;
  lessonNumber: number;
  totalInModule: number;
  title: string;
  subtitle: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  examTag: 'Databricks Associate' | 'Databricks Pro' | 'Associate & Pro';
  youWillLearn: string[];
  steps: LessonStep[];
}

export interface LessonSummary {
  id: string;
  moduleNumber: string;
  lessonNumber: number;
  title: string;
  subtitle: string;
  duration: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  examTag: 'Databricks Associate' | 'Databricks Pro' | 'Associate & Pro';
  isFull?: boolean;
  keyConcepts?: string[];
  sampleCode?: {
    language: 'sql' | 'python' | 'yaml' | 'json';
    title: string;
    snippet: string;
  };
}

export interface CurriculumModule {
  number: string;
  title: string;
  shortTitle: string;
  examFocus: 'Associate' | 'Pro' | 'Associate & Pro';
  lessons: LessonSummary[];
}

/* Practice / Drills */
export type PracticeCategory = 'incident' | 'spot' | 'math';

export interface PracticeOption {
  id: 'A' | 'B' | 'C' | 'D';
  label: string;
  isCorrect: boolean;
  diagnosisTitle: string;
  diagnosisBody: string;
  resultKpis: KpiMetric[];
  resultDiagram: DiagramScene;
  codeFix?: {
    language: 'sql' | 'python' | 'yaml' | 'json';
    title: string;
    snippet: string;
  };
}

export interface MathCalculatorField {
  id: string;
  label: string;
  unit: string;
  defaultValue: number;
  min: number;
  max: number;
  step: number;
}

export interface MathStepReveal {
  title: string;
  formula: string;
  compute: (values: Record<string, number>) => string;
  note: string;
}

export interface PracticeDrill {
  id: string;
  category: PracticeCategory;
  title: string;
  topic: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  duration: string;
  examTag: 'Databricks Associate' | 'Databricks Pro' | 'Associate & Pro';
  isInteractive: boolean;
  incidentPrompt: string;
  hint: string;
  initialKpis: KpiMetric[];
  initialDiagram: DiagramScene;
  /** Used for 'incident' drills */
  options?: PracticeOption[];
  /** Used for 'spot' drills */
  targetNodeId?: string;
  spotFeedback?: Record<string, { isCorrect: boolean; title: string; body: string }>;
  spotSolvedDiagram?: DiagramScene;
  spotSolvedKpis?: KpiMetric[];
  /** Used for 'math' drills */
  mathFields?: MathCalculatorField[];
  mathSteps?: MathStepReveal[];
  mathRuleOfThumb?: string;
}

/* Blueprints */
export interface BlueprintNewItem {
  title: string;
  description: string;
  learnRef?: { lessonId: string; stepIndex: number; label: string };
}

export interface BlueprintStage {
  stageNumber: number;
  scaleLabel: string;
  shortLabel: string;
  title: string;
  summary: string;
  kpis: KpiMetric[];
  invariants: string[];
  newAtThisSize: BlueprintNewItem[];
  notYet: string[];
  diagram: DiagramScene;
}

export interface Blueprint {
  id: string;
  title: string;
  subtitle: string;
  volumeRange: string;
  stageCount: number;
  domain: string;
  examTag: 'Databricks Associate' | 'Databricks Pro' | 'Associate & Pro';
  isFull: boolean;
  stages: BlueprintStage[];
}

/* Cheatsheets */
export interface DeepLinkRef {
  label: string;
  lessonId: string;
  stepIndex: number;
}

export interface CheatsheetTable {
  title: string;
  subtitle?: string;
  columns: string[];
  rows: string[][];
  deepLink?: DeepLinkRef;
}

export interface CheatsheetConceptCard {
  title: string;
  summary: string;
  tone?: SemanticTone;
  bullets?: string[];
  code?: {
    language: 'sql' | 'python' | 'yaml' | 'json';
    snippet: string;
  };
  deepLinks?: DeepLinkRef[];
}

export interface Cheatsheet {
  id: string;
  group: 'course' | 'module';
  moduleNumber?: string;
  title: string;
  subtitle: string;
  isFull: boolean;
  progression?: string[];
  numbersToRemember?: { label: string; value: string; note: string; deepLink?: DeepLinkRef }[];
  tables?: CheatsheetTable[];
  cards?: CheatsheetConceptCard[];
}

export interface DeepLinkTarget {
  tab: TabId;
  lessonId?: string;
  stepIndex?: number;
  drillId?: string;
  blueprintId?: string;
  stageIndex?: number;
  cheatsheetId?: string;
}
