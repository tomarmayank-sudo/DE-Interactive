import { FullLesson } from '../../types/schema';

export const m06ClusteringStrategies: FullLesson = {
  id: 'm06-l2',
  moduleNumber: '06',
  moduleTitle: 'Performance & Optimization',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Partitioning vs Z-Order vs Liquid Clustering',
  subtitle: 'Stop small-file explosions and skip 99% of data without full table rewrites.',
  duration: '12 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Why Hive partitioning becomes rigid at scale',
    'How Z-Order clusters related data within files',
    'How Liquid Clustering incrementally clusters without rewrites',
    'When to use each layout strategy',
  ],
  steps: [
    {
      id: 'hive-partitioning',
      shortTitle: 'Hive Partitioning',
      headline: 'Hive partitioning creates rigid directory hierarchies.',
      paragraphs: [
        'PARTITIONED BY creates directory hierarchies (date=2026-01-01/country=US/).',
        'Cannot evolve partition columns without full table rewrite. Over-partitioning creates small files.',
      ],
      keyInsight: 'Partition columns are immutable—changing them requires rewriting the whole table.',
      kpis: [
        { label: 'EVOLVE', value: 'No', tone: 'bad', note: 'Full rewrite' },
        { label: 'OVER-PARTITION', value: 'Small files', tone: 'bad', note: 'Metadata overhead' },
        { label: 'USE CASE', value: 'High cardinality', tone: 'default', note: 'Date, country' },
      ],
      code: {
        language: 'sql',
        title: 'Hive partitioned table',
        snippet: `CREATE TABLE sales.orders (
  order_id STRING, amount DECIMAL(10,2), order_date DATE, country STRING
) USING DELTA
PARTITIONED BY (order_date, country);`,
      },
      diagram: {
        nodes: [
          { id: 'partition', label: 'Hive Partition', sublabel: 'date=2026-01-01/', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'RIGID', badgeTone: 'sky', definition: 'Partition columns create directory hierarchies.', description: 'Data is physically organized by partition values.', codeExamples: [], alternatives: [], relatedConcepts: ['hive partition', 'directory hierarchy'] },
          { id: 'evolve', label: 'Cannot Evolve', sublabel: 'Full rewrite needed', shape: 'block', tone: 'coral', x: 475, y: 160, w: 140, h: 34, badge: 'IMMUTABLE', badgeTone: 'coral', definition: 'Partition columns cannot be changed without rewriting.', description: 'Adding or removing a partition column requires full table rewrite.', codeExamples: [], alternatives: [{ title:'Liquid Clustering', whenToUse:'Need evolving layout', tradeOff:'Different paradigm' }], relatedConcepts: ['immutable', 'full rewrite'] },
          { id: 'small-files', label: 'Small Files', sublabel: 'Over-partitioning', shape: 'cylinder', tone: 'coral', x: 745, y: 245, w: 135, h: 34, badge: 'METADATA OVERHEAD', badgeTone: 'coral', definition: 'Too many partitions create millions of tiny files.', description: 'LIST overhead kills query planning performance.', codeExamples: [], alternatives: [], relatedConcepts: ['small files', 'metadata overhead'] },
        ],
        edges: [
          { id:'e1', from:'partition', to:'evolve', color:'red', packets:2 },
          { id:'e2', from:'partition', to:'small-files', color:'red', packets:2 },
        ],
        legend: [
          { color:'red', label: 'Limitation' },
        ],
      },
    },
    {
      id: 'z-order',
      shortTitle: 'Z-Order',
      headline: 'Z-Order clusters related data within files using space-filling curves.',
      paragraphs: [
        'Z-ORDER reorganizes data so related values are colocated within files.',
        'Requires full table rewrite—cannot be done incrementally.',
      ],
      keyInsight: 'Z-Order improves data skipping but requires expensive OPTIMIZE ZORDERBY.',
      kpis: [
        { label: 'DATA SKIPPING', value: 'Better', tone: 'good', note: 'Colocated' },
        { label: 'INCREMENTAL', value: 'No', tone: 'bad', note: 'Full rewrite' },
        { label: 'REWRITE COST', value: 'High', tone: 'bad', note: 'OPTIMIZE ZORDER' },
        { label: 'USE CASE', value: 'Static tables', tone: 'default', note: 'Not streaming' },
      ],
      code: {
        language: 'sql',
        title: 'Z-Order optimization',
        snippet: `OPTIMIZE sales.silver.orders
ZORDER BY (order_date, customer_id);`,
      },
      diagram: {
        nodes: [
          { id: 'zorder', label: 'Z-Order', sublabel: 'Space-filling curve', shape: 'hexagon', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'COLLOCATED', badgeTone: 'sky', definition: 'Z-Order maps multi-dimensional keys to 1D curve.', description: 'Related values are stored close together on disk.', codeExamples: [], alternatives: [], relatedConcepts: ['z-order', 'space-filling curve'] },
          { id: 'skip', label: 'Data Skipping', sublabel: 'Zone maps', shape: 'stack', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'IMPROVED', badgeTone: 'sage', definition: 'Colocation enables better zone map pruning.', description: 'Queries skip files that cannot contain matching values.', codeExamples: [], alternatives: [], relatedConcepts: ['data skipping', 'zone maps'] },
          { id: 'rewrite', label: 'Full Rewrite', sublabel: 'OPTIMIZE ZORDER', shape: 'block', tone: 'coral', x: 745, y: 245, w: 135, h: 34, badge: 'EXPENSIVE', badgeTone: 'coral', definition: 'Z-Order requires rewriting the entire table.', description: 'Not incremental—cannot run on streaming data.', codeExamples: [], alternatives: [{ title:'Liquid Clustering', whenToUse:'Incremental needed', tradeOff:'New paradigm' }], relatedConcepts: ['full rewrite', 'expensive'] },
        ],
        edges: [
          { id:'e1', from:'zorder', to:'skip', color:'green', packets:3 },
          { id:'e2', from:'zorder', to:'rewrite', color:'red', packets:2 },
        ],
        legend: [
          { color:'green', label: 'Benefit' },
          { color:'red', label: 'Cost' },
        ],
      },
    },
    {
      id: 'liquid-clustering',
      shortTitle: 'Liquid Clustering',
      headline: 'Liquid Clustering clusters incrementally without full rewrites.',
      paragraphs: [
        'CLUSTER BY uses Hilbert curve clustering that evolves with data.',
        'Files are compacted incrementally as new data arrives—no full table rewrite.',
      ],
      keyInsight: 'Liquid Clustering is the recommended default for all new tables.',
      kpis: [
        { label: 'INCREMENTAL', value: 'Yes', tone: 'good', note: 'No rewrite' },
        { label: 'EVOLVE', value: 'Instant ALTER', tone: 'good', note: 'Change keys anytime' },
        { label: 'STREAMING', value: 'Compatible', tone: 'good', note: 'Auto-compact' },
        { label: 'USE CASE', value: 'Default for new tables', tone: 'good', note: 'All sizes' },
      ],
      code: {
        language: 'sql',
        title: 'Liquid Clustering',
        snippet: `CREATE TABLE telemetry.silver.clicks (
  event_date DATE, tenant_id STRING, user_id STRING, url STRING
) USING DELTA CLUSTER BY (event_date, tenant_id);

ALTER TABLE table_name CLUSTER BY (new_column);`,
      },
      diagram: {
        nodes: [
          { id: 'liquid', label: 'Liquid Clustering', sublabel: 'Hilbert curve', shape: 'hexagon', tone: 'sage', x: 185, y: 160, w: 140, h: 34, badge: 'INCREMENTAL', badgeTone: 'sage', definition: 'Liquid Clustering clusters data incrementally.', description: 'No full table rewrite—files compact as data arrives.', codeExamples: [], alternatives: [], relatedConcepts: ['liquid clustering', 'hilbert curve'] },
          { id: 'evolve-lc', label: 'Evolve Instantly', sublabel: 'ALTER TABLE CLUSTER BY', shape: 'block', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'NO REWRITE', badgeTone: 'sage', definition: 'Cluster keys can be changed with ALTER TABLE.', description: 'No data rewrite required—metadata-only change.', codeExamples: [{ language:'sql', title:'Evolve', snippet:'ALTER TABLE t CLUSTER BY (new_col)', note:'Instant' }], alternatives: [], relatedConcepts: ['evolve', 'instant'] },
          { id: 'auto-compact', label: 'Auto-Compact', sublabel: 'Streaming compatible', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 135, h: 34, badge: 'AUTO', badgeTone: 'sage', definition: 'Files compact incrementally during writes.', description: 'Works seamlessly with streaming ingestion.', codeExamples: [], alternatives: [], relatedConcepts: ['auto-compact', 'streaming'] },
        ],
        edges: [
          { id:'e1', from:'liquid', to:'evolve-lc', color:'green', packets:3 },
          { id:'e2', from:'liquid', to:'auto-compact', color:'green', packets:3 },
        ],
        legend: [
          { color:'green', label: 'Liquid benefit' },
        ],
      },
    },
  ],
};
