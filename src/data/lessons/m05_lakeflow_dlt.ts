import { FullLesson } from '../../types/schema';

export const m05LakeflowDlt: FullLesson = {
  id: 'm05-l3',
  moduleNumber: '05',
  moduleTitle: 'Medallion & Transformations',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Lakeflow Declarative Pipelines (DLT) & Expectations',
  subtitle: 'Build self-managing Streaming Tables, Materialized Views, and quality rules.',
  duration: '11 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'How DLT declares pipelines without imperative code',
    'How Expectations enforce data quality with quarantine',
    'How DLT manages state, checkpoints, and recovery',
    'When to use Streaming Tables vs Materialized Views',
  ],
  steps: [
    {
      id: 'dlt-declarative',
      shortTitle: 'DLT Declarative Pipelines',
      headline: 'DLT builds pipelines from declarations, not imperative code.',
      paragraphs: [
        'DLT lets you declare what data you want, not how to move it.',
        'DLT manages the execution, state, checkpoints, and recovery automatically.',
      ],
      keyInsight: 'DLT removes operational complexity—focus on data, not infrastructure.',
      kpis: [
        { label: 'CODE', value: 'Declarative', tone: 'good', note: 'Not imperative' },
        { label: 'OPERATIONS', value: 'Managed by DLT', tone: 'good', note: 'Auto' },
        { label: 'RECOVERY', value: 'Automatic', tone: 'good', note: 'Checkpoints' },
        { label: 'USE CASE', value: 'Medallion pipelines', tone: 'default', note: 'Bronze → Silver → Gold' },
      ],
      code: {
        language: 'python',
        title: 'DLT pipeline declaration',
        snippet: `@dlt.table
def bronze_orders():
  return spark.readStream.format("cloudFiles")\
    .option("cloudFiles.format", "json")\
    .load("/Volumes/raw/orders/")

@dlt.table
@dlt.expect("valid_order", "order_id IS NOT NULL")
def silver_orders():
  return dlt.read("bronze_orders")`,
      },
      diagram: {
        nodes: [
          { id: 'declare', label: 'Declare', sublabel: 'What data you want', shape: 'block', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'DECLARATIVE', badgeTone: 'sage', definition: 'DLT uses @dlt.table to declare desired outputs.', description: 'No imperative code—just declare tables and their sources.', codeExamples: [], alternatives: [], relatedConcepts: ['declarative', 'dlt table'] },
          { id: 'dlt-manages', label: 'DLT Manages', sublabel: 'Execution & state', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'AUTOMATED', badgeTone: 'sage', definition: 'DLT handles checkpoints, state, and recovery.', description: 'No manual checkpoint or trigger management needed.', codeExamples: [], alternatives: [], relatedConcepts: ['dlt manages', 'auto'] },
          { id: 'run', label: 'Pipeline Runs', sublabel: 'Self-managing', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 135, h: 34, badge: 'SELF-MANAGING', badgeTone: 'sage', definition: 'Pipeline executes and recovers automatically.', description: 'Failures are retried, state is preserved.', codeExamples: [], alternatives: [], relatedConcepts: ['self-managing', 'recovery'] },
        ],
        edges: [
          { id:'e1', from:'declare', to:'dlt-manages', color:'blue', packets:2 },
          { id:'e2', from:'dlt-manages', to:'run', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Declare' },
          { color:'green', label:'Run' },
        ],
      },
    },
    {
      id: 'expectations',
      shortTitle: 'Expectations',
      headline: 'Expectations enforce data quality with quarantine options.',
      paragraphs: [
        'Expectations are data quality rules attached to DLT tables.',
        'Violations can be quarantined, dropped, or allowed based on configuration.',
      ],
      keyInsight: 'Expectations enforce quality without stopping the pipeline.',
      kpis: [
        { label: 'QUALITY RULES', value: 'Declarative', tone: 'good', note: 'dlt.expect' },
        { label: 'QUARANTINE', value: 'Optional', tone: 'default', note: 'Bad rows isolated' },
        { label: 'PIPELINE', value: 'Continues', tone: 'good', note: 'Does not halt' },
        { label: 'ALERT', value: 'On violation', tone: 'default', note: 'Metrics logged' },
      ],
      code: {
        language: 'python',
        title: 'Expectation with quarantine',
        snippet: `@dlt.table
@dlt.expect("valid_order", "order_id IS NOT NULL")
@dlt.expect_or_drop("positive_amount", "amount > 0")
def silver_orders():
  return dlt.read("bronze_orders")`,
      },
      diagram: {
        nodes: [
          { id: 'expect', label: 'Expectation', sublabel: 'Data quality rule', shape: 'diamond', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'RULE', badgeTone: 'sky', definition: 'Expectations define data quality constraints.', description: 'order_id IS NOT NULL, amount > 0, etc.', codeExamples: [], alternatives: [], relatedConcepts: ['expectation', 'data quality'] },
          { id: 'pass', label: 'Pass', sublabel: 'Meets expectation', shape: 'stack', tone: 'sage', x: 475, y: 160, w: 135, h: 32, badge: 'FLOWS', badgeTone: 'sage', definition: 'Valid rows continue through the pipeline.', description: 'Rows meeting all expectations proceed normally.', codeExamples: [], alternatives: [], relatedConcepts: ['pass', 'valid'] },
          { id: 'quarantine', label: 'Quarantine', sublabel: 'Bad rows isolated', shape: 'cylinder', tone: 'amber', x: 475, y: 280, w: 135, h: 32, badge: 'ISOLATED', badgeTone: 'amber', definition: 'Violating rows go to quarantine table.', description: 'Bad data is isolated but does not halt the pipeline.', codeExamples: [], alternatives: [{ title:'Drop', whenToUse:'Bad data is useless', tradeOff:'Lost data' }], relatedConcepts: ['quarantine', 'isolated'] },
          { id: 'pipeline', label: 'Pipeline Continues', sublabel: 'No halt', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'RUNNING', badgeTone: 'sage', definition: 'DLT pipeline continues despite quality violations.', description: 'Quarantined rows do not stop processing.', codeExamples: [], alternatives: [], relatedConcepts: ['pipeline continues', 'no halt'] },
        ],
        edges: [
          { id:'e1', from:'expect', to:'pass', color:'green', packets:3 },
          { id:'e2', from:'expect', to:'quarantine', color:'amber', packets:1 },
          { id:'e3', from:'quarantine', to:'pipeline', color:'green', packets:1 },
        ],
        legend: [
          { color:'green', label:'Valid' },
          { color:'amber', label:'Quarantined' },
        ],
      },
    },
    {
      id: 'streaming-vs-materialized',
      shortTitle: 'Streaming vs Materialized',
      headline: 'Streaming Tables for incremental; Materialized Views for batch aggregation.',
      paragraphs: [
        'Streaming Tables process data incrementally with stateful operations.',
        'Materialized Views pre-compute aggregations for fast reads.',
      ],
      keyInsight: 'Use Streaming Tables for ETL, Materialized Views for BI acceleration.',
      kpis: [
        { label: 'STREAMING TABLES', value: 'Incremental', tone: 'good', note: 'ETL pipelines' },
        { label: 'MATERIALIZED VIEWS', value: 'Pre-computed', tone: 'good', note: 'BI reads' },
        { label: 'UPDATE MODE', value: 'Append / Complete', tone: 'default', note: 'Depends on type' },
        { label: 'USE CASE', value: 'ETL vs BI', tone: 'default', note: 'Different purposes' },
      ],
      code: {
        language: 'python',
        title: 'Streaming Table vs MV',
        snippet: `@dlt.table
def streaming_table():  # Incremental ETL
  return spark.readStream.table("bronze")

@dlt.materialized_view
def mv_sales():  # Pre-computed BI
  return spark.table("silver").groupBy("region").sum("amount")`,
      },
      diagram: {
        nodes: [
          { id: 'streaming', label: 'Streaming Table', sublabel: 'Incremental ETL', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'ETL', badgeTone: 'sky', definition: 'Streaming Tables process data incrementally.', description: 'Ideal for continuous ETL pipelines with stateful operations.', codeExamples: [], alternatives: [], relatedConcepts: ['streaming table', 'etl'] },
          { id: 'materialized', label: 'Materialized View', sublabel: 'Pre-computed BI', shape: 'cylinder', tone: 'sage', x: 185, y: 280, w: 140, h: 34, badge: 'BI', badgeTone: 'sage', definition: 'Materialized Views pre-compute aggregations.', description: 'Fast reads for dashboards and BI tools.', codeExamples: [], alternatives: [], relatedConcepts: ['materialized view', 'bi'] },
          { id: 'bronze', label: 'Bronze Source', sublabel: 'Raw data', shape: 'cylinder', tone: 'lavender', x: 475, y: 245, w: 140, h: 36, badge: 'SOURCE', badgeTone: 'lavender', definition: 'Both read from Bronze Delta tables.', description: 'Streaming Tables read streams; MVs read static tables.', codeExamples: [], alternatives: [], relatedConcepts: ['bronze', 'source'] },
        ],
        edges: [
          { id:'e1', from:'bronze', to:'streaming', color:'blue', packets:3 },
          { id:'e2', from:'bronze', to:'materialized', color:'green', packets:3 },
        ],
        legend: [
          { color:'blue', label:'Streaming read' },
          { color:'green', label:'Batch read' },
        ],
      },
    },
  ],
};
