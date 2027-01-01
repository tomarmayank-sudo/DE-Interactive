import { FullLesson } from '../../types/schema';

export const m05DbtOnDatabricks: FullLesson = {
  id: 'm05-l4',
  moduleNumber: '05',
  moduleTitle: 'Medallion & Transformations',
  lessonNumber: 4,
  totalInModule: 4,
  title: 'dbt on Databricks',
  subtitle: 'Version-controlled SQL modeling, data tests, contracts, and incremental Delta materializations.',
  duration: '8 min',
  difficulty: 'Intermediate',
  examTag: 'Associate & Pro',
  youWillLearn: [
    'How the dbt-databricks adapter compiles SQL DAGs onto Serverless SQL Warehouses',
    'How incremental merge models update only new or changed Delta rows',
    'How dbt tests, model contracts, and documentation map to Unity Catalog',
    'When to pick dbt vs Lakeflow Declarative Pipelines (DLT)',
  ],
  steps: [
    {
      id: 'dbt-dag',
      shortTitle: 'SQL DAG',
      stepKind: 'concept',
      headline: 'Compile modular SQL models into a tested Unity Catalog DAG',
      definition:
        '**dbt (data build tool)** compiles Jinja-templated `SELECT` statements linked via `ref()` into a dependency DAG, executing them directly inside a Databricks SQL Warehouse with built-in tests and lineage docs.',
      paragraphs: [
        'Instead of maintaining fragile stored procedures or monolithic notebooks, analytics engineers express every transformation as a clean SQL model in Git.',
        'The `dbt-databricks` adapter integrates natively with Unity Catalog 3-level namespaces, Delta Lake Liquid Clustering, and Serverless SQL Warehouses.',
      ],
      processSteps: [
        'Land raw tables into Bronze using Auto Loader or Lakeflow Connect.',
        'Author staging (`stg_*`), intermediate (`int_*`), and mart (`fct_*` / `dim_*`) models in Git.',
        'Run `dbt build` to materialize tables and execute schema/data quality tests in DAG order.',
        'Publish docs, column comments, and lineage directly into Unity Catalog.',
      ],
      kpis: [
        { label: 'COMPUTE', value: 'SQL Warehouse', tone: 'good', note: 'Serverless Photon' },
        { label: 'ADAPTER', value: 'dbt-databricks', tone: 'default', note: 'Native UC support' },
        { label: 'TESTING', value: 'Built-in YAML', tone: 'good', note: 'not_null, unique, refs' },
        { label: 'CI/CD', value: 'Git PR Checks', tone: 'good', note: 'Slim CI deferral' },
      ],
      code: {
        language: 'sql',
        title: 'models/marts/fct_orders.sql (Incremental Merge)',
        snippet: `{{ config(
  materialized='incremental',
  unique_key='order_id',
  incremental_strategy='merge',
  liquid_clustered_by=['order_date', 'customer_id'],
  file_format='delta'
) }}

SELECT order_id, customer_id, order_date, amount_usd, updated_at
FROM {{ ref('stg_orders') }}
{% if is_incremental() %}
WHERE updated_at > (SELECT COALESCE(MAX(updated_at), '1900-01-01') FROM {{ this }})
{% endif %}`,
      },
      diagram: {
        nodes: [
          {
            id: 'bronze', label: 'Bronze Source', sublabel: 'source("raw", "orders")', shape: 'cylinder', tone: 'amber', x: 145, y: 245, w: 142, h: 34,
            definition: 'Raw Delta table managed by ingestion pipelines and declared in dbt `sources.yml`.',
            role: 'Upstream raw table',
            specs: 'Freshness checks alert when ingestion stalls',
            relatedConcepts: ['dbt sources', 'Bronze'],
          },
          {
            id: 'dbt', label: 'dbt-databricks', sublabel: 'ref() + YAML tests', shape: 'hexagon', tone: 'sky', x: 440, y: 245, w: 152, h: 34, badge: 'SQL COMPILER', badgeTone: 'sky',
            definition: 'Compiles modular SQL + Jinja templates and pushes execution down to Databricks SQL.',
            role: 'Transformation & test orchestrator',
            specs: 'Supports merge, insert_overwrite, replace_where',
            codeExamples: [{ language: 'bash', title: 'Run models & tests in one DAG', snippet: 'dbt build --select +fct_orders' }],
            alternatives: [{ title: 'Lakeflow Declarative Pipelines', whenToUse: 'Streaming or Python + SQL unification', tradeOff: 'Less ecosystem adoption among pure analytics engineers than dbt.' }],
            relatedConcepts: ['dbt', 'DAG', 'SQL Warehouse'],
          },
          {
            id: 'gold', label: 'Gold Marts', sublabel: 'fct_orders · dim_cust', shape: 'cylinder', tone: 'sage', x: 740, y: 245, w: 146, h: 36, badge: 'UC GOVERNED', badgeTone: 'sage',
            definition: 'Tested, Liquid-Clustered Delta tables in Unity Catalog serving BI and dashboards.',
            role: 'Analytics serving layer',
            specs: 'Unity Catalog grants + column descriptions synced',
            relatedConcepts: ['Gold', 'Unity Catalog', 'BI'],
          },
        ],
        edges: [
          { id: 'e1', from: 'bronze', to: 'dbt', color: 'amber', label: 'source()', packets: 2 },
          { id: 'e2', from: 'dbt', to: 'gold', color: 'green', label: 'MERGE + test', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Raw source table' },
          { color: 'green', label: 'Tested Delta mart' },
        ],
      },
    },
    {
      id: 'dbt-strategies',
      shortTitle: 'Materializations',
      stepKind: 'tradeoff',
      headline: 'Pick the right dbt incremental strategy for Delta Lake',
      paragraphs: [
        'Choosing `table` vs `view` vs `incremental` (merge / replace_where / insert_overwrite) directly controls SQL Warehouse DBU cost and runtime.',
        'For very large append-only event tables, `replace_where` or `append` is dramatically cheaper than running a full-key `merge`.',
      ],
      tradeoffs: [
        {
          option: 'dbt-databricks (SQL Warehouse)',
          pros: 'Rich analytics engineering ecosystem, Slim CI, contracts, dbt Cloud/Core integration.',
          cons: 'Batch-oriented; does not execute Spark Structured Streaming natively.',
          whenToUse: 'Silver-to-Gold SQL modeling led by analytics engineers.',
        },
        {
          option: 'Lakeflow Declarative Pipelines (DLT)',
          pros: 'Native streaming + batch, AUTO CDC, managed autoscaling, built-in expectations.',
          cons: 'Tied to Databricks pipeline runtime; fewer third-party packages than dbt Hub.',
          whenToUse: 'Streaming Bronze→Silver pipelines, CDC, and Python+SQL workloads.',
        },
      ],
      bestPractices: [
        'Use `incremental_strategy="merge"` with a selective predicate on clustered/partitioned columns to minimize scanned files.',
        'Enable `on_schema_change="append_new_columns"` intentionally rather than failing prod runs silently.',
        'Schedule `dbt build` as a native **dbt task** inside Lakeflow Jobs right after ingestion finishes.',
        'Use `persist_docs` so column descriptions in YAML sync straight into Unity Catalog.',
      ],
      examTip: 'Databricks supports running dbt Core projects directly as a **Lakeflow Job dbt task** using a SQL Warehouse, keeping orchestration unified.',
      kpis: [
        { label: 'MERGE COST', value: 'Medium', tone: 'warn', note: 'Upserts by unique_key' },
        { label: 'APPEND COST', value: 'Lowest', tone: 'good', note: 'Immutable events' },
        { label: 'FULL REFRESH', value: 'Highest', tone: 'bad', note: 'Use sparingly' },
        { label: 'DOCS SYNC', value: 'persist_docs', tone: 'good', note: 'Writes to UC' },
      ],
      code: {
        language: 'yaml',
        title: 'models/marts/schema.yml — Contract & Data Tests',
        snippet: `version: 2
models:
  - name: fct_orders
    config:
      contract: { enforced: true }
      persist_docs: { relation: true, columns: true }
    columns:
      - name: order_id
        data_type: string
        tests: [unique, not_null]
      - name: amount_usd
        data_type: double
        tests: [not_null]`,
      },
      diagram: {
        nodes: [
          { id: 'v', label: 'View', sublabel: '0 storage · recomputes', shape: 'block', tone: 'neutral', x: 165, y: 170, w: 136, h: 28, definition: 'Logical SQL definition computed at query time; ideal for lightweight staging models.', role: 'Zero-copy transform' },
          { id: 't', label: 'Table', sublabel: 'Full rebuild per run', shape: 'cylinder', tone: 'amber', x: 455, y: 170, w: 136, h: 30, definition: 'Replaces the entire Delta table on each run; best for small dimensions.', role: 'Simple full snapshot' },
          { id: 'inc', label: 'Incremental Merge', sublabel: 'Delta changed rows only', shape: 'cylinder', tone: 'sage', x: 455, y: 315, w: 158, h: 34, badge: 'RECOMMENDED', badgeTone: 'sage', definition: 'Processes only new/updated records since the last run using Delta MERGE.', role: 'Cost-efficient facts' },
          { id: 'ci', label: 'Lakeflow Job', sublabel: 'dbt build task', shape: 'hexagon', tone: 'lavender', x: 755, y: 245, w: 142, h: 34, definition: 'Triggers dbt build immediately after Auto Loader Bronze finishes.', role: 'Unified orchestration' },
        ],
        edges: [
          { id: 'e1', from: 'v', to: 'inc', color: 'blue', packets: 2 },
          { id: 'e2', from: 't', to: 'ci', color: 'amber', packets: 1 },
          { id: 'e3', from: 'inc', to: 'ci', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Staging ref()' },
          { color: 'green', label: 'Incremental production build' },
        ],
      },
    },
  ],
};
