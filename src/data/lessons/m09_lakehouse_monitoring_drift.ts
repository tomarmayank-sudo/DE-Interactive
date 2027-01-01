import { FullLesson } from '../../types/schema';

export const m09LakehouseMonitoringDrift: FullLesson = {
  id: 'm09-l2',
  moduleNumber: '09',
  moduleTitle: 'Observability & FinOps',
  lessonNumber: 2,
  totalInModule: 3,
  title: 'Lakehouse Monitoring & Drift',
  subtitle: 'Automatically track null spikes, schema changes, freshness anomalies, and statistical distribution drift on Delta tables.',
  duration: '7 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'The difference between profile metrics tables and drift metrics tables',
    'How to monitor TimeSeries, Snapshot, and InferenceLog tables automatically',
    'How to wire Databricks SQL Alerts to catch silent upstream corruption',
    'Best practices to avoid noisy alert fatigue and excessive monitoring DBUs',
  ],
  steps: [
    {
      id: 'monitoring-metrics',
      shortTitle: 'Profile & Drift',
      stepKind: 'concept',
      headline: 'Catch silent data corruption before business stakeholders do',
      definition:
        '**Lakehouse Monitoring** attaches an automated statistical profiler directly to any Unity Catalog Delta table, writing **profile metrics** (null %, distinct count, min/max, quantiles) and **drift metrics** (shift vs previous window or baseline) into governed Delta tables.',
      paragraphs: [
        'A pipeline can finish with green status and zero exceptions while quietly delivering 80% nulls in `revenue_usd` because an upstream API renamed a JSON field.',
        'Lakehouse Monitoring computes quality stats incrementally (tracking only changed data via Change Data Feed when enabled) and generates a ready-made observability dashboard automatically.',
      ],
      kpis: [
        { label: 'PROFILE TABLE', value: 'Null %, Min/Max', tone: 'good', note: 'Per window & slice' },
        { label: 'DRIFT TABLE', value: 'KS / TVD / Δ%', tone: 'good', note: 'Vs baseline window' },
        { label: 'DASHBOARD', value: 'Auto-generated', tone: 'default', note: 'Zero BI setup' },
        { label: 'INCREMENTAL', value: 'CDF-backed', tone: 'good', note: 'Low compute cost' },
      ],
      code: {
        language: 'sql',
        title: 'Alert when null rate spikes above 5% on a Gold metric column',
        snippet: `SELECT
  window.start,
  column_name,
  ROUND(percent_null * 100, 2) AS null_pct,
  baseline_value
FROM finance.gold.tx_profile_metrics
WHERE column_name IN ('amount_usd', 'customer_id')
  AND percent_null > 0.05
ORDER BY window.start DESC;`,
      },
      diagram: {
        nodes: [
          { id: 'tbl', label: 'finance.gold.tx', sublabel: 'Monitored Delta table', shape: 'cylinder', tone: 'sky', x: 150, y: 245, w: 148, h: 36, definition: 'Target Unity Catalog table with Change Data Feed enabled for cheap incremental profiling.', role: 'Source table' },
          { id: 'mon', label: 'Lakehouse Monitor', sublabel: 'TimeSeries / Snapshot', shape: 'hexagon', tone: 'lavender', x: 445, y: 245, w: 158, h: 36, badge: 'AUTO STATS', badgeTone: 'lavender', definition: 'Runs scheduled serverless profiling and compares current distribution against baseline.', role: 'Statistical profiler' },
          { id: 'prof', label: 'profile_metrics', sublabel: 'Nulls, counts, quantiles', shape: 'cylinder', tone: 'sage', x: 745, y: 165, w: 148, h: 32, definition: 'Stores summary statistics per column, time window, and optional slicing key.', role: 'Health metrics table' },
          { id: 'drift', label: 'drift_metrics', sublabel: 'Δ vs prev / baseline', shape: 'cylinder', tone: 'amber', x: 745, y: 325, w: 148, h: 32, badge: 'DRIFT DETECT', badgeTone: 'amber', definition: 'Quantifies statistical shift (Wasserstein, KS, Jensen-Shannon, delta %) over time.', role: 'Anomaly table' },
        ],
        edges: [
          { id: 'e1', from: 'tbl', to: 'mon', color: 'blue', label: 'CDF deltas', packets: 3 },
          { id: 'e2', from: 'mon', to: 'prof', color: 'green', packets: 2 },
          { id: 'e3', from: 'mon', to: 'drift', color: 'amber', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Incremental table read' },
          { color: 'green', label: 'Profile stats output' },
          { color: 'amber', label: 'Drift comparison output' },
        ],
      },
    },
    {
      id: 'monitoring-practices',
      shortTitle: 'Alerting & Ops',
      stepKind: 'best-practice',
      headline: 'Monitor critical Gold tables & ML inputs—alert on business-impacting drift',
      paragraphs: [
        'Monitoring every intermediate staging table burns unnecessary DBUs and creates alert noise. Focus on high-value Silver entities, Gold business marts, and ML inference logs.',
      ],
      bestPractices: [
        'Enable `delta.enableChangeDataFeed = true` on monitored tables so refreshes scan only new commits.',
        'Pick the right profile type: **TimeSeries** (event tables), **Snapshot** (slow-changing dims), or **InferenceLog** (ML model predictions).',
        'Add **slicing expressions** (e.g., `region`, `channel`) sparingly—high-cardinality slices explode metric table size.',
        'Attach Databricks SQL Alerts directly to `profile_metrics` and `drift_metrics` routed to Slack/PagerDuty.',
      ],
      tradeoffs: [
        { option: 'Lakehouse Monitoring (Managed)', pros: 'Auto-profiles nulls/drift/quantiles with ready dashboards and CDF efficiency.', cons: 'Costs small serverless DBUs per refresh; tune schedules carefully.', whenToUse: 'Key Gold marts, shared Silver tables, and ML inference logs.' },
        { option: 'Custom SQL Assertions Only', pros: 'Very cheap and explicit pass/fail checks.', cons: 'Only catches failures you thought to write rules for—misses subtle drift.', whenToUse: 'Intermediate staging tables and narrow unit-style data tests.' },
      ],
      watchOut: 'Never slice a monitor by `user_id` or `order_id`—cardinality explosion slows profiling and makes dashboards unusable.',
      examTip: 'Remember the 3 Lakehouse Monitoring profiles: `Snapshot`, `TimeSeries`, and `InferenceLog`.',
      kpis: [
        { label: 'SLICE RULE', value: 'Low cardinality', tone: 'warn', note: 'e.g. region, tier' },
        { label: 'CDF ENABLED', value: 'Lower DBUs', tone: 'good', note: 'Incremental scans' },
        { label: 'ALERT TARGET', value: 'Gold + ML', tone: 'good', note: 'Reduce fatigue' },
        { label: 'FRESHNESS', value: 'SLA window', tone: 'default', note: 'Detect stalled jobs' },
      ],
      diagram: {
        nodes: [
          { id: 'm1', label: 'drift_metrics', sublabel: 'JS distance > 0.15', shape: 'cylinder', tone: 'amber', x: 185, y: 245, w: 146, h: 32, definition: 'Statistical drift table tracking distribution changes between windows.', role: 'Signal source' },
          { id: 'a1', label: 'SQL Alert Rule', sublabel: 'Scheduled check', shape: 'diamond', tone: 'coral', x: 465, y: 245, w: 142, h: 32, badge: 'BREACH', badgeTone: 'coral', definition: 'Evaluates threshold queries automatically on a SQL Warehouse.', role: 'Threshold gate' },
          { id: 'oncall', label: 'Slack / PagerDuty', sublabel: 'Runbook triggered', shape: 'block', tone: 'sage', x: 745, y: 245, w: 152, h: 32, definition: 'Alerts owning data team with exact column and window that drifted.', role: 'Incident response' },
        ],
        edges: [
          { id: 'e1', from: 'm1', to: 'a1', color: 'amber', packets: 2 },
          { id: 'e2', from: 'a1', to: 'oncall', color: 'red', label: 'notify', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Drift metric read' },
          { color: 'red', label: 'Actionable alert' },
        ],
      },
    },
  ],
};
