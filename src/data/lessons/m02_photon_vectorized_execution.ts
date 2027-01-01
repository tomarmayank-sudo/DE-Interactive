import { FullLesson } from '../../types/schema';

export const m02PhotonVectorizedExecution: FullLesson = {
  id: 'm02-l5',
  moduleNumber: '02',
  moduleTitle: 'Apache Spark Internals',
  lessonNumber: 5,
  totalInModule: 5,
  title: 'Photon & Vectorized Execution',
  subtitle: 'How Databricks’ C++ vectorized engine accelerates SQL and DataFrame workloads.',
  duration: '7 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'How Photon uses C++ SIMD for columnar batch processing',
    'Why Photon eliminates JVM GC pauses on heavy scans',
    'How to identify Photon operators in the Spark UI',
    'When Photon accelerates vs. falls back to Spark',
  ],
  steps: [
    {
      id: 'photon-columnar',
      shortTitle: 'Photon Columnar Engine',
      headline: 'Photon processes data in columnar batches using C++ SIMD.',
      paragraphs: [
        'Photon is Databricks\' vectorized execution engine written in C++.',
        'It processes columnar batches using SIMD (Single Instruction, Multiple Data) instructions—operating on multiple values at once.',
      ],
      keyInsight: 'Photon avoids JVM overhead entirely for supported operators.',
      kpis: [
        { label: 'ENGINE', value: 'C++ / Photon', tone: 'good', note: 'Not JVM' },
        { label: 'PROCESSING', value: 'Columnar batches', tone: 'good', note: 'SIMD' },
        { label: 'JVM GC PAUSES', value: 'Eliminated', tone: 'good', note: 'Off-heap' },
        { label: 'SPEEDUP', value: '2-3x', tone: 'good', note: 'vs Spark' },
      ],
      code: {
        language: 'sql',
        title: 'Verify Photon in plan',
        snippet: `EXPLAIN FORMATTED
SELECT customer_id, COUNT(*) AS orders
FROM sales.silver.orders
GROUP BY customer_id;
-- Look for "Photon*" prefixes in operators`,
      },
      diagram: {
        nodes: [
          { id: 'spark', label: 'Spark JVM', sublabel: 'Row-based', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'JVM', badgeTone: 'sky', definition: 'Standard Spark runs on the JVM with row-based processing.', description: 'JVM GC pauses and object overhead limit performance on heavy scans.', codeExamples: [], alternatives: [], relatedConcepts: ['jvm', 'row-based'] },
          { id: 'photon', label: 'Photon Engine', sublabel: 'C++ vectorized', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'SIMD', badgeTone: 'sage', definition: 'Photon processes columnar batches in C++ using SIMD instructions.', description: 'Multiple values processed per CPU cycle with no JVM overhead.', codeExamples: [], alternatives: [], relatedConcepts: ['photon', 'c++', 'simd', 'vectorized'] },
          { id: 'batch', label: 'Columnar Batch', sublabel: '100K rows per batch', shape: 'grid', tone: 'lavender', x: 745, y: 245, w: 140, h: 34, badge: 'BATCH', badgeTone: 'lavender', definition: 'Data is processed in columnar batches instead of row-by-row.', description: 'Columnar layout enables better compression and SIMD processing.', codeExamples: [], alternatives: [], relatedConcepts: ['columnar batch', 'compression', 'simd'] },
        ],
        edges: [
          { id: 'e1', from: 'spark', to: 'photon', color: 'blue', packets: 2 },
          { id: 'e2', from: 'photon', to: 'batch', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'JVM → Photon' },
          { color: 'green', label: 'Columnar processing' },
        ],
      },
    },
    {
      id: 'photon-gc',
      shortTitle: 'No JVM GC Pauses',
      headline: 'Photon runs off-heap—no garbage collection pauses.',
      paragraphs: [
        'Standard Spark stores data as JVM objects, causing GC pauses during heavy scans and joins.',
        'Photon allocates memory off-heap in C++, eliminating GC pauses entirely.',
      ],
      keyInsight: 'Off-heap memory means predictable latency without GC stop-the-world pauses.',
      kpis: [
        { label: 'GC PAUSES', value: '0 ms', tone: 'good', note: 'Off-heap' },
        { label: 'MEMORY', value: 'Off-heap', tone: 'good', note: 'C++ managed' },
        { label: 'LATENCY', value: 'Predictable', tone: 'good', note: 'No stops' },
        { label: 'THROUGHPUT', value: 'Higher', tone: 'good', note: 'Steady' },
      ],
      code: {
        language: 'python',
        title: 'Check Photon usage',
        snippet: `spark.conf.set("spark.databricks.repl.allowedLanguages", "python,sql,scala")
# Photon auto-engages for supported SQL/DataFrame ops`,
      },
      diagram: {
        nodes: [
          { id: 'jvm', label: 'JVM Heap', sublabel: 'GC pauses', shape: 'cylinder', tone: 'coral', x: 185, y: 160, w: 140, h: 34, badge: 'GC PAUSES', badgeTone: 'coral', definition: 'JVM heap garbage collection causes stop-the-world pauses.', description: 'During GC, all application threads stop—hurting latency.', codeExamples: [], alternatives: [], relatedConcepts: ['jvm heap', 'gc pause', 'stop-the-world'] },
          { id: 'offheap', label: 'Off-Heap Memory', sublabel: 'C++ managed', shape: 'stack', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'NO GC', badgeTone: 'sage', definition: 'Photon allocates memory off-heap outside the JVM.', description: 'No garbage collector—memory is managed explicitly in C++.', codeExamples: [], alternatives: [], relatedConcepts: ['off-heap', 'c++', 'manual memory'] },
          { id: 'predictable', label: 'Predictable Latency', sublabel: 'No stops', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'STEADY', badgeTone: 'sage', definition: 'Query latency remains consistent without GC spikes.', description: 'SLA-sensitive workloads benefit from predictable performance.', codeExamples: [], alternatives: [], relatedConcepts: ['latency', 'sla', 'consistent'] },
        ],
        edges: [
          { id: 'e1', from: 'jvm', to: 'offheap', color: 'red', label: 'Avoids', packets: 3 },
          { id: 'e2', from: 'offheap', to: 'predictable', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'red', label: 'Eliminated' },
          { color: 'green', label: 'Result' },
        ],
      },
    },
    {
      id: 'photon-ui',
      shortTitle: 'Photon in Spark UI',
      headline: 'Watch for Photon* prefixes in the physical plan.',
      paragraphs: [
        'Photon operators appear with "Photon" prefix in the Spark UI physical plan.',
        'If you don\'t see Photon, Spark fell back to standard JVM execution.',
      ],
      keyInsight: 'Always verify Photon is engaged for performance-critical queries.',
      kpis: [
        { label: 'PHOTON OPERATORS', value: 'Yes', tone: 'good', note: 'In plan' },
        { label: 'FALLBACK', value: 'None', tone: 'good', note: 'Pure Photon' },
        { label: 'SCAN TYPE', value: 'PhotonScan', tone: 'good', note: 'Vectorized' },
        { label: 'JVM FALLBACK', value: '0', tone: 'good', note: 'No JVM ops' },
      ],
      code: {
        language: 'sql',
        title: 'Check plan for Photon',
        snippet: `EXPLAIN FORMATTED
SELECT * FROM sales.silver.orders
WHERE amount > 100;
-- PhotonScan, PhotonFilter, PhotonAggregate expected`,
      },
      diagram: {
        nodes: [
          { id: 'plan', label: 'Physical Plan', sublabel: 'EXPLAIN output', shape: 'block', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'INSPECT', badgeTone: 'sky', definition: 'The physical plan shows which engine executes each operator.', description: 'Photon* prefixes confirm vectorized execution.', codeExamples: [], alternatives: [], relatedConcepts: ['physical plan', 'explain'] },
          { id: 'photon-ops', label: 'Photon Operators', sublabel: 'PhotonScan, PhotonFilter', shape: 'hexagon', tone: 'sage', x: 185, y: 280, w: 140, h: 34, badge: 'VECTORIZED', badgeTone: 'sage', definition: 'Operators with Photon prefix run in the C++ engine.', description: 'These operators benefit from SIMD and off-heap memory.', codeExamples: [], alternatives: [], relatedConcepts: ['photon scan', 'photon filter', 'vectorized'] },
          { id: 'spark-ops', label: 'Spark Operators', sublabel: 'Fallback to JVM', shape: 'block', tone: 'coral', x: 475, y: 245, w: 140, h: 36, badge: 'FALLBACK', badgeTone: 'coral', definition: 'Operators without Photon prefix run in standard Spark JVM.', description: 'Fallback happens when Photon doesn\'t support an operator or data type.', codeExamples: [], alternatives: [{ title: 'Rewrite query', whenToUse: 'Avoid unsupported types', tradeOff: 'May require query changes' }], relatedConcepts: ['fallback', 'jvm', 'unsupported'] },
          { id: 'ui', label: 'Spark UI', sublabel: 'Stages > Details', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'MONITOR', badgeTone: 'sage', definition: 'Spark UI shows operator-level timing and Photon usage.', description: 'Check the Details tab for each stage to confirm Photon engagement.', codeExamples: [], alternatives: [], relatedConcepts: ['spark ui', 'monitoring', 'stage details'] },
        ],
        edges: [
          { id: 'e1', from: 'plan', to: 'photon-ops', color: 'green', packets: 3 },
          { id: 'e2', from: 'plan', to: 'spark-ops', color: 'red', packets: 1 },
          { id: 'e3', from: 'photon-ops', to: 'ui', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'green', label: 'Photon path' },
          { color: 'red', label: 'Fallback path' },
        ],
      },
    },
  ],
};
