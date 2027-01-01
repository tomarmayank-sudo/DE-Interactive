import { FullLesson } from '../../types/schema';

export const m10EnterpriseDataMesh: FullLesson = {
  id: 'm10-l3',
  moduleNumber: '10',
  moduleTitle: 'Large-Scale Lakehouse Systems',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Enterprise Multi-Domain Data Mesh',
  subtitle: 'Scale ownership across dozens of business domains under a single federated Unity Catalog metastore.',
  duration: '8 min',
  difficulty: 'Advanced',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'The four pillars of Data Mesh mapped directly onto Databricks & Unity Catalog',
    'Recommended catalog/schema isolation patterns for Dev, Staging, and Prod domains',
    'How central platform teams avoid becoming bottlenecks without losing governance',
    'Trade-offs between centralized lakehouse teams and federated domain ownership',
  ],
  steps: [
    {
      id: 'mesh-unity-catalog',
      shortTitle: 'Domain Catalogs',
      stepKind: 'concept',
      headline: 'Decentralize data ownership while centralizing governance and security',
      definition:
        'An **Enterprise Data Mesh** on Databricks assigns each business domain (Finance, Supply Chain, Marketing, Risk) ownership of its own **Unity Catalog catalog**, pipelines, and SLAs—while a central platform team enforces uniform IAM, lineage, tagging, and FinOps guardrails.',
      paragraphs: [
        'A single central DE team cannot understand every business rule across 20 departments; backlogs explode and teams bypass governance with shadow spreadsheets.',
        'Separating **control plane governance** (one Unity Catalog metastore) from **domain execution** (one catalog per domain & environment) delivers autonomy *without* chaos.',
      ],
      kpis: [
        { label: 'METASTORES', value: '1 per region', tone: 'good', note: 'Shared lineage' },
        { label: 'CATALOG LAYOUT', value: 'domain_env', tone: 'good', note: 'finance_prod' },
        { label: 'SCHEMAS', value: 'bronze/silver/gold', tone: 'default', note: 'Standard contract' },
        { label: 'CROSS-DOMAIN', value: 'Gold RBAC', tone: 'good', note: 'Never touch raw' },
      ],
      code: {
        language: 'sql',
        title: 'Isolate a business domain catalog with least-privilege sharing',
        snippet: `CREATE CATALOG IF NOT EXISTS finance_prod
COMMENT 'Finance domain data products (SLA: 06:00 UTC)';
ALTER CATALOG finance_prod OWNER TO finance_data_owners;

-- Isolate raw Bronze inside domain; publish Gold products broadly
GRANT USE CATALOG ON CATALOG finance_prod TO company_analysts;
GRANT USE SCHEMA, SELECT ON SCHEMA finance_prod.gold TO company_analysts;`,
      },
      diagram: {
        nodes: [
          { id: 'meta', label: 'Central UC Metastore', sublabel: '1 per cloud region', shape: 'hexagon', tone: 'lavender', x: 460, y: 120, w: 174, h: 34, badge: 'FEDERATED GOV', badgeTone: 'lavender', definition: 'Single governance plane for identities, audit logs, lineage, and tags across all domains.', role: 'Governance plane' },
          { id: 'fin', label: 'finance_prod', sublabel: 'Domain Catalog', shape: 'cylinder', tone: 'sage', x: 185, y: 280, w: 148, h: 34, badge: 'DATA PRODUCT', badgeTone: 'sage', definition: 'Owned by Finance engineers; exposes tested Gold ledger products.', role: 'Finance domain' },
          { id: 'mkt', label: 'marketing_prod', sublabel: 'Domain Catalog', shape: 'cylinder', tone: 'sky', x: 460, y: 280, w: 148, h: 34, badge: 'DATA PRODUCT', badgeTone: 'sky', definition: 'Owned by Marketing engineers; exposes attribution & campaign Gold tables.', role: 'Marketing domain' },
          { id: 'ops', label: 'supply_chain_prod', sublabel: 'Domain Catalog', shape: 'cylinder', tone: 'amber', x: 735, y: 280, w: 152, h: 34, badge: 'DATA PRODUCT', badgeTone: 'amber', definition: 'Owned by Supply Chain; publishes inventory & logistics forecasts.', role: 'Logistics domain' },
        ],
        edges: [
          { id: 'e1', from: 'meta', to: 'fin', color: 'purple', label: 'policy + audit', packets: 2 },
          { id: 'e2', from: 'meta', to: 'mkt', color: 'purple', label: 'policy + audit', packets: 2 },
          { id: 'e3', from: 'meta', to: 'ops', color: 'purple', label: 'policy + audit', packets: 2 },
          { id: 'e4', from: 'fin', to: 'mkt', color: 'green', dashed: true, label: 'Gold SELECT', packets: 1 },
        ],
        legend: [
          { color: 'purple', label: 'Unified UC governance' },
          { color: 'green', label: 'Cross-domain Gold contract' },
        ],
      },
    },
    {
      id: 'mesh-tradeoffs',
      shortTitle: 'Trade-offs',
      stepKind: 'tradeoff',
      headline: 'Adopt Data Mesh only when organizational scale demands it',
      paragraphs: [
        'Small teams (1–15 engineers) move much faster with a single centralized Lakehouse team. Mesh solves an *organizational* bottleneck—not a technical one.',
      ],
      tradeoffs: [
        {
          option: 'Centralized Lakehouse Team',
          pros: 'Consistent modeling, low coordination overhead, fastest start.',
          cons: 'Becomes a ticket bottleneck once 5+ business units demand daily changes.',
          whenToUse: 'Startups and mid-sized orgs with < 15–20 data practitioners.',
        },
        {
          option: 'Federated Multi-Domain Mesh',
          pros: 'Parallel delivery, domain accountability, clear Gold data product SLAs.',
          cons: 'Requires strong self-serve platform tooling (DAB templates, policies, FinOps).',
          whenToUse: 'Large enterprises with mature engineering teams per business unit.',
        },
      ],
      bestPractices: [
        'Use **one metastore per cloud region**—never fragment lineage with one metastore per department.',
        'Restrict cross-domain consumption to **Gold schemas** only; never let downstream teams depend on another team’s raw Bronze.',
        'Standardize CI/CD across domains with shared **Databricks Asset Bundle (DAB)** templates and cluster policies.',
        'Attribute spend per domain using `system.billing.usage` tags (`domain`, `env`, `cost_center`).',
      ],
      kpis: [
        { label: 'SHARED CONTRACT', value: 'Gold only', tone: 'good', note: 'Protect internals' },
        { label: 'CI/CD TEMPLATE', value: 'DABs', tone: 'good', note: 'Self-serve platform' },
        { label: 'FINOPS TAGS', value: 'domain + env', tone: 'good', note: 'Chargeback ready' },
        { label: 'ENV SEPARATION', value: 'dev/stg/prod', tone: 'default', note: 'Isolated storage' },
      ],
      diagram: {
        nodes: [
          { id: 'plat', label: 'Platform Team', sublabel: 'DAB templates + Policies', shape: 'block', tone: 'sky', x: 185, y: 245, w: 156, h: 34, definition: 'Provides self-serve Terraform, cluster policies, monitoring, and FinOps dashboards.', role: 'Enablement team' },
          { id: 'prod', label: 'Domain Data Product', sublabel: 'SLA + Docs + Tests', shape: 'hexagon', tone: 'sage', x: 470, y: 245, w: 162, h: 36, badge: 'CONTRACTED', badgeTone: 'sage', definition: 'Versioned Gold tables with owner contact, freshness SLA, and data quality alerts.', role: 'Discoverable product' },
          { id: 'cons', label: 'Consumer Teams', sublabel: 'BI / ML / Other domains', shape: 'block', tone: 'lavender', x: 750, y: 245, w: 152, h: 32, definition: 'Discover and request access directly via Unity Catalog Marketplace/Explorer.', role: 'Downstream consumers' },
        ],
        edges: [
          { id: 'e1', from: 'plat', to: 'prod', color: 'blue', label: 'guardrails', packets: 2 },
          { id: 'e2', from: 'prod', to: 'cons', color: 'green', label: 'Gold SLA', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Self-serve platform' },
          { color: 'green', label: 'Governed data product' },
        ],
      },
    },
  ],
};
