import { FullLesson } from '../../types/schema';

export const m03TimeTravelVacuum: FullLesson = {
  id: 'm03-l3',
  moduleNumber: '03',
  moduleTitle: 'Delta Lake & Storage',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Time Travel, RESTORE & VACUUM',
  subtitle: 'Query historical snapshots, roll back bad jobs, and safely reclaim storage.',
  duration: '8 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'How VERSION AS OF and TIMESTAMP AS OF work',
    'How RESTORE rolls back to a previous version',
    'Why VACUUM retention is 7 days by default',
    'How deletion vectors interact with time travel',
  ],
  steps: [
    {
      id: 'time-travel',
      shortTitle: 'Time Travel',
      headline: 'Query any historical snapshot by version or timestamp.',
      paragraphs: [
        'Delta keeps every committed version in the _delta_log. VERSION AS OF lets you query a specific version.',
        'TIMESTAMP AS OF lets you query the table as it appeared at a point in time.',
      ],
      keyInsight: 'Time travel is read-only—you can audit history without modifying data.',
      kpis: [
        { label: 'VERSIONS', value: 'All retained', tone: 'default', note: '30 days default' },
        { label: 'READ-ONLY', value: 'Yes', tone: 'good', note: 'No modifications' },
        { label: 'STORAGE', value: 'Old files kept', tone: 'default', note: 'Until VACUUM' },
        { label: 'USE CASE', value: 'Audit / debug', tone: 'good', note: 'Point-in-time' },
      ],
      code: {
        language: 'sql',
        title: 'Time travel queries',
        snippet: `SELECT * FROM sales.orders VERSION AS OF 42;
SELECT * FROM sales.orders TIMESTAMP AS OF '2026-01-15 10:30:00';
DESCRIBE HISTORY sales.orders;`,
      },
      diagram: {
        nodes: [
          { id: 'log', label: '_delta_log', sublabel: 'All versions', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: '30 DAYS', badgeTone: 'sky', definition: 'The transaction log retains all committed versions.', description: 'Each version is a JSON commit entry—enabling point-in-time queries.', codeExamples: [], alternatives: [], relatedConcepts: ['delta log', 'version history'] },
          { id: 'v42', label: 'Version 42', sublabel: 'Snapshot at v42', shape: 'block', tone: 'sage', x: 475, y: 160, w: 140, h: 34, badge: 'READABLE', badgeTone: 'sage', definition: 'Any historical version can be queried with VERSION AS OF.', description: 'The table appears exactly as it did at that commit.', codeExamples: [{ language: 'sql', title: 'Query version', snippet: 'SELECT * FROM t VERSION AS OF 42', note: 'Point-in-time read' }], alternatives: [], relatedConcepts: ['version as of', 'snapshot'] },
          { id: 'ts', label: 'Timestamp AS OF', sublabel: 'Point in time', shape: 'block', tone: 'sage', x: 475, y: 280, w: 140, h: 34, badge: 'READABLE', badgeTone: 'sage', definition: 'Query the table as it appeared at a specific timestamp.', description: 'Delta finds the latest version committed before the timestamp.', codeExamples: [{ language: 'sql', title: 'Query timestamp', snippet: "SELECT * FROM t TIMESTAMP AS OF '2026-01-15'", note: 'Closest version' }], alternatives: [], relatedConcepts: ['timestamp as of', 'point in time'] },
          { id: 'query', label: 'Time Travel Query', sublabel: 'Read-only audit', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'AUDIT', badgeTone: 'sage', definition: 'Time travel queries are read-only—they cannot modify data.', description: 'Use for debugging, auditing, or recovering from mistakes.', codeExamples: [], alternatives: [], relatedConcepts: ['read-only', 'audit', 'debug'] },
        ],
        edges: [
          { id: 'e1', from: 'log', to: 'v42', color: 'blue', packets: 2 },
          { id: 'e2', from: 'log', to: 'ts', color: 'blue', packets: 2 },
          { id: 'e3', from: 'v42', to: 'query', color: 'green', packets: 2 },
          { id: 'e4', from: 'ts', to: 'query', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'blue', label: 'Version reference' },
          { color: 'green', label: 'Read-only query' },
        ],
      },
    },
    {
      id: 'restore',
      shortTitle: 'RESTORE Table',
      headline: 'Roll back the table to a previous version.',
      paragraphs: [
        'RESTORE TABLE makes a previous version the current version.',
        'This creates a new commit that points to the old data files—safe and atomic.',
      ],
      keyInsight: 'RESTORE is atomic—readers see the old version immediately after commit.',
      kpis: [
        { label: 'ATOMIC', value: 'Yes', tone: 'good', note: 'Single commit' },
        { label: 'READERS', value: 'Unaffected', tone: 'good', note: 'MVCC' },
        { label: 'ROLLBACK TIME', value: 'Seconds', tone: 'good', note: 'Fast' },
        { label: 'DATA LOSS', value: 'None', tone: 'good', note: 'Safe' },
      ],
      code: {
        language: 'sql',
        title: 'Restore to version',
        snippet: `RESTORE TABLE sales.silver.orders TO VERSION AS OF 42;
-- Creates new commit pointing to old data files`,
      },
      diagram: {
        nodes: [
          { id: 'current', label: 'Current v50', sublabel: 'Bad data', shape: 'cylinder', tone: 'coral', x: 185, y: 245, w: 140, h: 34, badge: 'CORRUPT', badgeTone: 'coral', definition: 'The current table version has bad data.', description: 'A bad write corrupted the latest version.', codeExamples: [], alternatives: [], relatedConcepts: ['current version', 'corrupt'] },
          { id: 'restore', label: 'RESTORE v42', sublabel: 'Roll back', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'ATOMIC', badgeTone: 'sage', definition: 'RESTORE creates a new commit pointing to old data files.', description: 'The table now appears as it did at version 42.', codeExamples: [{ language: 'sql', title: 'Restore', snippet: 'RESTORE TABLE t TO VERSION AS OF 42', note: 'Atomic rollback' }], alternatives: [{ title: 'Time travel query', whenToUse: 'Read-only inspection', tradeOff: 'Does not change current version' }], relatedConcepts: ['restore', 'atomic', 'rollback'] },
          { id: 'new-current', label: 'New current v51', sublabel: 'Points to v42 data', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'HEALTHY', badgeTone: 'sage', definition: 'After restore, a new version points to the old data.', description: 'Readers immediately see the restored data via MVCC.', codeExamples: [], alternatives: [], relatedConcepts: ['mvcc', 'new version', 'healthy'] },
        ],
        edges: [
          { id: 'e1', from: 'current', to: 'restore', color: 'red', packets: 2 },
          { id: 'e2', from: 'restore', to: 'new-current', color: 'green', packets: 2 },
        ],
        legend: [
          { color: 'red', label: 'Corrupt version' },
          { color: 'green', label: 'Restored' },
        ],
      },
    },
    {
      id: 'vacuum',
      shortTitle: 'VACUUM',
      headline: 'Safely reclaim storage by deleting old files.',
      paragraphs: [
        'VACUUM deletes Parquet files no longer referenced by any version within retention.',
        'Default retention is 7 days (168 hours)—never reduce below this while readers are active.',
      ],
      keyInsight: 'VACUUM frees storage but breaking retention breaks time travel for active readers.',
      kpis: [
        { label: 'RETENTION', value: '168 hours', tone: 'default', note: '7 days default' },
        { label: 'FILES DELETED', value: 'Unreferenced only', tone: 'default', note: 'Safe' },
        { label: 'STORAGE FREED', value: 'Variable', tone: 'default', note: 'Old versions' },
        { label: 'READER RISK', value: 'High if too low', tone: 'warn', note: 'FileNotFound' },
      ],
      code: {
        language: 'sql',
        title: 'Vacuum with retention',
        snippet: `VACUUM sales.silver.orders RETAIN 168 HOURS;
-- Deletes files older than 7 days not referenced by any version`,
      },
      diagram: {
        nodes: [
          { id: 'old-files', label: 'Old Files', sublabel: 'Unreferenced', shape: 'stack', tone: 'coral', x: 185, y: 160, w: 140, h: 34, badge: 'TO DELETE', badgeTone: 'coral', definition: 'Files not referenced by any current version are candidates for deletion.', description: 'VACUUM identifies and removes these to reclaim storage.', codeExamples: [], alternatives: [], relatedConcepts: ['unreferenced', 'storage reclaim'] },
          { id: 'vacuum', label: 'VACUUM', sublabel: '168 hour retention', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'SAFE', badgeTone: 'sage', definition: 'VACUUM deletes files older than retention not referenced by any version.', description: 'Default 168 hours protects active readers with snapshot isolation.', codeExamples: [{ language: 'sql', title: 'Vacuum', snippet: 'VACUUM table RETAIN 168 HOURS', note: 'Default retention' }], alternatives: [{ title: 'Longer retention', whenToUse:'Long-running readers', tradeOff:'More storage used' }], relatedConcepts: ['vacuum', 'retention', 'safe delete'] },
          { id: 'storage', label: 'Storage Reclaimed', sublabel: 'Free space', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 140, h: 34, badge: 'FREED', badgeTone: 'sage', definition: 'Deleted files free up object storage capacity.', description: 'Storage costs decrease after vacuuming old versions.', codeExamples: [], alternatives: [], relatedConcepts: ['storage', 'cost savings'] },
          { id: 'reader', label: 'Active Reader', sublabel: 'Reading v45', shape: 'block', tone: 'coral', x: 475, y: 340, w: 140, h: 36, badge: 'AT RISK', badgeTone: 'coral', definition: 'Active readers may reference files being vacuumed.', description: 'Vacuuming files still in use causes FileNotFoundException.', codeExamples: [], alternatives: [{ title:'Wait for readers', whenToUse:'Long-running queries', tradeOff:'Delayed vacuum' }], relatedConcepts: ['active reader', 'file not found'] },
        ],
        edges: [
          { id:'e1', from:'old-files', to:'vacuum', color:'blue', packets:2 },
          { id:'e2', from:'vacuum', to:'storage', color:'green', packets:2 },
          { id:'e3', from:'reader', to:'vacuum', color:'red', label: 'Risk', packets:1 },
        ],
        legend: [
          { color:'blue', label:'Candidates' },
          { color:'green', label:'Reclaimed' },
          { color:'red', label:'Reader risk' },
        ],
      },
    },
  ],
};
