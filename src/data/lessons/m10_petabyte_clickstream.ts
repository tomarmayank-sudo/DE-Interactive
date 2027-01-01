import { FullLesson } from '../../types/schema';

export const m10PetabyteClickstream: FullLesson = {
  id: 'm10-l1',
  moduleNumber: '10',
  moduleTitle: 'Large-Scale Lakehouse Systems',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Petabyte Clickstream Architecture',
  subtitle: 'Architect ingestion, Liquid-Clustered storage, and sub-second rollups for 10M web/mobile events per second.',
  duration: '10 min',
  difficulty: 'Advanced',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How to size Kafka partitions and Spark micro-batches for 10M events/sec',
    'How Liquid Clustering prevents small-file and skew explosions on petabyte tables',
    'Why tiered Gold rollups keep executive dashboards sub-second at massive scale',
    'FinOps levers to keep petabyte clickstream DBU and storage bills predictable',
  ],
  steps: [
    {
      id: 'clickstream-pipeline',
      shortTitle: 'End-to-End Flow',
      stepKind: 'process',
      headline: 'Handle 10M events/sec from edge collectors to sub-second BI rollups',
      definition:
        'A **Petabyte Clickstream Lakehouse** decouples bursty edge traffic through partitioned Kafka/Event Hubs, ingests continuously into compressed Bronze Delta tables, deduplicates and sessionizes in Silver using watermarks, and serves sub-second Gold rollups.',
      paragraphs: [
        'At 10M events/sec (~500 bytes raw JSON ≈ 5 GB/s peak, ~430 TB/day uncompressed), naive ingestion immediately hits three walls: small files, hot-tenant skew, and unbounded streaming state.',
        'Combining **Liquid Clustering**, **RocksDB state store**, **Predictive Optimization**, and **Materialized View rollups** solves all three cleanly.',
      ],
      processSteps: [
        'Edge SDKs batch events into HTTP collectors → publish to partitioned Kafka topics.',
        'Structured Streaming reads in 30–60 s micro-batches into **Bronze** Delta (Zstd-compressed Parquet).',
        'Silver applies **watermark deduplication** (e.g., 15 min) + device/user enrichment + Liquid Clustering on `(event_date, tenant_id)`.',
        'Gold Materialized Views pre-aggregate 1-minute / hourly funnels served by Serverless SQL Warehouses.',
      ],
      kpis: [
        { label: 'INGEST RATE', value: '10M evt/s', tone: 'default', note: 'Peak burst' },
        { label: 'COMPRESSED SIZE', value: '~65 TB/day', tone: 'good', note: 'Zstd Parquet' },
        { label: 'GOLD LATENCY', value: '< 800 ms', tone: 'good', note: 'Serverless SQL' },
        { label: 'CLUSTER KEY', value: '(date, tenant)', tone: 'good', note: 'Liquid Clustering' },
      ],
      code: {
        language: 'sql',
        title: 'Liquid-Clustered petabyte clickstream table with deletion vectors',
        snippet: `CREATE TABLE telemetry.silver.clicks (
  event_id STRING,
  event_date DATE,
  event_ts TIMESTAMP,
  tenant_id STRING,
  user_id STRING,
  page_url STRING,
  device_type STRING
)
USING DELTA
CLUSTER BY (event_date, tenant_id)
TBLPROPERTIES (
  'delta.enableDeletionVectors' = 'true',
  'delta.autoOptimize.optimizeWrite' = 'true'
);`,
      },
      diagram: {
        nodes: [
          { id: 'edge', label: 'Edge Collectors', sublabel: '10M evt/s HTTP', shape: 'block', tone: 'sky', x: 115, y: 245, w: 126, h: 32, definition: 'Autoscaled edge ingress batching web/mobile beacon payloads.', role: 'Traffic ingress' },
          { id: 'kafka', label: 'Kafka Cluster', sublabel: '256+ partitions', shape: 'stack', tone: 'amber', x: 300, y: 245, w: 130, h: 32, badge: 'BACKPRESSURE', badgeTone: 'amber', definition: 'Absorbs traffic spikes with durable retention for replay.', role: 'Ingestion buffer' },
          { id: 'bronze', label: 'Bronze Delta', sublabel: 'Raw Zstd append', shape: 'cylinder', tone: 'sky', x: 485, y: 165, w: 132, h: 32, definition: 'Immutable compressed event archive for replay and ML backfill.', role: 'Raw archive' },
          { id: 'silver', label: 'Silver Delta', sublabel: 'Deduped + Liquid', shape: 'cylinder', tone: 'sage', x: 645, y: 245, w: 136, h: 34, badge: 'ROCKSDB STATE', badgeTone: 'sage', definition: 'Watermark-bounded dedup + session enrichment stored with Liquid Clustering.', role: 'Trusted events' },
          { id: 'gold', label: 'Gold Rollups', sublabel: 'Hourly funnel MVs', shape: 'cylinder', tone: 'lavender', x: 820, y: 245, w: 128, h: 34, badge: '< 800 ms BI', badgeTone: 'lavender', definition: 'Pre-aggregated Materialized Views serving BI & executive dashboards cheaply.', role: 'Serving layer' },
        ],
        edges: [
          { id: 'e1', from: 'edge', to: 'kafka', color: 'blue', packets: 3, speed: 'fast' },
          { id: 'e2', from: 'kafka', to: 'bronze', color: 'amber', packets: 3, speed: 'fast' },
          { id: 'e3', from: 'bronze', to: 'silver', color: 'green', label: 'dedupe', packets: 3 },
          { id: 'e4', from: 'silver', to: 'gold', color: 'purple', label: 'MV rollup', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Edge beacon stream' },
          { color: 'amber', label: 'Kafka micro-batch' },
          { color: 'green', label: 'Deduplicated Silver' },
          { color: 'purple', label: 'Pre-aggregated Gold' },
        ],
      },
    },
    {
      id: 'clickstream-tradeoffs',
      shortTitle: 'Scale Trade-offs',
      stepKind: 'tradeoff',
      headline: 'Balance freshness, state memory, and petabyte storage cost',
      paragraphs: [
        'Every order of magnitude in scale forces deliberate architectural trade-offs—especially around micro-batch trigger intervals and retention tiers.',
      ],
      tradeoffs: [
        {
          option: '60 s Micro-Batch (Recommended)',
          pros: 'Larger Parquet files, 3–5× lower DBU cost, handles huge bursts smoothly.',
          cons: 'Data appears ~1 minute behind live events.',
          whenToUse: 'Product analytics, funnels, attribution, marketing dashboards.',
        },
        {
          option: '1–5 s Near-Real-Time Trigger',
          pros: 'Fresh operational dashboards and instant alerting.',
          cons: 'Creates far more small files needing aggressive compaction + higher DBU spend.',
          whenToUse: 'Live fraud scoring, operational outage monitors, active personalization.',
        },
      ],
      bestPractices: [
        'Enable the **RocksDB State Store** for streaming `dropDuplicatesWithinWatermark` at millions of keys/sec.',
        'Use **Zstd compression** for Bronze archives—saves ~25–35% object storage cost vs Snappy.',
        'Tier cold raw Bronze data past 90 days into Glacier/Archive storage while keeping Gold rollups hot indefinitely.',
        'Use **Liquid Clustering** instead of multi-level Hive partitions (`date/hour/tenant`) to eliminate tiny-file blowups.',
      ],
      kpis: [
        { label: 'STATE STORE', value: 'RocksDB', tone: 'good', note: 'Disk-backed off-heap' },
        { label: 'STORAGE SAVING', value: '-30%', tone: 'good', note: 'Zstd vs Snappy' },
        { label: 'BI STRATEGY', value: 'Gold MVs', tone: 'good', note: 'Never scan raw PB' },
        { label: 'COMPACTION', value: 'Predictive Opt', tone: 'good', note: 'Zero cron scripts' },
      ],
      diagram: {
        nodes: [
          { id: 'raw', label: 'Raw Events (430 TB/d)', sublabel: 'Hot 30d → Cold Archive', shape: 'stack', tone: 'amber', x: 205, y: 245, w: 162, h: 34, definition: 'Lifecycle policy moves aging Bronze Parquet to cheaper archival tiers.', role: 'Cost tiering' },
          { id: 'opt', label: 'Predictive Optimize', sublabel: 'Auto-compact + cluster', shape: 'hexagon', tone: 'sage', x: 485, y: 245, w: 158, h: 36, badge: 'CONTINUOUS', badgeTone: 'sage', definition: 'Keeps Liquid-Clustered Silver layout healthy without manual tuning.', role: 'Self-healing storage' },
          { id: 'sql', label: 'Serverless SQL', sublabel: 'Autoscaling Photon BI', shape: 'block', tone: 'lavender', x: 755, y: 245, w: 150, h: 34, definition: 'Scales instantly during morning dashboard bursts and shuts down when idle.', role: 'Elastic serving' },
        ],
        edges: [
          { id: 'e1', from: 'raw', to: 'opt', color: 'amber', packets: 2 },
          { id: 'e2', from: 'opt', to: 'sql', color: 'green', label: '99% skip', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Lifecycle-tiered raw data' },
          { color: 'green', label: 'Clustered fast scans' },
        ],
      },
    },
  ],
};
