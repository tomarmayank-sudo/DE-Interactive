import { LessonTradeoff } from '../../types/schema';

export interface LessonGuideSupplement {
  definition: string;
  processSteps: string[];
  tradeoffs: LessonTradeoff[];
  bestPractices: string[];
  watchOut?: string;
}

/**
 * Curated structured study supplements (Definition, Step-by-Step Process,
 * Trade-offs & Alternatives, Best Practices) merged into the 26 legacy lessons
 * so ALL 40/40 lessons provide complete, uniform Databricks DE coverage.
 */
export const LESSON_GUIDES: Record<string, LessonGuideSupplement> = {
  'm01-l1': {
    definition:
      '**OLTP** (Online Transaction Processing) handles fast, concurrent single-row reads and writes using row-oriented storage. **OLAP** (Online Analytical Processing) aggregates millions to billions of rows across a few columns using columnar storage.',
    processSteps: [
      'Application writes individual normalized transactions into an OLTP store (Postgres/MySQL).',
      'CDC or batch ingestion extracts committed changes to cloud object storage.',
      'Databricks converts rows into columnar Delta/Parquet files for vectorized OLAP scans.',
      'Analysts run heavy aggregations against Lakehouse SQL Warehouses with zero OLTP impact.',
    ],
    tradeoffs: [
      { option: 'OLTP Row Store', pros: 'Sub-millisecond point lookups, ACID row locks.', cons: 'Full-table analytical scans choke CPU & I/O.', whenToUse: 'Checkout, auth, payments, operational APIs.' },
      { option: 'OLAP Columnar Lakehouse', pros: 'Reads only selected columns, 10× compression, MPP scale.', cons: 'Higher write latency than single-row B-tree updates.', whenToUse: 'BI dashboards, ML features, historical aggregations.' },
    ],
    bestPractices: [
      'Never run heavy BI dashboards directly against your primary production OLTP database.',
      'Decouple operational writes from analytical reads via CDC or incremental micro-batches.',
      'Always prune unused columns in `SELECT` queries so columnar readers skip unnecessary I/O.',
    ],
    watchOut: 'Using `SELECT *` on a 200-column Parquet table throws away columnar pruning and multiplies scan cost.',
  },
  'm01-l2': {
    definition:
      'A **Star Schema** models quantitative events in a central **Fact** table joined to descriptive **Dimension** tables. **SCD Type 2** preserves full historical attribute changes by inserting a new versioned row with effective dates and `is_current` flag.',
    processSteps: [
      'Define the exact **grain** of your Fact table (e.g., one row per order line item).',
      'Extract descriptive entities (`dim_customer`, `dim_product`, `dim_date`) with surrogate keys.',
      'On incoming dimension updates, detect attribute drift via hash/equality comparison.',
      'Expire the previous SCD2 row (`end_date = now, is_current = false`) and insert the new active row.',
    ],
    tradeoffs: [
      { option: 'SCD Type 1 (Overwrite)', pros: 'Simple, tiny storage, always shows latest attribute.', cons: 'Loses historical truth when a customer moves regions.', whenToUse: 'Typo fixes or non-historical attributes.' },
      { option: 'SCD Type 2 (History Rows)', pros: 'Accurate point-in-time historical reporting & audits.', cons: 'Larger table size; joins must filter date range or `is_current`.', whenToUse: 'Customer tiers, pricing, org hierarchies, regulated domains.' },
    ],
    bestPractices: [
      'Always document the Fact grain before writing a single join.',
      'Prefer **Star Schema** over deeply normalized Snowflake schemas for faster BI queries with fewer shuffles.',
      'In Databricks DLT/Lakeflow, use `APPLY CHANGES INTO ... STORED AS SCD TYPE 2` instead of hand-coding SCD2 merges.',
    ],
  },
  'm01-l3': {
    definition:
      '**Apache Parquet** is an open-source columnar file format storing data in **row groups**, **column chunks**, and **pages**, complete with min/max/null statistics in the footer for predicate pushdown and data skipping.',
    processSteps: [
      'Write batches into Parquet row groups (typically 128 MB–1 GB in Delta tables).',
      'Encode each column independently using Dictionary, Run-Length (RLE), or Delta encoding.',
      'Compress encoded pages with Snappy (fast) or Zstd (smaller storage).',
      'At query time, read the footer first to skip entire row groups outside your `WHERE` predicate.',
    ],
    tradeoffs: [
      { option: 'CSV / JSON (Row Text)', pros: 'Human-readable, easy for raw landing & debugging.', cons: 'No schema, no stats, 5–10× larger, slow string parsing.', whenToUse: 'External vendor drops in Bronze landing only.' },
      { option: 'Parquet (Columnar Binary)', pros: 'Schema-typed, strong compression, predicate pushdown, SIMD-friendly.', cons: 'Immutable—updates require rewriting files or Delta Deletion Vectors.', whenToUse: 'All analytical Silver/Gold tables in the Lakehouse.' },
    ],
    bestPractices: [
      'Convert raw JSON/CSV to Delta/Parquet immediately upon landing in Bronze or Silver.',
      'Put high-selectivity filter columns early in Liquid Clustering keys so Parquet min/max stats stay tight.',
      'Target 128 MB–1 GB Parquet files—never store millions of 10 KB files.',
    ],
  },
  'm01-l4': {
    definition:
      'A **Data Lakehouse** unifies the low-cost, open cloud object storage and unstructured ML support of a **Data Lake** with the ACID transactions, schema enforcement, governance, and fast SQL performance of a **Data Warehouse**.',
    processSteps: [
      'Store all structured, semi-structured, and unstructured data on S3/ADLS/GCS once.',
      'Add a transactional metadata layer (**Delta Lake** / Iceberg via UniForm) over Parquet.',
      'Layer centralized RBAC, lineage, and auditing with **Unity Catalog**.',
      'Serve BI SQL, Spark ETL, streaming, and AI/ML workloads from the exact same tables.',
    ],
    tradeoffs: [
      { option: 'Traditional Data Warehouse', pros: 'Mature BI SQL and ACID out of the box.', cons: 'Proprietary storage, high cost, weak streaming & unstructured ML support.', whenToUse: 'Pure small-scale SQL BI shops.' },
      { option: 'Raw Data Lake', pros: 'Cheap object storage, open formats, handles any file type.', cons: 'No ACID, broken partial writes, data swamps, poor BI speed.', whenToUse: 'Cold archival landing zones.' },
      { option: 'Data Lakehouse (Databricks)', pros: 'Single copy for BI + Streaming + ML, ACID, open Parquet/Delta.', cons: 'Requires good layout/governance discipline (Liquid Clustering, UC).', whenToUse: 'Modern unified analytics, streaming, and AI platforms.' },
    ],
    bestPractices: [
      'Avoid copying data out of the Lakehouse into separate BI extracts unless latency requires an Online Table.',
      'Use open formats (Delta with UniForm Iceberg metadata) to avoid vendor lock-in.',
    ],
  },
  'm02-l1': {
    definition:
      'Spark runs a **Driver** JVM that converts your code into a **DAG** of stages and schedules parallel **Tasks** onto **Executor** JVM core slots running on worker nodes.',
    processSteps: [
      'Action triggers the Driver to analyze DataFrame lineage via Catalyst.',
      'Driver splits the DAG into stages at wide shuffle boundaries.',
      'Driver dispatches one task per input partition to free Executor core slots.',
      'Executors process tasks in parallel waves until all partitions complete.',
    ],
    tradeoffs: [
      { option: 'Scale Up (Larger Nodes)', pros: 'Less network shuffle overhead, more RAM per JVM.', cons: 'Too large (> 64 GB heap) risks long JVM GC pauses unless using Photon.', whenToUse: 'Memory-heavy joins or disk spills.' },
      { option: 'Scale Out (More Workers)', pros: 'Higher total core parallelism for embarrassingly parallel scans.', cons: 'More cross-node network traffic on wide shuffles.', whenToUse: 'CPU-bound narrow transforms or large scans.' },
    ],
    bestPractices: [
      'Never call `.collect()` on a huge DataFrame—it pulls all executor data onto the Driver and triggers Driver OOM.',
      'Aim for 2–4× as many partitions as total cluster core slots for smooth work balancing.',
    ],
  },
  'm02-l2': {
    definition:
      '**Lazy evaluation** defers computation on transformations (`select`, `filter`, `join`) until an **Action** (`write`, `count`, `show`) is invoked. **Narrow** dependencies keep data local; **Wide** dependencies require a network shuffle.',
    processSteps: [
      'Chain transformations (`filter`, `withColumn`, `select`) to build an execution plan with zero I/O.',
      'Catalyst optimizes the full plan globally (pushing filters down before joins).',
      'Action fires execution across narrow pipelined stages until a wide dependency hits.',
      'Wide boundary writes shuffle files to local disk and triggers the next stage.',
    ],
    tradeoffs: [
      { option: 'Narrow Transforms (map, filter)', pros: 'Pipelined in memory, zero network traffic.', cons: 'Cannot aggregate or join across keys.', whenToUse: 'Apply as early as possible to shrink row & column counts.' },
      { option: 'Wide Transforms (groupBy, join)', pros: 'Enables global aggregations and joins.', cons: 'Disk + network shuffle cost; vulnerable to key skew.', whenToUse: 'Only after aggressive filtering and projection.' },
    ],
    bestPractices: [
      'Always push `filter()` and `select()` *before* `groupBy()` or `join()`.',
      'Avoid calling multiple actions (`.count()`, `.show()`, `.write()`) on the same uncached heavy DataFrame—each action recomputes the DAG.',
    ],
  },
  'm02-l3': {
    definition:
      'A **Shuffle** redistributes rows across executors by key hash. **Data Skew** happens when a few hot keys dominate a partition, causing a 199/200 straggler task. **AQE** (Adaptive Query Execution) re-optimizes shuffle plans dynamically at runtime using real byte counts.',
    processSteps: [
      'Stage 1 map tasks write hash-bucketed shuffle files to local disk.',
      'AQE inspects exact post-map partition byte sizes before Stage 2 starts.',
      'AQE coalesces tiny partitions and splits oversized skewed partitions automatically.',
      'If skew persists in `groupBy`, apply manual key salting (`0..N-1`) and run a two-stage aggregation.',
    ],
    tradeoffs: [
      { option: 'AQE Auto-Skew Join (Default)', pros: 'Zero code changes; dynamically handles shifting hot keys.', cons: 'Handles joins better than severe single-key `groupBy` skew.', whenToUse: 'First line of defense on every Spark/Databricks workload.' },
      { option: 'Manual Key Salting', pros: 'Splits any hot key across N reducers deterministically.', cons: 'Adds complexity; requires exploding the small side for joins.', whenToUse: 'Severe recurring skew in `groupBy` / window functions.' },
    ],
    bestPractices: [
      'Filter out `NULL` or sentinel keys (`""`, `-1`, `"UNKNOWN"`) before joining whenever business logic permits.',
      'Never disable `spark.sql.adaptive.enabled` without benchmarking evidence.',
    ],
  },
  'm02-l4': {
    definition:
      '**Catalyst** is Spark’s extensible query optimizer that turns SQL/DataFrames into an optimized physical plan. **Tungsten** manages compact binary off-heap memory and whole-stage JVM bytecode generation.',
    processSteps: [
      'Parse SQL/DataFrame into an Unresolved Logical Plan.',
      'Analyze table/column names against Unity Catalog metadata.',
      'Optimize logically (predicate pushdown, column pruning, constant folding).',
      'Generate physical plans, pick lowest cost, and fuse operators via Whole-Stage Codegen.',
    ],
    tradeoffs: [
      { option: 'Native Spark SQL / Functions', pros: 'Fully visible to Catalyst, Tungsten, and Photon C++.', cons: 'Expressing complex custom ML/NLP logic can be verbose.', whenToUse: 'Default for 95% of transforms.' },
      { option: 'Python Row-by-Row UDF', pros: 'Arbitrary Python libraries supported.', cons: 'Black box to Catalyst; pays heavy JVM↔Python pickle overhead.', whenToUse: 'Last resort only—prefer `@pandas_udf` Arrow batches instead.' },
    ],
    bestPractices: [
      'Check `df.explain("extended")` to verify filters were pushed down into `PushedFilters` / `PhotonScan`.',
      'Keep Spark SQL expressions concise and avoid chaining 1,000 `withColumn()` calls in a loop (use one `select()`).',
    ],
  },
  'm02-l5': {
    definition:
      '**Photon** is Databricks’ native C++ vectorized query engine that processes columnar data batches using CPU SIMD instructions, bypassing JVM overhead and garbage collection pauses.',
    processSteps: [
      'Catalyst optimizes the query plan and checks operator compatibility.',
      'Compatible scans, filters, joins, and aggregations run inside C++ Photon vectors.',
      'Incompatible nodes (e.g., Python UDFs) trigger a fallback row-conversion back to JVM.',
      'Inspect the Spark UI SQL DAG for `Photon*` operator labels to verify coverage.',
    ],
    tradeoffs: [
      { option: 'Standard JVM Spark Runtime', pros: 'Lower DBU rate per hour; runs custom Scala/Java/Python UDFs.', cons: 'Higher latency & GC pauses on big scans/joins.', whenToUse: 'Lightweight Python API orchestration or heavy custom UDF pipelines.' },
      { option: 'Photon-Accelerated Runtime', pros: '2–8× faster scans, joins, merges, and SQL queries—often cheaper total cost.', cons: 'Higher hourly DBU rate if workload falls back to non-Photon operators.', whenToUse: 'Heavy SQL BI, MERGE, aggregations, and production ETL.' },
    ],
    bestPractices: [
      'Benchmark total job cost (**DBUs × runtime**), not just hourly DBU rate—Photon often cuts runtime enough to save money.',
      'Eliminate Python UDFs so 100% of hot stages stay inside Photon C++.',
    ],
  },
  'm03-l1': {
    definition:
      '**Cloud Object Storage** (S3, ADLS Gen2, GCS) stores immutable objects addressed by key prefix. You cannot edit bytes in place; updates write brand-new files and rely on Delta’s transaction log to expose them atomically.',
    processSteps: [
      'Writers create new immutable Parquet files under the table prefix.',
      'Metadata log (`_delta_log`) atomically commits which files belong to the latest table version.',
      'Readers fetch only the active files—never seeing partial in-flight writes.',
      'Old unreferenced files stay until `VACUUM` removes them after retention.',
    ],
    tradeoffs: [
      { option: 'Object Store (S3/ADLS/GCS)', pros: 'Virtually infinite scale, 11 nines durability, ~$0.02/GB/month.', cons: 'High per-request latency (~50 ms); `LIST` calls are slow.', whenToUse: 'Foundation of every Lakehouse table and archive.' },
      { option: 'Local NVMe / Block SSD', pros: 'Sub-millisecond random I/O.', cons: 'Expensive, ephemeral on autoscaling clusters.', whenToUse: 'Databricks Disk Cache and shuffle spill scratch space.' },
    ],
    bestPractices: [
      'Avoid recursive `LIST` discovery on buckets with millions of files—use **Auto Loader** file notifications instead.',
      'Organize raw landing folders cleanly by source/date so retention policies apply effortlessly.',
    ],
  },
  'm03-l2': {
    definition:
      'The **`_delta_log`** directory is an ordered JSON transaction log inside every Delta table that provides **ACID** transactions, **Optimistic Concurrency Control**, schema enforcement, and Time Travel snapshots over immutable Parquet files.',
    processSteps: [
      'Writer reads the latest Delta snapshot version (e.g., `v000041`).',
      'Writer writes new Parquet files independently without locking readers.',
      'Writer attempts an atomic put of `000042.json` recording `add` / `remove` actions.',
      'Every 10 commits (default), Delta writes a compact Parquet checkpoint summarizing state.',
    ],
    tradeoffs: [
      { option: 'Parquet Only (Raw Lake)', pros: 'Zero transaction log overhead.', cons: 'Partial writes corrupt tables; concurrent writes race silently.', whenToUse: 'Single-writer throwaway scratch outputs.' },
      { option: 'Delta Lake (`_delta_log`)', pros: 'Full ACID, Time Travel, concurrent writers, schema enforcement.', cons: 'Tiny metadata file overhead per commit.', whenToUse: 'Every production Bronze, Silver, and Gold table.' },
    ],
    bestPractices: [
      'Never manually delete or edit files inside `_delta_log` or data directories with `rm`/`aws s3 rm`—always use `DELETE`/`VACUUM`.',
      'Use **Row-level concurrency** / Deletion Vectors when multiple jobs update the same table simultaneously.',
    ],
  },
  'm03-l3': {
    definition:
      '**Time Travel** queries any historical Delta version using `VERSION AS OF` or `TIMESTAMP AS OF`. **`RESTORE`** rolls a table back cleanly. **`VACUUM`** physically deletes unreferenced files older than the retention window (default **7 days / 168 hours**).',
    processSteps: [
      'Run `DESCRIBE HISTORY` to find the exact version before a bad job ran.',
      'Preview the historical snapshot with `SELECT * FROM tbl VERSION AS OF N`.',
      'Roll back safely with `RESTORE TABLE tbl TO VERSION AS OF N`.',
      'Run `VACUUM tbl` on a regular schedule (or enable Predictive Optimization) to reclaim storage.',
    ],
    tradeoffs: [
      { option: 'Long Retention (30–90 days)', pros: 'Deep rollback & reproducibility window for audits.', cons: 'Higher cloud object storage bill on churn-heavy tables.', whenToUse: 'Regulated finance or ML reproducibility tables.' },
      { option: 'Default 7-day Retention (168 h)', pros: 'Balanced storage cost and safe incident recovery.', cons: 'Cannot Time Travel beyond 7 days once VACUUMed.', whenToUse: 'Most operational Silver/Gold tables.' },
    ],
    bestPractices: [
      'Always run `VACUUM ... DRY RUN` before your first manual cleanup on a large table.',
      'Never lower `retentionDurationCheck` while concurrent streaming readers or long BI queries are active.',
    ],
    watchOut: 'Running `VACUUM RETAIN 0 HOURS` on an active table can crash live readers with `FileNotFoundException` and permanently destroy Time Travel.',
  },
  'm03-l4': {
    definition:
      '**Deletion Vectors** store deleted row positions inside tiny roaring-bitmap sidecar files so `DELETE`, `UPDATE`, and `MERGE` skip rewriting full Parquet files. **UniForm** auto-generates Apache Iceberg metadata alongside Delta so Iceberg engines read the exact same data zero-copy.',
    processSteps: [
      'On `UPDATE`/`DELETE`, Delta writes a small bitmap marking obsolete row indices.',
      'Readers merge the bitmap on the fly—skipping deleted rows in memory.',
      'Periodic `OPTIMIZE` / `REORG` physically purges soft-deleted rows.',
      'With UniForm enabled, every Delta commit also writes synced Iceberg metadata JSON.',
    ],
    tradeoffs: [
      { option: 'Copy-on-Write (No DVs)', pros: 'Maximum raw read speed when zero deletes happen.', cons: 'Updating 1 row rewrites an entire 500 MB Parquet file.', whenToUse: 'Pure append-only immutable logs.' },
      { option: 'Deletion Vectors (MoR)', pros: 'Up to 10× faster MERGE/UPDATE/DELETE commits.', cons: 'Tiny bitmap lookup overhead until next OPTIMIZE.', whenToUse: 'CDC, GDPR deletes, Silver upsert tables.' },
    ],
    bestPractices: [
      'Enable Deletion Vectors on all Silver/Gold tables receiving frequent `MERGE` or `DELETE` workloads.',
      'Turn on **UniForm** if downstream Snowflake, Trino, or BigQuery teams need to read your Delta tables without copying data.',
    ],
  },
  'm04-l1': {
    definition:
      'Structured Streaming **Trigger Modes** decouple pipeline *code* from *latency & cost*: `availableNow=True` runs incrementally like batch and shuts compute down, `processingTime` runs continuously at a fixed interval, and `Real-Time` minimizes latency.',
    processSteps: [
      'Write your streaming logic once using `readStream` and `writeStream` with a checkpoint.',
      'Pick `trigger(availableNow=True)` for hourly/daily incremental jobs (lowest cost).',
      'Promote to `processingTime="1 minute"` when SLAs demand near-real-time freshness.',
      'Zero transformation rewrite required when latency needs change.',
    ],
    tradeoffs: [
      { option: 'trigger(availableNow=True)', pros: 'Auto-shuts down cluster when caught up; lowest DBU cost.', cons: 'Minutes/hours latency depending on job schedule.', whenToUse: '80% of production incremental Lakehouse pipelines.' },
      { option: 'trigger(processingTime="10 seconds")', pros: 'Low end-to-end latency for live operations.', cons: 'Always-on cluster burns DBUs 24/7; creates small files.', whenToUse: 'Fraud, alerts, live operational dashboards.' },
    ],
    bestPractices: [
      'Always use `availableNow=True` instead of deprecated `Trigger.Once` (which couldn’t split huge backlogs across micro-batches).',
      'Store checkpoints strictly inside governed Unity Catalog Volumes.',
    ],
  },
  'm04-l2': {
    definition:
      '**Auto Loader** (`cloudFiles`) incrementally and efficiently processes new files arriving in cloud object storage using RocksDB state tracking, optional file-notification queues, and built-in **schema inference & evolution** with `_rescued_data`.',
    processSteps: [
      'Configure `format("cloudFiles")` with `cloudFiles.schemaLocation` inside a UC Volume.',
      'Auto Loader detects only newly arrived files (zero duplicate processing on retries).',
      'Unexpected or mistyped fields land safely inside `_rescued_data` instead of crashing the stream.',
      'Checkpoints commit processed file paths atomically alongside the Bronze Delta write.',
    ],
    tradeoffs: [
      { option: 'Directory Listing Mode', pros: 'Zero cloud IAM queue setup; works instantly.', cons: 'Costly `LIST` API calls beyond millions of files.', whenToUse: 'Small-to-medium directories (< few million files).' },
      { option: 'File Notification Mode', pros: 'Scales cheaply to billions of files via SQS/Event Grid/PubSub.', cons: 'Requires initial IAM event-notification setup.', whenToUse: 'High-volume production ingestion lakes.' },
    ],
    bestPractices: [
      'Always set `cloudFiles.schemaEvolutionMode = "addNewColumns"` or `"rescue"` so upstream changes never break production.',
      'Never share a `checkpointLocation` between two different streaming queries.',
    ],
  },
  'm04-l3': {
    definition:
      'A **Watermark** tells Spark Structured Streaming how long to wait for **late-arriving events** based on **event time** (`max(event_time) - threshold`), allowing the engine to finalize old windows and safely evict state from RocksDB.',
    processSteps: [
      'Extract the true `event_ts` from the payload (never rely on cluster arrival time).',
      'Call `.withWatermark("event_ts", "10 minutes")` before window aggregations or stream dedup.',
      'Spark tracks the maximum event time seen and advances the watermark threshold.',
      'State older than the watermark is finalized and purged so memory stays bounded forever.',
    ],
    tradeoffs: [
      { option: 'Short Watermark (1–2 min)', pros: 'Tiny RocksDB state, fast output emission.', cons: 'Drops genuinely late mobile/offline events.', whenToUse: 'Reliable low-latency server telemetry.' },
      { option: 'Long Watermark (1–24 h)', pros: 'Captures delayed mobile/IoT uploads accurately.', cons: 'Larger state store and delayed final window emit.', whenToUse: 'Mobile apps, retail POS, flaky edge devices.' },
    ],
    bestPractices: [
      'Always pair streaming `groupBy(window(...))` or `dropDuplicatesWithinWatermark()` with a watermark—otherwise state grows forever until OOM.',
      'Use **RocksDB state store** for production stateful streams.',
    ],
  },
  'm05-l1': {
    definition:
      'The **Medallion Architecture** organizes Lakehouse data progressively into three quality layers: **Bronze** (raw immutable history), **Silver** (cleansed, deduplicated, conformed entities), and **Gold** (business-ready aggregates and star schemas).',
    processSteps: [
      'Land raw source payloads untouched into **Bronze** (append-only + ingestion metadata).',
      'Cleanse types, deduplicate, enforce quality gates, and apply SCD2 into **Silver**.',
      'Build denormalized KPIs, star schemas, and materialized views in **Gold**.',
      'Grant broad analyst/BI access to **Gold** while restricting raw **Bronze**.',
    ],
    tradeoffs: [
      { option: 'Full Bronze → Silver → Gold', pros: 'Full replayability, clear ownership, clean governance boundaries.', cons: 'Slightly more storage & pipeline stages.', whenToUse: 'Standard enterprise Lakehouse architecture.' },
      { option: 'Skip Silver (Bronze → Gold)', pros: 'Fewer hops for trivial one-off datasets.', cons: 'Duplicates cleansing logic across every dashboard.', whenToUse: 'Tiny prototypes or throwaway ad-hoc analysis.' },
    ],
    bestPractices: [
      'Never mutate or overwrite raw Bronze history—reprocess Silver/Gold from Bronze when business rules change.',
      'Attach ingestion timestamp and source file path (`_metadata.file_path`) to every Bronze row.',
    ],
  },
  'm05-l2': {
    definition:
      '**Idempotency** means running a pipeline step once or ten times on the same input produces the exact same table state—zero duplicate rows. **`MERGE INTO`** achieves atomic upserts (`UPDATE` / `INSERT` / `DELETE`) in a single Delta transaction.',
    processSteps: [
      'Deduplicate the incoming source batch on the primary key first (keep latest `updated_at`).',
      'Filter the target predicate (`t.order_date >= ...`) so Delta skips unaffected Parquet files.',
      'Run `MERGE INTO` matching on key with `WHEN MATCHED AND s.updated_at > t.updated_at`.',
      'Enable **Deletion Vectors** so updated rows commit cleanly without rewriting full files.',
    ],
    tradeoffs: [
      { option: 'MERGE INTO', pros: 'Atomic idempotent upserts & deletes.', cons: 'Expensive shuffle if missing partition/cluster pruning predicate.', whenToUse: 'Mutable entities, CDC, late updates.' },
      { option: 'replaceWhere / Append', pros: 'Blazing fast; zero key join required.', cons: 'Only works cleanly when replacing whole date slices or immutable events.', whenToUse: 'Daily immutable fact partitions.' },
    ],
    bestPractices: [
      'Always deduplicate the `USING` source by primary key—duplicate source matches cause `DELTA_MULTIPLE_SOURCE_ROW_MATCHING_TARGET_ROW_IN_MERGE`.',
      'Add a range filter on the target clustering column inside the `ON` clause for massive speedups.',
    ],
  },
  'm05-l3': {
    definition:
      '**Lakeflow Declarative Pipelines (DLT)** lets you declare **Streaming Tables**, **Materialized Views**, and **Data Quality Expectations** in SQL/Python while Databricks automatically handles DAG ordering, retries, checkpoints, autoscaling, and observability.',
    processSteps: [
      'Define Bronze as a `STREAMING TABLE` reading from Auto Loader (`cloud_files`).',
      'Define Silver with `APPLY CHANGES INTO` or quality `CONSTRAINT ... EXPECT` rules.',
      'Define Gold aggregations as `MATERIALIZED VIEW`s with incremental refresh.',
      'Promote the exact same pipeline code across Dev → Prod via Databricks Asset Bundles.',
    ],
    tradeoffs: [
      { option: 'Lakeflow Declarative Pipelines (DLT)', pros: 'Auto DAG, managed checkpoints, built-in expectations & AUTO CDC.', cons: 'Opinionated runtime; less arbitrary imperative control.', whenToUse: 'Standard streaming/batch Bronze→Silver→Gold pipelines.' },
      { option: 'Custom Spark Notebooks + Jobs', pros: 'Total control over custom loops, APIs, and Spark configs.', cons: 'You own checkpoints, retry safety, and quality metric logging.', whenToUse: 'Complex bespoke ML/API orchestration.' },
    ],
    bestPractices: [
      'Use **Serverless** pipelines with **Triggered** mode for scheduled cost-efficient runs.',
      'Use the Quarantine pattern so bad rows are captured for replay rather than silently dropped.',
    ],
  },
  'm06-l2': {
    definition:
      '**Liquid Clustering** (`CLUSTER BY`) is Delta Lake’s modern, flexible data-layout strategy that replaces rigid Hive `PARTITIONED BY` and manual `ZORDER BY` with incremental, skew-free Hilbert-curve clustering whose keys can change without rewriting the table.',
    processSteps: [
      'Pick 1–4 commonly filtered or joined columns (high or low cardinality both work!).',
      'Declare `CLUSTER BY (event_date, customer_id)` at table creation.',
      'Let **Predictive Optimization** incrementally cluster new writes automatically.',
      'If query patterns evolve, run `ALTER TABLE ... CLUSTER BY (new_col)` with zero full rewrite.',
    ],
    tradeoffs: [
      { option: 'Hive PARTITIONED BY', pros: 'Hard directory pruning for low-cardinality (< 1k values) columns.', cons: 'Explodes small files on high-cardinality keys; painful to change.', whenToUse: 'Legacy tables or strict external directory export requirements.' },
      { option: 'OPTIMIZE ZORDER BY', pros: 'Co-locates multiple filter columns inside a partition.', cons: 'Not incremental—rewrites whole partitions; deprecated in favor of Liquid.', whenToUse: 'Existing partitioned tables you cannot migrate yet.' },
      { option: 'Liquid Clustering (Recommended)', pros: 'Incremental, skew-free, mutable keys, works with any cardinality.', cons: 'Requires Delta reader/writer protocol support (modern runtimes).', whenToUse: 'All new Bronze, Silver, and Gold Delta tables.' },
    ],
    bestPractices: [
      'Default to **Liquid Clustering** (or `CLUSTER BY AUTO`) for every new Delta table.',
      'Never combine `PARTITIONED BY` and `CLUSTER BY` on the same table—pick Liquid Clustering alone.',
    ],
  },
  'm07-l1': {
    definition:
      '**Lakeflow Jobs (Workflows)** orchestrates multi-task DAGs combining notebooks, Python wheels, SQL queries, dbt tasks, DLT pipelines, and conditional `If/Else` or `For-Each` branching with retries, SLAs, and **Repair & Rerun**.',
    processSteps: [
      'Decompose monolithic pipelines into small, single-responsibility tasks.',
      'Wire dependencies (`depends_on`) and share one **Job Cluster** across sequential tasks.',
      'Configure timeouts, retry policies, and Slack/email failure alerts.',
      'When Task 4 fails, use **Repair & Rerun** to re-run only Task 4 and downstream dependents.',
    ],
    tradeoffs: [
      { option: 'Multi-Task Shared Job Cluster', pros: 'Zero cold-start gap between tasks; lower DBU rate.', cons: 'All tasks share the same runtime & libraries.', whenToUse: 'Tightly coupled ETL tasks with compatible dependencies.' },
      { option: 'Serverless Jobs Compute', pros: 'Instant startup (~2 s), zero cluster sizing/tuning.', cons: 'No custom OS init scripts or legacy RDD APIs.', whenToUse: 'Short scheduled tasks, SQL/Python scripts, variable bursts.' },
    ],
    bestPractices: [
      'Pass dynamic runtime parameters via **Job Parameters** and `taskValues` instead of hardcoding dates.',
      'Use **File Arrival triggers** instead of wasteful polling cron schedules.',
    ],
  },
  'm07-l2': {
    definition:
      'Choosing the right Databricks **Compute Tier**—**All-Purpose**, **Job Compute**, **SQL Warehouse**, or **Serverless**—directly cuts DBU spend by 40–70% while matching workload latency.',
    processSteps: [
      'Classify the workload: interactive dev, scheduled ETL, BI SQL, or streaming.',
      'Run interactive exploration on **All-Purpose** (with aggressive auto-termination: 15–30 min).',
      'Always schedule production pipelines on **Job Compute** or **Serverless Jobs** (~2–3× cheaper than All-Purpose).',
      'Route all BI dashboards and dbt SQL models to **Serverless SQL Warehouses**.',
    ],
    tradeoffs: [
      { option: 'All-Purpose Cluster', pros: 'Interactive notebooks, shared state, fast dev iteration.', cons: 'Highest DBU cost; wastes money if left idle.', whenToUse: 'Ad-hoc development and debugging only.' },
      { option: 'Job Compute (Classic)', pros: 'Lowest cost for heavy scheduled Spark ETL; supports init scripts.', cons: '3–5 min cluster startup latency.', whenToUse: 'Long-running (>15 min) scheduled ETL jobs.' },
      { option: 'Serverless (Jobs / SQL)', pros: 'Instant startup, auto-rightsizing, zero idle waste.', cons: 'Restricted to Unity Catalog + modern Spark/SQL APIs.', whenToUse: 'BI SQL, dbt, short/bursty ETL, Lakeflow pipelines.' },
    ],
    bestPractices: [
      'Never run scheduled production Jobs on an All-Purpose cluster—classic certification and FinOps mistake.',
      'Enforce **Cluster Policies** to cap max workers, mandate auto-termination, and require cost tags.',
    ],
  },
  'm07-l3': {
    definition:
      '**Databricks Asset Bundles (DABs)** let you define Jobs, Pipelines, Notebooks, SQL Dashboards, and UC schemas declaratively in YAML (`databricks.yml`), versioned in Git and promoted cleanly across `dev → staging → prod` via CI/CD.',
    processSteps: [
      'Define resources and target variables in `databricks.yml`.',
      'Run `databricks bundle validate` on every Git Pull Request.',
      'Deploy to isolated `dev` workspace automatically with prefixed names/schemas.',
      'Promote tagged releases to `prod` using a **Service Principal**—never a personal token.',
    ],
    tradeoffs: [
      { option: 'Manual UI Clicks', pros: 'Quick for 5-minute prototypes.', cons: 'Zero audit trail, config drift, breaks on handoff.', whenToUse: 'Temporary sandbox exploration only.' },
      { option: 'DABs + Git CI/CD', pros: 'Reproducible, code-reviewed, multi-env promotion, rollback safe.', cons: 'Initial YAML setup (~15 min).', whenToUse: 'Every production data engineering project.' },
    ],
    bestPractices: [
      'Always execute production bundle deployments under a **Service Principal**, not a human user.',
      'Parameterize catalog names (`${var.catalog}`) so dev/staging never accidentally overwrite prod tables.',
    ],
  },
  'm08-l1': {
    definition:
      '**Unity Catalog** is Databricks’ centralized governance plane using a **3-level namespace** (`catalog.schema.table`) to manage RBAC permissions, lineage, audit logs, Volumes, AI models, Row Filters, and Column Masks across all workspaces.',
    processSteps: [
      'Create one **Metastore** per cloud region and attach your workspaces.',
      'Define **Storage Credentials** (IAM role/managed identity) and **External Locations**.',
      'Organize catalogs by environment & domain (`commerce_prod.silver.orders`).',
      'Grant least-privilege permissions strictly to **account-level groups** and **service principals**.',
    ],
    tradeoffs: [
      { option: 'Legacy Hive Metastore', pros: 'Works with old single-user scripts.', cons: 'Workspace-isolated, no column lineage, weak file/AI governance.', whenToUse: 'Legacy migration targets only.' },
      { option: 'Unity Catalog', pros: 'Unified governance, audit logs, column lineage, Delta Sharing, Volumes.', cons: 'Requires migrating DBFS `/mnt` paths and workspace groups.', whenToUse: 'Every modern Databricks deployment.' },
    ],
    bestPractices: [
      'Always query using full 3-level names (`catalog.schema.table`) inside production jobs.',
      'Use `USE CATALOG` + `USE SCHEMA` + `SELECT` together when granting read access.',
    ],
  },
  'm09-l1': {
    definition:
      'The **Spark UI** (`Jobs`, `Stages`, `SQL/DataFrame`, `Executors` tabs) and **`EXPLAIN FORMATTED`** reveal exactly how Catalyst executed your query—pinpointing skew, disk spills, missing broadcast joins, and Photon fallbacks.',
    processSteps: [
      'Open the **SQL/DataFrame** tab to locate the slowest operator node (`Exchange`, `SortMergeJoin`, `Scan`).',
      'Click the linked **Stage** and compare **Max Task Duration** vs **Median (p50)** for skew.',
      'Inspect **Spill (Memory/Disk)** and **Shuffle Read/Write** totals.',
      'Verify **PushedFilters** and `Photon*` prefixes in `EXPLAIN FORMATTED`.',
    ],
    tradeoffs: [
      { option: 'Guessing & Scaling Workers', pros: 'Zero analysis time.', cons: 'Expensive; fails to fix skew, UDF serialization, or tiny files.', whenToUse: 'Never.' },
      { option: 'Spark UI + Explain First', pros: 'Isolates root cause in 2 minutes; yields 5–50× fixes.', cons: 'Requires reading stage & physical plan metrics.', whenToUse: 'Every slow or failing job.' },
    ],
    bestPractices: [
      'Check **Task Time Distribution** quartiles immediately when a job hangs at 99%.',
      'Look for `BatchEvalPython` nodes—every hit is a Photon fallback costing 10–50× latency.',
    ],
  },
  'm09-l3': {
    definition:
      '**Databricks System Tables** (`system.billing.usage`, `system.access.audit`, `system.access.column_lineage`, `system.compute.clusters`) expose governed Delta tables containing your account’s full cost, security, and operational telemetry.',
    processSteps: [
      'Enable system schemas in Unity Catalog (Account Admin).',
      'Join `system.billing.usage` with `system.billing.list_prices` to calculate exact dollar spend.',
      'Group spend by custom tags (`team`, `domain`, `job_id`, `env`) for chargeback dashboards.',
      'Set anomaly alerts on daily DBU spikes and idle All-Purpose clusters.',
    ],
    tradeoffs: [
      { option: 'Monthly Cloud Invoice Only', pros: 'Zero setup.', cons: 'No job/team attribution; surprises arrive 30 days too late.', whenToUse: 'Never for serious FinOps.' },
      { option: 'System Tables + Tagged Policies', pros: 'Daily/hourly DBU attribution per pipeline, user, and tag.', cons: 'Requires disciplined tagging enforced by Cluster Policies.', whenToUse: 'Every production Databricks workspace.' },
    ],
    bestPractices: [
      'Mandate cost-center tags (`domain`, `env`, `owner`) via Cluster Policies so untagged spend stays near zero.',
      'Track **cost per GB processed** or **cost per pipeline run**—not just total spend—so growing traffic doesn’t trigger false alarms.',
    ],
  },
};
