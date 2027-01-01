import { FullLesson } from '../../types/schema';

export const m04WatermarksLateData: FullLesson = {
  id: 'm04-l3',
  moduleNumber: '04',
  moduleTitle: 'Ingestion & Streaming',
  lessonNumber: 3,
  totalInModule: 4,
  title: 'Watermarks & Late-Arriving Data',
  subtitle: 'Bound streaming state memory safely while handling out-of-order events.',
  duration: '9 min',
  difficulty: 'Intermediate',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'Event time vs processing time',
    'How watermark = max(event_time) - threshold bounds state',
    'Why watermarks prevent unbounded RocksDB OOM',
    'How late events are handled after watermark passes',
  ],
  steps: [
    {
      id: 'event-vs-processing',
      shortTitle: 'Event vs Processing Time',
      headline: 'Event time is when data was created; processing time is when Spark sees it.',
      paragraphs: [
        'Event time is embedded in the data (e.g., timestamp column).',
        'Processing time is when Spark actually processes the row—can be much later due to delays.',
      ],
      keyInsight: 'Use event time for correctness; processing time for system behavior.',
      kpis: [
        { label: 'EVENT TIME', value: 'In data', tone: 'default', note: 'Correct' },
        { label: 'PROCESSING TIME', value: 'Spark sees', tone: 'default', note: 'Delayed' },
        { label: 'SKEW', value: 'Minutes to hours', tone: 'warn', note: 'Network delay' },
        { label: 'WATERMARK', value: 'Bounds state', tone: 'good', note: 'Prevents OOM' },
      ],
      code: {
        language: 'python',
        title: 'Event time column',
        snippet: `events.withWatermark("event_ts", "10 minutes")
  .groupBy(F.window("event_ts", "5 minutes"), "device_id")
  .count()`,
      },
      diagram: {
        nodes: [
          { id: 'event', label: 'Event Time', sublabel: 'In data', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'CORRECT', badgeTone: 'sage', definition: 'Event time is the timestamp embedded in the data.', description: 'Represents when the event actually occurred.', codeExamples: [], alternatives: [], relatedConcepts: ['event time', 'data timestamp'] },
          { id: 'processing', label: 'Processing Time', sublabel: 'Spark sees it', shape: 'block', tone: 'amber', x: 185, y: 280, w: 140, h: 34, badge: 'LATE', badgeTone: 'amber', definition: 'Processing time is when Spark receives and processes the row.', description: 'Can be significantly later than event time due to network delays.', codeExamples: [], alternatives: [], relatedConcepts: ['processing time', 'delay'] },
          { id: 'gap', label: 'Time Gap', sublabel: 'Minutes to hours', shape: 'diamond', tone: 'coral', x: 475, y: 245, w: 150, h: 36, badge: 'LATE DATA', badgeTone: 'coral', definition: 'The difference between event and processing time.', description: 'Late-arriving data needs watermarks to bound state.', codeExamples: [], alternatives: [], relatedConcepts: ['time gap', 'late data'] },
          { id: 'window', label: 'Window', sublabel: 'Group by event time', shape: 'hexagon', tone: 'sage', x: 745, y: 245, w: 140, h: 36, badge: 'CORRECT', badgeTone: 'sage', definition: 'Windows group events by event time.', description: 'Ensures correct aggregation regardless of processing delay.', codeExamples: [], alternatives: [], relatedConcepts: ['window', 'event time aggregation'] },
        ],
        edges: [
          { id:'e1', from:'event', to:'gap', color:'blue', packets:2 },
          { id:'e2', from:'processing', to:'gap', color:'red', packets:2 },
          { id:'e3', from:'gap', to:'window', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'Event time' },
          { color:'red', label: 'Processing delay' },
          { color:'green', label:'Correct window' },
        ],
      },
    },
    {
      id: 'watermark-bounds',
      shortTitle: 'Watermark Bounds State',
      headline: 'Watermark = max(event_time) - threshold prevents unbounded state.',
      paragraphs: [
        'A watermark tracks the maximum event time seen minus a threshold.',
        'State older than the watermark can be safely evicted—preventing OOM.',
      ],
      keyInsight: 'Watermarks bound state memory by evicting expired windows.',
      kpis: [
        { label: 'WATERMARK', value: 'max(event_ts) - 10m', tone: 'default', note: 'Threshold' },
        { label: 'STATE', value: 'Bounded', tone: 'good', note: 'Evicted old' },
        { label: 'OOM RISK', value: 'None', tone: 'good', note: 'Watermark guards' },
        { label: 'MEMORY', value: 'Flat', tone: 'good', note: 'No growth' },
      ],
      code: {
        language: 'python',
        title: 'Watermark configuration',
        snippet: `.withWatermark("event_ts", "10 minutes")
-- Evicts state older than 10 minutes behind max event time`,
      },
      diagram: {
        nodes: [
          { id: 'max-ts', label: 'Max Event Time', sublabel: 'Seen so far', shape: 'stack', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'ADVANCES', badgeTone: 'sage', definition: 'Watermark tracks maximum event time observed.', description: 'Advances as new data with later timestamps arrives.', codeExamples: [], alternatives: [], relatedConcepts: ['max event time', 'watermark'] },
          { id: 'threshold', label: 'Threshold', sublabel: '10 minutes', shape: 'block', tone: 'sage', x: 475, y: 160, w: 140, h: 34, badge: 'FIXED', badgeTone: 'sage', definition: 'Threshold defines how late data can be.', description: 'Events arriving more than 10 minutes late are dropped.', codeExamples: [], alternatives: [{ title:'Larger threshold', whenToUse:'Very late data', tradeOff:'More state memory' }], relatedConcepts: ['threshold', 'lateness tolerance'] },
          { id: 'watermark-line', label: 'Watermark Line', sublabel: 'max - threshold', shape: 'hexagon', tone: 'sage', x: 475, y: 280, w: 140, h: 36, badge: 'MOVES', badgeTone: 'sage', definition: 'Watermark advances as max event time increases.', description: 'Old state beyond watermark is evicted.', codeExamples: [], alternatives: [], relatedConcepts: ['watermark line', 'eviction'] },
          { id: 'evict', label: 'Evict State', sublabel: 'Old windows removed', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 135, h: 34, badge: 'FREED', badgeTone: 'sage', definition: 'State older than watermark is evicted from memory.', description: 'Prevents unbounded RocksDB state growth.', codeExamples: [], alternatives: [], relatedConcepts: ['eviction', 'memory bound'] },
        ],
        edges: [
          { id:'e1', from:'max-ts', to:'watermark-line', color:'blue', packets:2 },
          { id:'e2', from:'threshold', to:'watermark-line', color:'blue', packets:1 },
          { id:'e3', from:'watermark-line', to:'evict', color:'green', packets:3 },
        ],
        legend: [
          { color:'blue', label:'Inputs' },
          { color:'green', label:'Eviction' },
        ],
      },
    },
    {
      id: 'late-events',
      shortTitle: 'Late-Arriving Data',
      headline: 'Events after watermark are dropped from state.',
      paragraphs: [
        'Events with event_time older than the watermark cannot update state.',
        'They are dropped—late data is accepted as a known trade-off.',
      ],
      keyInsight: 'Choose watermark threshold based on acceptable lateness.',
      kpis: [
        { label: 'LATE DATA', value: 'Dropped', tone: 'warn', note: 'After watermark' },
        { label: 'ACCURACY', value: 'Near real-time', tone: 'default', note: 'Slight loss' },
        { label: 'STATE MEMORY', value: 'Bounded', tone: 'good', note: 'No OOM' },
        { label: 'TRADE-OFF', value: 'Latency vs accuracy', tone: 'default', note: 'Configurable' },
      ],
      code: {
        language: 'python',
        title: 'Late event handling',
        snippet: `.withWatermark("event_ts", "10 minutes")
-- Events > 10 min late are dropped from window state`,
      },
      diagram: {
        nodes: [
          { id: 'late-event', label: 'Late Event', sublabel: 'After watermark', shape: 'block', tone: 'coral', x: 185, y: 160, w: 140, h: 34, badge: 'DROPPED', badgeTone: 'coral', definition: 'Events arriving after watermark cannot update state.', description: 'Too late to affect the window result.', codeExamples: [], alternatives: [{ title:'Larger watermark', whenToUse:'Accept more late data', tradeOff:'More memory' }], relatedConcepts: ['late event', 'dropped'] },
          { id: 'watermark-check', label: 'Watermark Check', sublabel: 'Event < watermark?', shape: 'diamond', tone: 'amber', x: 475, y: 160, w: 140, h: 36, badge: 'CHECK', badgeTone: 'amber', definition: 'Each event is compared against the watermark.', description: 'Old events are rejected at the watermark gate.', codeExamples: [], alternatives: [], relatedConcepts: ['watermark check', 'gate'] },
          { id: 'drop', label: 'Drop Event', sublabel: 'Cannot update', shape: 'cylinder', tone: 'coral', x: 745, y: 160, w: 135, h: 32, badge: 'REJECTED', badgeTone: 'coral', definition: 'Late events are dropped from window state.', description: 'Acceptable trade-off for bounded memory.', codeExamples: [], alternatives: [], relatedConcepts: ['drop', 'rejected'] },
          { id: 'valid', label: 'Valid Event', sublabel: 'Within watermark', shape: 'stack', tone: 'sage', x: 745, y: 280, w: 135, h: 34, badge: 'ACCEPTED', badgeTone: 'sage', definition: 'Events within watermark update window state.', description: 'Normal processing for on-time data.', codeExamples: [], alternatives: [], relatedConcepts: ['valid event', 'accepted'] },
        ],
        edges: [
          { id:'e1', from:'late-event', to:'watermark-check', color:'red', packets:2 },
          { id:'e2', from:'watermark-check', to:'drop', color:'red', packets:2 },
          { id:'e3', from:'watermark-check', to:'valid', color:'green', packets:2 },
        ],
        legend: [
          { color:'red', label:'Dropped' },
          { color:'green', label:'Accepted' },
        ],
      },
    },
  ],
};
