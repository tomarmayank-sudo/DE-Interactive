import { FullLesson } from '../../types/schema';

export const m04KafkaCdcApplyChanges: FullLesson = {
  id: 'm04-l4',
  moduleNumber: '04',
  moduleTitle: 'Ingestion & Streaming',
  lessonNumber: 4,
  totalInModule: 4,
  title: 'Kafka & CDC with APPLY CHANGES',
  subtitle: 'Turn database change feeds from Kafka and Debezium into idempotent SCD Type 1 and Type 2 Delta tables.',
  duration: '10 min',
  difficulty: 'Advanced',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How CDC capture tools (Debezium, DMS, Lakeflow Connect) emit c/u/d change events',
    'How Kafka partitions map to Spark Structured Streaming tasks',
    'How APPLY CHANGES INTO handles out-of-order updates and deletes declaratively',
    'Trade-offs between manual MERGE INTO and declarative AUTO CDC',
    'Production best practices for checkpoints, schema evolution, and SCD Type 2 keys',
  ],
  steps: [
    {
      id: 'cdc-capture',
      shortTitle: 'CDC Feed',
      stepKind: 'concept',
      headline: 'Stream database row changes instead of re-reading full tables',
      definition:
        '**Change Data Capture (CDC)** records every `INSERT` (`c`), `UPDATE` (`u`), and `DELETE` (`d`) committed to an OLTP write-ahead log (WAL/binlog) and publishes ordered change envelopes to Kafka or cloud storage.',
      paragraphs: [
        'Full nightly table extracts break down once OLTP tables reach hundreds of millions of rows and put heavy read load on production databases.',
        'With log-based CDC (Debezium, AWS DMS, or Databricks Lakeflow Connect), each committed change becomes a lightweight event carrying the operation type, sequence timestamp, and before/after row payload.',
      ],
      processSteps: [
        'OLTP database commits row mutation to its WAL / binlog.',
        'CDC connector tails the log with near-zero query load on source tables.',
        'Events are keyed by primary key and published to a Kafka topic.',
        'Databricks Structured Streaming reads micro-batches and lands raw JSON envelopes in Bronze.',
      ],
      keyInsight: 'Keying Kafka messages by primary key ensures updates for the same row stay in the same partition.',
      kpis: [
        { label: 'SOURCE LOAD', value: '< 2%', tone: 'good', note: 'Log tailing only' },
        { label: 'CDC LATENCY', value: '1–5 s', tone: 'good', note: 'End to end' },
        { label: 'BYTES MOVED', value: '0.4%', tone: 'good', note: 'Deltas vs full copy' },
        { label: 'OPS SUPPORTED', value: 'c / u / d', tone: 'default', note: 'Insert, update, delete' },
      ],
      code: {
        language: 'python',
        title: 'Read Kafka CDC topic into Bronze Delta',
        snippet: `raw_cdc = (spark.readStream
  .format("kafka")
  .option("kafka.bootstrap.servers", broker_url)
  .option("subscribe", "prod.postgres.customers")
  .option("startingOffsets", "earliest")
  .load())

(raw_cdc.selectExpr("CAST(key AS STRING) AS pk",
                    "CAST(value AS STRING) AS payload",
                    "topic", "partition", "offset", "timestamp")
  .writeStream
  .option("checkpointLocation", "/Volumes/ops/chk/cdc_customers_bronze")
  .trigger(availableNow=True)
  .toTable("crm.bronze.cdc_customers"))`,
      },
      diagram: {
        nodes: [
          {
            id: 'oltp', label: 'Postgres WAL', sublabel: 'binlog / logical', shape: 'cylinder', tone: 'sky', x: 145, y: 245, w: 128, h: 34, badge: 'OLTP', badgeTone: 'sky',
            definition: 'The transactional database Write-Ahead Log captures every committed change atomically.',
            description: 'Log-based CDC avoids polling SQL queries and captures hard deletes that updated_at polling misses.',
            role: 'System-of-record source',
            specs: 'PostgreSQL logical replication / MySQL binlog / SQL Server CDC',
            codeExamples: [{ language: 'sql', title: 'Check replication slot', snippet: 'SELECT slot_name, active FROM pg_replication_slots;' }],
            alternatives: [{ title: 'Watermark timestamp polling', whenToUse: 'Small tables without CDC access', tradeOff: 'Misses hard deletes and adds read load to OLTP.' }],
            relatedConcepts: ['WAL', 'Debezium', 'Lakeflow Connect'],
          },
          {
            id: 'kafka', label: 'Kafka Topic', sublabel: '16 partitions', shape: 'stack', tone: 'amber', x: 400, y: 245, w: 136, h: 32, badge: 'KEY = PK', badgeTone: 'amber',
            definition: 'Durable distributed log buffering CDC events with per-partition ordering guarantees.',
            description: 'Spark creates one task per Kafka partition per micro-batch. Retention lets you replay events if downstream jobs fail.',
            role: 'Decoupled streaming buffer',
            specs: 'Partition by primary key · 7–30 day retention',
            codeExamples: [{ language: 'python', title: 'Throttle micro-batch size', snippet: '.option("maxOffsetsPerTrigger", 500000)' }],
            alternatives: [{ title: 'Cloud files / Auto Loader', whenToUse: 'No Kafka cluster needed', tradeOff: 'Slightly higher latency (seconds-minutes), far lower ops cost.' }],
            relatedConcepts: ['Kafka', 'partitions', 'retention'],
          },
          {
            id: 'bronze', label: 'Bronze Delta', sublabel: 'Append-only envelopes', shape: 'cylinder', tone: 'sage', x: 695, y: 245, w: 148, h: 36, badge: 'IMMUTABLE', badgeTone: 'sage',
            definition: 'Raw append-only Delta table storing every CDC envelope untouched for audit and replay.',
            description: 'Always preserve topic, partition, offset, and raw JSON string before parsing.',
            role: 'Durable Lakehouse landing layer',
            specs: 'Delta Lake · append-only · schema intact',
            codeExamples: [{ language: 'sql', title: 'Inspect raw CDC op codes', snippet: "SELECT get_json_object(payload, '$.op') AS op, COUNT(*) FROM crm.bronze.cdc_customers GROUP BY 1;" }],
            relatedConcepts: ['Bronze', 'replay', 'audit'],
          },
        ],
        edges: [
          { id: 'e1', from: 'oltp', to: 'kafka', color: 'blue', label: 'c / u / d', packets: 3 },
          { id: 'e2', from: 'kafka', to: 'bronze', color: 'green', label: 'readStream', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'WAL change events' },
          { color: 'green', label: 'Micro-batch append' },
        ],
      },
    },
    {
      id: 'apply-changes-scd2',
      shortTitle: 'APPLY CHANGES',
      stepKind: 'process',
      headline: 'Materialize out-of-order CDC streams declaratively as SCD Type 2',
      definition:
        '`APPLY CHANGES INTO` (AUTO CDC in Lakeflow Declarative Pipelines / DLT) automatically deduplicates, orders late-arriving changes via `SEQUENCE BY`, handles deletes, and maintains SCD Type 1 or Type 2 history.',
      paragraphs: [
        'Writing manual `foreachBatch` + `MERGE INTO` logic for CDC is notoriously error-prone when duplicate offsets, deletes, or out-of-order retries arrive in the same batch.',
        'Declarative AUTO CDC manages the state machine for you: it picks the latest sequence per key, sets `__START_AT` and `__END_AT` windows for SCD Type 2, and tracks tombstones automatically.',
      ],
      processSteps: [
        'Parse Debezium JSON envelope into typed columns plus `op` and `updated_at`.',
        'Declare a target Streaming Table (`CREATE OR REFRESH STREAMING TABLE`).',
        'Run `APPLY CHANGES INTO` specifying `KEYS`, `APPLY AS DELETE WHEN`, and `SEQUENCE BY`.',
        'Choose `STORED AS SCD TYPE 1` (overwrite current) or `STORED AS SCD TYPE 2` (full history).',
      ],
      keyInsight: 'Never write hand-rolled SCD2 MERGE state machines for streaming CDC when `APPLY CHANGES INTO` handles out-of-order events natively.',
      watchOut: 'Always use a monotonically increasing source sequence column (e.g., LSN or source commit timestamp), never ingestion arrival time.',
      kpis: [
        { label: 'ORDERING', value: 'SEQUENCE BY', tone: 'good', note: 'Handles late events' },
        { label: 'HISTORY MODE', value: 'SCD Type 1 / 2', tone: 'default', note: '__START_AT / __END_AT' },
        { label: 'HARD DELETES', value: 'Tracked', tone: 'good', note: 'APPLY AS DELETE' },
        { label: 'BOILERPLATE', value: '-80%', tone: 'good', note: 'Declarative SQL' },
      ],
      code: {
        language: 'sql',
        title: 'Declarative SCD Type 2 CDC pipeline in DLT / Lakeflow',
        snippet: `CREATE OR REFRESH STREAMING TABLE crm.silver.customers_scd2;

APPLY CHANGES INTO crm.silver.customers_scd2
FROM STREAM(crm.bronze.cdc_customers_parsed)
KEYS (customer_id)
APPLY AS DELETE WHEN op = 'd'
SEQUENCE BY source_lsn
COLUMNS * EXCEPT (op, source_lsn)
STORED AS SCD TYPE 2
TRACK HISTORY ON email, tier, region;`,
      },
      diagram: {
        nodes: [
          {
            id: 'src', label: 'Parsed Stream', sublabel: 'op, lsn, fields', shape: 'stack', tone: 'sky', x: 155, y: 245, w: 136, h: 32,
            definition: 'Typed streaming view extracted from raw Bronze JSON envelopes.',
            role: 'Input change stream',
            specs: 'op IN (c, u, d), source_lsn, primary key',
            relatedConcepts: ['STREAM()', 'JSON parsing'],
          },
          {
            id: 'engine', label: 'AUTO CDC Engine', sublabel: 'Order + Dedupe', shape: 'hexagon', tone: 'lavender', x: 445, y: 245, w: 154, h: 36, badge: 'SEQUENCE BY', badgeTone: 'lavender',
            definition: 'Managed Lakeflow engine that resolves out-of-order updates and tombstones.',
            description: 'Uses hidden state to compare incoming sequence values against previously committed versions and update active SCD2 windows.',
            role: 'Stateful CDC reconciler',
            specs: 'Handles late updates, replays, and deletes',
            codeExamples: [{ language: 'sql', title: 'SCD Type 1 variant', snippet: 'STORED AS SCD TYPE 1' }],
            alternatives: [{ title: 'foreachBatch + MERGE', whenToUse: 'Custom multi-table fanout outside DLT', tradeOff: 'Full control but you must deduplicate keys inside every micro-batch yourself.' }],
            relatedConcepts: ['AUTO CDC', 'SCD Type 2', 'tombstones'],
          },
          {
            id: 'silver', label: 'Silver SCD2 Table', sublabel: '__START_AT / __END_AT', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 152, h: 36, badge: 'CURRENT + HIST', badgeTone: 'sage',
            definition: 'Governed Delta table containing both historical versions and active rows (`__END_AT IS NULL`).',
            role: 'Trusted analytical dimension',
            specs: 'Filter __END_AT IS NULL for current snapshot',
            codeExamples: [{ language: 'sql', title: 'Query active rows only', snippet: 'SELECT * FROM crm.silver.customers_scd2 WHERE __END_AT IS NULL;' }],
            relatedConcepts: ['Silver', 'SCD Type 2', 'point-in-time joins'],
          },
        ],
        edges: [
          { id: 'e1', from: 'src', to: 'engine', color: 'blue', label: 'out-of-order', packets: 3 },
          { id: 'e2', from: 'engine', to: 'silver', color: 'green', label: 'SCD2 upsert', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Unordered CDC stream' },
          { color: 'green', label: 'Ordered SCD2 history' },
        ],
      },
    },
    {
      id: 'cdc-tradeoffs',
      shortTitle: 'Trade-offs',
      stepKind: 'tradeoff',
      headline: 'Choose the right CDC pattern for latency, complexity, and cost',
      paragraphs: [
        'Not every table needs sub-second Kafka streaming. Match the ingestion pattern to business freshness SLAs and operational maturity.',
      ],
      tradeoffs: [
        {
          option: 'Lakeflow Connect (Managed CDC)',
          pros: 'Zero Kafka ops, native incremental snapshots, managed schema evolution.',
          cons: 'Available for supported connectors (Salesforce, Workday, Postgres, SQL Server, Oracle).',
          whenToUse: 'Enterprise SaaS or relational databases supported natively on Databricks.',
        },
        {
          option: 'Kafka + Debezium + APPLY CHANGES',
          pros: 'Sub-second decoupling, multi-consumer fanout, declarative SCD1/SCD2.',
          cons: 'Requires operating Kafka/Connect and sizing checkpoint retention.',
          whenToUse: 'High-throughput event backbones already feeding microservices and analytics.',
        },
        {
          option: 'foreachBatch + Manual MERGE INTO',
          pros: 'Runs on standard Jobs compute with arbitrary custom SQL/Python logic.',
          cons: 'Must manually deduplicate keys, order sequences, and handle late deletes.',
          whenToUse: 'Non-DLT pipelines or bespoke multi-target atomic update logic.',
        },
      ],
      bestPractices: [
        'Always land raw CDC envelopes in append-only Bronze before applying `APPLY CHANGES`.',
        'Set Kafka `retention.ms` longer than your worst-case pipeline outage window (minimum 7 days).',
        'Use `TRACK HISTORY ON` in SCD Type 2 to avoid bloating history with noisy metadata columns.',
        'Monitor Kafka consumer lag and `dropped_records` metrics in Lakehouse event logs.',
      ],
      examTip: 'Databricks Pro exam favorite: `APPLY CHANGES INTO` requires a `STREAM(...)` source and a `SEQUENCE BY` column to resolve out-of-order CDC records.',
      kpis: [
        { label: 'DEDUPLICATION', value: 'Mandatory', tone: 'warn', note: 'Before manual MERGE' },
        { label: 'REPLAY WINDOW', value: '≥ 7 days', tone: 'good', note: 'Kafka retention' },
        { label: 'TRACK HISTORY', value: 'Explicit cols', tone: 'good', note: 'Avoid noisy updates' },
        { label: 'IDEMPOTENCY', value: 'LSN / Seq', tone: 'good', note: 'Safe retries' },
      ],
      diagram: {
        nodes: [
          { id: 'c1', label: 'Lakeflow Connect', sublabel: 'Managed CDC', shape: 'block', tone: 'sage', x: 185, y: 155, w: 152, h: 32, badge: 'LOWEST OPS', badgeTone: 'sage', definition: 'Turnkey managed ingestion connectors built into Databricks.', role: 'Zero-infra CDC' },
          { id: 'c2', label: 'Kafka + AUTO CDC', sublabel: 'Declarative DLT', shape: 'hexagon', tone: 'lavender', x: 460, y: 245, w: 158, h: 34, badge: 'BEST BALANCE', badgeTone: 'lavender', definition: 'Event backbone paired with declarative SCD1/SCD2 materialization.', role: 'Multi-consumer CDC' },
          { id: 'c3', label: 'Manual MERGE', sublabel: 'foreachBatch', shape: 'block', tone: 'amber', x: 735, y: 335, w: 152, h: 32, badge: 'MAX CONTROL', badgeTone: 'amber', definition: 'Custom Spark batch/streaming merge logic on standard compute.', role: 'Bespoke CDC logic' },
        ],
        edges: [
          { id: 'e1', from: 'c1', to: 'c2', color: 'green', dashed: true, label: 'more scale', packets: 1 },
          { id: 'e2', from: 'c2', to: 'c3', color: 'amber', dashed: true, label: 'custom logic', packets: 1 },
        ],
        legend: [
          { color: 'green', label: 'Managed → flexible' },
          { color: 'amber', label: 'Higher engineering control' },
        ],
      },
    },
  ],
};
