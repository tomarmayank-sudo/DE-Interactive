import { FullLesson } from '../../types/schema';

export const m09SystemTablesFinops: FullLesson = {
  id: 'm09-l3',
  moduleNumber: '09',
  moduleTitle: 'Observability & FinOps',
  lessonNumber: 3,
  totalInModule: 3,
  title: 'System Tables, Lineage & DBU FinOps',
  subtitle: 'Attribute spend, audit access, and catch drift using system tables and policies.',
  duration: '10 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How system.billing.usage attributes DBU cost by team',
    'How system.access.audit tracks who accessed what',
    'How system.access.column_lineage shows downstream impact',
    'How to set up automated chargeback and alerts',
  ],
  steps: [
    {
      id: 'billing-usage',
      shortTitle: 'Billing Usage',
      headline: 'system.billing.usage attributes DBU spend by tag.',
      paragraphs: [
        'system.billing.usage records every DBU consumed with tags (cost_center, team, etc.).',
        'Join with workload tables to compute per-team monthly costs.',
      ],
      keyInsight: 'Tag-based billing enables automated FinOps chargeback.',
      kpis: [
        { label: 'DBU ATTRIBUTION', value: 'By tag', tone: 'default', note: 'cost_center' },
        { label: 'CHARGEBACK', value: 'Automated', tone: 'good', note: 'Monthly invoices' },
        { label: 'COST VISIBILITY', value: '100%', tone: 'good', note: 'All spend tagged' },
      ],
      code: {
        language: 'sql',
        title: 'DBU by cost center',
        snippet: `SELECT cost_center, SUM(usage_quantity) AS dbu_used
FROM system.billing.usage
WHERE usage_date >= current_date() - INTERVAL 30 DAY
GROUP BY cost_center
ORDER BY dbu_used DESC;`,
      },
      diagram: {
        nodes: [
          { id: 'usage', label: 'system.billing.usage', sublabel: 'Every DBU recorded', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'SOURCE', badgeTone: 'sky', definition: 'Billing usage table records all DBU consumption.', description: 'Each row has usage, tags, and timestamp.', codeExamples: [], alternatives: [], relatedConcepts: ['billing usage', 'dbu'] },
          { id: 'tag', label: 'Tags', sublabel: 'cost_center, team', shape: 'stack', tone: 'sage', x: 475, y: 160, w: 135, h: 32, badge: 'GROUP BY', badgeTone: 'sage', definition: 'Tags enable grouping spend by team or cost center.', description: 'cost_center, team, or custom tags.', codeExamples: [], alternatives: [], relatedConcepts: ['tags', 'cost center'] },
          { id: 'chargeback', label: 'Chargeback', sublabel: 'Monthly invoices', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'AUTOMATED', badgeTone: 'sage', definition: 'Automated chargeback invoices teams for their usage.', description: 'FinOps team sends monthly cost reports.', codeExamples: [], alternatives: [], relatedConcepts: ['chargeback', 'finops'] },
        ],
        edges: [
          { id:'e1', from:'usage', to:'tag', color:'blue', packets:3 },
          { id:'e2', from:'tag', to:'chargeback', color:'green', packets:3 },
        ],
        legend: [
          { color:'blue', label: 'Group by tag' },
          { color:'green', label: 'Chargeback' },
        ],
      },
    },
    {
      id: 'audit-table',
      shortTitle: 'Audit Table',
      headline: 'system.access.audit tracks who accessed what.',
      paragraphs: [
        'system.access.audit logs every query, grant, and volume download.',
        'Tamper-evident logs support compliance and security investigations.',
      ],
      keyInsight: 'Audit logs answer who, what, when, and how data was accessed.',
      kpis: [
        { label: 'LOGGED', value: 'All access', tone: 'default', note: 'Immutable' },
        { label: 'RETENTION', value: 'Configurable', tone: 'default', note: 'Compliance' },
        { label: 'USE CASE', value: 'Security investigation', tone: 'default', note: 'Who accessed PII' },
      ],
      code: {
        language: 'sql',
        title: 'Audit PII access',
        snippet: `SELECT user_id, table_name, operation, timestamp
FROM system.access.audit
WHERE table_name LIKE '%customers%'
  AND operation IN ('SELECT', 'DESCRIBE')
ORDER BY timestamp DESC;`,
      },
      diagram: {
        nodes: [
          { id: 'audit', label: 'system.access.audit', sublabel: 'Access log', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'IMMUTABLE', badgeTone: 'sky', definition: 'Audit table logs all data access events.', description: 'Who queried what, when, and how.', codeExamples: [], alternatives: [], relatedConcepts: ['audit', 'access log'] },
          { id: 'user', label: 'User', sublabel: 'Who accessed', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'USER ID', badgeTone: 'sage', definition: 'Each audit row records the user identity.', description: 'Track individual access for accountability.', codeExamples: [], alternatives: [], relatedConcepts: ['user', 'identity'] },
          { id: 'pii', label: 'PII Access', sublabel: 'Sensitive tables', shape: 'stack', tone: 'coral', x: 475, y: 340, w: 135, h: 34, badge: 'MONITOR', badgeTone: 'coral', definition: 'PII table access is closely monitored.', description: 'Alert on bulk SSN or email exports.', codeExamples: [], alternatives: [], relatedConcepts: ['pii', 'monitor'] },
        ],
        edges: [
          { id:'e1', from:'audit', to:'user', color:'blue', packets:2 },
          { id:'e2', from:'audit', to:'pii', color:'amber', packets:2 },
        ],
        legend: [
          { color:'blue', label: 'User access' },
          { color:'amber', label: 'PII monitoring' },
        ],
      },
    },
    {
      id: 'column-lineage',
      shortTitle: 'Column Lineage',
      headline: 'system.access.column_lineage shows downstream impact.',
      paragraphs: [
        'Column-level lineage maps every transformation from source to consumer.',
        'Know exactly which dashboards break before dropping a column.',
      ],
      keyInsight: 'Column lineage prevents breaking changes with precise impact analysis.',
      kpis: [
        { label: 'GRANULARITY', value: 'Column-level', tone: 'default', note: 'Precise' },
        { label: 'IMPACT ANALYSIS', value: 'Before changes', tone: 'good', note: 'Know downstream' },
        { label: 'BREAKING CHANGE', value: 'Prevented', tone: 'good', note: 'Visibility' },
      ],
      code: {
        language: 'sql',
        title: 'View column lineage',
        snippet: `SELECT * FROM system.access.column_lineage
WHERE source_table_name = 'customers'
  AND source_column_name = 'ssn';
-- Shows all downstream consumers of ssn column`,
      },
      diagram: {
        nodes: [
          { id: 'source-col', label: 'Source Column', sublabel: 'customers.ssn', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'SOURCE', badgeTone: 'sky', definition: 'Source column is the origin of data flow.', description: 'Changes to this column affect all downstream consumers.', codeExamples: [], alternatives: [], relatedConcepts: ['source column', 'origin'] },
          { id: 'lineage-map', label: 'Column Lineage', sublabel: 'All transformations', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'AUTO-TRACKED', badgeTone: 'sage', definition: 'Column lineage tracks every transformation automatically.', description: 'System tables capture source → consumer mappings.', codeExamples: [], alternatives: [], relatedConcepts: ['lineage map', 'transformations'] },
          { id: 'consumer', label: 'Downstream Consumer', sublabel: 'Dashboard / ML', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 135, h: 34, badge: 'CONSUMES', badgeTone: 'sage', definition: 'Downstream consumers use the column.', description: 'Impact analysis shows which consumers break.', codeExamples: [], alternatives: [], relatedConcepts: ['downstream', 'consumer'] },
        ],
        edges: [
          { id:'e1', from:'source-col', to:'lineage-map', color:'blue', packets:2 },
          { id:'e2', from:'lineage-map', to:'consumer', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label: 'Source' },
          { color:'green', label: 'Consumer' },
        ],
      },
    },
  ],
};
