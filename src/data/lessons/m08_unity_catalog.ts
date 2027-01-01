import { FullLesson } from '../../types/schema';

export const m08UnityCatalog: FullLesson = {
  id: 'm08-l1',
  moduleNumber: '08',
  moduleTitle: 'Governance & Unity Catalog',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Unity Catalog & 3-Level Namespace',
  subtitle: 'Centralize metastore permissions, volumes, row filters, column masks, and lineage.',
  duration: '12 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'Unity Catalog 3-level namespace: catalog.schema.table',
    'How row filters and column masks protect PII',
    'How lineage tracks data flow',
    'How managed vs external tables differ',
  ],
  steps: [
    {
      id: 'three-level-namespace',
      shortTitle: '3-Level Namespace',
      headline: 'catalog.schema.table replaces hive_metastore.',
      paragraphs: [
        'Unity Catalog uses a three-level namespace: catalog.schema.table.',
        'This provides clear isolation between environments, teams, and data domains.',
      ],
      keyInsight: '3-level namespace enables clean governance and access control.',
      kpis: [
        { label: 'LEVELS', value: '3', tone: 'default', note: 'catalog.schema.table' },
        { label: 'REPLACES', value: 'hive_metastore', tone: 'good', note: 'Legacy' },
        { label: 'ISOLATION', value: 'By catalog', tone: 'good', note: 'Env / team / domain' },
      ],
      code: {
        language: 'sql',
        title: '3-level namespace query',
        snippet: `SELECT * FROM finance_prod.sales.orders;
-- catalog = finance_prod
-- schema = sales
-- table = orders`,
      },
      diagram: {
        nodes: [
          { id: 'catalog', label: 'Catalog', sublabel: 'finance_prod', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'TOP LEVEL', badgeTone: 'sky', definition: 'Catalog is the top-level container.', description: 'Contains schemas—typically represents environment or business domain.', codeExamples: [], alternatives: [], relatedConcepts: ['catalog', 'top-level'] },
          { id: 'schema', label: 'Schema', sublabel: 'sales', shape: 'stack', tone: 'sage', x: 475, y: 160, w: 135, h: 32, badge: 'MID LEVEL', badgeTone: 'sage', definition: 'Schema groups tables within a catalog.', description: 'Logical grouping of related tables.', codeExamples: [], alternatives: [], relatedConcepts: ['schema', 'mid-level'] },
          { id: 'table', label: 'Table', sublabel: 'orders', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'BOTTOM LEVEL', badgeTone: 'sage', definition: 'Table is the actual data object.', description: 'catalog.schema.table uniquely identifies data.', codeExamples: [], alternatives: [], relatedConcepts: ['table', 'bottom-level'] },
        ],
        edges: [
          { id:'e1', from:'catalog', to:'schema', color:'blue', packets:2 },
          { id:'e2', from:'schema', to:'table', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Contains' },
          { color:'green', label:'Contains' },
        ],
      },
    },
    {
      id: 'row-filters-column-masks',
      shortTitle: 'Row Filters & Column Masks',
      headline: 'Fine-grained PII protection enforced centrally.',
      paragraphs: [
        'Row filters restrict which rows a user can see based on their group.',
        'Column masks redact sensitive values (email, SSN) for unauthorized users.',
      ],
      keyInsight: 'PII protection is centralized—applied consistently across SQL, Python, and BI.',
      kpis: [
        { label: 'ROW FILTER', value: 'Group-based', tone: 'default', note: 'Restrict rows' },
        { label: 'COLUMN MASK', value: 'Redact PII', tone: 'default', note: 'Hide values' },
        { label: 'ENFORCED', value: 'Across all interfaces', tone: 'good', note: 'SQL, Python, BI' },
      ],
      code: {
        language: 'sql',
        title: 'Row filter and column mask',
        snippet: `ALTER TABLE crm.silver.customers
ADD ROW FILTER (current_region() = region)
ON column_name;

ALTER TABLE crm.silver.customers
ALTER COLUMN ssn SET MASK security.fn_mask_ssn;`,
      },
      diagram: {
        nodes: [
          { id: 'table-secure', label: 'Secure Table', sublabel: 'crm.silver.customers', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'PII', badgeTone: 'sky', definition: 'Table contains sensitive PII data.', description: 'SSN, email, phone need protection.', codeExamples: [], alternatives: [], relatedConcepts: ['secure table', 'pii'] },
          { id: 'row-filter', label: 'Row Filter', sublabel: 'region = user_region', shape: 'diamond', tone: 'sage', x: 185, y: 280, w: 140, h: 34, badge: 'ROW-LEVEL', badgeTone: 'sage', definition: 'Row filters restrict visible rows by user group.', description: 'Users only see rows matching their region.', codeExamples: [], alternatives: [], relatedConcepts: ['row filter', 'group-based'] },
          { id: 'col-mask', label: 'Column Mask', sublabel: 'ssn → ****-****', shape: 'block', tone: 'sage', x: 475, y: 245, w: 140, h: 36, badge: 'REDACTED', badgeTone: 'sage', definition: 'Column masks redact sensitive column values.', description: 'Unauthorized users see masked values.', codeExamples: [], alternatives: [], relatedConcepts: ['column mask', 'redact'] },
          { id: 'user', label: 'Authorized User', sublabel: 'Sees full data', shape: 'hexagon', tone: 'sage', x: 745, y: 160, w: 135, h: 34, badge: 'FULL ACCESS', badgeTone: 'sage', definition: 'Authorized users see unmasked data.', description: 'Admins and data owners see complete PII.', codeExamples: [], alternatives: [], relatedConcepts: ['authorized user', 'full access'] },
        ],
        edges: [
          { id:'e1', from:'table-secure', to:'row-filter', color:'blue', packets:2 },
          { id:'e2', from:'table-secure', to:'col-mask', color:'blue', packets:2 },
          { id:'e3', from:'row-filter', to:'user', color:'green', packets:2 },
          { id:'e4', from:'col-mask', to:'user', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Protect' },
          { color:'green', label: 'Authorized view' },
        ],
      },
    },
    {
      id: 'lineage',
      shortTitle: 'Lineage',
      headline: 'Column-level lineage tracks data flow end-to-end.',
      paragraphs: [
        'Lineage shows which downstream dashboards are impacted by upstream changes.',
        'Column-level granularity enables precise impact analysis.',
      ],
      keyInsight: 'Lineage prevents breaking changes by showing all consumers.',
      kpis: [
        { label: 'GRANULARITY', value: 'Column-level', tone: 'default', note: 'Precise' },
        { label: 'IMPACT ANALYSIS', value: 'Before changes', tone: 'good', note: 'Know downstream' },
        { label: 'AUTO-DETECTED', value: 'Yes', tone: 'good', note: 'System tables' },
      ],
      code: {
        language: 'sql',
        title: 'View lineage',
        snippet: `SELECT * FROM system.access.column_lineage
WHERE table_name = 'customers';
-- Shows upstream sources and downstream consumers`,
      },
      diagram: {
        nodes: [
          { id: 'source', label: 'Source Table', sublabel: 'bronze.customers', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'UPSTREAM', badgeTone: 'sky', definition: 'Source table feeds into downstream consumers.', description: 'Changes here impact everything downstream.', codeExamples: [], alternatives: [], relatedConcepts: ['source', 'upstream'] },
          { id: 'lineage-graph', label: 'Column Lineage', sublabel: 'Impact analysis', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'AUTO-TRACKED', badgeTone: 'sage', definition: 'Column-level lineage maps data flow automatically.', description: 'System tables track every transformation.', codeExamples: [], alternatives: [], relatedConcepts: ['lineage', 'impact analysis'] },
          { id: 'dashboard', label: 'Dashboard', sublabel: 'Executive KPIs', shape: 'stack', tone: 'sage', x: 745, y: 160, w: 135, h: 34, badge: 'DOWNSTREAM', badgeTone: 'sage', definition: 'Dashboards consume the final data.', description: 'Impact analysis shows which dashboards break.', codeExamples: [], alternatives: [], relatedConcepts: ['dashboard', 'downstream'] },
        ],
        edges: [
          { id:'e1', from:'source', to:'lineage-graph', color:'blue', packets:2 },
          { id:'e2', from:'lineage-graph', to:'dashboard', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Upstream' },
          { color:'green', label:'Downstream' },
        ],
      },
    },
  ],
};
