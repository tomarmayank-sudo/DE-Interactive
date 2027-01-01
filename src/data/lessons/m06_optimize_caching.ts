import { FullLesson } from '../../types/schema';

export const m06OptimizeCaching: FullLesson = {
  id: 'm06-l4',
  moduleNumber: '06',
  moduleTitle: 'Performance & Optimization',
  lessonNumber: 4,
  totalInModule: 4,
  title: 'OPTIMIZE, Predictive IO & Caching',
  subtitle: 'Bin-pack tiny files, automate Delta maintenance, and accelerate hot analytics reads with disk caching.',
  duration: '8 min',
  difficulty: 'Beginner',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'How OPTIMIZE bin-packs small Parquet files into optimal 128 MB–1 GB targets',
    'How Predictive Optimization automates OPTIMIZE, VACUUM, and ANALYZE TABLE',
    'The difference between Databricks Disk Cache (NVMe) and Spark df.cache()',
    'When to enable autoOptimize write settings vs scheduled compaction',
  ],
  steps: [
    {
      id: 'optimize-binpack',
      shortTitle: 'OPTIMIZE',
      stepKind: 'process',
      headline: 'Compact thousands of tiny files into balanced Parquet targets',
      definition:
        '`OPTIMIZE` is a Delta Lake maintenance command that reads small Parquet files, bin-packs them into optimally sized files (~128 MB to 1 GB), and atomically swaps them in `_delta_log` without blocking concurrent readers.',
      paragraphs: [
        'Streaming appends and frequent MERGE jobs naturally generate many small files over time. Small files hurt query speed because Spark wastes time on cloud object store `LIST`, `HEAD`, and footer parsing.',
        'Because `OPTIMIZE` writes an atomic Delta commit, live BI queries never see duplicate or missing rows during compaction.',
      ],
      kpis: [
        { label: 'BEFORE FILES', value: '48,000', tone: 'bad', note: 'Avg 400 KB' },
        { label: 'AFTER FILES', value: '64', tone: 'good', note: 'Avg 300 MB' },
        { label: 'SCAN SPEEDUP', value: '12×', tone: 'good', note: 'Fewer S3 GETs' },
        { label: 'READER IMPACT', value: 'Zero lock', tone: 'good', note: 'ACID snapshot' },
      ],
      code: {
        language: 'sql',
        title: 'Run OPTIMIZE and enable Predictive Optimization',
        snippet: `-- Manual compaction
OPTIMIZE commerce.silver.orders;

-- Recommended: automate OPTIMIZE, VACUUM & ANALYZE on managed UC tables
ALTER SCHEMA commerce.gold ENABLE PREDICTIVE OPTIMIZATION;`,
      },
      diagram: {
        nodes: [
          { id: 'tiny', label: 'Small Files', sublabel: '48,000 × 400 KB', shape: 'stack', tone: 'coral', x: 155, y: 245, w: 146, h: 34, badge: 'HIGH OVERHEAD', badgeTone: 'coral', definition: 'Thousands of tiny Parquet files causing slow metadata scans and excessive cloud GET calls.', role: 'Fragmented storage' },
          { id: 'opt', label: 'OPTIMIZE Job', sublabel: 'Bin-pack + Liquid', shape: 'hexagon', tone: 'sage', x: 455, y: 245, w: 148, h: 34, badge: 'ATOMIC SWAP', badgeTone: 'sage', definition: 'Rewrites small files into larger compacted Parquet files and commits remove/add actions to _delta_log.', role: 'Compaction engine' },
          { id: 'big', label: 'Healthy Files', sublabel: '64 × 300 MB', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 146, h: 36, badge: '12× FASTER', badgeTone: 'sage', definition: 'Optimal Parquet file sizes with rich min/max column stats for fast data skipping.', role: 'Optimized Delta storage' },
        ],
        edges: [
          { id: 'e1', from: 'tiny', to: 'opt', color: 'red', label: '48k reads', packets: 3 },
          { id: 'e2', from: 'opt', to: 'big', color: 'green', label: '64 writes', packets: 2 },
        ],
        legend: [
          { color: 'red', label: 'Small-file bottleneck' },
          { color: 'green', label: 'Compacted Delta files' },
        ],
      },
    },
    {
      id: 'caching-predictive',
      shortTitle: 'Caching',
      stepKind: 'tradeoff',
      headline: 'Disk Cache (automatic) vs Spark df.cache() (manual RAM)',
      paragraphs: [
        'Databricks automatically caches decompressed remote Parquet blocks on fast local worker **NVMe SSDs**—no code required.',
        'By contrast, manual `df.cache()` holds JVM heap/off-heap objects in RAM and should only be used when a single DataFrame is scanned multiple times inside one job.',
      ],
      tradeoffs: [
        {
          option: 'Databricks Disk Cache (Default)',
          pros: 'Automatic, zero code, survives across users/queries on the same cluster, uses cheap NVMe.',
          cons: 'Only speeds up repeated scans of remote Parquet/Delta files.',
          whenToUse: 'Virtually all BI SQL Warehouses and repeated analytical table scans.',
        },
        {
          option: 'Spark df.cache() / persist()',
          pros: 'Caches computed intermediate DataFrames in executor memory.',
          cons: 'Consumes RAM needed for shuffles/joins; risks disk spill if overused.',
          whenToUse: 'Iterative ML loops or a heavy transformed DataFrame reused 2+ times in one script.',
        },
      ],
      bestPractices: [
        'Enable **Predictive Optimization** on Unity Catalog schemas instead of maintaining custom cron `OPTIMIZE`/`VACUUM` jobs.',
        'Always call `df.unpersist()` after reusing a manually cached DataFrame.',
        'Remember: `OPTIMIZE` does **not** delete old small files immediately—`VACUUM` removes unreferenced files after the retention period (default 7 days).',
      ],
      examTip: 'Classic exam distinction: `OPTIMIZE` compacts files and creates a new Delta version; old files remain for Time Travel until `VACUUM` runs.',
      kpis: [
        { label: 'DISK CACHE', value: 'Auto NVMe', tone: 'good', note: 'Enabled by default' },
        { label: 'DF.CACHE()', value: 'Manual RAM', tone: 'warn', note: 'Remember unpersist()' },
        { label: 'PREDICTIVE OPT', value: 'UC Managed', tone: 'good', note: 'Auto OPTIMIZE+VACUUM' },
        { label: 'CLEANUP', value: 'VACUUM 168h', tone: 'default', note: 'Default retention' },
      ],
      diagram: {
        nodes: [
          { id: 's3', label: 'Cloud Object Store', sublabel: 'S3 / ADLS / GCS', shape: 'cylinder', tone: 'sky', x: 155, y: 245, w: 148, h: 34, definition: 'Durable source storage (~50–100 ms per GET).', role: 'Cold remote storage' },
          { id: 'nvme', label: 'Disk Cache (NVMe)', sublabel: 'Automatic SSD copy', shape: 'stack', tone: 'sage', x: 455, y: 175, w: 152, h: 32, badge: 'AUTO ON', badgeTone: 'sage', definition: 'Transparently caches read Parquet pages on fast local SSDs.', role: 'Hot local cache' },
          { id: 'ram', label: 'Spark RAM Cache', sublabel: 'Manual df.cache()', shape: 'block', tone: 'amber', x: 455, y: 315, w: 152, h: 30, badge: 'MANUAL', badgeTone: 'amber', definition: 'Caches transformed DataFrame blocks in executor JVM memory.', role: 'In-job reuse' },
          { id: 'q', label: 'Photon Engine', sublabel: 'Sub-second scans', shape: 'hexagon', tone: 'lavender', x: 750, y: 245, w: 140, h: 34, definition: 'Executes vectorized SQL directly from local NVMe or RAM.', role: 'Query engine' },
        ],
        edges: [
          { id: 'e1', from: 's3', to: 'nvme', color: 'green', label: '1st read', packets: 2 },
          { id: 'e2', from: 'nvme', to: 'q', color: 'green', label: 'NVMe hit', packets: 3 },
          { id: 'e3', from: 'ram', to: 'q', color: 'amber', label: 'reuse', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Automatic Disk Cache' },
          { color: 'amber', label: 'Manual Spark cache' },
        ],
      },
    },
  ],
};
