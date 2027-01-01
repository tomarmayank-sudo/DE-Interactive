import { FullLesson } from '../../types/schema';

export const m05MedallionArchitecture: FullLesson = {
  id: 'm05-l1',
  moduleNumber: '05',
  moduleTitle: 'Medallion & Transformations',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Medallion Architecture (Bronze, Silver, Gold)',
  subtitle: 'Transform messy raw JSON drops into cleansed Silver entities and fast Gold aggregates.',
  duration: '10 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'Bronze = raw immutable landing, Silver = cleansed entities, Gold = business aggregates',
    'How data quality improves at each layer',
    'Why medallion enables both raw history and fast analytics',
    'How MERGE and CDC flow between layers',
  ],
  steps: [
    {
      id: 'bronze-layer',
      shortTitle: 'Bronze Layer',
      headline: 'Bronze stores raw, immutable data as landed.',
      paragraphs: [
        'Bronze is the raw landing zone—data is stored exactly as received, with no transformations.',
        'This preserves history and allows reprocessing if downstream logic changes.',
      ],
      keyInsight: 'Bronze is immutable raw storage—never transform, only land.',
      kpis: [
        { label: 'DATA STATE', value: 'Raw', tone: 'default', note: 'As landed' },
        { label: 'IMMUTABLE', value: 'Yes', tone: 'good', note: 'Append-only' },
        { label: 'TRANSFORMATIONS', value: 'None', tone: 'good', note: 'Zero' },
        { label: 'USE CASE', value: 'Reprocessing, audit', tone: 'default', note: 'Keep history' },
      ],
      code: {
        language: 'python',
        title: 'Bronze ingestion',
        snippet: `(spark.readStream
  .format("cloudFiles")
  .option("cloudFiles.format", "json")
  .option("cloudFiles.schemaLocation", "/Volumes/ops/schemas/bronze")
  .load("/Volumes/raw/landing/")
  .writeStream
  .option("checkpointLocation", "/Volumes/ops/chk/bronze")
  .trigger(availableNow=True)
  .toTable("sales.bronze.orders"))`,
      },
      diagram: {
        nodes: [
          { id: 'raw', label: 'Raw Landing', sublabel: 'JSON / CSV / Parquet', shape: 'cylinder', tone: 'amber', x: 185, y: 160, w: 140, h: 34, badge: 'RAW', badgeTone: 'amber', definition: 'Bronze receives raw data exactly as it lands.', description: 'No schema enforcement or transformation at ingestion.', codeExamples: [], alternatives: [], relatedConcepts: ['raw', 'landing zone'] },
          { id: 'bronze', label: 'Bronze Delta', sublabel: 'Immutable append', shape: 'cylinder', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'APPEND-ONLY', badgeTone: 'sage', definition: 'Bronze is an append-only Delta table.', description: 'History is preserved—every version is retained.', codeExamples: [], alternatives: [], relatedConcepts: ['bronze', 'append-only', 'delta'] },
          { id: 'reprocess', label: 'Reprocess', sublabel: 'From raw if needed', shape: 'stack', tone: 'lavender', x: 745, y: 245, w: 140, h: 34, badge: 'ENABLED', badgeTone: 'lavender', definition: 'Raw bronze enables reprocessing downstream.', description: 'If Silver logic changes, reprocess from Bronze.', codeExamples: [], alternatives: [], relatedConcepts: ['reprocess', 'replay'] },
        ],
        edges: [
          { id:'e1', from:'raw', to:'bronze', color:'amber', packets:3 },
          { id:'e2', from:'bronze', to:'reprocess', color:'purple', packets:1 },
        ],
        legend: [
          { color:'amber', label: 'Raw data' },
          { color:'purple', label: 'Reprocess source' },
        ],
      },
    },
    {
      id: 'silver-layer',
      shortTitle: 'Silver Layer',
      headline: 'Silver cleanses, deduplicates, and applies SCD Type 2.',
      paragraphs: [
        'Silver cleanses raw data—fixes types, handles nulls, deduplicates, and applies business rules.',
        'SCD Type 2 tracks historical changes to dimension attributes.',
      ],
      keyInsight: 'Silver is the trusted, cleansed entity layer for downstream consumption.',
      kpis: [
        { label: 'DATA STATE', value: 'Cleansed', tone: 'good', note: 'Quality rules' },
        { label: 'DEDUPPED', value: 'Yes', tone: 'good', note: 'MERGE' },
        { label: 'SCD TYPE 2', value: 'Optional', tone: 'default', note: 'History tracking' },
        { label: 'USE CASE', value: 'Downstream analytics', tone: 'good', note: 'Trusted source' },
      ],
      code: {
        language: 'sql',
        title: 'Silver MERGE',
        snippet: `MERGE INTO sales.silver.orders t
USING sales.bronze.orders s
ON t.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET *
WHEN NOT MATCHED THEN INSERT *;`,
      },
      diagram: {
        nodes: [
          { id: 'bronze-in', label: 'Bronze Input', sublabel: 'Raw data', shape: 'cylinder', tone: 'amber', x: 185, y: 160, w: 140, h: 34, badge: 'RAW', badgeTone: 'amber', definition: 'Bronze feeds into Silver cleansing.', description: 'Raw data enters the Silver pipeline.', codeExamples: [], alternatives: [], relatedConcepts: ['bronze input', 'raw'] },
          { id: 'cleanse', label: 'Cleanse', sublabel: 'Dedupe + type fix', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'CLEANSED', badgeTone: 'sage', definition: 'Silver applies cleansing and business rules.', description: 'Fix types, handle nulls, deduplicate records.', codeExamples: [], alternatives: [], relatedConcepts: ['cleanse', 'dedupe'] },
          { id: 'silver', label: 'Silver Delta', sublabel: 'Trusted entities', shape: 'cylinder', tone: 'sage', x: 745, y: 160, w: 140, h: 34, badge: 'TRUSTED', badgeTone: 'sage', definition: 'Silver is the cleansed, trusted entity layer.', description: 'Downstream consumers read from Silver, not Bronze.', codeExamples: [], alternatives: [], relatedConcepts: ['silver', 'trusted'] },
        ],
        edges: [
          { id:'e1', from:'bronze-in', to:'cleanse', color:'blue', packets:3 },
          { id:'e2', from:'cleanse', to:'silver', color:'green', packets:3 },
        ],
        legend: [
          { color:'blue', label: 'Raw in' },
          { color:'green', label: 'Cleansed out' },
        ],
      },
    },
    {
      id: 'gold-layer',
      shortTitle: 'Gold Layer',
      headline: 'Gold holds business aggregates for fast BI and ML.',
      paragraphs: [
        'Gold contains pre-aggregated, business-ready datasets.',
        'Optimized for fast reads—star schema, denormalized where needed.',
      ],
      keyInsight: 'Gold is optimized for read performance—aggregations pre-computed.',
      kpis: [
        { label: 'DATA STATE', value: 'Aggregated', tone: 'good', note: 'Business-ready' },
        { label: 'READ PERFORMANCE', value: 'Fast', tone: 'good', note: 'Pre-aggregated' },
        { label: 'USE CASE', value: 'BI dashboards, ML', tone: 'good', note: 'Fast reads' },
        { label: 'DENORMALIZED', value: 'Where needed', tone: 'default', note: 'Read-optimized' },
      ],
      code: {
        language: 'sql',
        title: 'Gold aggregate',
        snippet: `CREATE OR REFRESH LIVE TABLE sales.gold.monthly_sales
AS
SELECT region, DATE_TRUNC('month', order_date) AS month,
       SUM(amount) AS total_sales, COUNT(*) AS order_count
FROM sales.silver.orders
GROUP BY region, DATE_TRUNC('month', order_date)`,
      },
      diagram: {
        nodes: [
          { id: 'silver-in', label: 'Silver Input', sublabel: 'Trusted entities', shape: 'cylinder', tone: 'sage', x: 185, y: 160, w: 140, h: 34, badge: 'TRUSTED', badgeTone: 'sage', definition: 'Silver feeds Gold aggregations.', description: 'Cleansed data flows into Gold.', codeExamples: [], alternatives: [], relatedConcepts: ['silver input', 'trusted'] },
          { id: 'aggregate', label: 'Aggregate', sublabel: 'Business metrics', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'PRE-COMPUTED', badgeTone: 'sage', definition: 'Gold pre-computes business aggregates.', description: 'SUM, COUNT, AVG grouped by business dimensions.', codeExamples: [], alternatives: [], relatedConcepts: ['aggregate', 'pre-computed'] },
          { id: 'gold', label: 'Gold Delta', sublabel: 'BI-ready', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'FAST READS', badgeTone: 'sage', definition: 'Gold is optimized for fast BI and ML reads.', description: 'Denormalized star schema for query performance.', codeExamples: [], alternatives: [], relatedConcepts: ['gold', 'fast reads'] },
        ],
        edges: [
          { id:'e1', from:'silver-in', to:'aggregate', color:'blue', packets:3 },
          { id:'e2', from:'aggregate', to:'gold', color:'green', packets:3 },
        ],
        legend: [
          { color:'blue', label: 'Trusted in' },
          { color:'green', label: 'Aggregated out' },
        ],
      },
    },
  ],
};
