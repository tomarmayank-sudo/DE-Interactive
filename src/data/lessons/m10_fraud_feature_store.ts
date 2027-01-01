import { FullLesson } from '../../types/schema';

export const m10FraudFeatureStore: FullLesson = {
  id: 'm10-l2',
  moduleNumber: '10',
  moduleTitle: 'Large-Scale Lakehouse Systems',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Real-Time Fraud & Feature Store',
  subtitle: 'Prevent train-serve skew by syncing offline Delta features to millisecond-latency Online Tables for fraud scoring.',
  duration: '9 min',
  difficulty: 'Advanced',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How point-in-time joins eliminate future data leakage in fraud model training',
    'How Databricks Online Tables sync Delta feature tables to millisecond KV lookups',
    'How shared Unity Catalog feature definitions eliminate train-serve skew',
    'Best practices for latency budgets, fallbacks, and real-time velocity windows',
  ],
  steps: [
    {
      id: 'feature-sync',
      shortTitle: 'Offline → Online',
      stepKind: 'concept',
      headline: 'Compute features once in Delta—serve them offline for training and online in < 10 ms',
      definition:
        'A **Feature Store with Online Tables** stores canonical feature tables in Unity Catalog Delta Lake (for batch training & backfill) and continuously syncs the latest feature snapshot per entity key to a low-latency key-value Online Table for real-time model scoring.',
      paragraphs: [
        'Without a shared feature layer, data scientists compute features in Python notebooks while backend teams re-implement them in Java/Go—creating silent **train-serve skew** that ruins model accuracy.',
        'Point-in-time joins (`FeatureLookup` with `timestamp_lookup_key`) guarantee historical training labels only see feature values that actually existed *before* the fraud event.',
      ],
      kpis: [
        { label: 'ONLINE LOOKUP', value: '< 10 ms', tone: 'good', note: 'p99 KV lookup' },
        { label: 'TRAIN-SERVE SKEW', value: 'Eliminated', tone: 'good', note: 'Shared UC definition' },
        { label: 'DATA LEAKAGE', value: 'Prevented', tone: 'good', note: 'Point-in-time join' },
        { label: 'SYNC SOURCE', value: 'Delta CDF', tone: 'default', note: 'Triggered or continuous' },
      ],
      code: {
        language: 'sql',
        title: 'Compute rolling 1-hour transaction velocity feature',
        snippet: `CREATE OR REPLACE TABLE risk.features.card_velocity_1h
TBLPROPERTIES (delta.enableChangeDataFeed = true)
AS
SELECT
  card_id,
  event_ts AS feature_ts,
  COUNT(*) OVER w AS tx_count_1h,
  SUM(amount_usd) OVER w AS total_spend_1h
FROM risk.silver.card_events
WINDOW w AS (
  PARTITION BY card_id
  ORDER BY CAST(event_ts AS LONG)
  RANGE BETWEEN 3600 PRECEDING AND CURRENT ROW
);`,
      },
      diagram: {
        nodes: [
          { id: 'stream', label: 'Card Events', sublabel: 'Kafka / Streaming', shape: 'stack', tone: 'sky', x: 130, y: 245, w: 130, h: 32, definition: 'Real-time payment authorization stream.', role: 'Event source' },
          { id: 'feat', label: 'UC Feature Table', sublabel: 'Delta + CDF', shape: 'cylinder', tone: 'sage', x: 375, y: 245, w: 146, h: 36, badge: 'SOURCE OF TRUTH', badgeTone: 'sage', definition: 'Single Delta table holding historical time-series features for both training and sync.', role: 'Offline store' },
          { id: 'train', label: 'Model Training', sublabel: 'Point-in-time join', shape: 'block', tone: 'lavender', x: 645, y: 155, w: 148, h: 32, definition: 'MLflow training runs join historical labels strictly as-of event timestamp.', role: 'Batch ML consumer' },
          { id: 'online', label: 'Online Table', sublabel: 'p99 < 10 ms KV', shape: 'cylinder', tone: 'amber', x: 645, y: 330, w: 148, h: 34, badge: 'LOW LATENCY', badgeTone: 'amber', definition: 'Managed key-value replica continuously synced from Delta CDF for instant scoring.', role: 'Online store' },
          { id: 'api', label: 'Model Serving', sublabel: 'Fraud decision API', shape: 'hexagon', tone: 'coral', x: 830, y: 330, w: 120, h: 32, definition: 'Scores card authorization synchronously before payment approval.', role: 'Real-time scorer' },
        ],
        edges: [
          { id: 'e1', from: 'stream', to: 'feat', color: 'blue', label: '1h velocity', packets: 3 },
          { id: 'e2', from: 'feat', to: 'train', color: 'purple', label: 'as-of join', packets: 2 },
          { id: 'e3', from: 'feat', to: 'online', color: 'green', label: 'CDF sync', packets: 3 },
          { id: 'e4', from: 'online', to: 'api', color: 'amber', label: '<10 ms', packets: 3, speed: 'fast' },
        ],
        legend: [
          { color: 'blue', label: 'Streaming feature compute' },
          { color: 'purple', label: 'Offline point-in-time train' },
          { color: 'green', label: 'Delta CDF online sync' },
          { color: 'amber', label: 'Sub-10ms API lookup' },
        ],
      },
    },
    {
      id: 'fraud-best-practices',
      shortTitle: 'Best Practices',
      stepKind: 'best-practice',
      headline: 'Separate precomputed features from on-demand request features',
      paragraphs: [
        'Use Online Tables for historical aggregations (`tx_count_30d`, `avg_spend_7d`) and on-demand Feature Functions for request-time signals (`current_amount / avg_spend_7d`).',
      ],
      bestPractices: [
        'Always enable `delta.enableChangeDataFeed = true` on source feature tables feeding Online Tables.',
        'Use **Unity Catalog primary keys** on feature tables (`CONSTRAINT pk PRIMARY KEY (card_id, feature_ts)`).',
        'Design a **safe fallback rule engine** if the scoring API or online store times out during payment checkout.',
        'Track feature freshness lag and prediction drift with Lakehouse Monitoring (`InferenceLog`).',
      ],
      tradeoffs: [
        { option: 'Databricks Online Tables (Managed KV)', pros: 'Sub-10 ms lookups, zero sync ETL, governed by Unity Catalog.', cons: 'Best for precomputed/triggered or near-real-time features.', whenToUse: 'Standard real-time fraud scoring, personalization, and recommendations.' },
        { option: 'On-Demand Request Functions', pros: 'Zero staleness—computes ratios from live checkout payload.', cons: 'Cannot scan multi-day history without an Online Table.', whenToUse: 'Combining live request fields with precomputed Online Table stats.' },
      ],
      watchOut: 'Joining a fraud label with the *latest* feature value instead of a point-in-time join leaks future chargebacks into training—producing fake 99% AUC that fails immediately in prod.',
      examTip: 'Databricks Feature Engineering in Unity Catalog uses `timestamp_lookup_key` to perform automatic AS-OF point-in-time joins.',
      kpis: [
        { label: 'FALLBACK', value: 'Rule engine', tone: 'warn', note: 'Never block checkout' },
        { label: 'PK CONSTRAINT', value: 'Required', tone: 'good', note: 'For Feature Store' },
        { label: 'MONITORING', value: 'InferenceLog', tone: 'good', note: 'Live drift check' },
        { label: 'ON-DEMAND', value: 'UC Functions', tone: 'default', note: 'Request-time ratios' },
      ],
      diagram: {
        nodes: [
          { id: 'req', label: 'Payment Request', sublabel: 'amount = $4,900', shape: 'block', tone: 'sky', x: 175, y: 245, w: 146, h: 32, definition: 'Live authorization payload arriving with card_id and current amount.', role: 'API request' },
          { id: 'fn', label: 'On-Demand Feature', sublabel: 'ratio = amt / avg_30d', shape: 'hexagon', tone: 'lavender', x: 465, y: 245, w: 158, h: 34, badge: 'UC FUNCTION', badgeTone: 'lavender', definition: 'Combines live request payload with synced Online Table stats safely.', role: 'Real-time feature' },
          { id: 'dec', label: 'Allow / Challenge', sublabel: 'Fallback if > 50 ms', shape: 'diamond', tone: 'sage', x: 745, y: 245, w: 148, h: 34, definition: 'Returns fraud score within strict checkout SLA.', role: 'Decision gate' },
        ],
        edges: [
          { id: 'e1', from: 'req', to: 'fn', color: 'blue', packets: 2 },
          { id: 'e2', from: 'fn', to: 'dec', color: 'green', label: 'score', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Live request context' },
          { color: 'green', label: 'Scored fraud decision' },
        ],
      },
    },
  ],
};
