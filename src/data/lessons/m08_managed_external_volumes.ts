import { FullLesson } from '../../types/schema';

export const m08ManagedExternalVolumes: FullLesson = {
  id: 'm08-l2',
  moduleNumber: '08',
  moduleTitle: 'Governance & Unity Catalog',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Managed vs External Tables & Volumes',
  subtitle: 'Understand data lifecycle ownership when dropping tables—and how Volumes govern raw files, models, and checkpoints.',
  duration: '7 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'The critical lifecycle difference when running DROP TABLE on Managed vs External tables',
    'When to use Unity Catalog Managed tables for Predictive Optimization & simplicity',
    'How Volumes govern non-tabular assets (raw JSON, PDFs, checkpoints, ML artifacts)',
    'Why DBFS root mounts are deprecated in favor of Unity Catalog Volumes',
  ],
  steps: [
    {
      id: 'managed-vs-external',
      shortTitle: 'Managed vs Ext',
      stepKind: 'concept',
      headline: 'DROP TABLE deletes files for Managed tables—metadata only for External',
      definition:
        'A **Managed Table** lets Unity Catalog own both metadata *and* underlying Parquet/Delta files; `DROP TABLE` deletes both. An **External Table** registers a custom `LOCATION`; `DROP TABLE` removes only the catalog entry while keeping cloud files intact.',
      paragraphs: [
        'This single distinction is one of the most heavily tested concepts on Databricks Associate & Pro certifications—and one of the costliest mistakes in real production environments.',
        'Databricks recommends **Managed Tables** by default because they unlock automated Predictive Optimization (`OPTIMIZE`, `VACUUM`, `ANALYZE`) and cleaner lifecycle management.',
      ],
      kpis: [
        { label: 'MANAGED DROP', value: 'Meta + Files', tone: 'bad', note: 'Data deleted' },
        { label: 'EXTERNAL DROP', value: 'Meta Only', tone: 'good', note: 'Files preserved' },
        { label: 'PREDICTIVE OPT', value: 'Managed Only', tone: 'good', note: 'Auto maintenance' },
        { label: 'VOLUMES', value: 'Non-tabular', tone: 'default', note: 'JSON, PDF, checkpoints' },
      ],
      code: {
        language: 'sql',
        title: 'Create a Managed table, External table, and Volume',
        snippet: `-- 1. Managed table (no LOCATION clause; UC owns lifecycle)
CREATE TABLE sales.silver.orders (order_id STRING, amount DOUBLE) USING DELTA;

-- 2. External table (explicit LOCATION; files stay on DROP)
CREATE TABLE sales.bronze.legacy_orders (order_id STRING, amount DOUBLE)
USING DELTA LOCATION 's3://corp-lakehouse/legacy/orders/';

-- 3. Managed Volume for raw landing files & streaming checkpoints
CREATE VOLUME IF NOT EXISTS sales.raw.landing_files;`,
      },
      diagram: {
        nodes: [
          { id: 'uc', label: 'Unity Catalog', sublabel: '3-level namespace', shape: 'hexagon', tone: 'lavender', x: 170, y: 245, w: 148, h: 36, badge: 'GOVERNED', badgeTone: 'lavender', definition: 'Central metastore managing permissions, metadata, and storage credentials.', role: 'Control plane' },
          { id: 'mgt', label: 'Managed Table', sublabel: 'DROP = delete data', shape: 'cylinder', tone: 'sage', x: 470, y: 165, w: 150, h: 34, badge: 'DEFAULT', badgeTone: 'sage', definition: 'UC manages storage path, layout, Predictive Optimization, and full deletion lifecycle (with 30-day UNDROP recovery).', role: 'Owned Delta table' },
          { id: 'ext', label: 'External Table', sublabel: 'DROP = keep files', shape: 'cylinder', tone: 'amber', x: 470, y: 325, w: 150, h: 34, badge: 'LOCATION', badgeTone: 'amber', definition: 'Points to an External Location path owned by another tool or retention policy.', role: 'Referenced files' },
          { id: 'vol', label: 'UC Volume', sublabel: '/Volumes/cat/sch/vol', shape: 'stack', tone: 'sky', x: 750, y: 245, w: 148, h: 34, badge: 'RAW FILES', badgeTone: 'sky', definition: 'Governs arbitrary non-tabular files—Auto Loader landing drops, CSVs, PDFs, checkpoints, and schemas.', role: 'File governance' },
        ],
        edges: [
          { id: 'e1', from: 'uc', to: 'mgt', color: 'green', label: 'owns both', packets: 2 },
          { id: 'e2', from: 'uc', to: 'ext', color: 'amber', label: 'metadata only', packets: 2 },
          { id: 'e3', from: 'uc', to: 'vol', color: 'blue', label: 'READ/WRITE VOLUME', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Full UC ownership' },
          { color: 'amber', label: 'External storage path' },
          { color: 'blue', label: 'Non-tabular files' },
        ],
      },
    },
    {
      id: 'uc-tradeoffs',
      shortTitle: 'Trade-offs',
      stepKind: 'tradeoff',
      headline: 'Pick Managed Tables, External Tables, or Volumes intentionally',
      paragraphs: [
        'Use `UNDROP TABLE` within Unity Catalog’s soft-delete window if a Managed table is dropped accidentally—but design ownership right from day one.',
      ],
      tradeoffs: [
        {
          option: 'Managed Delta Tables',
          pros: 'Full Predictive Optimization, simple ACLs, no manual S3 path sprawl, UNDROP recovery.',
          cons: 'Tighter lifecycle coupling to Unity Catalog (though still standard Parquet/Delta/Iceberg via UniForm).',
          whenToUse: 'Default choice for 90% of Bronze/Silver/Gold Lakehouse tables.',
        },
        {
          option: 'External Delta Tables',
          pros: 'Multiple external engines write directly; files survive DROP TABLE.',
          cons: 'Manual storage path hygiene and no automatic UC file deletion.',
          whenToUse: 'Legacy migrations or shared storage buckets outside UC lifecycle ownership.',
        },
        {
          option: 'Unity Catalog Volumes',
          pros: 'Replaces insecure DBFS mounts with fine-grained RBAC and audit logging.',
          cons: 'Not SQL-queryable as a table without reading via Spark/Auto Loader or `read_files()`.',
          whenToUse: 'Raw landing files, Auto Loader schemas, streaming checkpoints, PDFs, ML artifacts.',
        },
      ],
      bestPractices: [
        'Stop using legacy `/mnt/...` DBFS mounts—migrate to `/Volumes/<catalog>/<schema>/<volume>/...`.',
        'Grant `READ VOLUME` and `WRITE VOLUME` to service principals, not broad admin roles.',
        'Use `CREATE TABLE ... AS SELECT` without `LOCATION` so new tables default to Managed.',
      ],
      examTip: 'Remember: `UNDROP TABLE` can recover a recently dropped Unity Catalog Managed table (default 7 days) before permanent purge.',
      kpis: [
        { label: 'DBFS MOUNTS', value: 'Deprecated', tone: 'bad', note: 'Use Volumes' },
        { label: 'VOLUMES PATH', value: '/Volumes/c/s/v', tone: 'good', note: 'Audit logged' },
        { label: 'UNDROP WINDOW', value: '7 days', tone: 'good', note: 'UC safety net' },
        { label: 'DEFAULT CHOICE', value: 'Managed', tone: 'good', note: 'Delta + UniForm' },
      ],
      diagram: {
        nodes: [
          { id: 'dbfs', label: 'Legacy DBFS /mnt', sublabel: 'Deprecated', shape: 'block', tone: 'coral', x: 205, y: 245, w: 148, h: 32, badge: 'AVOID', badgeTone: 'coral', definition: 'Workspace-scoped mounts share credentials across all users and lack auditability.', role: 'Legacy anti-pattern' },
          { id: 'mig', label: 'Migrate to UC', sublabel: 'External Locations', shape: 'hexagon', tone: 'amber', x: 475, y: 245, w: 146, h: 34, definition: 'Map IAM roles/managed identities through Unity Catalog Storage Credentials.', role: 'Migration step' },
          { id: 'vol2', label: 'UC Managed Volume', sublabel: 'RBAC + Lineage', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 152, h: 34, badge: 'SECURE', badgeTone: 'sage', definition: 'Centralized, audited, least-privilege governance for every file in the Lakehouse.', role: 'Modern standard' },
        ],
        edges: [
          { id: 'e1', from: 'dbfs', to: 'mig', color: 'red', label: 'retire', packets: 2 },
          { id: 'e2', from: 'mig', to: 'vol2', color: 'green', label: 'govern', packets: 3 },
        ],
        legend: [
          { color: 'red', label: 'Retire legacy mounts' },
          { color: 'green', label: 'Adopt UC Volumes' },
        ],
      },
    },
  ],
};
