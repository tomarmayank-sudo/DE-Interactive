import { Alternative, CodeExample, DiagramEdge, DiagramNode, DiagramScene, LessonStep } from '../../types/schema';

export interface KnowledgeEntry {
  key: string;
  match: string[];
  category: string;
  analogy: string;
  definition: string;
  howItWorks: string[];
  whyItMatters: string;
  commonMistake: string;
  bestPractices: string[];
  specs?: string;
  costNote?: string;
  codeExample?: CodeExample;
  alternatives?: Alternative[];
  relatedConcepts: string[];
  learnRef?: { lessonId: string; stepIndex: number; label: string };
}

/**
 * Senior Data Engineer & Architect knowledge base written in plain English
 * for beginners. Used to enrich every clickable diagram node across all
 * 40 lessons, 6 blueprints, and 12 practice drills.
 */
const KNOWLEDGE_BASE: KnowledgeEntry[] = [
  {
    key: 'oltp',
    match: ['oltp', 'postgres', 'mysql', 'sql server', 'rds', 'transactional', 'orders db', 'checkout app', 'row store', 'b-tree', 'row heap', '504 timeout', 'primary db', 'operational db'],
    category: 'Transactional Source (OLTP)',
    analogy: 'Think of a **busy store cash register**—it rings up one customer receipt in a millisecond, fast and exact, but it is terrible if you ask it to add up every sale from the last 5 years.',
    definition: 'An **OLTP database** stores data **row-by-row** so creating, updating, or looking up a single record (like one user login or one order) finishes in milliseconds.',
    howItWorks: [
      'A B-Tree index jumps straight to the exact row by primary key (e.g., `order_id = 4821`).',
      'Row-level locking guarantees two shoppers never overwrite the same inventory count.',
      'Changes commit atomically to a Write-Ahead Log (WAL) so crashes never lose receipts.',
    ],
    whyItMatters: 'Running heavy BI analytics directly on OLTP locks tables, spikes CPU to 100%, and causes **504 checkout timeouts** for real customers.',
    commonMistake: 'Pointing Power BI or Tableau straight at the production Postgres primary database instead of replicating changes to the Lakehouse.',
    bestPractices: [
      'Keep OLTP focused on single-row operational reads/writes.',
      'Use **CDC (Debezium / Lakeflow Connect)** or read replicas to extract data into Bronze Delta tables.',
      'Never run `SELECT *` full-table scans on live transactional tables during peak hours.',
    ],
    specs: 'Row-oriented pages (8 KB) · B-Tree indexes · < 10 ms point lookup',
    costNote: 'Expensive vertical scaling (RAM/IOPS); far pricier per TB than cloud object storage.',
    codeExample: {
      language: 'sql',
      title: 'Fast point lookup vs dangerous analytical scan',
      snippet: `-- ✅ OLTP sweet spot: single indexed row (~1 ms)
SELECT order_id, status, amount_usd FROM orders WHERE order_id = 4821;

-- ❌ Danger on OLTP: full table scan blocks production traffic
SELECT region, SUM(amount_usd) FROM orders GROUP BY region;`,
    },
    alternatives: [
      { title: 'Databricks Delta Lakehouse', whenToUse: 'Aggregations, BI dashboards, historical trends, ML.', tradeOff: 'Higher single-row write latency, vastly faster & cheaper analytical scans.' },
      { title: 'Read Replica', whenToUse: 'Short-term isolation for lightweight operational reads.', tradeOff: 'Still row-oriented—collapses on multi-terabyte scans.' },
    ],
    relatedConcepts: ['OLAP', 'CDC', 'WAL', 'Row vs Columnar'],
    learnRef: { lessonId: 'm01-l1', stepIndex: 0, label: 'OLTP vs OLAP' },
  },
  {
    key: 'olap-parquet',
    match: ['olap', 'columnar', 'parquet', 'row group', 'column chunk', 'compression', 'zstd', 'snappy', 'dictionary', 'sum(amount', 'bi dashboard', 'bi analyst', 'analytics'],
    category: 'Analytical Storage (OLAP / Parquet)',
    analogy: 'Imagine a **spreadsheet organized by column instead of by row**—to sum 50 million salaries, you only read the Salary column and completely ignore Name, Address, and Notes.',
    definition: '**Parquet** is a binary **columnar file format** used inside Delta Lake. It stores identical column values together so queries read only needed columns and compress dramatically smaller.',
    howItWorks: [
      'Splits rows into **Row Groups** (e.g., 128 MB–1 GB chunks).',
      'Stores each column separately inside a row group using Dictionary / RLE compression.',
      'Writes **min/max/null stats** in the footer so Spark skips irrelevant chunks without reading them.',
    ],
    whyItMatters: 'Column pruning + data skipping routinely cut disk/S3 reads by **90–98%**, turning 10-minute scans into 3-second queries.',
    commonMistake: 'Writing `SELECT *` on a 200-column Delta table, which defeats columnar pruning and wastes network/DBU cost.',
    bestPractices: [
      'Always list only the columns you need in `SELECT`.',
      'Keep Parquet file sizes healthy (**128 MB–1 GB**) via `OPTIMIZE` / Predictive Optimization.',
      'Use **Zstd** compression for cold Bronze archives to cut storage costs ~30% vs Snappy.',
    ],
    specs: 'Columnar binary · Footer min/max stats · 5–10× smaller than JSON/CSV',
    codeExample: {
      language: 'sql',
      title: 'Column pruning reads only 2 columns from 100',
      snippet: `-- Reads only region + amount_usd column chunks (skips 98% of bytes)
SELECT region, SUM(amount_usd) AS revenue
FROM sales.gold.orders
WHERE order_date >= '2026-01-01'
GROUP BY region;`,
    },
    alternatives: [
      { title: 'CSV / JSON', whenToUse: 'Raw vendor landing drops in Bronze.', tradeOff: 'Human-readable but 5–10× larger and lacks schema or min/max statistics.' },
    ],
    relatedConcepts: ['Data Skipping', 'Row Groups', 'Delta Lake', 'Photon'],
    learnRef: { lessonId: 'm01-l3', stepIndex: 0, label: 'Row vs Columnar & Parquet' },
  },
  {
    key: 'star-schema',
    match: ['fact', 'dim_', 'dimension', 'star', 'snowflake', 'scd', 'orders', 'line_items', 'products', 'subcat', 'category', 'dept', 'surrogate', 'grain'],
    category: 'Dimensional Modeling',
    analogy: 'Think of a **Star Schema like a wheel**: the **Fact table** in the hub holds the numbers (sales, clicks, quantities), and the **Dimension tables** around the spokes hold the context (who, what, where, when).',
    definition: 'A **Star Schema** separates numeric events (**Facts**) from descriptive entities (**Dimensions**). **SCD Type 2** keeps historical snapshots whenever a dimension attribute changes (like a customer upgrading tiers).',
    howItWorks: [
      'Pick one crystal-clear **grain** for the Fact table (e.g., 1 row per order line item).',
      'Link Fact foreign keys to clean Dimension tables (`dim_customer`, `dim_product`, `dim_date`).',
      'When attributes change, SCD Type 2 closes the old row (`end_date = now`) and inserts a fresh active row.',
    ],
    whyItMatters: 'Clean star schemas give BI tools **fewer joins**, accurate historical reporting, and zero double-counting of revenue.',
    commonMistake: 'Mixing two grains in one Fact table (e.g., order totals + line items), causing `SUM(revenue)` to silently double-count.',
    bestPractices: [
      'Prefer flat **Star** dimensions over deeply normalized **Snowflake** chains for faster Spark joins.',
      'Use `APPLY CHANGES INTO ... STORED AS SCD TYPE 2` in Lakeflow/DLT instead of hand-coding SCD2 merges.',
    ],
    codeExample: {
      language: 'sql',
      title: 'Join Fact sales to active SCD2 dimension rows',
      snippet: `SELECT d.region, SUM(f.amount_usd) AS total_sales
FROM sales.gold.fact_orders f
JOIN sales.gold.dim_customer d
  ON f.customer_sk = d.customer_sk
WHERE f.order_date >= '2026-01-01'
GROUP BY d.region;`,
    },
    relatedConcepts: ['Fact Grain', 'SCD Type 1/2', 'Star vs Snowflake'],
    learnRef: { lessonId: 'm01-l2', stepIndex: 0, label: 'Star Schema & SCD' },
  },
  {
    key: 'delta-lake',
    match: ['delta', '_delta_log', 'acid', 'lakehouse', 'bronze', 'silver', 'gold', 'medallion', 'time travel', 'vacuum', 'restore', 'deletion vector', 'uniform', 'iceberg', 'checkpoint json'],
    category: 'Delta Lake Storage Layer',
    analogy: 'Imagine Parquet files are **pages in a binder**, and `_delta_log` is the **numbered table of contents**. Every edit writes new pages safely in the back and swaps the table of contents in one instant click—so readers never see half-written pages.',
    definition: '**Delta Lake** adds an ordered JSON transaction log (`_delta_log`) on top of cloud Parquet files, giving object storage **ACID transactions**, schema enforcement, **Time Travel**, and safe concurrent reads/writes.',
    howItWorks: [
      'Writers create brand-new immutable Parquet files without locking readers.',
      'Delta atomically commits a numbered log entry (`000042.json`) listing `add` and `remove` files.',
      'Every 10 commits, Delta builds a Parquet checkpoint so reading table metadata stays millisecond-fast.',
      'Old files stay available for **Time Travel** until `VACUUM` cleans them past retention (default 7 days).',
    ],
    whyItMatters: 'Prevents corrupted partial writes, enables instant rollback (`RESTORE TABLE`), and unifies streaming + batch on one copy of data.',
    commonMistake: 'Deleting files inside a Delta folder directly with `aws s3 rm` instead of `DELETE` / `VACUUM`—this corrupts the transaction log!',
    bestPractices: [
      'Enable **Deletion Vectors** for fast `MERGE`, `UPDATE`, and `DELETE` without rewriting huge Parquet files.',
      'Enable **UniForm** if Snowflake/Trino/BigQuery teams need zero-copy Iceberg access.',
      'Always run `VACUUM ... DRY RUN` before lowering retention checks.',
    ],
    specs: 'ACID · Optimistic concurrency · Default VACUUM retention: 168 h (7 days)',
    codeExample: {
      language: 'sql',
      title: 'Inspect history, rollback, and enable Deletion Vectors',
      snippet: `DESCRIBE HISTORY sales.silver.orders;
RESTORE TABLE sales.silver.orders TO VERSION AS OF 42;
ALTER TABLE sales.silver.orders
SET TBLPROPERTIES ('delta.enableDeletionVectors' = 'true');`,
    },
    alternatives: [
      { title: 'Raw Parquet (No Log)', whenToUse: 'Throwaway single-writer scratch outputs.', tradeOff: 'No ACID, no rollback, concurrent writes corrupt data.' },
      { title: 'Apache Iceberg (via UniForm)', whenToUse: 'Multi-engine interoperability with Snowflake/Trino.', tradeOff: 'Delta UniForm gives you both formats from one write.' },
    ],
    relatedConcepts: ['_delta_log', 'ACID', 'Time Travel', 'Deletion Vectors', 'UniForm'],
    learnRef: { lessonId: 'm03-l2', stepIndex: 0, label: 'Delta _delta_log & ACID' },
  },
  {
    key: 'object-storage',
    match: ['s3', 'adls', 'gcs', 'object store', 'cloud storage', 'bucket', 'landing', 'raw file', 'prefix', 'volume', 'dbfs'],
    category: 'Cloud Object Storage & Volumes',
    analogy: 'Think of cloud object storage like a **giant self-storage warehouse**: ridiculously cheap and infinitely big, but you cannot erase one sentence inside a sealed box—you put a new box on the shelf and update the inventory list.',
    definition: 'Object stores (**AWS S3, Azure ADLS Gen2, GCP GCS**) hold immutable files cheaply at petabyte scale. **Unity Catalog Volumes** (`/Volumes/catalog/schema/volume`) wrap those paths in central RBAC governance.',
    howItWorks: [
      'Files are stored as immutable objects addressed by bucket + key prefix.',
      'Throughput scales automatically across prefixes, while recursive `LIST` calls are slow.',
      'Unity Catalog Volumes grant `READ VOLUME` / `WRITE VOLUME` without exposing raw cloud keys.',
    ],
    whyItMatters: 'Separating cheap storage (~$0.02/GB/month) from elastic compute lets you keep years of raw history without paying for idle clusters.',
    commonMistake: 'Using legacy `/mnt/...` DBFS mounts instead of `/Volumes/...` Unity Catalog Volumes, or listing millions of files repeatedly.',
    bestPractices: [
      'Use **Auto Loader** file notifications instead of manual `LIST` loops at scale.',
      'Always store raw drops, checkpoints, and schemas inside **Unity Catalog Volumes**.',
    ],
    specs: '~$0.02/GB/mo · 99.999999999% durability · Immutable objects',
    codeExample: {
      language: 'sql',
      title: 'Create and grant a governed Unity Catalog Volume',
      snippet: `CREATE VOLUME IF NOT EXISTS retail.raw.landing_files;
GRANT READ VOLUME, WRITE VOLUME ON VOLUME retail.raw.landing_files
TO data_engineers;`,
    },
    relatedConcepts: ['Volumes', 'Auto Loader', 'Immutability'],
    learnRef: { lessonId: 'm03-l1', stepIndex: 0, label: 'Cloud Object Storage' },
  },
  {
    key: 'spark-core',
    match: ['driver', 'executor', 'dag', 'task', 'core slot', 'stage', 'worker', 'cluster', 'spark', 'catalyst', 'tungsten', 'photon', 'simd', 'narrow', 'wide', 'lazy', 'udf', 'serialization', 'batch eval', 'jvm'],
    category: 'Apache Spark & Photon Engine',
    analogy: 'Think of Spark like a **restaurant kitchen**: the **Driver** is the head chef reading the order ticket and writing the plan (never chopping onions!), and **Executors** are line cooks chopping separate bowls of veggies (**partitions**) in parallel.',
    definition: '**Apache Spark** splits huge datasets into **partitions** and processes them in parallel across worker **Executors**. **Photon** is Databricks’ C++ vectorized engine that runs those operations using SIMD CPU instructions with zero JVM garbage-collection pauses.',
    howItWorks: [
      'Transformations (`filter`, `select`, `join`) are **lazy**—they only draw the blueprint.',
      'An **Action** (`write`, `count`, `show`) tells the Driver to optimize the plan with **Catalyst**.',
      'The Driver splits the DAG into stages at shuffle boundaries and assigns 1 task per partition.',
      '**Photon** runs compatible operators in fast C++ columnar batches (watch for `Photon*` in Spark UI).',
    ],
    whyItMatters: 'Understanding lazy execution, partitions, and Photon is the difference between a 2-minute job costing $2 and a 4-hour job costing $180.',
    commonMistake: 'Calling `.collect()` on a massive table (crashes the Driver) or using row-by-row Python `@udf` functions (breaks Photon C++ vectorization).',
    bestPractices: [
      'Use native `pyspark.sql.functions` instead of Python UDFs whenever possible.',
      'Filter and select only needed columns *before* wide `groupBy()` or `join()` calls.',
      'Aim for **128–256 MB** per input partition and **2–4× partitions** per core slot.',
    ],
    codeExample: {
      language: 'python',
      title: 'Inspect partition count and physical Photon plan',
      snippet: `df = spark.read.table("sales.silver.orders").filter("status = 'PAID'")
print("Partitions:", df.rdd.getNumPartitions())
df.explain(mode="formatted")  # Verify Photon* operators & PushedFilters`,
    },
    relatedConcepts: ['Driver', 'Executors', 'DAG', 'Catalyst', 'Photon'],
    learnRef: { lessonId: 'm02-l1', stepIndex: 0, label: 'Driver, Executors & DAG' },
  },
  {
    key: 'shuffle-skew',
    match: ['shuffle', 'exchange', 'skew', 'straggler', '199/200', 'spill', 'nvme', 'aqe', 'adaptive', 'salt', 'hash', 'sort-merge', 'smj', 'broadcast', 'bhj', 'small file', 'optimize', 'z-order', 'zorder', 'liquid', 'cluster by', 'partition', 'predictive'],
    category: 'Performance & Optimization',
    analogy: 'Imagine **10 people sorting 1,000 playing cards by suit**, except **950 cards are Spades**. Nine friends finish in 5 seconds and sit idle while one unlucky friend sweats for 20 minutes—that is **Data Skew**.',
    definition: 'A **Shuffle (`Exchange`)** sends data across the network to group matching keys. **Skew** overloads one task with hot keys; **Spill** dumps overflow memory to slow disk; **AQE** auto-splits skewed tasks and **Liquid Clustering** keeps files co-located without small-file blowups.',
    howItWorks: [
      'Spark hashes join/groupBy keys across executors (`hash(key) % N`).',
      'If one key (`NULL`, `"GUEST"`, huge tenant) holds 80% of rows, one executor stalls (**199/200 straggler**).',
      '**AQE** measures real bytes after Stage 1, coalesces tiny partitions, splits huge ones, and can upgrade SMJ → **BroadcastHashJoin**.',
      '**Liquid Clustering** (`CLUSTER BY`) keeps related rows grouped across 128 MB–1 GB Parquet files incrementally.',
    ],
    whyItMatters: 'The **5 S’s** (Skew, Spill, Shuffle, Small Files, Serialization) explain 95% of runaway Databricks bills.',
    commonMistake: 'Doubling cluster worker count to fix a skewed task or over-partitioning a table by `user_id` (creating 10 million tiny files!).',
    bestPractices: [
      'Default to **Liquid Clustering** (`CLUSTER BY`) instead of rigid Hive `PARTITIONED BY` + manual `ZORDER BY`.',
      'Broadcast small filtered dimensions (< ~50 MB) to eliminate fact-table shuffles.',
      'Enable **Predictive Optimization** on Unity Catalog schemas to automate `OPTIMIZE` and `VACUUM`.',
    ],
    codeExample: {
      language: 'sql',
      title: 'Fix small files & layout with Liquid Clustering',
      snippet: `CREATE TABLE sales.silver.events (
  event_date DATE, tenant_id STRING, user_id STRING, amount DOUBLE
) USING DELTA
CLUSTER BY (event_date, tenant_id);

ALTER SCHEMA sales.silver ENABLE PREDICTIVE OPTIMIZATION;`,
    },
    relatedConcepts: ['AQE', 'Salting', 'Broadcast Join', 'Liquid Clustering', '5 S’s'],
    learnRef: { lessonId: 'm02-l3', stepIndex: 0, label: 'Shuffle, Skew & AQE' },
  },
  {
    key: 'streaming-cdc',
    match: ['auto loader', 'cloudfiles', 'kafka', 'event hub', 'kinesis', 'cdc', 'debezium', 'apply changes', 'auto cdc', 'watermark', 'late', 'rocksdb', 'state store', 'trigger', 'availablenow', 'micro-batch', 'stream', 'checkpoint', 'rescued'],
    category: 'Ingestion & Streaming',
    analogy: 'Think of streaming like a **conveyor belt with a bookmark**: if the power blinks, you don’t re-pack every box from 8 AM—you glance at your **checkpoint bookmark** and pick up at the exact next box.',
    definition: '**Auto Loader (`cloudFiles`)** incrementally ingests new cloud files once and rescues unexpected schema fields safely. **Structured Streaming** & **Kafka CDC** process real-time change feeds while **Watermarks** cap memory state safely.',
    howItWorks: [
      '`cloudFiles` (or Kafka) discovers only newly arrived files/offsets since the last checkpoint.',
      'Checkpoints in a Unity Catalog Volume guarantee **exactly-once** processing on retry.',
      'Unexpected columns land safely in `_rescued_data` instead of crashing prod.',
      '**Watermarks** (`max(event_ts) - threshold`) tell RocksDB when old event windows can be evicted.',
    ],
    whyItMatters: 'Lets you write pipeline logic **once** and switch cost/latency seamlessly with `trigger(availableNow=True)` vs continuous streaming.',
    commonMistake: 'Sharing one `checkpointLocation` between two streams, or forgetting `.withWatermark()` on streaming aggregations (causing RocksDB OOM).',
    bestPractices: [
      'Use `trigger(availableNow=True)` for scheduled incremental batch pipelines (lowest cost!).',
      'Use `APPLY CHANGES INTO` with a monotonically increasing source sequence key for SCD Type 2 CDC.',
      'Monitor Kafka consumer lag and `dropped_records` metrics continuously.',
    ],
    codeExample: {
      language: 'python',
      title: 'Cost-efficient Auto Loader with schema evolution & rescue',
      snippet: `(spark.readStream.format("cloudFiles")
  .option("cloudFiles.format", "json")
  .option("cloudFiles.schemaLocation", "/Volumes/ops/schemas/orders")
  .option("cloudFiles.schemaEvolutionMode", "rescue")
  .load("/Volumes/retail/raw/orders/")
  .writeStream
  .option("checkpointLocation", "/Volumes/ops/chk/orders")
  .trigger(availableNow=True)
  .toTable("retail.bronze.orders"))`,
    },
    relatedConcepts: ['Auto Loader', 'Watermarks', 'RocksDB', 'CDC', 'availableNow'],
    learnRef: { lessonId: 'm04-l2', stepIndex: 0, label: 'Auto Loader & Streaming' },
  },
  {
    key: 'transform-ops',
    match: ['lakeflow', 'dlt', 'declarative', 'dbt', 'merge', 'upsert', 'idempot', 'expectation', 'quarantine', 'alert', 'job', 'workflow', 'dab', 'bundle', 'ci/cd', 'cicd', 'serverless', 'all-purpose', 'compute', 'repair', 'rerun', 'service principal'],
    category: 'Pipelines, DataOps & Compute',
    analogy: 'Think of **Lakeflow Jobs + DABs** like an **automated factory assembly line built from blueprints in Git**: if Station 3 jams, you fix the part and restart *from Station 3* (**Repair & Rerun**)—you never throw away Stations 1 and 2.',
    definition: '**Lakeflow Declarative Pipelines (DLT)** and **dbt-databricks** turn SQL/Python into tested, repeatable DAGs. **Databricks Asset Bundles (DABs)** package them in Git YAML for safe Dev → Staging → Prod deployments using **Service Principals**.',
    howItWorks: [
      'Author pipelines declaratively (`STREAMING TABLE`, `MATERIALIZED VIEW`, or dbt `ref()`).',
      'Attach **Expectations** (`warn`, `drop`, `fail`) and route bad rows to a **Quarantine** table.',
      'Validate and deploy YAML bundles via CI/CD using `databricks bundle validate/deploy`.',
      'Run scheduled workloads on **Job Compute / Serverless**, never expensive All-Purpose clusters.',
    ],
    whyItMatters: 'Eliminates brittle manual UI clicks, stops silent bad data from hitting dashboards, and cuts compute bills 40–70%.',
    commonMistake: 'Scheduling production jobs on an **All-Purpose** interactive cluster or deploying prod pipelines with a personal laptop token.',
    bestPractices: [
      'Always deduplicate the source batch before `MERGE INTO` on primary key.',
      'Use **Repair & Rerun** on failed multi-task Lakeflow Jobs instead of re-running the whole DAG.',
      'Enforce **Cluster Policies** with auto-termination and cost tags.',
    ],
    codeExample: {
      language: 'bash',
      title: 'Validate & deploy a Databricks Asset Bundle to prod',
      snippet: `databricks bundle validate -t prod
databricks bundle deploy -t prod
databricks bundle run nightly_lakehouse_job -t prod`,
    },
    relatedConcepts: ['Lakeflow Jobs', 'DLT', 'dbt', 'DABs', 'Compute Selection'],
    learnRef: { lessonId: 'm07-l1', stepIndex: 0, label: 'Lakeflow Jobs & DAGs' },
  },
  {
    key: 'governance-uc',
    match: ['unity catalog', 'metastore', 'catalog', 'schema', 'rbac', 'grant', 'row filter', 'column mask', 'pii', 'lineage', 'delta sharing', 'share', 'federation', 'managed table', 'external table', 'data mesh', 'domain', 'abac', 'policy', 'audit', 'compliance', 'analyst', 'token', 'sql warehouse'],
    category: 'Governance & Unity Catalog',
    analogy: 'Think of **Unity Catalog** like a **single hotel master keycard system**: one badge tracks *which room* you may open, hides VIP guest info you shouldn’t see (**Column Mask**), and logs every door swipe (**Audit Log**).',
    definition: '**Unity Catalog** is Databricks’ central security and metadata layer using a **3-level namespace** (`catalog.schema.table`) to govern tables, Volumes, AI models, Row Filters, Column Masks, column-level lineage, and zero-copy Delta Sharing.',
    howItWorks: [
      'A user needs three additive grants to read a table: `USE CATALOG` + `USE SCHEMA` + `SELECT`.',
      'Row Filters and Column Masks run transparently inside every SQL/PySpark query plan.',
      'Column-level lineage records exact source-to-dashboard dependencies automatically.',
      '**Delta Sharing** gives partners live read-only access without copying files.',
    ],
    whyItMatters: 'One governed copy replaces dozens of risky regional table duplicates and gives auditors exact proof of who touched PII and when.',
    commonMistake: 'Granting permissions to individual user emails instead of **account-level SCIM groups**, or forgetting `is_account_group_member()`.',
    bestPractices: [
      'Default to **Managed Tables** in Unity Catalog so Predictive Optimization works automatically.',
      'Remember: `DROP TABLE` deletes files for **Managed** tables; metadata-only for **External** tables.',
      'Use **one metastore per cloud region** and isolate domains by catalog (`finance_prod`, `risk_prod`).',
    ],
    codeExample: {
      language: 'sql',
      title: 'Least-privilege 3-level Unity Catalog grant',
      snippet: `GRANT USE CATALOG ON CATALOG finance_prod TO finance_analysts;
GRANT USE SCHEMA ON SCHEMA finance_prod.gold TO finance_analysts;
GRANT SELECT ON TABLE finance_prod.gold.monthly_pnl TO finance_analysts;`,
    },
    relatedConcepts: ['3-Level Namespace', 'Row Filters', 'Column Masks', 'Delta Sharing', 'Volumes'],
    learnRef: { lessonId: 'm08-l1', stepIndex: 0, label: 'Unity Catalog Overview' },
  },
  {
    key: 'observability-finops',
    match: ['spark ui', 'explain', 'monitor', 'drift', 'profile_metrics', 'drift_metrics', 'system.billing', 'system.access', 'finops', 'dbu', 'cost', 'billing', 'pagerduty', 'slack', 'runbook', 'oncall', 'sql alert', 'telemetry'],
    category: 'Observability & FinOps',
    analogy: 'Think of **Observability & FinOps** like a **car dashboard**: speed tells you performance (**Spark UI**), the check-engine light warns about bad fuel (**Drift Monitoring**), and the MPG gauge tells you where gas money goes (**System Tables**).',
    definition: 'Databricks exposes operational, security, and cost telemetry directly as SQL-queryable Delta tables (`system.billing.usage`, `system.access.audit`) alongside **Lakehouse Monitoring** (`profile_metrics` & `drift_metrics`).',
    howItWorks: [
      'Spark UI & `EXPLAIN FORMATTED` pinpoint skew, spill, and Photon fallbacks before scaling compute.',
      'Lakehouse Monitoring uses Change Data Feed to track null %, quantiles, and statistical drift.',
      'Joining `system.billing.usage` with `list_prices` attributes exact dollar spend by team/domain tag.',
    ],
    whyItMatters: 'Catches silent null spikes and runaway DBU costs in hours instead of discovering them on a surprise monthly invoice.',
    commonMistake: 'Monitoring every temporary staging table or slicing Lakehouse Monitors by high-cardinality IDs like `user_id`.',
    bestPractices: [
      'Mandate `domain`, `env`, and `owner` tags via Cluster Policies.',
      'Track **cost per GB processed** rather than raw total spend.',
      'Route SQL Alerts on `drift_metrics` and DBU spikes straight to Slack/PagerDuty.',
    ],
    codeExample: {
      language: 'sql',
      title: 'Top 10 costliest jobs over the last 7 days',
      snippet: `SELECT usage_metadata.job_id, ROUND(SUM(usage_quantity), 1) AS dbus
FROM system.billing.usage
WHERE usage_date >= current_date() - 7
GROUP BY 1 ORDER BY dbus DESC LIMIT 10;`,
    },
    relatedConcepts: ['Spark UI', 'Lakehouse Monitoring', 'System Tables', 'FinOps'],
    learnRef: { lessonId: 'm09-l3', stepIndex: 0, label: 'System Tables & FinOps' },
  },
  {
    key: 'ai-ml-feature',
    match: ['feature store', 'online table', 'model serving', 'mlflow', 'vector search', 'rag', 'embedding', 'chunk', 'hybrid', 'bm25', 'llm', 'ml', 'fraud', 'decision', 'payment request', 'on-demand', 'risk'],
    category: 'Lakehouse AI & Feature Serving',
    analogy: 'Think of **Online Tables & Vector Search** like a **cheat-sheet index card** kept automatically synced with your giant library (**Delta Lake**): AI apps grab the exact fact in milliseconds instead of re-reading the entire library.',
    definition: 'Databricks syncs governed **Delta tables** (with Change Data Feed enabled) automatically to millisecond **Online Tables** (for real-time ML features) and **Vector Search Delta Sync Indexes** (for grounded RAG AI apps).',
    howItWorks: [
      'Compute features or document chunks once inside a Unity Catalog Delta table with CDF enabled.',
      'For ML training, use **point-in-time AS-OF joins** so models never peek at future data.',
      'Sync latest snapshots continuously to Online Tables (< 10 ms KV) or Vector Search Indexes (~30–80 ms).',
      'Evaluate model drift and RAG groundedness continuously with MLflow & Lakehouse Monitoring.',
    ],
    whyItMatters: 'Eliminates **train-serve skew** and keeps AI answers grounded in fresh, permission-checked enterprise data.',
    commonMistake: 'Forgetting `delta.enableChangeDataFeed = true`, or joining training labels with latest features instead of point-in-time values (data leakage!).',
    bestPractices: [
      'Always define a Unity Catalog primary key on Feature and Chunk tables.',
      'Store ACL tags (`department`, `tenant_id`) as metadata filters inside Vector Search.',
      'Combine dense embeddings with BM25 keyword search (**Hybrid Search**) for IDs and exact terms.',
    ],
    codeExample: {
      language: 'sql',
      title: 'Enable Change Data Feed for Online Table / Vector Sync',
      snippet: `ALTER TABLE docs.silver.knowledge_chunks
SET TBLPROPERTIES ('delta.enableChangeDataFeed' = 'true');`,
    },
    relatedConcepts: ['Change Data Feed', 'Point-in-Time Join', 'Online Tables', 'RAG', 'Vector Search'],
    learnRef: { lessonId: 'm10-l4', stepIndex: 0, label: 'Lakehouse AI & Vector Search' },
  },
];

