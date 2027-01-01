import { FullLesson } from '../../types/schema';

export const m02CatalystOptimizerTungsten: FullLesson = {
  id: 'm02-l4',
  moduleNumber: '02',
  moduleTitle: 'Apache Spark Internals',
  lessonNumber: 4,
  totalInModule: 5,
  title: 'Catalyst Optimizer & Tungsten',
  subtitle: 'Logical plans, predicate pushdown, whole-stage codegen, and off-heap memory.',
  duration: '9 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How Catalyst converts Logical → Optimized Logical → Physical plan',
    'Why predicate pushdown and column pruning reduce I/O',
    'How Tungsten whole-stage codegen avoids virtual function calls',
    'Why Python UDFs break vectorized execution',
  ],
  steps: [
    {
      id: 'catalyst-plans',
      shortTitle: 'Catalyst Plans',
      headline: 'Logical → Optimized Logical → Physical plan.',
      paragraphs: [
        'Catalyst takes your DataFrame/SQL and produces a Logical Plan, applies optimizations to create an Optimized Logical Plan, then chooses a Physical Plan with specific Spark operators.',
        'Each stage transforms the plan: analysis, logical optimization, physical planning, and code generation.',
      ],
      keyInsight: 'Catalyst optimizes before execution—bad plans are fixed before a single task runs.',
      kpis: [
        { label: 'PLAN STAGES', value: '4', tone: 'default', note: 'Analysis → Opt → Physical → Codegen' },
        { label: 'OPTIMIZATIONS', value: '15+', tone: 'default', note: 'Catalyst rules' },
        { label: 'EXECUTION TIME', value: 'Reduced', tone: 'good', note: 'Pre-optimized' },
        { label: 'PLAN CACHE', value: 'Yes', tone: 'good', note: 'Reused' },
      ],
      code: {
        language: 'python',
        title: 'Inspect plan stages',
        snippet: `df.filter("status = 'PAID'").explain(mode="formatted")
# Shows Logical, Optimized Logical, and Physical plans`,
      },
      diagram: {
        nodes: [
          { id: 'logical', label: 'Logical Plan', sublabel: 'Unoptimized', shape: 'block', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'RAW', badgeTone: 'sky', definition: 'The Logical Plan is the initial, unoptimized representation of your query.', description: 'It captures what you asked for but not how to do it efficiently.', codeExamples: [], alternatives: [], relatedConcepts: ['logical plan', 'unoptimized'] },
          { id: 'opt', label: 'Optimized Logical', sublabel: 'Catalyst rules', shape: 'hexagon', tone: 'sage', x: 185, y: 280, w: 140, h: 34, badge: 'OPTIMIZED', badgeTone: 'sage', definition: 'Catalyst applies optimization rules (predicate pushdown, column pruning, etc.).', description: 'The plan is rewritten to be more efficient before physical planning.', codeExamples: [], alternatives: [], relatedConcepts: ['optimization', 'catalyst rules'] },
          { id: 'physical', label: 'Physical Plan', sublabel: 'Spark operators', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 140, h: 36, badge: 'EXECUTABLE', badgeTone: 'sage', definition: 'The Physical Plan specifies exact Spark operators (Scan, Filter, Project, etc.).', description: 'This is what actually executes on executors.', codeExamples: [], alternatives: [], relatedConcepts: ['physical plan', 'operators'] },
          { id: 'codegen', label: 'Whole-Stage Codegen', sublabel: 'Tungsten', shape: 'stack', tone: 'lavender', x: 745, y: 245, w: 140, h: 34, badge: 'VECTORIZED', badgeTone: 'lavender', definition: 'Tungsten generates bytecode that executes the plan without virtual function calls.', description: 'Whole-stage codegen fuses operators into tight loops for maximum CPU efficiency.', codeExamples: [], alternatives: [], relatedConcepts: ['tungsten', 'codegen', 'vectorized'] },
        ],
        edges: [
          { id: 'e1', from: 'logical', to: 'opt', color: 'blue', packets: 2 },
          { id: 'e2', from: 'opt', to: 'physical', color: 'green', packets: 2 },
          { id: 'e3', from: 'physical', to: 'codegen', color: 'purple', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Logical' },
          { color: 'green', label: 'Optimized' },
          { color: 'purple', label: 'Codegen' },
        ],
      },
    },
    {
      id: 'predicate-pushdown',
      shortTitle: 'Predicate Pushdown',
      headline: 'Filters are pushed to the data source to skip rows early.',
      paragraphs: [
        'Predicate pushdown moves filter conditions as close to the data source as possible.',
        'Instead of reading all rows then filtering, the source only reads matching rows—reducing I/O dramatically.',
      ],
      keyInsight: 'Pushing filters to the source avoids reading unnecessary data.',
      kpis: [
        { label: 'ROWS READ', value: 'Reduced 90%', tone: 'good', note: 'Source pruning' },
        { label: 'IO OPERATIONS', value: 'Reduced', tone: 'good', note: 'Fewer files' },
        { label: 'MEMORY', value: 'Lower', tone: 'good', note: 'Less data in RAM' },
        { label: 'QUERY TIME', value: 'Faster', tone: 'good', note: 'Pushdown win' },
      ],
      code: {
        language: 'sql',
        title: 'Filter pushed to source',
        snippet: `SELECT * FROM orders WHERE order_date >= '2026-01-01'
-- Delta only reads files matching the date range`,
      },
      diagram: {
        nodes: [
          { id: 'query', label: 'Query', sublabel: 'WHERE date >= Jan 1', shape: 'block', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'FILTER', badgeTone: 'sky', definition: 'The query contains a filter predicate.', description: 'Without pushdown, all rows would be read then filtered.', codeExamples: [], alternatives: [], relatedConcepts: ['query', 'filter', 'predicate'] },
          { id: 'pushdown', label: 'Pushdown', sublabel: 'To Delta source', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'SOURCE-LEVEL', badgeTone: 'sage', definition: 'Catalyst pushes the filter into the Delta table scan.', description: 'Delta uses statistics (min/max) in the transaction log to skip files that cannot match.', codeExamples: [], alternatives: [], relatedConcepts: ['pushdown', 'delta', 'statistics'] },
          { id: 'skip', label: 'Skip Files', sublabel: 'Pruned by min/max', shape: 'stack', tone: 'sage', x: 745, y: 160, w: 135, h: 32, badge: '0 B READ', badgeTone: 'sage', definition: 'Files whose min/max cannot match the predicate are skipped.', description: 'File-level pruning avoids reading irrelevant Parquet files entirely.', codeExamples: [], alternatives: [], relatedConcepts: ['file pruning', 'min/max stats'] },
          { id: 'read', label: 'Read Matching', sublabel: 'Only relevant files', shape: 'cylinder', tone: 'sage', x: 745, y: 330, w: 135, h: 32, badge: '10% FILES', badgeTone: 'sage', definition: 'Only files that may contain matching rows are read.', description: 'I/O is reduced by 90% or more for selective filters.', codeExamples: [], alternatives: [], relatedConcepts: ['selective read', 'io reduction'] },
        ],
        edges: [
          { id: 'e1', from: 'query', to: 'pushdown', color: 'blue', packets: 2 },
          { id: 'e2', from: 'pushdown', to: 'skip', color: 'green', packets: 3 },
          { id: 'e3', from: 'skip', to: 'read', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Filter' },
          { color: 'green', label: 'Pruned/read' },
        ],
      },
    },
    {
      id: 'tungsten-codegen',
      shortTitle: 'Tungsten Codegen',
      headline: 'Whole-stage codegen fuses operators into tight loops.',
      paragraphs: [
        'Tungsten is Spark\'s execution engine that generates optimized bytecode for physical operators.',
        'Instead of calling virtual methods per row, codegen compiles the entire pipeline into a single function.',
      ],
      keyInsight: 'Codegen eliminates virtual function call overhead and improves CPU cache locality.',
      kpis: [
        { label: 'CPU CYCLES', value: 'Reduced', tone: 'good', note: 'No virtual calls' },
        { label: 'CACHE LOCALITY', value: 'Improved', tone: 'good', note: 'Tight loops' },
        { label: 'GENERATED CODE', value: 'Java bytecode', tone: 'default', note: 'Runtime compiled' },
        { label: 'OPERATORS FUSED', value: '5+', tone: 'default', note: 'Whole stage' },
      ],
      code: {
        language: 'sql',
        title: 'Verify codegen in plan',
        snippet: `df.explain(true)
# Look for "Generated*" codegen stages in physical plan`,
      },
      diagram: {
        nodes: [
          { id: 'ops', label: 'Physical Operators', sublabel: 'Scan, Filter, Project', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'SEPARATE', badgeTone: 'sky', definition: 'Physical operators normally execute independently with virtual dispatch.', description: 'Without codegen, each operator call has overhead per row.', codeExamples: [], alternatives: [], relatedConcepts: ['physical operator', 'virtual call'] },
          { id: 'fuse', label: 'Codegen Fuse', sublabel: 'Tungsten whole-stage', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'FUSED', badgeTone: 'sage', definition: 'Codegen fuses adjacent operators into a single generated function.', description: 'Filter, project, and aggregate become one tight loop—no per-operator overhead.', codeExamples: [], alternatives: [], relatedConcepts: ['fusion', 'whole-stage codegen'] },
          { id: 'bytecode', label: 'Generated Bytecode', sublabel: 'JVM compiled', shape: 'grid', tone: 'lavender', x: 745, y: 245, w: 140, h: 34, badge: 'FAST', badgeTone: 'lavender', definition: 'JIT-compiled bytecode executes the fused pipeline.', description: 'The generated code runs at near-native speed with excellent cache locality.', codeExamples: [], alternatives: [], relatedConcepts: ['bytecode', 'jit', 'cache locality'] },
        ],
        edges: [
          { id: 'e1', from: 'ops', to: 'fuse', color: 'blue', packets: 3 },
          { id: 'e2', from: 'fuse', to: 'bytecode', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Operators' },
          { color: 'green', label: 'Fused' },
        ],
      },
    },
    {
      id: 'python-udfs',
      shortTitle: 'Python UDFs',
      headline: 'Python UDFs break Tungsten codegen and vectorization.',
      paragraphs: [
        'Python UDFs require data to be serialized from JVM to Python and back—killing whole-stage codegen.',
        'Use native Spark SQL functions (F.split, F.col, etc.) instead of Python row-by-row UDFs.',
      ],
      keyInsight: 'Native Spark functions stay in the JVM/Photon vectorized engine—Python UDFs do not.',
      kpis: [
        { label: 'CODEGEN', value: 'Broken', tone: 'bad', note: 'UDF barrier' },
        { label: 'SERIALIZATION', value: 'JVM ↔ Python', tone: 'bad', note: 'Per row' },
        { label: 'VECTORIZED', value: 'No', tone: 'bad', note: 'Row-by-row' },
        { label: 'PERFORMANCE', value: '10-100x slower', tone: 'bad', note: 'vs native' },
      ],
      code: {
        language: 'python',
        title: 'Native vs UDF',
        snippet: `from pyspark.sql import functions as F
# Fast: native function stays in JVM
df.withColumn("domain", F.split(F.col("email"), "@").getItem(1))
# Slow: Python UDF breaks codegen
df.withColumn("domain", udf(lambda e: e.split("@")[1]))`,
      },
      diagram: {
        nodes: [
          { id: 'native', label: 'Native Function', sublabel: 'F.split(), F.col()', shape: 'hexagon', tone: 'sage', x: 185, y: 160, w: 140, h: 34, badge: 'JVM NATIVE', badgeTone: 'sage', definition: 'Native Spark SQL functions execute inside the JVM.', description: 'They participate in whole-stage codegen and vectorized execution.', codeExamples: [{ language: 'python', title: 'Native split', snippet: 'F.split(F.col("email"), "@").getItem(1)', note: 'Stays in JVM' }], alternatives: [], relatedConcepts: ['native function', 'jvm', 'vectorized'] },
          { id: 'udf', label: 'Python UDF', sublabel: 'Row-by-row', shape: 'block', tone: 'coral', x: 185, y: 280, w: 140, h: 34, badge: 'BREAKS CODEGEN', badgeTone: 'coral', definition: 'Python UDFs move data between JVM and Python for each row.', description: 'Serialization overhead kills performance and breaks codegen.', codeExamples: [{ language: 'python', title: 'Python UDF', snippet: 'udf(lambda x: x.upper())', note: 'Avoid for performance' }], alternatives: [{ title: 'Use Pandas UDF', whenToUse: 'Complex Python logic needed', tradeOff: 'Better than row UDF but still slower than native' }], relatedConcepts: ['python udf', 'serialization', 'codegen barrier'] },
          { id: 'jvm', label: 'JVM / Photon', sublabel: 'Vectorized engine', shape: 'stack', tone: 'sage', x: 475, y: 245, w: 140, h: 36, badge: 'FAST', badgeTone: 'sage', definition: 'The JVM/Photon engine processes data in columnar batches.', description: 'Native functions run here with SIMD and no serialization.', codeExamples: [], alternatives: [], relatedConcepts: ['jvm', 'photon', 'columnar'] },
          { id: 'python', label: 'Python Process', sublabel: 'Separate JVM boundary', shape: 'cylinder', tone: 'coral', x: 745, y: 245, w: 140, h: 34, badge: 'SLOW', badgeTone: 'coral', definition: 'Python UDFs run in a separate process across the Py4J gateway.', description: 'Every row crosses the JVM-Python boundary—10-100x slower.', codeExamples: [], alternatives: [], relatedConcepts: ['python process', 'py4j', 'serialization'] },
        ],
        edges: [
          { id: 'e1', from: 'native', to: 'jvm', color: 'green', packets: 4 },
          { id: 'e2', from: 'udf', to: 'python', color: 'red', packets: 4 },
        ],
        legend: [
          { color: 'green', label: 'Native fast path' },
          { color: 'red', label: 'Python UDF slow path' },
        ],
      },
    },
  ],
};
