import { FullLesson } from '../../types/schema';

export const m07ComputeSelection: FullLesson = {
  id: 'm07-l2',
  moduleNumber: '07',
  moduleTitle: 'Orchestration & DataOps',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Compute Selection: Job vs All-Purpose vs Serverless',
  subtitle: 'Match workload shape to the cheapest, fastest compute tier.',
  duration: '9 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'How All-Purpose, Job Cluster, and Serverless differ',
    'When to use each compute tier for cost and performance',
    'How auto-termination prevents idle spend',
    'How DBU rates vary by compute type',
  ],
  steps: [
    {
      id: 'all-purpose',
      shortTitle: 'All-Purpose Cluster',
      headline: 'All-Purpose is for interactive development—expensive if left running.',
      paragraphs: [
        'All-Purpose clusters stay up for interactive notebook work.',
        'They have the highest DBU rate and should be auto-terminated after inactivity.',
      ],
      keyInsight: 'Never use All-Purpose for scheduled production jobs—use Job Clusters instead.',
      kpis: [
        { label: 'DBU RATE', value: 'Highest', tone: 'bad', note: 'Interactive pricing' },
        { label: 'USE CASE', value: 'Interactive dev', tone: 'default', note: 'Notebooks' },
        { label: 'AUTO-TERMINATE', value: 'Should be on', tone: 'good', note: 'Prevent idle' },
        { label: 'COST', value: 'Highest', tone: 'bad', note: 'Idle billing' },
      ],
      code: {
        language: 'sql',
        title: 'Auto-termination policy',
        snippet: `-- Cluster policy: max 20 minutes idle
CREATE CLUSTER POLICY IF NOT EXISTS cost_guard
AS {
  "autotermination_minutes": { "type": "range", "maxValue": 20 }
};`,
      },
      diagram: {
        nodes: [
          { id: 'ap', label: 'All-Purpose', sublabel: 'Interactive dev', shape: 'stack', tone: 'coral', x: 185, y: 245, w: 140, h: 34, badge: 'HIGH DBU', badgeTone: 'coral', definition: 'All-Purpose clusters for interactive notebook work.', description: 'Highest DBU rate—expensive if idle.', codeExamples: [], alternatives: [{ title:'Job Cluster', whenToUse:'Scheduled jobs', tradeOff:'No interactive UI' }], relatedConcepts: ['all-purpose', 'interactive'] },
          { id: 'idle', label: 'Idle Billing', sublabel: 'Paying while idle', shape: 'block', tone: 'coral', x: 475, y: 245, w: 140, h: 36, badge: 'WASTE', badgeTone: 'coral', definition: 'Idle clusters still accrue DBU costs.', description: 'Auto-termination prevents waste.', codeExamples: [], alternatives: [], relatedConcepts: ['idle', 'waste'] },
        ],
        edges: [
          { id:'e1', from:'ap', to:'idle', color:'red', packets:3 },
        ],
        legend: [
          { color:'red', label: 'Cost risk' },
        ],
      },
    },
    {
      id: 'job-cluster',
      shortTitle: 'Job Cluster',
      headline: 'Job Clusters are ephemeral—cheapest for scheduled batch ETL.',
      paragraphs: [
        'Job Clusters start when a job runs and terminate when it completes.',
        'Lower DBU rate than All-Purpose—ideal for production ETL.',
      ],
      keyInsight: 'Job Clusters are the cheapest compute for scheduled batch workloads.',
      kpis: [
        { label: 'DBU RATE', value: 'Low', tone: 'good', note: 'Job pricing' },
        { label: 'USE CASE', value: 'Scheduled ETL', tone: 'good', note: 'Production' },
        { label: 'LIFECYCLE', value: 'Ephemeral', tone: 'good', note: 'Start + stop' },
        { label: 'COST', value: 'Lowest batch', tone: 'good', note: 'No idle' },
      ],
      code: {
        language: 'yaml',
        title: 'Job cluster definition',
        snippet: `tasks:
  - task_id: etl_job
    job_cluster_key: shared_job_cluster
job_clusters:
  shared_job_cluster:
    job_cluster_key: shared_job_cluster
    new_cluster:
      spark_version: "14.3.x-scala2.12"
      node_type_id: i3.xlarge`,
      },
      diagram: {
        nodes: [
          { id: 'job', label: 'Job Cluster', sublabel: 'Ephemeral batch', shape: 'hexagon', tone: 'sage', x: 185, y: 160, w: 140, h: 34, badge: 'LOW DBU', badgeTone: 'sage', definition: 'Job Clusters start and stop with the job.', description: 'No idle compute—pay only for active runtime.', codeExamples: [], alternatives: [], relatedConcepts: ['job cluster', 'ephemeral'] },
          { id: 'scheduled', label: 'Scheduled ETL', sublabel: 'Production pipeline', shape: 'stack', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'PRODUCTION', badgeTone: 'sage', definition: 'Job Clusters power scheduled production ETL.', description: 'Cron-triggered, cost-efficient batch processing.', codeExamples: [], alternatives: [], relatedConcepts: ['scheduled etl', 'production'] },
        ],
        edges: [
          { id:'e1', from:'job', to:'scheduled', color:'green', packets:3 },
        ],
        legend: [
          { color:'green', label: 'Low cost batch' },
        ],
      },
    },
    {
      id: 'serverless',
      shortTitle: 'Serverless',
      headline: 'Serverless starts instantly—no cluster management, pay per use.',
      paragraphs: [
        'Serverless compute starts in seconds with no cluster to manage.',
        'Ideal for bursty BI queries and short-lived jobs.',
      ],
      keyInsight: 'Serverless eliminates cold start and idle overhead for bursty workloads.',
      kpis: [
        { label: 'STARTUP', value: 'Instant', tone: 'good', note: 'No cluster' },
        { label: 'USE CASE', value: 'BI, short jobs', tone: 'good', note: 'Bursty' },
        { label: 'IDLE', value: 'None', tone: 'good', note: 'Pay per use' },
        { label: 'DBU RATE', value: 'Elastic', tone: 'default', note: 'Pay-per-use' },
      ],
      code: {
        language: 'sql',
        title: 'Serverless SQL warehouse',
        snippet: `CREATE WAREHOUSE IF NOT EXISTS bi_serverless
WITH (
  cluster_size = 'Medium',
  auto_stop_mins = 10,
  enable_serverless_compute = true
);`,
      },
      diagram: {
        nodes: [
          { id: 'serverless', label: 'Serverless', sublabel: 'Instant start', shape: 'hexagon', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'NO IDLE', badgeTone: 'sky', definition: 'Serverless starts instantly with no cluster management.', description: 'Pay only for actual usage—no idle time.', codeExamples: [], alternatives: [], relatedConcepts: ['serverless', 'instant'] },
          { id: 'bi', label: 'BI / Short Jobs', sublabel: 'Bursty workloads', shape: 'stack', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'BURSTY', badgeTone: 'sage', definition: 'Serverless ideal for BI and short-lived jobs.', description: 'No cold start—perfect for interactive queries.', codeExamples: [], alternatives: [], relatedConcepts: ['bi', 'bursty'] },
        ],
        edges: [
          { id:'e1', from:'serverless', to:'bi', color:'green', packets:3 },
        ],
        legend: [
          { color:'green', label: 'Serverless benefit' },
        ],
      },
    },
  ],
};
