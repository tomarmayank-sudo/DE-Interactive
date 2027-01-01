import { FullLesson } from '../../types/schema';

export const m07LakeflowJobs: FullLesson = {
  id: 'm07-l1',
  moduleNumber: '07',
  moduleTitle: 'Orchestration & DataOps',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Lakeflow Jobs (Workflows) & Task DAGs',
  subtitle: 'Multi-task DAGs, conditional branching, For-Each loops, retries, and Repair-and-Rerun.',
  duration: '10 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'How Lakeflow Jobs orchestrate multi-task DAGs',
    'How conditional branching and For-Each loops work',
    'How retries and Repair-and-Rerun handle failures',
    'When to use jobs vs all-purpose clusters',
  ],
  steps: [
    {
      id: 'job-dags',
      shortTitle: 'Job Task DAGs',
      headline: 'Jobs orchestrate multiple tasks in a dependency graph.',
      paragraphs: [
        'Lakeflow Jobs define tasks with dependencies—each task runs when its upstream dependencies complete.',
        'Tasks can be notebooks, SQL, Python, or Delta Live Tables pipelines.',
      ],
      keyInsight: 'Jobs provide durable, scheduled orchestration with retry and recovery.',
      kpis: [
        { label: 'TASK TYPES', value: 'Notebook, SQL, Python, DLT', tone: 'default', note: 'Multiple' },
        { label: 'SCHEDULE', value: 'Cron / trigger', tone: 'default', note: 'Time-based' },
        { label: 'RETRIES', value: 'Configurable', tone: 'good', note: 'Auto-retry' },
        { label: 'REPAIR', value: 'Repair-and-Rerun', tone: 'good', note: 'Failed tasks only' },
      ],
      code: {
        language: 'yaml',
        title: 'databricks.yml job',
        snippet: `resources:
  jobs:
    orders_pipeline:
      name: Orders Pipeline
      tasks:
        - task_id: bronze_ingest
          notebook_task:
            notebook_path: /Workspace/bronze_ingest
        - task_id: silver_merge
          depends_on:
            - task_id: bronze_ingest
          notebook_task:
            notebook_path: /Workspace/silver_merge`,
      },
      diagram: {
        nodes: [
          { id: 'task-a', label: 'Task A', sublabel: 'Bronze ingest', shape: 'block', tone: 'sky', x: 185, y: 160, w: 135, h: 32, badge: 'UPSTREAM', badgeTone: 'sky', definition: 'Upstream task runs first.', description: 'Task A must complete before downstream tasks start.', codeExamples: [], alternatives: [], relatedConcepts: ['task', 'upstream'] },
          { id: 'task-b', label: 'Task B', sublabel: 'Silver merge', shape: 'block', tone: 'sky', x: 185, y: 280, w: 135, h: 32, badge: 'DOWNSTREAM', badgeTone: 'sky', definition: 'Downstream task depends on Task A.', description: 'Runs only after Task A completes successfully.', codeExamples: [], alternatives: [], relatedConcepts: ['downstream', 'dependency'] },
          { id: 'dag', label: 'Task DAG', sublabel: 'Dependency graph', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'ORCHESTRATED', badgeTone: 'sage', definition: 'Jobs define DAGs of task dependencies.', description: 'The scheduler runs tasks in dependency order.', codeExamples: [], alternatives: [], relatedConcepts: ['dag', 'dependency graph'] },
        ],
        edges: [
          { id:'e1', from:'task-a', to:'dag', color:'blue', packets:2 },
          { id:'e2', from:'dag', to:'task-b', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Upstream' },
          { color:'green', label:'Downstream' },
        ],
      },
    },
    {
      id: 'conditional-branching',
      shortTitle: 'Conditional Branching',
      headline: 'Jobs branch based on task outcomes or conditions.',
      paragraphs: [
        'Conditional tasks run only when specific conditions are met.',
        'Enable complex workflows like "if data quality check passes, proceed; else, alert."',
      ],
      keyInsight: 'Branching enables adaptive pipelines that respond to data conditions.',
      kpis: [
        { label: 'BRANCH TYPES', value: 'If/else, switch', tone: 'default', note: 'Conditional' },
        { label: 'CONDITION', value: 'Task outcome / value', tone: 'default', note: 'Expression' },
        { label: 'FAILURE PATH', value: 'Alert / quarantine', tone: 'default', note: 'Error handling' },
      ],
      code: {
        language: 'yaml',
        title: 'Conditional task',
        snippet: `tasks:
  - task_id: quality_check
    if:
      condition: "{{ tasks.bronze_ingest.values.row_count > 0 }}"
    notebook_task:
      notebook_path: /Workspace/quality_check
  - task_id: send_alert
    if:
      condition: "{{ tasks.quality_check.values.failed == true }}"
    notebook_task:
      notebook_path: /Workspace/send_alert`,
      },
      diagram: {
        nodes: [
          { id: 'condition', label: 'Condition', sublabel: 'Evaluate expression', shape: 'diamond', tone: 'amber', x: 185, y: 245, w: 140, h: 36, badge: 'BRANCH', badgeTone: 'amber', definition: 'Conditional branch evaluates a boolean expression.', description: 'Determines which downstream path executes.', codeExamples: [], alternatives: [], relatedConcepts: ['condition', 'branch'] },
          { id: 'true-path', label: 'True Path', sublabel: 'Condition met', shape: 'stack', tone: 'sage', x: 475, y: 160, w: 135, h: 34, badge: 'EXECUTE', badgeTone: 'sage', definition: 'True branch runs when condition passes.', description: 'Normal processing continues.', codeExamples: [], alternatives: [], relatedConcepts: ['true path', 'execute'] },
          { id: 'false-path', label: 'False Path', sublabel: 'Condition failed', shape: 'stack', tone: 'coral', x: 475, y: 330, w: 135, h: 34, badge: 'ALERT', badgeTone: 'coral', definition: 'False branch runs on condition failure.', description: 'Alerting, quarantine, or remediation tasks.', codeExamples: [], alternatives: [], relatedConcepts: ['false path', 'alert'] },
        ],
        edges: [
          { id:'e1', from:'condition', to:'true-path', color:'green', packets:2 },
          { id:'e2', from:'condition', to:'false-path', color:'red', packets:2 },
        ],
        legend: [
          { color:'green', label: 'Condition true' },
          { color:'red', label: 'Condition false' },
        ],
      },
    },
    {
      id: 'retries-repair',
      shortTitle: 'Retries & Repair-and-Rerun',
      headline: 'Failed tasks retry automatically; Repair-and-Rerun fixes only failed tasks.',
      paragraphs: [
        'Tasks can be configured to retry on transient failures.',
        'Repair-and-Rerun re-runs only failed tasks instead of the entire job.',
      ],
      keyInsight: 'Repair-and-Rerun saves time and cost by not re-running successful tasks.',
      kpis: [
        { label: 'RETRY POLICY', value: 'Configurable', tone: 'default', note: 'Max attempts' },
        { label: 'REPAIR-AND-RERUN', value: 'Failed only', tone: 'good', note: 'Not full job' },
        { label: 'COST SAVINGS', value: 'Significant', tone: 'good', note: 'Skip successful' },
      ],
      code: {
        language: 'yaml',
        title: 'Retry policy',
        snippet: `tasks:
  - task_id: bronze_ingest
    retry_policy:
      max_retries: 3
      min_retry_interval_ms: 10000`,
      },
      diagram: {
        nodes: [
          { id: 'failed', label: 'Failed Task', sublabel: 'Transient error', shape: 'block', tone: 'coral', x: 185, y: 245, w: 140, h: 34, badge: 'FAILED', badgeTone: 'coral', definition: 'A task fails due to transient error.', description: 'Network blip, cluster issue, etc.', codeExamples: [], alternatives: [], relatedConcepts: ['failed', 'transient'] },
          { id: 'retry', label: 'Auto-Retry', sublabel: 'Up to N times', shape: 'hexagon', tone: 'sage', x: 475, y: 160, w: 140, h: 36, badge: 'RETRY', badgeTone: 'sage', definition: 'Task retries automatically per policy.', description: 'Transient failures often succeed on retry.', codeExamples: [], alternatives: [], relatedConcepts: ['retry', 'auto'] },
          { id: 'repair', label: 'Repair-and-Rerun', sublabel: 'Failed tasks only', shape: 'stack', tone: 'sage', x: 475, y: 280, w: 140, h: 34, badge: 'FAILED ONLY', badgeTone: 'sage', definition: 'Repair re-runs only failed tasks.', description: 'Successful tasks are not re-executed—saves time and cost.', codeExamples: [], alternatives: [], relatedConcepts: ['repair-and-rerun', 'failed only'] },
        ],
        edges: [
          { id:'e1', from:'failed', to:'retry', color:'amber', packets:2 },
          { id:'e2', from:'retry', to:'repair', color:'green', packets:2 },
        ],
        legend: [
          { color:'amber', label: 'Retry' },
          { color:'green', label: 'Repair' },
        ],
      },
    },
  ],
};
