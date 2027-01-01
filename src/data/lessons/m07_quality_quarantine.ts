import { FullLesson } from '../../types/schema';

export const m07QualityQuarantine: FullLesson = {
  id: 'm07-l4',
  moduleNumber: '07',
  moduleTitle: 'Orchestration & DataOps',
  lessonNumber: 4,
  totalInModule: 4,
  title: 'Quality Expectations & Quarantine',
  subtitle: 'Enforce data quality contracts and route bad records to quarantine tables without breaking critical SLA pipelines.',
  duration: '8 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'The three DLT Expectation actions: warn (retain), drop, and fail',
    'How to implement the Quarantine Pattern so zero bad records are silently lost',
    'How to alert on data quality metrics inside Lakeflow event logs',
    'Best practices for replay and root-cause remediation',
  ],
  steps: [
    {
      id: 'expectation-modes',
      shortTitle: 'Expectations',
      stepKind: 'concept',
      headline: 'Fail fast for corrupt keys, warn or quarantine for bad rows',
      definition:
        '**Data Quality Expectations** are declarative assertions attached to tables or pipelines that evaluate every row during ingestion/transformation and record pass/fail metrics automatically.',
      paragraphs: [
        'Without explicit quality gates, null IDs, negative prices, or malformed dates silently corrupt Gold BI dashboards until an executive spots the error days later.',
        'In Lakeflow Declarative Pipelines (DLT), you choose whether a failing rule **warns** (keeps row), **drops** (filters row out), or **fails** (halts the pipeline).',
      ],
      kpis: [
        { label: 'EXPECT (WARN)', value: 'Retain + log', tone: 'default', note: 'Non-blocking' },
        { label: 'EXPECT OR DROP', value: 'Filter + log', tone: 'warn', note: 'Risk: silent loss' },
        { label: 'EXPECT OR FAIL', value: 'Halt run', tone: 'bad', note: 'Strict contract' },
        { label: 'QUARANTINE', value: 'Zero loss', tone: 'good', note: 'Best practice' },
      ],
      code: {
        language: 'sql',
        title: 'Declare all three expectation modes in Lakeflow SQL',
        snippet: `CREATE OR REFRESH STREAMING TABLE sales.silver.orders (
  CONSTRAINT valid_amount EXPECT (amount_usd > 0) ON VIOLATION DROP ROW,
  CONSTRAINT has_order_id EXPECT (order_id IS NOT NULL) ON VIOLATION FAIL UPDATE,
  CONSTRAINT known_currency EXPECT (currency IN ('USD','EUR','INR'))
)
AS SELECT * FROM STREAM(sales.bronze.orders);`,
      },
      diagram: {
        nodes: [
          { id: 'in', label: 'Bronze Stream', sublabel: '100K rows/min', shape: 'cylinder', tone: 'amber', x: 145, y: 245, w: 138, h: 34, definition: 'Incoming raw records containing occasional schema or business-rule violations.', role: 'Input stream' },
          { id: 'gate', label: 'Quality Gate', sublabel: 'Expectations', shape: 'diamond', tone: 'lavender', x: 435, y: 245, w: 144, h: 34, badge: 'RULES', badgeTone: 'lavender', definition: 'Evaluates SQL boolean rules per row and logs pass/fail metrics to the event log.', role: 'Contract validator' },
          { id: 'good', label: 'Silver Valid', sublabel: '99.4% clean rows', shape: 'cylinder', tone: 'sage', x: 745, y: 165, w: 146, h: 34, badge: 'PASSED', badgeTone: 'sage', definition: 'Trusted rows that satisfied every data quality rule.', role: 'Clean dataset' },
          { id: 'bad', label: 'Quarantine Table', sublabel: '0.6% isolated + reason', shape: 'cylinder', tone: 'coral', x: 745, y: 325, w: 148, h: 34, badge: 'REPLAYABLE', badgeTone: 'coral', definition: 'Isolates invalid rows alongside the failed rule name and timestamp for engineering triage.', role: 'Dead-letter table' },
        ],
        edges: [
          { id: 'e1', from: 'in', to: 'gate', color: 'blue', packets: 3 },
          { id: 'e2', from: 'gate', to: 'good', color: 'green', label: 'valid (99.4%)', packets: 3 },
          { id: 'e3', from: 'gate', to: 'bad', color: 'red', label: 'invalid (0.6%)', packets: 1 },
        ],
        legend: [
          { color: 'green', label: 'Passed contract' },
          { color: 'red', label: 'Quarantined for triage' },
        ],
      },
    },
    {
      id: 'quarantine-pattern',
      shortTitle: 'Quarantine',
      stepKind: 'best-practice',
      headline: 'Route invalid rows to Quarantine instead of silently dropping them',
      paragraphs: [
        '`ON VIOLATION DROP ROW` protects Silver dashboards, but dropped rows disappear permanently from downstream tables unless you also capture them in a Quarantine table.',
        'The Quarantine Pattern splits the stream into two outputs: valid rows flow into Silver while invalid rows land in `orders_quarantine` with the failure reason attached so you can fix upstream bugs and replay.',
      ],
      bestPractices: [
        'Keep the Bronze table untouched and derive both `silver_valid` and `silver_quarantine` from it.',
        'Always attach an `error_reasons` array column and `ingested_at` timestamp to quarantined rows.',
        'Alert via Lakeflow SQL Alerts whenever the quarantine ratio exceeds a threshold (e.g., > 1% in 15 min).',
        'Use `ON VIOLATION FAIL UPDATE` only for catastrophic issues like corrupted primary keys or missing partition dates.',
      ],
      tradeoffs: [
        { option: 'Quarantine Table Pattern', pros: 'Zero silent data loss; healthy records hit SLA dashboards on time.', cons: 'One extra table + replay workflow to manage.', whenToUse: 'Production business pipelines with imperfect upstream feeds.' },
        { option: 'EXPECT OR FAIL', pros: 'Hard contract guarantees zero partial bad states.', cons: 'A single malformed row can wake on-call and block SLAs.', whenToUse: 'Financial ledgers, primary keys, or strict regulatory exports.' },
      ],
      watchOut: 'Silent `DROP ROW` rules can hide a broken upstream API change for weeks while dashboards look artificially clean.',
      code: {
        language: 'python',
        title: 'Quarantine pattern with PySpark / DLT',
        snippet: `import dlt
from pyspark.sql import functions as F

RULES = {
    "valid_order_id": "order_id IS NOT NULL",
    "positive_amount": "amount_usd > 0",
}
quarantine_cond = "NOT(" + " AND ".join(RULES.values()) + ")"

@dlt.table(name="orders_clean")
@dlt.expect_all_or_drop(RULES)
def orders_clean():
    return dlt.read_stream("bronze_orders")

@dlt.table(name="orders_quarantine")
def orders_quarantine():
    return dlt.read_stream("bronze_orders").filter(quarantine_cond)`,
      },
      examTip: 'Remember the Python decorators: `@dlt.expect` (warn), `@dlt.expect_or_drop` (drop), and `@dlt.expect_or_fail` (abort).',
      kpis: [
        { label: 'DATA LOSS', value: '0 rows', tone: 'good', note: 'Quarantine keeps all' },
        { label: 'SLA IMPACT', value: 'Zero halt', tone: 'good', note: 'Valid rows continue' },
        { label: 'AUDITABILITY', value: 'Full reason', tone: 'good', note: 'Replay ready' },
        { label: 'ALERTING', value: 'Drop % > 1%', tone: 'warn', note: 'SQL Alert trigger' },
      ],
      diagram: {
        nodes: [
          { id: 'rules', label: 'Rule Dictionary', sublabel: 'Single source of truth', shape: 'block', tone: 'sky', x: 165, y: 245, w: 148, h: 32, definition: 'Store SQL rules in one Python dictionary reused by both clean and quarantine tables to avoid drift.', role: 'Shared contract' },
          { id: 'alert', label: 'Event Log Metrics', sublabel: 'pass / fail ratios', shape: 'hexagon', tone: 'amber', x: 465, y: 245, w: 152, h: 34, badge: 'MONITORED', badgeTone: 'amber', definition: 'Tracks expectation pass/fail counts automatically for every pipeline update.', role: 'Observability' },
          { id: 'slack', label: 'SQL Alert', sublabel: 'PagerDuty / Slack', shape: 'block', tone: 'coral', x: 750, y: 245, w: 138, h: 30, definition: 'Fires immediately if drop rate crosses SLA budget.', role: 'Incident notification' },
        ],
        edges: [
          { id: 'e1', from: 'rules', to: 'alert', color: 'blue', packets: 2 },
          { id: 'e2', from: 'alert', to: 'slack', color: 'red', label: 'rate > 1%', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Evaluated metrics' },
          { color: 'red', label: 'Threshold alert' },
        ],
      },
    },
  ],
};
