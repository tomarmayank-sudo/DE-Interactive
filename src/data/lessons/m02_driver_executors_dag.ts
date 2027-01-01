import { FullLesson } from '../../types/schema';

export const m02DriverExecutorsDag: FullLesson = {
  id: 'm02-l1',
  moduleNumber: '02',
  moduleTitle: 'Apache Spark Internals',
  lessonNumber: 1,
  totalInModule: 5,
  title: 'Driver, Executors & the DAG',
  subtitle: 'How Spark coordinates jobs, stages, and parallel tasks across a cluster.',
  duration: '8 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'How the Driver plans the DAG and schedules tasks',
    'How Executors hold core slots and memory caches',
    'Why 1 partition = 1 task per core slot',
    'How stages are separated by shuffle boundaries',
  ],
  steps: [
    {
      id: 'driver-plans-dag',
      shortTitle: 'Driver Plans DAG',
      headline: 'The Driver converts your code into a Directed Acyclic Graph of stages.',
      paragraphs: [
        'When you call an action like `count()` or `write()`, Spark\'s Driver analyzes the lineage of transformations and builds a DAG. The DAG is then split into stages at shuffle boundaries.',
        'Each stage contains tasks that can run in parallel. The Driver schedules these tasks across available Executor core slots in the cluster.',
      ],
      keyInsight: 'The Driver never touches data—it only plans and schedules. Executors do all the actual work.',
      kpis: [
        { label: 'DRIVER', value: 'Planner Only', tone: 'good', note: 'Zero data touch' },
        { label: 'STAGES', value: '2', tone: 'default', note: 'Split by shuffle' },
        { label: 'TASKS', value: '200', tone: 'default', note: '1 per partition' },
        { label: 'EXECUTORS', value: '8', tone: 'default', note: 'Core slots' },
      ],
      code: {
        language: 'python',
        title: 'Inspect DAG with explain',
        snippet: `df = spark.read.table("commerce.silver.orders")
df.filter("status = 'PAID'").explain(mode="formatted")`,
      },
      diagram: {
        nodes: [
          { id: 'driver', label: 'Driver', sublabel: 'Plans DAG', shape: 'hexagon', tone: 'sky', x: 185, y: 245, w: 140, h: 34, badge: 'PLANNER', badgeTone: 'sage', definition: 'The Driver is the JVM process that runs your main() and converts transformations into a logical plan and physical DAG.', description: 'The Driver does not process data. It analyzes the transformation lineage, applies optimizations via Catalyst, and divides work into stages and tasks.', codeExamples: [{ language: 'python', title: 'View Spark UI DAG', snippet: '# Spark UI > Stages > DAG Visualization', note: 'Shows the full stage graph' }], alternatives: [{ title: 'Local mode', whenToUse: 'Testing on single machine', tradeOff: 'Driver and Executor run in same JVM' }], practiceRefs: [], relatedConcepts: ['driver', 'dag', 'planner', 'catalyst'] },
          { id: 'dag', label: 'DAG', sublabel: 'Stage 0 → Stage 1', shape: 'diamond', tone: 'lavender', x: 455, y: 245, w: 150, h: 36, badge: '2 STAGES', badgeTone: 'lavender', definition: 'A Directed Acyclic Graph represents the sequence of stages with dependencies between them.', description: 'Edges in the DAG show data dependencies. Stage 1 cannot start until Stage 0 completes and shuffle data is available.', codeExamples: [], alternatives: [], relatedConcepts: ['dag', 'stage dependency', 'lineage'] },
          { id: 'e1', label: 'Executor 1', sublabel: 'Core slots: 4', shape: 'stack', tone: 'sage', x: 185, y: 145, w: 135, h: 32, badge: '4 CORES', badgeTone: 'sage', definition: 'An Executor is a JVM process on a worker node that runs tasks and caches data.', description: 'Executors hold core slots. Each core slot can run one task at a time. Executor 1 can run up to 4 tasks in parallel.', codeExamples: [{ language: 'python', title: 'Check executors', snippet: 'spark.sparkContext.getConf().get("spark.executor.instances")', note: 'Number of executor JVMs' }], alternatives: [], relatedConcepts: ['executor', 'core slot', 'jvm', 'worker'] },
          { id: 'e2', label: 'Executor 2', sublabel: 'Core slots: 4', shape: 'stack', tone: 'sage', x: 185, y: 340, w: 135, h: 32, badge: '4 CORES', badgeTone: 'sage', definition: 'Executor 2 runs tasks independently of Executor 1.', description: 'Each executor has its own memory and core slots. Tasks are distributed across executors for parallelism.', codeExamples: [], alternatives: [], relatedConcepts: ['executor', 'parallelism'] },
          { id: 'e3', label: 'Executor 3', sublabel: 'Core slots: 4', shape: 'stack', tone: 'sage', x: 745, y: 145, w: 135, h: 32, badge: '4 CORES', badgeTone: 'sage', definition: 'Executor 3 handles tasks from Stage 1 after shuffle.', description: 'Executors fetch shuffle data from other executors across the network.', codeExamples: [], alternatives: [], relatedConcepts: ['executor', 'shuffle fetch'] },
          { id: 'e4', label: 'Executor 4', sublabel: 'Core slots: 4', shape: 'stack', tone: 'sage', x: 745, y: 340, w: 135, h: 32, badge: '4 CORES', badgeTone: 'sage', definition: 'Executor 4 completes the final stage tasks.', description: 'Final stage tasks write output to Delta or other sinks.', codeExamples: [], alternatives: [], relatedConcepts: ['executor', 'output'] },
        ],
        edges: [
          { id: 'd1', from: 'driver', to: 'dag', color: 'blue', packets: 2 },
          { id: 'd2', from: 'dag', to: 'e1', color: 'green', packets: 2 },
          { id: 'd3', from: 'dag', to: 'e2', color: 'green', packets: 2 },
          { id: 'd4', from: 'e1', to: 'e3', color: 'amber', label: 'Shuffle', packets: 3 },
          { id: 'd5', from: 'e2', to: 'e4', color: 'amber', label: 'Shuffle', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'DAG planning' },
          { color: 'green', label: 'Task scheduling' },
          { color: 'amber', label: 'Shuffle between stages' },
        ],
      },
    },
    {
      id: 'executor-core-slots',
      shortTitle: 'Executor Core Slots',
      headline: 'One core slot runs one task—1 partition maps to 1 task.',
      paragraphs: [
        'Each Executor has a fixed number of core slots (determined by `spark.executor.cores`). A single core slot can only run one task at a time.',
        'If you have 200 partitions and 32 core slots total, Spark runs 32 tasks in parallel, then the next 32, and so on—about 6-7 waves.',
      ],
      keyInsight: 'More partitions than core slots creates waves; fewer partitions than cores leaves slots idle.',
      kpis: [
        { label: 'CORE SLOTS', value: '32', tone: 'default', note: 'Total cluster' },
        { label: 'PARALLEL TASKS', value: '32', tone: 'default', note: '1 wave' },
        { label: 'WAVES', value: '7', tone: 'default', note: '200 / 32' },
        { label: 'IDLE SLOTS', value: '0', tone: 'good', note: 'Balanced' },
      ],
      code: {
        language: 'python',
        title: 'Set executor cores',
        snippet: 'spark.conf.set("spark.executor.cores", "4")\nspark.conf.set("spark.executor.instances", "8")',
      },
      diagram: {
        nodes: [
          { id: 'ex1', label: 'Executor A', sublabel: '4 core slots', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: '4 SLOTS', badgeTone: 'sky', definition: 'Executor A has 4 core slots, each capable of running 1 concurrent task.', description: 'Core slots are the unit of parallelism within an executor. 4 slots = 4 simultaneous tasks.', codeExamples: [], alternatives: [], relatedConcepts: ['core slot', 'executor', 'parallelism'] },
          { id: 'ex2', label: 'Executor B', sublabel: '4 core slots', shape: 'stack', tone: 'sky', x: 185, y: 280, w: 140, h: 34, badge: '4 SLOTS', badgeTone: 'sky', definition: 'Executor B runs its own set of tasks independently.', description: 'Executors do not share core slots—each manages its own task queue.', codeExamples: [], alternatives: [], relatedConcepts: ['executor', 'task queue'] },
          { id: 'ex3', label: 'Executor C', sublabel: '4 core slots', shape: 'stack', tone: 'sky', x: 185, y: 400, w: 140, h: 34, badge: '4 SLOTS', badgeTone: 'sky', definition: 'Executor C completes the cluster\'s 12 total core slots.', description: 'Three executors × 4 cores = 12 total parallel task slots.', codeExamples: [], alternatives: [], relatedConcepts: ['cluster capacity', 'parallelism'] },
          { id: 't1', label: 'Task 1', sublabel: 'Partition 0', shape: 'block', tone: 'sage', x: 475, y: 160, w: 120, h: 28 },
          { id: 't2', label: 'Task 2', sublabel: 'Partition 1', shape: 'block', tone: 'sage', x: 475, y: 220, w: 120, h: 28 },
          { id: 't3', label: 'Task 3', sublabel: 'Partition 2', shape: 'block', tone: 'sage', x: 475, y: 280, w: 120, h: 28 },
          { id: 't4', label: 'Task 4', sublabel: 'Partition 3', shape: 'block', tone: 'sage', x: 475, y: 340, w: 120, h: 28 },
          { id: 'idle', label: 'Idle Slots', sublabel: 'Waiting for tasks', shape: 'grid', tone: 'neutral', x: 745, y: 280, w: 130, h: 34, badge: '8 FREE', badgeTone: 'neutral', definition: 'Idle core slots wait for new tasks from the Driver.', description: 'When there are fewer tasks than core slots, slots sit idle until the next wave of tasks arrives.', codeExamples: [], alternatives: [{ title: 'Reduce partitions', whenToUse: 'Too many tiny tasks', tradeOff: 'Fewer waves but larger per-task memory' }], relatedConcepts: ['idle slot', 'task wave'] },
        ],
        edges: [
          { id: 't1', from: 'ex1', to: 't1', color: 'green', packets: 2 },
          { id: 't2', from: 'ex1', to: 't2', color: 'green', packets: 2 },
          { id: 't3', from: 'ex2', to: 't3', color: 'green', packets: 2 },
          { id: 't4', from: 'ex2', to: 't4', color: 'green', packets: 2 },
          { id: 'i1', from: 'ex3', to: 'idle', color: 'amber', dashed: true, packets: 1 },
        ],
        legend: [
          { color: 'green', label: 'Active task' },
          { color: 'amber', label: 'Idle slot' },
        ],
      },
    },
    {
      id: 'task-execution',
      shortTitle: 'Task Execution',
      headline: 'Tasks run on partitions and write shuffle output.',
      paragraphs: [
        'Each task reads its input partition, applies the narrow transformations (filter, map, etc.), and writes output.',
        'If the next operation is wide (groupBy, join), the task writes shuffle files to local disk before the stage ends.',
      ],
      keyInsight: 'Tasks are the atomic unit of work—each processes exactly one partition.',
      kpis: [
        { label: 'TASK TIME', value: '14 s', tone: 'good', note: 'Average' },
        { label: 'PARTITION SIZE', value: '1.2 GB', tone: 'default', note: 'Per task' },
        { label: 'SHUFFLE WRITE', value: '0 B', tone: 'good', note: 'Narrow only' },
        { label: 'MEMORY USED', value: '2 GB', tone: 'default', note: 'Per executor' },
      ],
      code: {
        language: 'python',
        title: 'Narrow transformation task',
        snippet: `stage1 = (spark.read.table("events.bronze.clicks")
  .filter("event_date >= '2026-10-01'")
  .withColumn("is_mobile", col("device").isin("ios", "android")))`,
      },
      diagram: {
        nodes: [
          { id: 'part', label: 'Partition 0', sublabel: '1.2 GB Parquet', shape: 'cylinder', tone: 'sky', x: 185, y: 245, w: 140, h: 34, badge: 'READ', badgeTone: 'sage', definition: 'A partition is a horizontal slice of data stored as one or more Parquet files.', description: 'Each task reads exactly one partition. Partition size determines task duration and memory needs.', codeExamples: [{ language: 'python', title: 'Check partition count', snippet: 'df.rdd.getNumPartitions()', note: 'Aim for 128 MB–1 GB per partition' }], alternatives: [], relatedConcepts: ['partition', 'parquet', 'data slice'] },
          { id: 'task', label: 'Task', sublabel: 'Filter + map', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 140, h: 36, badge: 'RUNNING', badgeTone: 'sage', definition: 'A task is the unit of work that runs on one core slot and processes one partition.', description: 'The task applies transformations row-by-row within the partition and produces output.', codeExamples: [], alternatives: [], relatedConcepts: ['task', 'core slot', 'transformation'] },
          { id: 'out', label: 'Output', sublabel: 'Filtered data', shape: 'grid', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'WRITTEN', badgeTone: 'sage', definition: 'Task output is written to local disk as shuffle files or final results.', description: 'Narrow transformation output stays local; wide transformation output becomes shuffle files for the next stage.', codeExamples: [], alternatives: [], relatedConcepts: ['output', 'shuffle file', 'local disk'] },
        ],
        edges: [
          { id: 'e1', from: 'part', to: 'task', color: 'blue', packets: 3 },
          { id: 'e2', from: 'task', to: 'out', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Partition read' },
          { color: 'green', label: 'Task output' },
        ],
      },
    },
    {
      id: 'stage-boundary',
      shortTitle: 'Stage Boundary',
      headline: 'Shuffle boundaries split the DAG into stages.',
      paragraphs: [
        'Wide transformations (groupBy, join, distinct) force a stage boundary. All tasks in Stage 0 write shuffle files; Stage 1 tasks fetch them.',
        'The Driver cannot parallelize across a shuffle boundary—Stage 1 waits for all Stage 0 tasks to finish.',
      ],
      keyInsight: 'Minimize stage boundaries by filtering early and reducing wide operations.',
      kpis: [
        { label: 'STAGE 0', value: 'Map Write', tone: 'default', note: 'Shuffle write' },
        { label: 'STAGE 1', value: 'Reduce Read', tone: 'default', note: 'Shuffle read' },
        { label: 'SHUFFLE SIZE', value: '480 GB', tone: 'warn', note: 'Across network' },
        { label: 'BARRIER', value: 'Yes', tone: 'warn', note: 'Stage 1 waits' },
      ],
      code: {
        language: 'python',
        title: 'Wide operation creates stage boundary',
        snippet: `revenue = stage1.groupBy("tenant_id").agg(F.sum("amount_usd"))
# Stage boundary inserted here`,
      },
      diagram: {
        nodes: [
          { id: 's0', label: 'Stage 0', sublabel: 'Map tasks', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 135, h: 32, badge: 'WRITE', badgeTone: 'sky', definition: 'Stage 0 contains map tasks that write shuffle output to local disk.', description: 'Map tasks partition data by hash(key) and write shuffle files. These files are the input for Stage 1.', codeExamples: [], alternatives: [], relatedConcepts: ['stage 0', 'map write', 'shuffle write'] },
          { id: 'sb', label: 'Shuffle Boundary', sublabel: 'hash(key) % 200', shape: 'diamond', tone: 'amber', x: 475, y: 245, w: 150, h: 36, badge: 'BOUNDARY', badgeTone: 'amber', definition: 'The shuffle boundary separates stages and requires all-to-all data transfer.', description: 'Data is repartitioned by hash(key). Every reducer fetches matching data from every mapper across the network.', codeExamples: [{ language: 'python', title: 'Force shuffle', snippet: 'df.groupBy("key").count()', note: 'Always creates stage boundary' }], alternatives: [{ title: 'Filter before wide op', whenToUse: 'Reduce shuffle volume', tradeOff: 'Less data crosses the boundary' }], relatedConcepts: ['shuffle boundary', 'hash partitioning', 'all-to-all'] },
          { id: 's1', label: 'Stage 1', sublabel: 'Reduce tasks', shape: 'stack', tone: 'sky', x: 745, y: 160, w: 135, h: 32, badge: 'READ', badgeTone: 'sky', definition: 'Stage 1 contains reduce tasks that fetch and aggregate shuffle data.', description: 'Reduce tasks pull their assigned hash buckets from all Stage 0 executors and compute the final result.', codeExamples: [], alternatives: [], relatedConcepts: ['stage 1', 'reduce read', 'shuffle read'] },
        ],
        edges: [
          { id: 'e1', from: 's0', to: 'sb', color: 'amber', label: 'Write shuffle', packets: 4 },
          { id: 'e2', from: 'sb', to: 's1', color: 'red', label: 'Fetch shuffle', packets: 4 },
        ],
        legend: [
          { color: 'amber', label: 'Shuffle write' },
          { color: 'red', label: 'Shuffle fetch' },
        ],
      },
    },
  ],
};