export function matchKnowledgeEntry(node: DiagramNode): KnowledgeEntry | undefined {
  const haystack = `${node.label} ${node.sublabel ?? ''} ${node.definition ?? ''} ${(node.relatedConcepts ?? []).join(' ')}`.toLowerCase();
  let best: { entry: KnowledgeEntry; score: number } | undefined;

  for (const entry of KNOWLEDGE_BASE) {
    let score = 0;
    for (const kw of entry.match) {
      if (haystack.includes(kw)) {
        // Longer keyword matches are more specific
        score += kw.length >= 6 ? 3 : 2;
      }
    }
    if (score > 0 && (!best || score > best.score)) {
      best = { entry, score };
    }
  }
  return best?.entry;
}

export interface InspectorEdgeLink {
  edge: DiagramEdge;
  peer: DiagramNode;
  direction: 'incoming' | 'outgoing';
}

export interface EnrichedNodeContext {
  category: string;
  analogy: string;
  definition: string;
  description: string;
  howItWorks: string[];
  whyItMatters: string;
  commonMistake: string;
  bestPractices: string[];
  role?: string;
  specs?: string;
  costNote?: string;
  codeExamples: CodeExample[];
  alternatives: Alternative[];
  relatedConcepts: string[];
  learnRef?: { lessonId: string; stepIndex: number; label: string };
  connections: InspectorEdgeLink[];
}

