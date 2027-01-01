import { FullLesson } from '../../types/schema';

export const m03DeletionVectorsUniform: FullLesson = {
  id: 'm03-l4',
  moduleNumber: '03',
  moduleTitle: 'Delta Lake & Storage',
  lessonNumber: 4,
  totalInModule: 4,
  title: 'Deletion Vectors & UniForm',
  subtitle: 'Fast row-level updates without rewriting Parquet—and Iceberg interoperability.',
  duration: '8 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How Deletion Vectors mark deleted rows without rewriting Parquet',
    'Why Deletion Vectors speed up MERGE, DELETE, UPDATE',
    'How UniForm generates Iceberg metadata automatically',
    'How row-level concurrency works with Deletion Vectors',
  ],
  steps: [
    {
      id: 'deletion-vectors',
      shortTitle: 'Deletion Vectors',
      headline: 'Roaring bitmaps mark deleted rows without rewriting Parquet files.',
      paragraphs: [
        'Traditional DELETE/UPDATE rewrites entire Parquet files—expensive for large tables.',
        'Deletion Vectors use Roaring bitmaps to mark deleted rows as sidecar files.',
      ],
      keyInsight: 'Deletions are fast—just write a bitmap sidecar, no file rewrite.',
      kpis: [
        { label: 'FILE REWRITE', value: 'None', tone: 'good', note: 'Bitmap only' },
        { label: 'DELETE TIME', value: 'Seconds', tone: 'good', note: 'vs minutes' },
        { label: 'MERGE SPEED', value: 'Faster', tone: 'good', note: 'No rewrite' },
        { label: 'STORAGE', value: 'Small bitmap', tone: 'good', note: 'Sidecar file' },
      ],
      code: {
        language: 'sql',
        title: 'Enable Deletion Vectors',
        snippet: `ALTER TABLE sales.silver.orders
SET TBLPROPERTIES ('delta.enableDeletionVectors' = 'true');`,
      },
      diagram: {
        nodes: [
          { id: 'parquet', label: 'Parquet File', sublabel: '1 GB immutable', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'IMMUTABLE', badgeTone: 'sky', definition: 'Parquet files are immutable—cannot modify individual rows.', description: 'Traditional delete requires rewriting the entire file.', codeExamples: [], alternatives: [], relatedConcepts: ['parquet', 'immutable'] },
          { id: 'dv', label: 'Deletion Vector', sublabel: 'Roaring bitmap', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'SIDECAR', badgeTone: 'sage', definition: 'A Roaring bitmap sidecar marks deleted row positions.', description: 'No file rewrite—just write a small bitmap file.', codeExamples: [], alternatives: [], relatedConcepts: ['roaring bitmap', 'sidecar', 'deletion vector'] },
          { id: 'read', label: 'Read with DV', sublabel: 'Skip deleted rows', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'FILTERED', badgeTone: 'sage', definition: 'Readers consult the bitmap to skip deleted rows.', description: 'Deleted rows are filtered at read time without file modification.', codeExamples: [], alternatives: [], relatedConcepts: ['read-time filter', 'skip deleted'] },
        ],
        edges: [
          { id:'e1', from:'parquet', to:'dv', color:'blue', packets:2 },
          { id:'e2', from:'dv', to:'read', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Mark deleted' },
          { color:'green', label:'Skip at read' },
        ],
      },
    },
    {
      id: 'merge-speed',
      shortTitle: 'Faster MERGE & UPDATE',
      headline: 'Deletion Vectors make row-level operations fast.',
      paragraphs: [
        'Without Deletion Vectors, UPDATE rewrites the entire Parquet file containing the row.',
        'With Deletion Vectors, only the bitmap is updated—orders of magnitude faster.',
      ],
      keyInsight: 'Row-level updates are practical at scale with Deletion Vectors.',
      kpis: [
        { label: 'UPDATE TIME', value: 'Seconds', tone: 'good', note: 'vs minutes' },
        { label: 'IO', value: 'Minimal', tone: 'good', note: 'Bitmap write' },
        { label: 'FILE REWRITE', value: 'None', tone: 'good', note: 'No Parquet rewrite' },
        { label: 'CONCURRENCY', value: 'Row-level', tone: 'good', note: 'DV enabled' },
      ],
      code: {
        language: 'sql',
        title: 'MERGE with Deletion Vectors',
        snippet: `MERGE INTO sales.silver.orders t
USING updates s ON t.order_id = s.order_id
WHEN MATCHED THEN UPDATE SET *;
-- Fast with Deletion Vectors enabled`,
      },
      diagram: {
        nodes: [
          { id: 'merge', label: 'MERGE', sublabel: 'Update rows', shape: 'hexagon', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'ROW-LEVEL', badgeTone: 'sky', definition: 'MERGE updates matching rows without rewriting files.', description: 'Deletion Vectors enable efficient row-level updates.', codeExamples: [], alternatives: [], relatedConcepts: ['merge', 'row-level'] },
          { id: 'without-dv', label: 'Without DV', sublabel: 'Rewrite file', shape: 'block', tone: 'coral', x: 185, y: 280, w: 140, h: 34, badge: 'SLOW', badgeTone: 'coral', definition: 'Traditional MERGE rewrites entire Parquet files.', description: 'Expensive for large files—minutes per operation.', codeExamples: [], alternatives: [{ title:'Enable DV', whenToUse:'Frequent updates', tradeOff:'One-time config' }], relatedConcepts: ['file rewrite', 'slow'] },
          { id: 'with-dv', label: 'With DV', sublabel: 'Bitmap update', shape: 'block', tone: 'sage', x: 475, y: 245, w: 140, h: 36, badge: 'FAST', badgeTone: 'sage', definition: 'Deletion Vectors update only the bitmap sidecar.', description: 'Seconds instead of minutes for row-level updates.', codeExamples: [], alternatives: [], relatedConcepts: ['bitmap update', 'fast'] },
        ],
        edges: [
          { id:'e1', from:'merge', to:'without-dv', color:'red', packets:2 },
          { id:'e2', from:'merge', to:'with-dv', color:'green', packets:2 },
        ],
        legend: [
          { color:'red', label:'Without DV' },
          { color:'green', label:'With DV' },
        ],
      },
    },
    {
      id: 'uniform',
      shortTitle: 'UniForm',
      headline: 'UniForm generates Iceberg metadata automatically.',
      paragraphs: [
        'UniForm allows Delta tables to be read as Iceberg tables without data duplication.',
        'Delta writes Iceberg metadata alongside Delta log—zero-copy interoperability.',
      ],
      keyInsight: 'One table, two table formats—Delta and Iceberg readers both work.',
      kpis: [
        { label: 'FORMATS', value: 'Delta + Iceberg', tone: 'default', note: 'Dual metadata' },
        { label: 'DATA DUPLICATION', value: 'None', tone: 'good', note: 'Zero copy' },
        { label: 'ICEBERG READERS', value: 'Supported', tone: 'good', note: 'Trino, Spark, etc.' },
        { label: 'SYNC', value: 'Automatic', tone: 'good', note: 'Delta writes both' },
      ],
      code: {
        language: 'sql',
        title: 'Enable UniForm',
        snippet: `ALTER TABLE sales.silver.orders
SET TBLPROPERTIES (
  'delta.universalFormat.enabledFormats' = 'iceberg'
);`,
      },
      diagram: {
        nodes: [
          { id: 'delta-table', label: 'Delta Table', sublabel: '_delta_log', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'DELTA', badgeTone: 'sky', definition: 'Delta table with transaction log.', description: 'Standard Delta Lake table with ACID guarantees.', codeExamples: [], alternatives: [], relatedConcepts: ['delta', 'transaction log'] },
          { id: 'uniform', label: 'UniForm', sublabel: 'Iceberg metadata', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'ZERO COPY', badgeTone: 'sage', definition: 'UniForm writes Iceberg metadata alongside Delta log.', description: 'No data duplication—same Parquet files, two metadata formats.', codeExamples: [], alternatives: [], relatedConcepts: ['uniform', 'iceberg metadata', 'zero copy'] },
          { id: 'iceberg-reader', label: 'Iceberg Reader', sublabel: 'Trino / Spark', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'READS', badgeTone: 'sage', definition: 'Iceberg-compatible engines can read the Delta table.', description: 'Trino, Spark, and other Iceberg readers work without changes.', codeExamples: [], alternatives: [], relatedConcepts: ['iceberg reader', 'interoperability'] },
        ],
        edges: [
          { id:'e1', from:'delta-table', to:'uniform', color:'blue', packets:2 },
          { id:'e2', from:'uniform', to:'iceberg-reader', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Dual metadata' },
          { color:'green', label:'Iceberg read' },
        ],
      },
    },
  ],
};
