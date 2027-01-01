import { FullLesson } from '../../types/schema';

export const m06FiveSsPerformance: FullLesson = {
  id: 'm06-l1',
  moduleNumber: '06',
  moduleTitle: 'Performance & Optimization',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'The 5 S’s of Spark Performance',
  subtitle: 'Systematically diagnose Skew, Spill, Shuffle, Small Files, and Serialization before throwing bigger clusters at slow jobs.',
  duration: '9 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'The 5 root causes behind 95% of slow Apache Spark jobs',
    'How to spot each symptom quickly in the Spark UI and DESCRIBE DETAIL',
    'Which targeted fix solves each bottleneck without wasting DBUs',
    'A repeatable diagnostic checklist for production incident triage',
  ],
  steps: [
    {
      id: 'five-s-overview',
      shortTitle: 'The 5 S’s',
      stepKind: 'concept',
      headline: 'Every slow Spark job usually boils down to one of 5 bottlenecks',
      definition:
        'The **5 S’s of Spark Performance**—**Skew, Spill, Shuffle, Storage (Small Files), and Serialization**—give engineers a structured triage framework to isolate root causes in minutes instead of blindly scaling cluster size.',
      paragraphs: [
        'Doubling worker count rarely fixes a skewed key or a million tiny Parquet files—it just doubles your DBU bill while the job stays slow.',
        'Always identify *which* S dominates the longest stage in the Spark UI before changing a single cluster setting.',
      ],
      processSteps: [
        'Check Stage task duration percentiles (Max vs 75th): huge gap = **Skew**.',
        'Check **Spill (Memory)** and **Spill (Disk)** columns: > 0 GB = **Spill**.',
        'Check **Shuffle Read/Write** size relative to input size = **Shuffle**.',
        'Run `DESCRIBE DETAIL` to check `numFiles` and average file size = **Small Files**.',
        'Look for `BatchEvalPython` / row-by-row UDF nodes = **Serialization**.',
      ],
      kpis: [
        { label: 'SKEW SIGNAL', value: 'Max ≫ p75', tone: 'bad', note: '199/200 straggler' },
        { label: 'SPILL SIGNAL', value: '> 0 GB Disk', tone: 'bad', note: 'RAM exhausted' },
        { label: 'SMALL FILES', value: '< 16 MB avg', tone: 'warn', note: 'Run OPTIMIZE' },
        { label: 'SERIALIZATION', value: 'Python UDF', tone: 'warn', note: 'Breaks Photon' },
      ],
      code: {
        language: 'sql',
        title: 'Quick diagnostic: detect small-file bloat on any Delta table',
        snippet: `DESCRIBE DETAIL commerce.silver.events;
-- Healthy target: avg file size between 128 MB and 1 GB
-- Formula: sizeInBytes / NULLIF(numFiles, 0) / (1024 * 1024) AS avg_mb`,
      },
      diagram: {
        nodes: [
          { id: 'skew', label: '1. Skew', sublabel: '1 task takes 90%', shape: 'hexagon', tone: 'coral', x: 155, y: 155, w: 132, h: 30, badge: 'AQE / SALT', badgeTone: 'coral', definition: 'Uneven key distribution forces one executor task to process far more data than others.', role: 'Tail-latency killer', alternatives: [{ title: 'Salting vs AQE', whenToUse: 'AQE first; manual salt for groupBy/agg skew', tradeOff: 'AQE handles skewed joins automatically.' }], relatedConcepts: ['skew', 'AQE', 'salting'] },
          { id: 'spill', label: '2. Spill', sublabel: 'RAM → NVMe disk', shape: 'cylinder', tone: 'amber', x: 460, y: 130, w: 132, h: 30, badge: 'MORE PARTS', badgeTone: 'amber', definition: 'When a task’s working set exceeds executor execution memory, Spark serializes data to local SSD/disk.', role: 'I/O amplification', relatedConcepts: ['spill', 'OOM', 'memory'] },
          { id: 'shuffle', label: '3. Shuffle', sublabel: 'All-to-all network', shape: 'diamond', tone: 'sky', x: 755, y: 155, w: 136, h: 30, badge: 'BROADCAST', badgeTone: 'sky', definition: 'Wide transformations (join, groupBy, distinct) redistribute rows across every node in the cluster.', role: 'Network bottleneck', relatedConcepts: ['shuffle', 'Exchange', 'broadcast'] },
          { id: 'small', label: '4. Small Files', sublabel: '1M × 20 KB Parquet', shape: 'stack', tone: 'lavender', x: 295, y: 330, w: 146, h: 32, badge: 'OPTIMIZE', badgeTone: 'lavender', definition: 'High-frequency appends or over-partitioning create millions of tiny files, crushing metadata LIST & open overhead.', role: 'Storage bottleneck', relatedConcepts: ['small files', 'OPTIMIZE', 'Auto Compact'] },
          { id: 'ser', label: '5. Serialization', sublabel: 'JVM ↔ Python UDF', shape: 'block', tone: 'neutral', x: 615, y: 330, w: 146, h: 30, badge: 'NATIVE SQL', badgeTone: 'neutral', definition: 'Row-at-a-time Python UDFs pickle rows out of the JVM/Photon C++ engine into a Python worker process.', role: 'CPU & GC bottleneck', relatedConcepts: ['UDF', 'Pandas UDF', 'Photon'] },
        ],
        edges: [
          { id: 'e1', from: 'skew', to: 'spill', color: 'red', label: 'causes', packets: 2 },
          { id: 'e2', from: 'shuffle', to: 'spill', color: 'amber', label: 'amplifies', packets: 2 },
          { id: 'e3', from: 'small', to: 'shuffle', color: 'purple', dashed: true, label: 'excess tasks', packets: 1 },
          { id: 'e4', from: 'ser', to: 'shuffle', color: 'blue', dashed: true, label: 'slows', packets: 1 },
        ],
        legend: [
          { color: 'red', label: 'Cascade failure' },
          { color: 'amber', label: 'Memory pressure' },
          { color: 'purple', label: 'Storage overhead' },
        ],
      },
    },
    {
      id: 'five-s-fixes',
      shortTitle: 'Fix Playbook',
      stepKind: 'best-practice',
      headline: 'Match each bottleneck to its highest-leverage fix',
      paragraphs: [
        'Fixing serialization or filtering early often cuts downstream shuffle and spill simultaneously.',
      ],
      bestPractices: [
        '**Skew:** Filter null keys, enable AQE (`spark.sql.adaptive.skewJoin.enabled = true`), or salt hot keys.',
        '**Spill:** Increase partitions (target 128–256 MB per task), prune unused columns before joins, or pick memory-optimized nodes.',
        '**Shuffle:** Push filters and column pruning before wide ops; broadcast dimensions under ~10–100 MB; co-locate keys via Liquid Clustering.',
        '**Small Files:** Enable `delta.autoOptimize.optimizeWrite` and `autoCompact`, or turn on Predictive Optimization.',
        '**Serialization:** Replace row-by-row Python `@udf` with native `pyspark.sql.functions` (Photon-compatible) or `@pandas_udf` Arrow batches.',
      ],
      tradeoffs: [
        { option: 'Fix the Root Bottleneck (5 S’s)', pros: 'Often cuts both runtime and DBU bill by 3–10× permanently.', cons: 'Takes 10–15 minutes in Spark UI & EXPLAIN.', whenToUse: 'Default approach for every slow or spiking pipeline.' },
        { option: 'Blindly Double Cluster Size', pros: 'Instant to click.', cons: '2× cost while skew, small files, and Python UDFs remain broken.', whenToUse: 'Emergency SLA mitigation only—always follow with root-cause fix.' },
      ],
      watchOut: 'Never blindly call `.cache()` without confirming reuse—caching wastes execution memory and triggers earlier disk spills.',
      kpis: [
        { label: 'TARGET TASK', value: '128–256 MB', tone: 'good', note: 'Input per partition' },
        { label: 'IDEAL SPILL', value: '0 B', tone: 'good', note: 'Pure in-memory' },
        { label: 'NATIVE SQL VS UDF', value: '10–50×', tone: 'good', note: 'Stays in Photon' },
        { label: 'TARGET FILE', value: '128 MB–1 GB', tone: 'good', note: 'After OPTIMIZE' },
      ],
      code: {
        language: 'python',
        title: 'Replace slow Python UDF with Photon-vectorized native expression',
        snippet: `from pyspark.sql import functions as F

# ❌ Slow: row-by-row Python serialization breaks Photon
# @F.udf("string")
# def domain(email): return email.split("@")[1]

# ✅ Fast: executes natively inside C++ Photon SIMD engine
df_fast = df.withColumn("domain", F.split(F.col("email"), "@").getItem(1))`,
      },
      diagram: {
        nodes: [
          { id: 'ui', label: 'Spark UI Profile', sublabel: 'Find dominant S', shape: 'diamond', tone: 'sky', x: 165, y: 245, w: 142, h: 32, definition: 'Always measure first in Spark UI → Stages & SQL/DataFrame tabs.', role: 'Diagnostic entry point' },
          { id: 'fix', label: 'Targeted Fix', sublabel: 'Zero blind scaling', shape: 'hexagon', tone: 'sage', x: 460, y: 245, w: 146, h: 34, badge: '10× FASTER', badgeTone: 'sage', definition: 'Apply the specific fix for Skew, Spill, Shuffle, Small Files, or Serialization.', role: 'Root-cause remediation' },
          { id: 'res', label: 'Healthy Job', sublabel: 'Lower DBUs & SLA met', shape: 'cylinder', tone: 'sage', x: 745, y: 245, w: 146, h: 36, badge: 'VERIFIED', badgeTone: 'sage', definition: 'Balanced tasks, zero spill, healthy file sizes, vectorized execution.', role: 'Production outcome' },
        ],
        edges: [
          { id: 'e1', from: 'ui', to: 'fix', color: 'blue', label: 'root cause', packets: 2 },
          { id: 'e2', from: 'fix', to: 'res', color: 'green', label: 're-benchmark', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Profile first' },
          { color: 'green', label: 'Verify improvement' },
        ],
      },
    },
  ],
};
