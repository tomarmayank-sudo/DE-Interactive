import { FullLesson } from '../../types/schema';

export const m02LazyEvaluationNarrowWide: FullLesson = {
  id: 'm02-l2',
  moduleNumber: '02',
  moduleTitle: 'Apache Spark Internals',
  lessonNumber: 2,
  totalInModule: 5,
  title: 'Lazy Evaluation & Narrow vs Wide',
  subtitle: 'Transformations build lineage; actions trigger execution across shuffle boundaries.',
  duration: '8 min',
  difficulty: 'Beginner',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'The difference between transformations and actions',
    'Why narrow transformations pipeline with zero network shuffle',
    'How wide transformations force stage boundaries',
    'When actions trigger cluster execution',
  ],
  steps: [
    {
      id: 'transformations-vs-actions',
      shortTitle: 'Transformations vs Actions',
      headline: 'Transformations build lineage; actions trigger execution.',
      paragraphs: [
        'Transformations (filter, select, withColumn, groupBy) are lazy—they build a logical plan but do no cluster work.',
        'Actions (count, collect, write, show) trigger the Driver to submit the DAG to the cluster and execute the plan.',
      ],
      keyInsight: 'No work happens on the cluster until an action is called.',
      kpis: [
        { label: 'CLUSTER WORK', value: '0', tone: 'good', note: 'Until action' },
        { label: 'LINEAGE BUILT', value: 'Yes', tone: 'default', note: 'Logical plan' },
        { label: 'STAGES', value: '0', tone: 'good', note: 'Not submitted' },
        { label: 'EXECUTORS', value: 'Idle', tone: 'good', note: 'No tasks' },
      ],
      code: {
        language: 'python',
        title: 'Lazy transformations build lineage',
        snippet: `clean = (spark.read.table("events.bronze.clicks")
         .filter("country = 'US'")
         .withColumn("event_date", col("ts").cast("date")))
# Zero cluster work so far—just lineage`,
      },
      diagram: {
        nodes: [
          { id: 'src', label: 'Source Table', sublabel: 'events.bronze.clicks', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'UNREAD', badgeTone: 'sky', definition: 'The source table is referenced but not yet read.', description: 'Lazy evaluation means Spark records the intent to read but does not execute until an action.', codeExamples: [], alternatives: [], relatedConcepts: ['source', 'lazy', 'lineage'] },
          { id: 'filter', label: 'filter()', sublabel: 'Narrow transformation', shape: 'block', tone: 'sage', x: 185, y: 280, w: 140, h: 32, badge: 'LAZY', badgeTone: 'sage', definition: 'filter() is a narrow transformation—it adds to the lineage graph without executing.', description: 'Narrow transformations can be pipelined together. Each output partition depends on only one input partition.', codeExamples: [{ language: 'python', title: 'Chain narrow ops', snippet: 'df.filter("x").select("y").withColumn("z")', note: 'All lazy, no cluster work' }], alternatives: [], relatedConcepts: ['narrow transformation', 'lazy', 'lineage'] },
          { id: 'withcol', label: 'withColumn()', sublabel: 'Narrow transformation', shape: 'block', tone: 'sage', x: 185, y: 400, w: 140, h: 32, badge: 'LAZY', badgeTone: 'sage', definition: 'withColumn() is another narrow transformation added to the lineage.', description: 'Multiple narrow transformations fuse into a single pipeline stage.', codeExamples: [], alternatives: [], relatedConcepts: ['narrow transformation', 'pipeline'] },
          { id: 'action', label: 'count()', sublabel: 'Action triggers execution', shape: 'hexagon', tone: 'coral', x: 475, y: 280, w: 140, h: 36, badge: 'EXECUTE', badgeTone: 'coral', definition: 'An action forces Spark to submit the DAG and run tasks on executors.', description: 'count() is an action—it breaks laziness and triggers actual cluster execution.', codeExamples: [{ language: 'python', title: 'Trigger action', snippet: 'df.count()  # Now cluster runs', note: 'Breaks laziness' }], alternatives: [], relatedConcepts: ['action', 'execute', 'dag submission'] },
          { id: 'executors', label: 'Executors', sublabel: 'Run tasks', shape: 'stack', tone: 'sage', x: 745, y: 280, w: 135, h: 34, badge: 'WORKING', badgeTone: 'sage', definition: 'Executors run the tasks triggered by the action.', description: 'Only after an action do executors receive and execute tasks.', codeExamples: [], alternatives: [], relatedConcepts: ['executor', 'task execution'] },
        ],
        edges: [
          { id: 'e1', from: 'src', to: 'filter', color: 'blue', packets: 1 },
          { id: 'e2', from: 'filter', to: 'withcol', color: 'blue', packets: 1 },
          { id: 'e3', from: 'withcol', to: 'action', color: 'red', packets: 3 },
          { id: 'e4', from: 'action', to: 'executors', color: 'green', packets: 4 },
        ],
        legend: [
          { color: 'blue', label: 'Lazy lineage' },
          { color: 'red', label: 'Action trigger' },
          { color: 'green', label: 'Cluster execution' },
        ],
      },
    },
    {
      id: 'narrow-transformations',
      shortTitle: 'Narrow Transformations',
      headline: 'Narrow ops pipeline in memory with zero shuffle.',
      paragraphs: [
        'Narrow transformations (filter, select, withColumn, map) have a 1:1 input-to-output partition dependency.',
        'Each output partition is computed from exactly one input partition—no data crosses the network.',
      ],
      keyInsight: 'Narrow transformations are the cheapest Spark operations—zero network transfer.',
      kpis: [
        { label: 'NETWORK SHUFFLE', value: '0 B', tone: 'good', note: 'No transfer' },
        { label: 'PARTITION DEPS', value: '1:1', tone: 'good', note: 'One-to-one' },
        { label: 'PIPELINED', value: 'Yes', tone: 'good', note: 'In-memory' },
        { label: 'EXECUTOR UTIL', value: '94%', tone: 'good', note: 'High' },
      ],
      code: {
        language: 'python',
        title: 'Narrow pipeline example',
        snippet: `clean = (spark.read.table("events.bronze.clicks")
         .filter("country = 'US'")
         .withColumn("event_date", col("ts").cast("date")))
# All narrow—zero shuffle, zero network`,
      },
      diagram: {
        nodes: [
          { id: 'in', label: 'Input Partitions', sublabel: '200 partitions', shape: 'stack', tone: 'sky', x: 185, y: 245, w: 140, h: 34, badge: 'READ LOCAL', badgeTone: 'sage', definition: 'Each partition is read locally by its executor.', description: 'No network is needed to read local partition data.', codeExamples: [], alternatives: [], relatedConcepts: ['partition', 'local read'] },
          { id: 'pipe', label: 'Narrow Pipeline', sublabel: 'filter → map → select', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'ZERO SHUFFLE', badgeTone: 'sage', definition: 'Narrow transformations fuse into a single in-memory pipeline.', description: 'filter, select, withColumn all execute in sequence within each task without writing intermediate data.', codeExamples: [], alternatives: [], relatedConcepts: ['pipeline', 'fusion', 'in-memory'] },
          { id: 'out', label: 'Output Partitions', sublabel: '200 partitions', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'WRITTEN', badgeTone: 'sage', definition: 'Output partitions maintain the same count as input.', description: 'Narrow operations preserve partition boundaries—1:1 mapping.', codeExamples: [], alternatives: [], relatedConcepts: ['output', 'partition preservation'] },
        ],
        edges: [
          { id: 'e1', from: 'in', to: 'pipe', color: 'green', packets: 4 },
          { id: 'e2', from: 'pipe', to: 'out', color: 'green', packets: 4 },
        ],
        legend: [
          { color: 'green', label: 'Narrow pipeline flow' },
        ],
      },
    },
    {
      id: 'wide-transformations',
      shortTitle: 'Wide Transformations',
      headline: 'Wide ops force stage boundaries and all-to-all shuffle.',
      paragraphs: [
        'Wide transformations (groupBy, join, distinct, window) require data with the same key to be on the same executor.',
        'Spark inserts a shuffle boundary—Stage 0 writes shuffle files, Stage 1 fetches them across the network.',
      ],
      keyInsight: 'Wide transformations are expensive—they trigger disk write and network transfer.',
      kpis: [
        { label: 'NETWORK SHUFFLE', value: '480 GB', tone: 'bad', note: 'All-to-all' },
        { label: 'STAGE BOUNDARY', value: 'Yes', tone: 'warn', note: 'Split' },
        { label: 'DISK WRITE', value: 'Yes', tone: 'warn', note: 'Shuffle files' },
        { label: 'EXECUTOR UTIL', value: '62%', tone: 'warn', note: 'Wait for shuffle' },
      ],
      code: {
        language: 'python',
        title: 'Wide groupBy triggers shuffle',
        snippet: `revenue = clean.groupBy("tenant_id").agg(F.sum("amount_usd"))
# Stage boundary: shuffle write then read`,
      },
      diagram: {
        nodes: [
          { id: 'in', label: 'Input Partitions', sublabel: 'Data on all executors', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'SCATTERED', badgeTone: 'sky', definition: 'Input data is scattered across executors—same keys live on different nodes.', description: 'For a groupBy, rows with the same tenant_id must be brought together.', codeExamples: [], alternatives: [], relatedConcepts: ['scattered', 'data locality'] },
          { id: 'shuffle', label: 'Shuffle Exchange', sublabel: 'hash(key) % 200', shape: 'diamond', tone: 'amber', x: 475, y: 245, w: 150, h: 36, badge: 'BOUNDARY', badgeTone: 'amber', definition: 'The shuffle boundary redistributes data by hash(key).', description: 'All rows with the same key go to the same reducer—requiring network transfer.', codeExamples: [], alternatives: [{ title: 'Filter before groupBy', whenToUse: 'Reduce shuffle volume', tradeOff: 'Less network transfer' }], relatedConcepts: ['shuffle boundary', 'hash partitioning'] },
          { id: 'out', label: 'Output Partitions', sublabel: 'Aggregated by key', shape: 'stack', tone: 'sage', x: 745, y: 160, w: 140, h: 34, badge: 'COLOCATED', badgeTone: 'sage', definition: 'Output partitions have all data for each key in one place.', description: 'After shuffle, each partition contains complete key groups for aggregation.', codeExamples: [], alternatives: [], relatedConcepts: ['colocated', 'aggregation'] },
        ],
        edges: [
          { id: 'e1', from: 'in', to: 'shuffle', color: 'red', label: 'Write shuffle', packets: 4 },
          { id: 'e2', from: 'shuffle', to: 'out', color: 'red', label: 'Fetch shuffle', packets: 4 },
        ],
        legend: [
          { color: 'red', label: 'Expensive shuffle' },
        ],
      },
    },
    {
      id: 'action-triggers-execution',
      shortTitle: 'Action Triggers Execution',
      headline: 'Actions submit the DAG to the cluster.',
      paragraphs: [
        'Calling count(), write(), collect(), or show() sends the DAG to the cluster manager.',
        'The Driver divides the DAG into stages and tasks, then schedules them on executors.',
      ],
      keyInsight: 'Until an action is called, Spark only builds plans—no cluster resources are used.',
      kpis: [
        { label: 'CLUSTER COST', value: '$0', tone: 'good', note: 'Until action' },
        { label: 'STAGES SUBMITTED', value: '0', tone: 'good', note: 'Lazy only' },
        { label: 'EXECUTOR TIME', value: '0 min', tone: 'good', note: 'No billing' },
        { label: 'DAG STATUS', value: 'Planned', tone: 'default', note: 'Not executed' },
      ],
      code: {
        language: 'python',
        title: 'Action executes the plan',
        snippet: `clean.groupBy("tenant_id").count().show()
# count() and show() are actions—cluster runs now`,
      },
      diagram: {
        nodes: [
          { id: 'code', label: 'Driver Code', sublabel: 'Transformations only', shape: 'block', tone: 'sky', x: 185, y: 245, w: 140, h: 34, badge: 'NO ACTION', badgeTone: 'sky', definition: 'Driver code builds transformations without executing.', description: 'Until an action, the Driver only constructs the logical plan.', codeExamples: [], alternatives: [], relatedConcepts: ['driver', 'planned'] },
          { id: 'submit', label: 'Submit DAG', sublabel: 'Action called', shape: 'hexagon', tone: 'coral', x: 475, y: 245, w: 140, h: 36, badge: 'TRIGGER', badgeTone: 'coral', definition: 'An action submits the DAG to the cluster manager.', description: 'The Driver converts the logical plan into physical stages and tasks.', codeExamples: [], alternatives: [], relatedConcepts: ['dag submission', 'cluster manager'] },
          { id: 'cluster', label: 'Cluster', sublabel: 'Executors run tasks', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'BILLING', badgeTone: 'sage', definition: 'The cluster executes tasks and incurs DBU cost.', description: 'Only after an action do executors run and you start paying.', codeExamples: [], alternatives: [], relatedConcepts: ['cluster', 'execution', 'billing'] },
        ],
        edges: [
          { id: 'e1', from: 'code', to: 'submit', color: 'red', packets: 3 },
          { id: 'e2', from: 'submit', to: 'cluster', color: 'green', packets: 4 },
        ],
        legend: [
          { color: 'red', label: 'Action trigger' },
          { color: 'green', label: 'Cluster execution' },
        ],
      },
    },
  ],
};
