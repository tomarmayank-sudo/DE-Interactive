import { FullLesson } from '../../types/schema';

export const m06JoinStrategies: FullLesson = {
  id: 'm06-l3',
  moduleNumber: '06',
  moduleTitle: 'Performance & Optimization',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Join Strategies: Broadcast vs Sort-Merge',
  subtitle: 'Eliminate massive all-to-all shuffles by choosing the right physical join strategy for fact-to-dimension and fact-to-fact joins.',
  duration: '9 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How Broadcast Hash Join (BHJ) eliminates shuffle on large fact tables',
    'How Sort-Merge Join (SMJ) handles multi-terabyte fact-to-fact joins safely',
    'How AQE dynamically switches SMJ to BHJ at runtime',
    'Memory pitfalls of oversized broadcast hints and driver OOMs',
  ],
  steps: [
    {
      id: 'bhj-vs-smj',
      shortTitle: 'BHJ vs SMJ',
      stepKind: 'concept',
      headline: 'Send the tiny table to every executor instead of shuffling the huge one',
      definition:
        'A **Broadcast Hash Join (BHJ)** ships a copy of the small table through the Driver to every Executor’s RAM so the huge table stays completely local—zero shuffle. A **Sort-Merge Join (SMJ)** shuffles and sorts both tables by join key when both are too large for RAM.',
      paragraphs: [
        'By default, Spark broadcasts tables smaller than `spark.sql.autoBroadcastJoinThreshold` (**10 MB**).',
        'When both sides exceed that threshold (or statistics are stale), Spark falls back to **Sort-Merge Join**, triggering an expensive Exchange on both inputs.',
      ],
      kpis: [
        { label: 'DEFAULT THRESHOLD', value: '10 MB', tone: 'default', note: 'autoBroadcastJoin' },
        { label: 'FACT SHUFFLE (BHJ)', value: '0 B', tone: 'good', note: 'Stays local' },
        { label: 'SMJ SHUFFLE', value: 'Both tables', tone: 'warn', note: 'Network + sort' },
        { label: 'AQE UPGRADE', value: 'Runtime', tone: 'good', note: 'SMJ → BHJ auto' },
      ],
      code: {
        language: 'python',
        title: 'Broadcast a small dimension table explicitly',
        snippet: `from pyspark.sql import functions as F

# Filter dim first so only needed rows & columns are broadcast
dim_active = dim_stores.filter("is_active = true").select("store_id", "region")
enriched = orders.join(F.broadcast(dim_active), on="store_id", how="left")
enriched.explain("formatted")  # Look for BroadcastHashJoin`,
      },
      diagram: {
        nodes: [
          { id: 'fact', label: 'Fact Orders', sublabel: '2 TB · stays local', shape: 'stack', tone: 'sky', x: 165, y: 170, w: 142, h: 32, badge: '0 SHUFFLE', badgeTone: 'sage', definition: 'Large fact table remains partitioned on executors during Broadcast Hash Join.', role: 'Probe side' },
          { id: 'dim', label: 'Dim Stores', sublabel: '4 MB · broadcast', shape: 'cylinder', tone: 'sage', x: 165, y: 320, w: 132, h: 30, badge: '< 10 MB', badgeTone: 'sage', definition: 'Small dimension table collected to driver and distributed as a read-only hash map.', role: 'Build side' },
          { id: 'bhj', label: 'BroadcastHashJoin', sublabel: 'In-memory lookup', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 158, h: 36, badge: 'FASTEST', badgeTone: 'sage', definition: 'Executes O(1) hash probe locally on each executor with zero network shuffle of the fact table.', role: 'Physical join operator', alternatives: [{ title: 'SortMergeJoin', whenToUse: 'Both sides > memory threshold', tradeOff: 'Scales to petabytes but incurs shuffle + sort cost.' }, { title: 'ShuffleHashJoin', whenToUse: 'Medium build side too large to broadcast', tradeOff: 'Avoids sorting but can OOM on skewed keys.' }], relatedConcepts: ['BHJ', 'SMJ', 'AQE'] },
          { id: 'out', label: 'Enriched Orders', sublabel: 'Written to Silver', shape: 'cylinder', tone: 'lavender', x: 760, y: 245, w: 140, h: 34, definition: 'Joined output written straight out with no extra Exchange.', role: 'Result dataset' },
        ],
        edges: [
          { id: 'e1', from: 'fact', to: 'bhj', color: 'blue', label: 'local scan', packets: 3 },
          { id: 'e2', from: 'dim', to: 'bhj', color: 'green', label: 'broadcast copy', packets: 2 },
          { id: 'e3', from: 'bhj', to: 'out', color: 'green', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Fact table stays local' },
          { color: 'green', label: 'Broadcast hash map' },
        ],
      },
    },
    {
      id: 'join-tradeoffs',
      shortTitle: 'Trade-offs',
      stepKind: 'tradeoff',
      headline: 'Compare Broadcast Hash, Shuffle Hash, and Sort-Merge Joins',
      paragraphs: [
        'Broadcast is NOT always safe—forcing `broadcast()` on a 5 GB table crashes the Driver and every Executor with `OutOfMemoryError`.',
      ],
      tradeoffs: [
        {
          option: 'Broadcast Hash Join (BHJ)',
          pros: 'Fastest possible join; zero shuffle on the large table.',
          cons: 'Collects small side to Driver RAM; OOMs if table grows unexpectedly.',
          whenToUse: 'Dimension / lookup tables reliably under ~50–100 MB post-filter.',
        },
        {
          option: 'Sort-Merge Join (SMJ)',
          pros: 'Fault-tolerant, spills gracefully to disk, handles petabyte tables.',
          cons: 'Shuffles and sorts both sides; sensitive to key skew.',
          whenToUse: 'Large fact-to-fact joins where neither side fits in memory.',
        },
        {
          option: 'Shuffle Hash Join (SHJ)',
          pros: 'Skips the sort phase of SMJ when one side is moderately small.',
          cons: 'Higher risk of executor OOM if a single hash partition spikes.',
          whenToUse: 'WhenPhoton/AQE selects it for medium skewed-free partitions.',
        },
      ],
      bestPractices: [
        'Always filter and project (`select`) the dimension table *before* joining so its post-filter size shrinks.',
        'Run `ANALYZE TABLE ... COMPUTE STATISTICS` so Catalyst picks optimal join plans automatically.',
        'Never broadcast the right side of a `FULL OUTER` join or left side of a `LEFT OUTER` join—Spark cannot broadcast the preserved outer side.',
        'Inspect `EXPLAIN FORMATTED` and confirm `BroadcastExchange` size matches expectations.',
      ],
      watchOut: 'A `LEFT JOIN` with `broadcast(left_table)` is ignored by Spark because all unmatched left rows must still be preserved.',
      examTip: 'AQE can convert a planned SortMergeJoin into a BroadcastHashJoin at runtime if a filter shrinks one side below the broadcast threshold.',
      kpis: [
        { label: 'SAFE BROADCAST', value: '≤ 100 MB', tone: 'good', note: 'With headroom' },
        { label: 'DRIVER RISK', value: 'OOM if huge', tone: 'bad', note: 'Watch table growth' },
        { label: 'OUTER JOIN RULE', value: 'Build inner side', tone: 'warn', note: 'Exam classic' },
        { label: 'DEFAULT HINT', value: 'AQE Auto', tone: 'good', note: 'Prefer stats over hard hints' },
      ],
      diagram: {
        nodes: [
          { id: 'smj', label: 'Sort-Merge Join', sublabel: 'Exchange + Sort both', shape: 'hexagon', tone: 'amber', x: 245, y: 245, w: 156, h: 36, badge: 'PETABYTE SAFE', badgeTone: 'amber', definition: 'Default workhorse join for two large datasets.', role: 'Scalable join' },
          { id: 'aqe', label: 'AQE Runtime Plan', sublabel: 'Checks filtered bytes', shape: 'diamond', tone: 'lavender', x: 505, y: 245, w: 148, h: 34, badge: 'DYNAMIC', badgeTone: 'lavender', definition: 'Adaptive Query Execution measures actual shuffled bytes after Stage 1 and re-optimizes the join.', role: 'Runtime optimizer' },
          { id: 'bhj2', label: 'BroadcastHashJoin', sublabel: 'Converted live', shape: 'hexagon', tone: 'sage', x: 755, y: 245, w: 152, h: 36, badge: 'AUTO SWITCH', badgeTone: 'sage', definition: 'When filtered data fits under threshold, AQE switches automatically.', role: 'Optimized join' },
        ],
        edges: [
          { id: 'e1', from: 'smj', to: 'aqe', color: 'amber', label: 'actual stats', packets: 2 },
          { id: 'e2', from: 'aqe', to: 'bhj2', color: 'green', label: 'size < threshold', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Fallback physical plan' },
          { color: 'green', label: 'AQE runtime upgrade' },
        ],
      },
    },
  ],
};
