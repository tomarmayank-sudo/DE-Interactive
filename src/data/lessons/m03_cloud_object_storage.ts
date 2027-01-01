import { FullLesson } from '../../types/schema';

export const m03CloudObjectStorage: FullLesson = {
  id: 'm03-l1',
  moduleNumber: '03',
  moduleTitle: 'Delta Lake & Storage',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Cloud Object Storage Fundamentals',
  subtitle: 'Eventual consistency, prefix throughput, and why object stores are immutable.',
  duration: '6 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'Why objects cannot be updated in place',
    'How LIST calls become expensive at millions of files',
    'Why object store throughput scales per prefix',
    'How Delta Lake solves object store limitations',
  ],
  steps: [
    {
      id: 'objects-immutable',
      shortTitle: 'Objects Are Immutable',
      headline: 'Objects cannot be updated in place—only created or deleted.',
      paragraphs: [
        'Cloud object stores (S3, ADLS, GCS) treat objects as immutable. To "update" a file, you must write a new copy and delete the old one.',
        'This immutability is why traditional databases cannot run directly on object storage—Delta Lake adds the transaction layer on top.',
      ],
      keyInsight: 'Immutability means no in-place updates—every change creates a new object version.',
      kpis: [
        { label: 'UPDATE IN PLACE', value: 'No', tone: 'bad', note: 'Copy + delete' },
        { label: 'CONSISTENCY', value: 'Eventual', tone: 'warn', note: 'Read-after-write' },
        { label: 'MUTABILITY', value: 'None', tone: 'default', note: 'Immutable objects' },
        { label: 'DELTA SOLUTION', value: 'Transaction log', tone: 'good', note: 'ACID on top' },
      ],
      code: {
        language: 'sql',
        title: 'Object store immutability',
        snippet: `-- Cannot UPDATE a single object in S3
-- Must write new object + delete old
PUT 's3://bucket/data/v2.parquet';
DELETE 's3://bucket/data/v1.parquet';`,
      },
      diagram: {
        nodes: [
          { id: 'obj-v1', label: 'Object v1', sublabel: 'Immutable', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'READ-ONLY', badgeTone: 'sky', definition: 'An object in cloud storage cannot be modified after creation.', description: 'To change data, you write a new object version.', codeExamples: [], alternatives: [], relatedConcepts: ['immutable', 'object store'] },
          { id: 'write-new', label: 'Write Object v2', sublabel: 'New copy', shape: 'block', tone: 'sage', x: 185, y: 280, w: 140, h: 34, badge: 'CREATE', badgeTone: 'sage', definition: 'Updates require writing a completely new object.', description: 'The old object remains until explicitly deleted.', codeExamples: [], alternatives: [], relatedConcepts: ['write new', 'copy'] },
          { id: 'delete-old', label: 'Delete Object v1', sublabel: 'Remove old', shape: 'block', tone: 'coral', x: 475, y: 245, w: 140, h: 36, badge: 'DELETE', badgeTone: 'coral', definition: 'Old object versions must be explicitly deleted.', description: 'Without deletion, storage costs grow with every version.', codeExamples: [], alternatives: [], relatedConcepts: ['delete', 'garbage collection'] },
          { id: 'delta', label: 'Delta Lake', sublabel: 'ACID transaction layer', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'TRANSACTIONS', badgeTone: 'sage', definition: 'Delta Lake adds ACID transactions on top of immutable object storage.', description: 'The _delta_log tracks which object versions are current.', codeExamples: [], alternatives: [], relatedConcepts: ['delta', 'acid', 'transaction log'] },
        ],
        edges: [
          { id: 'e1', from: 'obj-v1', to: 'write-new', color: 'blue', packets: 2 },
          { id: 'e2', from: 'write-new', to: 'delete-old', color: 'red', packets: 2 },
          { id: 'e3', from: 'write-new', to: 'delta', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'New version' },
          { color: 'red', label: 'Delete old' },
          { color: 'green', label: 'Delta tracks' },
        ],
      },
    },
    {
      id: 'list-calls-expensive',
      shortTitle: 'LIST Calls Are Expensive',
      headline: 'Listing millions of files is slow and costly.',
      paragraphs: [
        'Object stores have no hierarchical directory—LIST must scan all keys under a prefix.',
        'With millions of small files, LIST calls dominate query planning time and cost.',
      ],
      keyInsight: 'Small files kill object store performance—Delta compaction is essential.',
      kpis: [
        { label: 'LIST LATENCY', value: 'Seconds to minutes', tone: 'bad', note: 'Millions of files' },
        { label: 'API COST', value: 'High', tone: 'bad', note: 'Per LIST call' },
        { label: 'PLANNING TIME', value: 'Dominates', tone: 'bad', note: 'vs execution' },
        { label: 'SOLUTION', value: 'Compact files', tone: 'good', note: 'OPTIMIZE' },
      ],
      code: {
        language: 'sql',
        title: 'Expensive LIST operation',
        snippet: `LIST 's3://company-lakehouse/sales/orders/';
-- Scans ALL keys under prefix—slow with millions of files`,
      },
      diagram: {
        nodes: [
          { id: 'prefix', label: 'S3 Prefix', sublabel: 's3://bucket/data/', shape: 'block', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'LIST SCAN', badgeTone: 'sky', definition: 'A LIST call scans all keys under a prefix.', description: 'No directory structure—every key must be examined.', codeExamples: [], alternatives: [], relatedConcepts: ['list', 'prefix scan'] },
          { id: 'millions', label: 'Millions of Files', sublabel: 'Small objects', shape: 'stack', tone: 'coral', x: 185, y: 280, w: 140, h: 34, badge: '10M FILES', badgeTone: 'coral', definition: 'Many tiny files make LIST calls extremely expensive.', description: 'Each file key must be listed and evaluated.', codeExamples: [], alternatives: [{ title: 'Compact to larger files', whenToUse: 'Many small files', tradeOff: 'OPTIMIZE rewrites files' }], relatedConcepts: ['small files', 'millions of objects'] },
          { id: 'slow', label: 'Slow LIST', sublabel: 'Seconds to minutes', shape: 'block', tone: 'coral', x: 475, y: 245, w: 140, h: 36, badge: 'BOTTLENECK', badgeTone: 'coral', definition: 'LIST latency dominates query planning.', description: 'Planning takes longer than execution with millions of files.', codeExamples: [], alternatives: [], relatedConcepts: ['planning time', 'bottleneck'] },
          { id: 'compact', label: 'Compact Files', sublabel: 'OPTIMIZE to 1GB', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'FEWER FILES', badgeTone: 'sage', definition: 'OPTIMIZE bin-packs small files into larger ones.', description: 'Fewer files = faster LIST calls and better query performance.', codeExamples: [{ language: 'sql', title: 'Compact files', snippet: 'OPTIMIZE table_name', note: 'Bin-packs small files' }], alternatives: [{ title: 'Liquid Clustering', whenToUse: 'Ongoing streaming writes', tradeOff: 'Automatic compaction' }], relatedConcepts: ['optimize', 'compaction', 'fewer files'] },
        ],
        edges: [
          { id: 'e1', from: 'prefix', to: 'millions', color: 'blue', packets: 2 },
          { id: 'e2', from: 'millions', to: 'slow', color: 'red', packets: 4 },
          { id: 'e3', from: 'slow', to: 'compact', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Scan' },
          { color: 'red', label: 'Expensive' },
          { color: 'green', label: 'Solution' },
        ],
      },
    },
    {
      id: 'prefix-throughput',
      shortTitle: 'Prefix Throughput',
      headline: 'Object store throughput scales per prefix.',
      paragraphs: [
        'S3/ADLS/GCS scale throughput independently per key prefix.',
        'Spreading data across prefixes increases parallel throughput—hot prefixes become bottlenecks.',
      ],
      keyInsight: 'Prefix design affects throughput—use high-cardinality prefixes for parallelism.',
      kpis: [
        { label: 'THROUGHPUT', value: 'Per prefix', tone: 'default', note: 'Scalable' },
        { label: 'PREFIXES', value: 'More = faster', tone: 'default', note: 'Parallelism' },
        { label: 'HOT PREFIX', value: 'Bottleneck', tone: 'warn', note: 'Single prefix' },
        { label: 'DELTA PARTITIONING', value: 'By prefix', tone: 'default', note: 'Smart layout' },
      ],
      code: {
        language: 'sql',
        title: 'Partitioned Delta layout',
        snippet: `CREATE TABLE sales.orders (
  order_id STRING, order_date DATE, amount DECIMAL(10,2)
) USING DELTA
PARTITIONED BY (order_date);
-- Each partition = separate S3 prefix`,
      },
      diagram: {
        nodes: [
          { id: 'prefix-a', label: 'Prefix A', sublabel: 's3://bucket/data/2026/', shape: 'cylinder', tone: 'sky', x: 185, y: 140, w: 130, h: 32, badge: 'HIGH TP', badgeTone: 'sage', definition: 'Each prefix has independent throughput limits.', description: 'Multiple prefixes = more parallel throughput.', codeExamples: [], alternatives: [], relatedConcepts: ['prefix', 'throughput'] },
          { id: 'prefix-b', label: 'Prefix B', sublabel: 's3://bucket/data/2027/', shape: 'cylinder', tone: 'sky', x: 185, y: 260, w: 130, h: 32, badge: 'HIGH TP', badgeTone: 'sage', definition: 'Different prefixes scale independently.', description: 'Requests to different prefixes do not contend.', codeExamples: [], alternatives: [], relatedConcepts: ['prefix isolation'] },
          { id: 'prefix-c', label: 'Prefix C', sublabel: 's3://bucket/data/2028/', shape: 'cylinder', tone: 'sky', x: 185, y: 380, w: 130, h: 32, badge: 'HIGH TP', badgeTone: 'sage', definition: 'Additional prefixes add more throughput capacity.', description: 'Well-distributed prefixes maximize object store bandwidth.', codeExamples: [], alternatives: [], relatedConcepts: ['prefix capacity'] },
          { id: 'hot', label: 'Hot Prefix', sublabel: 'All traffic', shape: 'block', tone: 'coral', x: 475, y: 260, w: 140, h: 36, badge: 'BOTTLENECK', badgeTone: 'coral', definition: 'A single hot prefix becomes a throughput bottleneck.', description: 'All requests hitting one prefix contend for the same bandwidth.', codeExamples: [], alternatives: [{ title: 'Add salt to prefix', whenToUse: 'Hot prefix', tradeOff: 'More complex key design' }], relatedConcepts: ['hot prefix', 'bottleneck'] },
          { id: 'delta-part', label: 'Delta Partitioning', sublabel: 'Smart prefix layout', shape: 'hexagon', tone: 'sage', x: 745, y: 260, w: 140, h: 36, badge: 'OPTIMIZED', badgeTone: 'sage', definition: 'Delta partitions data by column into separate prefixes.', description: 'Partition columns create S3 prefixes for parallel access.', codeExamples: [], alternatives: [], relatedConcepts: ['delta partitioning', 'prefix layout'] },
        ],
        edges: [
          { id: 'e1', from: 'prefix-a', to: 'hot', color: 'amber', packets: 1 },
          { id: 'e2', from: 'prefix-b', to: 'hot', color: 'amber', packets: 1 },
          { id: 'e3', from: 'prefix-c', to: 'hot', color: 'amber', packets: 1 },
          { id: 'e4', from: 'hot', to: 'delta-part', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Contention' },
          { color: 'green', label: 'Optimized' },
        ],
      },
    },
  ],
};
