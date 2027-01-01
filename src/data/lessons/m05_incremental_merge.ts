import { FullLesson } from '../../types/schema';

export const m05IncrementalMerge: FullLesson = {
  id: 'm05-l2',
  moduleNumber: '05',
  moduleTitle: 'Medallion & Transformations',
  lessonNumber: 2,
  totalInModule: 4,
  title: 'Incremental Processing & MERGE INTO Idempotency',
  subtitle: 'Write upserts that safely retry on failure without duplicating rows.',
  duration: '10 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'How MERGE INTO performs upserts on Delta tables',
    'Why idempotency matters for retry-safe pipelines',
    'How to structure MERGE for exactly-once semantics',
    'When to use incremental vs full refresh',
  ],
  steps: [
    {
      id: 'merge-upsert',
      shortTitle: 'MERGE Upsert',
      headline: 'MERGE INTO performs insert or update based on match condition.',
      paragraphs: [
        'MERGE INTO matches source rows to target rows and applies different actions for matched vs not matched.',
        'This is the Delta equivalent of an upsert—insert new rows, update existing ones.',
      ],
      keyInsight: 'MERGE handles both insert and update in a single atomic statement.',
      kpis: [
        { label: 'OPERATION', value: 'Upsert', tone: 'default', note: 'Insert or update' },
        { label: 'ATOMIC', value: 'Yes', tone: 'good', note: 'Single transaction' },
        { label: 'DUPLICATES', value: 'None', tone: 'good', note: 'Idempotent key' },
        { label: 'USE CASE', value: 'CDC, slowly changing', tone: 'default', note: 'SCD Type 1' },
      ],
      code: {
        language: 'sql',
        title: 'MERGE upsert',
        snippet: `MERGE INTO sales.silver.orders t
USING staging.updates s
ON t.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
      },
      diagram: {
        nodes: [
          { id: 'target', label: 'Target Table', sublabel: 'silver.orders', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'EXISTING', badgeTone: 'sage', definition: 'The target Delta table receives updates.', description: 'Existing rows are updated, new rows are inserted.', codeExamples: [], alternatives: [], relatedConcepts: ['target', 'delta table'] },
          { id: 'source', label: 'Source Data', sublabel: 'Staging updates', shape: 'cylinder', tone: 'sage', x: 185, y: 280, w: 140, h: 34, badge: 'INCOMING', badgeTone: 'sage', definition: 'Source contains new or changed rows to merge.', description: 'CDC or batch updates streamed into the merge.', codeExamples: [], alternatives: [], relatedConcepts: ['source', 'staging'] },
          { id: 'merge', label: 'MERGE INTO', sublabel: 'Match on order_id', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'ATOMIC', badgeTone: 'sage', definition: 'MERGE matches source to target and applies insert/update.', description: 'Single atomic statement handles both cases.', codeExamples: [{ language:'sql', title:'Merge', snippet:'MERGE INTO t USING s ON t.id = s.id', note:'Upsert pattern' }], alternatives: [], relatedConcepts: ['merge', 'atomic', 'upsert'] },
          { id: 'result', label: 'Result', sublabel: 'Updated target', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'CONSISTENT', badgeTone: 'sage', definition: 'Target table reflects all source changes.', description: 'No duplicates—each order_id appears once.', codeExamples: [], alternatives: [], relatedConcepts: ['result', 'consistent'] },
        ],
        edges: [
          { id:'e1', from:'target', to:'merge', color:'blue', packets:2 },
          { id:'e2', from:'source', to:'merge', color:'blue', packets:2 },
          { id:'e3', from:'merge', to:'result', color:'green', packets:3 },
        ],
        legend: [
          { color:'blue', label:'Input' },
          { color:'green', label:'Result' },
        ],
      },
    },
    {
      id: 'idempotency',
      shortTitle: 'Idempotency',
      headline: 'Retry-safe merges produce the same result every time.',
      paragraphs: [
        'Idempotent merges produce identical results regardless of how many times they run.',
        'Use deterministic match keys and avoid non-deterministic functions in merge conditions.',
      ],
      keyInsight: 'Idempotency allows safe retries without data corruption.',
      kpis: [
        { label: 'RETRY-SAFE', value: 'Yes', tone: 'good', note: 'Same result' },
        { label: 'DUPLICATE ROWS', value: 'None', tone: 'good', note: 'Idempotent key' },
        { label: 'DETERMINISTIC', value: 'Yes', tone: 'good', note: 'Same match key' },
        { label: 'PIPELINE', value: 'Can retry', tone: 'good', note: 'Failure recovery' },
      ],
      code: {
        language: 'sql',
        title: 'Idempotent merge',
        snippet: `MERGE INTO sales.silver.orders t
USING staging.updates s
ON t.order_id = s.order_id AND t.updated_at <= s.updated_at
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
      },
      diagram: {
        nodes: [
          { id: 'run-1', label: 'Run 1', sublabel: 'Applies updates', shape: 'block', tone: 'sage', x: 185, y: 160, w: 130, h: 32, badge: 'APPLIED', badgeTone: 'sage', definition: 'First run applies all source updates to target.', description: 'Creates or updates rows based on match key.', codeExamples: [], alternatives: [], relatedConcepts: ['first run', 'applied'] },
          { id: 'run-2', label: 'Run 2 (retry)', sublabel: 'Same updates', shape: 'block', tone: 'sage', x: 185, y: 280, w: 130, h: 32, badge: 'NO CHANGE', badgeTone: 'sage', definition: 'Retry applies the same updates—no duplicates.', description: 'Idempotent match key prevents double-counting.', codeExamples: [], alternatives: [], relatedConcepts: ['retry', 'no change'] },
          { id: 'run-3', label: 'Run 3 (retry)', sublabel: 'Same updates', shape: 'block', tone: 'sage', x: 185, y: 400, w: 130, h: 32, badge: 'NO CHANGE', badgeTone: 'sage', definition: 'Multiple retries produce identical results.', description: 'Pipeline can safely retry after failures.', codeExamples: [], alternatives: [], relatedConcepts: ['multiple retries', 'identical'] },
          { id: 'target-table', label: 'Target Table', sublabel: 'Consistent state', shape: 'cylinder', tone: 'sage', x: 475, y: 245, w: 140, h: 36, badge: 'STABLE', badgeTone: 'sage', definition: 'Target remains consistent regardless of retry count.', description: 'Exactly-once semantics achieved via idempotency.', codeExamples: [], alternatives: [], relatedConcepts: ['consistent', 'exactly-once'] },
        ],
        edges: [
          { id:'e1', from:'run-1', to:'target-table', color:'green', packets:2 },
          { id:'e2', from:'run-2', to:'target-table', color:'green', packets:1 },
          { id:'e3', from:'run-3', to:'target-table', color:'green', packets:1 },
        ],
        legend: [
          { color:'green', label:'Same result' },
        ],
      },
    },
    {
      id: 'incremental-vs-full',
      shortTitle: 'Incremental vs Full Refresh',
      headline: 'Incremental processes only new data; full refresh rewrites everything.',
      paragraphs: [
        'Incremental loads only changed data since last run—cheaper and faster.',
        'Full refresh rewrites the entire table—simple but expensive for large tables.',
      ],
      keyInsight: 'Use incremental for large tables; full refresh only for small tables or schema changes.',
      kpis: [
        { label: 'INCREMENTAL COST', value: 'Low', tone: 'good', note: 'Changed data only' },
        { label: 'FULL REFRESH COST', value: 'High', tone: 'bad', note: 'Entire table' },
        { label: 'INCREMENTAL TIME', value: 'Minutes', tone: 'good', note: 'Delta only' },
        { label: 'FULL REFRESH TIME', value: 'Hours', tone: 'bad', note: 'All data' },
      ],
      code: {
        language: 'sql',
        title: 'Incremental load pattern',
        snippet: `MERGE INTO sales.gold.orders t
USING (SELECT * FROM sales.silver.orders
       WHERE updated_at > (SELECT MAX(updated_at) FROM sales.gold.orders)) s
ON t.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
      },
      diagram: {
        nodes: [
          { id: 'incremental', label: 'Incremental', sublabel: 'Changed data only', shape: 'stack', tone: 'sage', x: 185, y: 160, w: 140, h: 34, badge: 'CHEAP', badgeTone: 'sage', definition: 'Incremental processes only new/changed rows.', description: 'Filters by updated_at or CDC log—minimal data scanned.', codeExamples: [], alternatives: [], relatedConcepts: ['incremental', 'changed data'] },
          { id: 'full', label: 'Full Refresh', sublabel: 'Entire table', shape: 'stack', tone: 'coral', x: 185, y: 280, w: 140, h: 34, badge: 'EXPENSIVE', badgeTone: 'coral', definition: 'Full refresh reads and rewrites all data.', description: 'Simple but costly for multi-TB tables.', codeExamples: [], alternatives: [{ title:'Incremental', whenToUse:'Large tables', tradeOff:'More complex logic' }], relatedConcepts: ['full refresh', 'expensive'] },
          { id: 'decision', label: 'Decision', sublabel: 'Table size & change rate', shape: 'diamond', tone: 'amber', x: 475, y: 245, w: 150, h: 36, badge: 'CHOOSE', badgeTone: 'amber', definition: 'Choose based on table size and change frequency.', description: 'Small tables: full refresh. Large tables: incremental.', codeExamples: [], alternatives: [], relatedConcepts: ['decision', 'table size'] },
        ],
        edges: [
          { id:'e1', from:'incremental', to:'decision', color:'green', packets:2 },
          { id:'e2', from:'full', to:'decision', color:'red', packets:2 },
        ],
        legend: [
          { color:'green', label:'Recommended' },
          { color:'red', label:'Expensive' },
        ],
      },
    },
  ],
};