export function buildEnrichedNode(
  node: DiagramNode,
  scene?: DiagramScene,
  stepContext?: Pick<LessonStep, 'headline' | 'definition' | 'paragraphs' | 'processSteps' | 'keyInsight' | 'watchOut' | 'bestPractices' | 'code'>
): EnrichedNodeContext {
  const kb = matchKnowledgeEntry(node);

  // Build live upstream/downstream links straight from the current diagram
  const connections: InspectorEdgeLink[] = [];
  if (scene) {
    const byId = new Map(scene.nodes.map((n) => [n.id, n]));
    for (const e of scene.edges) {
      if (e.to === node.id) {
        const peer = byId.get(e.from);
        if (peer) connections.push({ edge: e, peer, direction: 'incoming' });
      } else if (e.from === node.id) {
        const peer = byId.get(e.to);
        if (peer) connections.push({ edge: e, peer, direction: 'outgoing' });
      }
    }
  }

  const incomingNames = connections
    .filter((c) => c.direction === 'incoming')
    .map((c) => c.peer.label);
  const outgoingNames = connections
    .filter((c) => c.direction === 'outgoing')
    .map((c) => c.peer.label);

  const flowSentence =
    incomingNames.length || outgoingNames.length
      ? `In this diagram, **${node.label}** ${
          incomingNames.length ? `receives data from **${incomingNames.join(', ')}**` : 'acts as an entry point'
        } and ${
          outgoingNames.length ? `sends output to **${outgoingNames.join(', ')}**` : 'produces the final stage output'
        }.`
      : '';

  const fallbackDef =
    node.definition ??
    node.details?.role ??
    kb?.definition ??
    `**${node.label}**${node.sublabel ? ` (${node.sublabel})` : ''} is a key step in this architecture. ${flowSentence || (stepContext?.headline ?? '')}`;

  const fallbackDesc =
    node.description ??
    [flowSentence, stepContext?.keyInsight ?? stepContext?.paragraphs?.[0] ?? '']
      .filter(Boolean)
      .join(' ');

  const howItWorks = kb?.howItWorks?.length
    ? kb.howItWorks
    : stepContext?.processSteps?.length
    ? stepContext.processSteps
    : [
        incomingNames.length
          ? `Receives input from ${incomingNames.join(', ')}.`
          : `Initiates this pipeline step (${node.sublabel ?? node.label}).`,
        `Performs the core responsibility shown here: ${node.sublabel || node.role || node.label}.`,
        outgoingNames.length
          ? `Hands validated results downstream to ${outgoingNames.join(', ')}.`
          : `Finalizes the output for this diagram stage.`,
      ];

  const codeExamples: CodeExample[] = [
    ...(node.codeExamples ?? []),
    ...(node.codeExamples?.length
      ? []
      : kb?.codeExample
      ? [kb.codeExample]
      : stepContext?.code
      ? [{ ...stepContext.code, note: `From the current step: ${stepContext.headline}` }]
      : []),
  ];

  const alternatives: Alternative[] = [
    ...(node.alternatives ?? []),
    ...(node.alternatives?.length ? [] : kb?.alternatives ?? []),
  ];

  const relatedConcepts = Array.from(
    new Set([...(node.relatedConcepts ?? []), ...(kb?.relatedConcepts ?? [])])
  );

  return {
    category: kb?.category ?? 'Architecture Component',
    analogy:
      kb?.analogy ??
      `Think of **${node.label}** as a dedicated station on an assembly line${
        node.sublabel ? ` focused on **${node.sublabel}**` : ''
      }—keeping this responsibility isolated makes the whole pipeline easier to debug, scale, and govern.`,
    definition: fallbackDef,
    description: fallbackDesc,
    howItWorks,
    whyItMatters:
      kb?.whyItMatters ??
      stepContext?.keyInsight ??
      `Understanding **${node.label}** helps you spot bottlenecks, avoid runaway compute costs, and design pipelines that fail safely instead of silently corrupting dashboards.`,
    commonMistake:
      kb?.commonMistake ??
      stepContext?.watchOut ??
      `Treating **${node.label}** as a black box—always inspect its inputs, outputs, and failure behavior before shipping to production.`,
    bestPractices:
      kb?.bestPractices?.length
        ? kb.bestPractices
        : stepContext?.bestPractices?.length
        ? stepContext.bestPractices
        : [
            'Validate inputs and outputs explicitly so bad data never silently spreads downstream.',
            'Monitor runtime metrics, cost, and data volume trends after every change.',
          ],
    role: node.role ?? node.details?.role,
    specs: node.specs ?? node.details?.specs ?? kb?.specs,
    costNote: node.costNote ?? node.details?.costNote ?? kb?.costNote,
    codeExamples,
    alternatives,
    relatedConcepts,
    learnRef: node.learnRef ?? node.details?.learnRef ?? kb?.learnRef,
    connections,
  };
}
