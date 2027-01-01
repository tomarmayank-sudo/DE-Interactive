import { FullLesson } from '../../types/schema';

export const m08LineageSharingFederation: FullLesson = {
  id: 'm08-l4',
  moduleNumber: '08',
  moduleTitle: 'Governance & Unity Catalog',
  lessonNumber: 4,
  totalInModule: 4,
  title: 'Lineage, Delta Sharing & Federation',
  subtitle: 'Track column-level impact, share live tables zero-copy across clouds, and query external databases in place.',
  duration: '8 min',
  difficulty: 'Advanced',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How Unity Catalog automatically captures table and column-level lineage',
    'How Delta Sharing shares live governed data zero-copy across clouds and platforms',
    'How Lakehouse Federation queries Postgres, Snowflake, and BigQuery without ETL duplication',
    'Trade-offs between Federation (live query) and ingestion into Delta Lake',
  ],
  steps: [
    {
      id: 'delta-sharing-lineage',
      shortTitle: 'Delta Sharing',
      stepKind: 'concept',
      headline: 'Share live Delta tables across clouds with zero data duplication',
      definition:
        '**Delta Sharing** is an open protocol for securely sharing live Delta tables, views, notebooks, and AI models with external organizations or other clouds—without copying gigabytes into SFTP buckets or brittle CSV exports.',
      paragraphs: [
        'Recipients authenticate via Databricks-to-Databricks (D2D) federation or open-protocol bearer tokens and read pre-signed, short-lived URLs straight from cloud storage.',
        'At the same time, Unity Catalog automatically logs **column-level lineage** into `system.access.column_lineage` across Spark, SQL, DLT, and dashboards.',
      ],
      kpis: [
        { label: 'DATA COPIES', value: 'Zero', tone: 'good', note: 'Live read-only share' },
        { label: 'LINEAGE', value: 'Column-level', tone: 'good', note: 'Auto captured' },
        { label: 'OPEN PROTOCOL', value: 'Spark/Pandas/BI', tone: 'good', note: 'No lock-in' },
        { label: 'FEDERATION', value: 'In-place SQL', tone: 'default', note: 'Postgres, Snowflake' },
      ],
      code: {
        language: 'sql',
        title: 'Create a Delta Share and publish a governed Gold table',
        snippet: `CREATE SHARE IF NOT EXISTS partner_retail_share
COMMENT 'Weekly sell-through share for retail partners';

ALTER SHARE partner_retail_share
ADD TABLE retail.gold.weekly_sales WITH HISTORY;

CREATE RECIPIENT acme_partner;
GRANT SELECT ON SHARE partner_retail_share TO RECIPIENT acme_partner;`,
      },
      diagram: {
        nodes: [
          { id: 'gold', label: 'retail.gold.weekly_sales', sublabel: 'Provider Delta table', shape: 'cylinder', tone: 'sage', x: 165, y: 245, w: 164, h: 36, badge: 'SOURCE', badgeTone: 'sage', definition: 'Single live Delta table stored in provider cloud bucket.', role: 'Shared asset' },
          { id: 'share', label: 'Delta Sharing Server', sublabel: 'Short-lived signed URLs', shape: 'hexagon', tone: 'lavender', x: 465, y: 245, w: 158, h: 36, badge: 'ZERO COPY', badgeTone: 'lavender', definition: 'Validates recipient ACLs and issues time-bound object store access tokens.', role: 'Open sharing protocol' },
          { id: 'ext1', label: 'External Databricks', sublabel: 'D2D live catalog', shape: 'block', tone: 'sky', x: 750, y: 165, w: 150, h: 32, definition: 'Recipient mounts the share as a read-only catalog inside their own Unity Catalog.', role: 'D2D consumer' },
          { id: 'ext2', label: 'Power BI / Pandas', sublabel: 'Open connector', shape: 'block', tone: 'amber', x: 750, y: 325, w: 150, h: 32, definition: 'Non-Databricks tools read directly using the open Delta Sharing REST protocol.', role: 'Open consumer' },
        ],
        edges: [
          { id: 'e1', from: 'gold', to: 'share', color: 'green', label: 'metadata + URL', packets: 2 },
          { id: 'e2', from: 'share', to: 'ext1', color: 'blue', label: 'D2D read', packets: 3 },
          { id: 'e3', from: 'share', to: 'ext2', color: 'amber', label: 'REST token', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Governed share grant' },
          { color: 'blue', label: 'Databricks-to-Databricks' },
          { color: 'amber', label: 'Open-source client' },
        ],
      },
    },
    {
      id: 'federation-tradeoffs',
      shortTitle: 'Federation',
      stepKind: 'tradeoff',
      headline: 'Know when to federate in place vs ingest into Delta Lake',
      paragraphs: [
        '**Lakehouse Federation** creates foreign catalogs pointing at PostgreSQL, MySQL, SQL Server, Snowflake, Redshift, or BigQuery so analysts can query them through Unity Catalog immediately.',
      ],
      tradeoffs: [
        {
          option: 'Lakehouse Federation (Live Query)',
          pros: 'Zero ETL pipeline to build; instant unified governance and discovery.',
          cons: 'Pushes query load to external DB; slower for massive joins; no Delta Time Travel.',
          whenToUse: 'Ad-hoc exploration, small lookup joins, or phased warehouse migrations.',
        },
        {
          option: 'Ingest into Delta Lake',
          pros: 'Sub-second Photon speed, ACID history, zero load on production OLTP databases.',
          cons: 'Requires ingestion pipeline (Auto Loader / Lakeflow Connect) and cloud storage.',
          whenToUse: 'High-concurrency BI dashboards, ML training, and core analytical tables.',
        },
      ],
      bestPractices: [
        'Use `system.access.column_lineage` before dropping or renaming any Gold column to spot broken dashboards.',
        'Enable `WITH HISTORY` on Delta Shares only when recipients need Time Travel or CDF streaming reads.',
        'Use D2D sharing whenever possible so you never rotate static bearer tokens manually.',
      ],
      examTip: 'Delta Sharing supports sharing tables, views, notebooks, and UC models across clouds—zero ETL copies needed.',
      kpis: [
        { label: 'FEDERATION ETL', value: 'None', tone: 'good', note: 'Foreign catalog' },
        { label: 'OLTP RISK', value: 'Live load', tone: 'warn', note: 'Use for light queries' },
        { label: 'IMPACT ANALYSIS', value: 'system.access', tone: 'good', note: 'column_lineage' },
        { label: 'TOKEN HYGIENE', value: 'Prefer D2D', tone: 'good', note: 'No static secrets' },
      ],
      diagram: {
        nodes: [
          { id: 'pg', label: 'Postgres / Snowflake', sublabel: 'Foreign Catalog', shape: 'cylinder', tone: 'amber', x: 165, y: 245, w: 158, h: 34, definition: 'External operational or warehouse database queried over JDBC/API via a UC Connection.', role: 'Remote source' },
          { id: 'fed', label: 'Lakehouse Federation', sublabel: 'Predicate pushdown', shape: 'hexagon', tone: 'sky', x: 465, y: 245, w: 158, h: 36, badge: 'NO COPY', badgeTone: 'sky', definition: 'Unifies discovery, ACLs, and lineage over external engines without moving data.', role: 'Unified query plane' },
          { id: 'bi', label: 'BI / Ad-Hoc SQL', sublabel: 'Single UC query', shape: 'block', tone: 'sage', x: 750, y: 245, w: 146, h: 32, definition: 'Analysts join foreign tables with local Delta Gold tables in one SQL statement.', role: 'Consumer' },
        ],
        edges: [
          { id: 'e1', from: 'pg', to: 'fed', color: 'amber', label: 'pushed SQL', packets: 2 },
          { id: 'e2', from: 'fed', to: 'bi', color: 'green', label: 'unified rows', packets: 2 },
        ],
        legend: [
          { color: 'amber', label: 'Live remote pushdown' },
          { color: 'green', label: 'Governed UC result' },
        ],
      },
    },
  ],
};
