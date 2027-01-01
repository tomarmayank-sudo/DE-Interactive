import { FullLesson } from '../../types/schema';

export const m08RbacRowFiltersMasks: FullLesson = {
  id: 'm08-l3',
  moduleNumber: '08',
  moduleTitle: 'Governance & Unity Catalog',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'RBAC, Row Filters & Column Masks',
  subtitle: 'Enforce fine-grained PII redaction and tenant isolation centrally across SQL, Python, and BI tools.',
  duration: '9 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How least-privilege grants cascade across Catalog → Schema → Table in Unity Catalog',
    'How Row Filters isolate rows dynamically by region, tenant, or role',
    'How Column Masks redact PII like SSN and email without duplicating tables',
    'Why dynamic views vs native Row Filters/Column Masks trade off maintenance',
  ],
  steps: [
    {
      id: 'uc-rbac',
      shortTitle: 'Fine-Grained RBAC',
      stepKind: 'concept',
      headline: 'One table, different visibility per user role—zero duplicated PII copies',
      definition:
        '**Row Filters** and **Column Masks** are Unity Catalog SQL UDF policies attached directly to a table. Every query—whether from SQL Warehouses, notebooks, or Power BI—automatically filters rows and redacts sensitive columns based on the caller’s identity.',
      paragraphs: [
        'Historically, teams created separate regional tables or copied masked datasets for every department, multiplying storage cost and risking stale copies.',
        'With Unity Catalog, a single governed table enforces `is_account_group_member()` checks dynamically at query time.',
      ],
      kpis: [
        { label: 'TABLE COPIES', value: '1', tone: 'good', note: 'No regional forks' },
        { label: 'ENFORCEMENT', value: 'SQL + PySpark', tone: 'good', note: 'Centralized in UC' },
        { label: 'GRANT MODEL', value: 'Least privilege', tone: 'good', note: 'Groups & SPs' },
        { label: 'AUDIT LOG', value: 'system.access', tone: 'default', note: 'Every read logged' },
      ],
      code: {
        language: 'sql',
        title: 'Attach a Row Filter and Column Mask in Unity Catalog',
        snippet: `-- Row Filter: non-global analysts see only US rows
CREATE FUNCTION security.fn_us_only(region STRING)
RETURN IF(is_account_group_member('global_admins'), true, region = 'US');

ALTER TABLE crm.silver.customers SET ROW FILTER security.fn_us_only ON (region);

-- Column Mask: redact SSN except for compliance group
CREATE FUNCTION security.fn_mask_ssn(ssn STRING)
RETURN IF(is_account_group_member('pii_compliance'), ssn, '***-**-' || RIGHT(ssn, 4));

ALTER TABLE crm.silver.customers ALTER COLUMN ssn SET MASK security.fn_mask_ssn;`,
      },
      diagram: {
        nodes: [
          { id: 'admin', label: 'Compliance Group', sublabel: 'is_account_group_member', shape: 'block', tone: 'sage', x: 155, y: 165, w: 154, h: 30, badge: 'FULL ACCESS', badgeTone: 'sage', definition: 'Members of the privileged compliance group see unmasked PII and all regions.', role: 'Privileged principal' },
          { id: 'analyst', label: 'US Analyst Group', sublabel: 'Restricted role', shape: 'block', tone: 'amber', x: 155, y: 325, w: 154, h: 30, badge: 'US + MASKED', badgeTone: 'amber', definition: 'Analysts only see US rows with SSN dynamically masked to last 4 digits.', role: 'Restricted principal' },
          { id: 'policy', label: 'UC Policy Engine', sublabel: 'Row Filter + Mask UDF', shape: 'hexagon', tone: 'lavender', x: 455, y: 245, w: 158, h: 36, badge: 'ZERO BYPASS', badgeTone: 'lavender', definition: 'Injects filter and mask SQL UDF predicates transparently inside every execution plan.', role: 'Enforcement engine' },
          { id: 'tbl', label: 'crm.silver.customers', sublabel: 'Single source of truth', shape: 'cylinder', tone: 'sky', x: 750, y: 245, w: 152, h: 36, definition: 'Underlying Delta table holds unmasked governed data once; policies shape views per user.', role: 'Protected table' },
        ],
        edges: [
          { id: 'e1', from: 'admin', to: 'policy', color: 'green', packets: 2 },
          { id: 'e2', from: 'analyst', to: 'policy', color: 'amber', packets: 2 },
          { id: 'e3', from: 'policy', to: 'tbl', color: 'purple', label: 'rewritten SQL', packets: 3 },
        ],
        legend: [
          { color: 'green', label: 'Unmasked policy path' },
          { color: 'amber', label: 'Filtered & masked path' },
          { color: 'purple', label: 'UC policy enforcement' },
        ],
      },
    },
    {
      id: 'rbac-best-practices',
      shortTitle: 'Best Practices',
      stepKind: 'best-practice',
      headline: 'Grant to groups, never individuals—and prefer native masks over views',
      paragraphs: [
        'In Unity Catalog, privileges are strictly additive and do not auto-grant parent access: a user needs `USE CATALOG` + `USE SCHEMA` + `SELECT` to query a table.',
      ],
      tradeoffs: [
        {
          option: 'Native Row Filters & Column Masks',
          pros: 'Applied directly on the base table; works seamlessly with existing table names and lineage.',
          cons: 'Requires Unity Catalog-enabled compute (shared/serverless/SQL warehouse).',
          whenToUse: 'Default choice for PII masking and multi-tenant isolation in UC.',
        },
        {
          option: 'Dynamic Views',
          pros: 'Can reshape, join, and hide columns completely from DESCRIBE output.',
          cons: 'Creates extra view objects consumers must know to query instead of base tables.',
          whenToUse: 'When you need cross-table lookup entitlement tables or legacy compatibility.',
        },
      ],
      bestPractices: [
        'Always grant permissions to **account-level groups** (synced via SCIM) or **service principals**, never personal emails.',
        'Always use `is_account_group_member()`, NOT workspace-local `is_member()`.',
        'Pair column masks with **ABAC tags** (e.g., `pii = ssn`) so policies scale across hundreds of tables consistently.',
        'Audit sensitive reads periodically via `system.access.audit`.',
      ],
      examTip: 'To query `cat.sch.tbl`, a user must hold **all three**: `USE CATALOG`, `USE SCHEMA`, and `SELECT` on the table.',
      kpis: [
        { label: 'REQUIRED GRANTS', value: '3 levels', tone: 'warn', note: 'CAT + SCH + SELECT' },
        { label: 'FUNC TO USE', value: 'account_group', tone: 'good', note: 'Never workspace-local' },
        { label: 'PRINCIPALS', value: 'Groups / SPs', tone: 'good', note: 'No individual grants' },
        { label: 'DYNAMIC VIEWS', value: 'Legacy alt', tone: 'default', note: 'For complex joins' },
      ],
      diagram: {
        nodes: [
          { id: 'cat', label: 'USE CATALOG', sublabel: 'Level 1', shape: 'block', tone: 'sky', x: 185, y: 245, w: 136, h: 30, definition: 'Required privilege to enter a catalog namespace.', role: 'Gate 1' },
          { id: 'sch', label: 'USE SCHEMA', sublabel: 'Level 2', shape: 'block', tone: 'lavender', x: 455, y: 245, w: 136, h: 30, definition: 'Required privilege to list or access objects inside a schema.', role: 'Gate 2' },
          { id: 'sel', label: 'SELECT TABLE', sublabel: 'Level 3', shape: 'cylinder', tone: 'sage', x: 725, y: 245, w: 138, h: 32, badge: 'GRANTED', badgeTone: 'sage', definition: 'Allows reading rows/columns after any Row Filter or Column Mask runs.', role: 'Gate 3' },
        ],
        edges: [
          { id: 'e1', from: 'cat', to: 'sch', color: 'blue', label: 'then', packets: 2 },
          { id: 'e2', from: 'sch', to: 'sel', color: 'green', label: 'then', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Namespace traversal' },
          { color: 'green', label: 'Object read grant' },
        ],
      },
    },
  ],
};
