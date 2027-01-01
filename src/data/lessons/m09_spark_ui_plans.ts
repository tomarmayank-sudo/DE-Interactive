import { FullLesson } from '../../types/schema';

export const m09SparkUiPlans: FullLesson = {
  id: 'm09-l1',
  moduleNumber: '09',
  moduleTitle: 'Observability & FinOps',
  lessonNumber: 1,
  totalInModule: 3,
  title: 'Reading the Spark UI & Query Execution Plans',
  subtitle: 'Pinpoint skew, Exchange hotspots, Photon fallbacks, and scan bottlenecks fast.',
  duration: '11 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How to read the Spark UI Stages tab',
    'How to identify skew from max vs median task duration',
    'How to spot Exchange and Photon operators in plans',
    'How to diagnose scan bottlenecks',
  ],
  steps: [
    {
      id: 'stages-tab',
      shortTitle: 'Stages Tab',
      headline: 'The Stages tab shows task duration distribution per stage.',
      paragraphs: [
        'Each stage shows min, median, and max task duration.',
        'A large gap between max and median signals data skew.',
      ],
      keyInsight: 'Max task >> median task = skew signature.',
      kpis: [
        { label: 'MAX TASK', value: 'High', tone: 'warn', note: 'Skew if >> median' },
        { label: 'MEDIAN TASK', value: 'Normal', tone: 'good', note: 'Typical' },
        { label: 'RATIO', value: '>10x = skew', tone: 'warn', note: 'Skew threshold' },
        { label: 'STAGE DURATION', value: 'Driven by max', tone: 'default', note: 'Straggler rules' },
      ],
      code: {
        language: 'sql',
        title: 'Identify skew in Spark UI',
        snippet: `-- Spark UI > Stages > Select stage
-- Task Duration table: Max vs Median
-- Max >> Median = data skew`,
      },
      diagram: {
        nodes: [
          { id: 'stages', label: 'Stages Tab', sublabel: 'Task duration table', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'INSPECT', badgeTone: 'sky', definition: 'Stages tab shows per-task duration stats.', description: 'Min, median, max for each task in the stage.', codeExamples: [], alternatives: [], relatedConcepts: ['stages tab', 'task duration'] },
          { id: 'median', label: 'Median Task', sublabel: 'Typical duration', shape: 'block', tone: 'sage', x: 475, y: 160, w: 135, h: 32, badge: 'NORMAL', badgeTone: 'sage', definition: 'Median task duration represents typical work.', description: 'Most tasks finish in this time.', codeExamples: [], alternatives: [], relatedConcepts: ['median', 'typical'] },
          { id: 'max', label: 'Max Task', sublabel: 'Straggler', shape: 'block', tone: 'coral', x: 475, y: 280, w: 135, h: 34, badge: 'SLOW', badgeTone: 'coral', definition: 'Max task duration reveals skew.', description: 'One task taking 100x longer than median = skew.', codeExamples: [], alternatives: [{ title:'Fix skew', whenToUse:'Max >> median', tradeOff:'Salting or AQE' }], relatedConcepts: ['max', 'straggler', 'skew'] },
        ],
        edges: [
          { id:'e1', from:'stages', to:'median', color:'green', packets:2 },
          { id:'e2', from:'stages', to:'max', color:'red', packets:2 },
        ],
        legend: [
          { color:'green', label: 'Normal' },
          { color:'red', label: 'Skew signal' },
        ],
      },
    },
    {
      id: 'exchange-hotspot',
      shortTitle: 'Exchange Hotspot',
      headline: 'Exchange operations show shuffle bottlenecks.',
      paragraphs: [
        'Exchange (shuffle) operators appear in the physical plan.',
        'High shuffle read/write or long exchange times signal network bottlenecks.',
      ],
      keyInsight: 'Exchange hotspots mean data is moving excessively across the network.',
      kpis: [
        { label: 'SHUFFLE READ', value: 'High', tone: 'warn', note: 'Network fetch' },
        { label: 'SHUFFLE WRITE', value: 'High', tone: 'warn', note: 'Disk write' },
        { label: 'EXCHANGE TIME', value: 'Dominates', tone: 'bad', note: 'Bottleneck' },
      ],
      code: {
        language: 'sql',
        title: 'Find Exchange in plan',
        snippet: `EXPLAIN FORMATTED
SELECT * FROM orders o JOIN customers c ON o.cust_id = c.id;
-- Look for Exchange operator in physical plan`,
      },
      diagram: {
        nodes: [
          { id: 'exchange', label: 'Exchange', sublabel: 'Shuffle operator', shape: 'diamond', tone: 'amber', x: 185, y: 245, w: 140, h: 36, badge: 'HOTSPOT', badgeTone: 'amber', definition: 'Exchange operator shuffles data across executors.', description: 'High exchange time = network bottleneck.', codeExamples: [], alternatives: [{ title:'Broadcast join', whenToUse:'Small table', tradeOff:'Zero shuffle on one side' }], relatedConcepts: ['exchange', 'shuffle'] },
          { id: 'network', label: 'Network Transfer', sublabel: 'All-to-all fetch', shape: 'stack', tone: 'coral', x: 475, y: 245, w: 140, h: 34, badge: 'SLOW', badgeTone: 'coral', definition: 'Exchange requires all-to-all network transfer.', description: 'Every reducer fetches from every mapper.', codeExamples: [], alternatives: [], relatedConcepts: ['network', 'all-to-all'] },
        ],
        edges: [
          { id:'e1', from:'exchange', to:'network', color:'red', packets:4 },
        ],
        legend: [
          { color:'red', label: 'Network bottleneck' },
        ],
      },
    },
    {
      id: 'photon-fallback',
      shortTitle: 'Photon Fallback',
      headline: 'Photon* prefixes confirm vectorized execution.',
      paragraphs: [
        'Operators without Photon prefix fell back to JVM Spark.',
        'Fallback happens for unsupported data types or operators.',
      ],
      keyInsight: 'Always verify Photon engagement for performance-critical queries.',
      kpis: [
        { label: 'PHOTON OPERATORS', value: 'Expected', tone: 'good', note: 'C++ engine' },
        { label: 'FALLBACK', value: 'None', tone: 'good', note: 'Pure Photon' },
        { label: 'SCAN TYPE', value: 'PhotonScan', tone: 'good', note: 'Vectorized' },
      ],
      code: {
        language: 'sql',
        title: 'Check for Photon',
        snippet: `EXPLAIN FORMATTED
SELECT * FROM sales.silver.orders;
-- PhotonScan, PhotonFilter expected
-- No prefix = JVM fallback`,
      },
      diagram: {
        nodes: [
          { id: 'plan', label: 'Physical Plan', sublabel: 'EXPLAIN output', shape: 'block', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'CHECK', badgeTone: 'sky', definition: 'Physical plan shows engine per operator.', description: 'Photon* prefix = vectorized C++ engine.', codeExamples: [], alternatives: [], relatedConcepts: ['physical plan', 'explain'] },
          { id: 'photon', label: 'Photon Operators', sublabel: 'C++ vectorized', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'VECTORIZED', badgeTone: 'sage', definition: 'Photon-prefixed operators run in C++ engine.', description: 'SIMD and off-heap memory benefits.', codeExamples: [], alternatives: [], relatedConcepts: ['photon', 'vectorized'] },
          { id: 'fallback', label: 'JVM Fallback', sublabel: 'No Photon prefix', shape: 'block', tone: 'coral', x: 745, y: 245, w: 140, h: 34, badge: 'SLOWER', badgeTone: 'coral', definition: 'Non-Photon operators run in standard JVM.', description: 'Fallback occurs for unsupported operators.', codeExamples: [], alternatives: [{ title:'Rewrite query', whenToUse:'Avoid fallback', tradeOff:'Query changes' }], relatedConcepts: ['fallback', 'jvm'] },
        ],
        edges: [
          { id:'e1', from:'plan', to:'photon', color:'green', packets:3 },
          { id:'e2', from:'plan', to:'fallback', color:'red', packets:1 },
        ],
        legend: [
          { color:'green', label: 'Photon path' },
          { color:'red', label: 'Fallback path' },
        ],
      },
    },
  ],
};
