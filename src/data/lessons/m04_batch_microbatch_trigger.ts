import { FullLesson } from '../../types/schema';

export const m04BatchMicroBatchTrigger: FullLesson = {
  id: 'm04-l1',
  moduleNumber: '04',
  moduleTitle: 'Ingestion & Streaming',
  lessonNumber: 1,
  totalInModule: 4,
  title: 'Batch, Micro-Batch & Trigger Modes',
  subtitle: 'Choosing between continuous streaming, processingTime, and availableNow.',
  duration: '7 min',
  difficulty: 'Beginner',
  examTag: 'Databricks Associate',
  youWillLearn: [
    'How availableNow bridges batch cost and streaming state',
    'Why Trigger.Once is deprecated in favor of availableNow',
    'How low latency trades off DBU cost',
    'When to use each trigger mode',
  ],
  steps: [
    {
      id: 'batch-mode',
      shortTitle: 'Batch Mode',
      headline: 'Batch jobs process bounded data and terminate.',
      paragraphs: [
        'Batch reads a finite dataset, processes it, and stops.',
        'No streaming state, no checkpoints—simplest and cheapest for finite data.',
      ],
      keyInsight: 'Batch is for finite data; streaming is for unbounded data.',
      kpis: [
        { label: 'DATA', value: 'Bounded', tone: 'good', note: 'Finite' },
        { label: 'STATE', value: 'None', tone: 'good', note: 'No checkpoint' },
        { label: 'COST', value: 'Lowest', tone: 'good', note: 'No idle' },
        { label: 'LATENCY', value: 'Hours', tone: 'default', note: 'Scheduled' },
      ],
      code: {
        language: 'python',
        title: 'Batch write',
        snippet: `df.write.format('delta').mode('append').saveAsTable('sales.bronze.orders')`,
      },
      diagram: {
        nodes: [
          { id: 'source', label: 'Source', sublabel: 'Bounded data', shape: 'cylinder', tone: 'sky', x: 185, y: 245, w: 140, h: 34, badge: 'FINITE', badgeTone: 'sage', definition: 'Batch reads from a bounded source.', description: 'All data is available at job start.', codeExamples: [], alternatives: [], relatedConcepts: ['bounded', 'batch'] },
          { id: 'process', label: 'Process', sublabel: 'All at once', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'COMPLETE', badgeTone: 'sage', definition: 'Process entire dataset in one job.', description: 'No incremental state or checkpoints needed.', codeExamples: [], alternatives: [], relatedConcepts: ['process all', 'one job'] },
          { id: 'terminate', label: 'Terminate', sublabel: 'Job complete', shape: 'stack', tone: 'sage', x: 745, y: 245, w: 135, h: 34, badge: 'STOPPED', badgeTone: 'sage', definition: 'Job stops after processing all data.', description: 'No idle compute—costs only for active runtime.', codeExamples: [], alternatives: [], relatedConcepts: ['terminate', 'no idle'] },
        ],
        edges: [
          { id:'e1', from:'source', to:'process', color:'blue', packets:3 },
          { id:'e2', from:'process', to:'terminate', color:'green', packets:3 },
        ],
        legend: [
          { color:'blue', label:'Read bounded' },
          { color:'green', label:'Complete & stop' },
        ],
      },
    },
    {
      id: 'available-now',
      shortTitle: 'availableNow Trigger',
      headline: 'availableNow processes all available data then stops.',
      paragraphs: [
        'availableNow is a streaming trigger that processes all currently available data and terminates.',
        'It bridges batch cost (no idle) with streaming semantics (checkpoints, schema evolution).',
      ],
      keyInsight: 'Use availableNow for cost-efficient incremental batch processing.',
      kpis: [
        { label: 'LATENCY', value: 'Minutes', tone: 'default', note: 'Trigger-based' },
        { label: 'COST', value: 'Batch rates', tone: 'good', note: 'No idle' },
        { label: 'STATE', value: 'Checkpointed', tone: 'default', note: 'Streaming state' },
        { label: 'IDLE', value: 'None', tone: 'good', note: 'Stops after run' },
      ],
      code: {
        language: 'python',
        title: 'availableNow trigger',
        snippet: `(df.writeStream
   .option("checkpointLocation", "/Volumes/ops/chk/orders")
   .trigger(availableNow=True)
   .toTable("sales.bronze.orders"))`,
      },
      diagram: {
        nodes: [
          { id: 'stream', label: 'Streaming Source', sublabel: 'New files', shape: 'cylinder', tone: 'sky', x: 185, y: 160, w: 140, h: 34, badge: 'INCREMENTAL', badgeTone: 'sage', definition: 'Streaming source produces new data over time.', description: 'availableNow processes what is currently available.', codeExamples: [], alternatives: [], relatedConcepts: ['streaming source', 'incremental'] },
          { id: 'available-now', label: 'availableNow', sublabel: 'Process all + stop', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'BATCH-LIKE', badgeTone: 'sage', definition: 'availableNow processes all available data then terminates.', description: 'Combines streaming semantics with batch cost model.', codeExamples: [{ language:'python', title:'Trigger', snippet:'.trigger(availableNow=True)', note:'Process then stop' }], alternatives: [{ title:'processingTime', whenToUse:'Continuous low latency', tradeOff:'Idle compute cost' }], relatedConcepts: ['available-now', 'trigger'] },
          { id: 'checkpoint', label: 'Checkpoint', sublabel: 'Streaming state', shape: 'stack', tone: 'lavender', x: 745, y: 160, w: 135, h: 32, badge: 'SAVED', badgeTone: 'lavender', definition: 'Checkpoint tracks progress for fault tolerance.', description: 'Streaming state is preserved even though job stops.', codeExamples: [], alternatives: [], relatedConcepts: ['checkpoint', 'streaming state'] },
        ],
        edges: [
          { id:'e1', from:'stream', to:'available-now', color:'blue', packets:3 },
          { id:'e2', from:'available-now', to:'checkpoint', color:'green', packets:2 },
        ],
        legend: [
          { color:'blue', label:'New data' },
          { color:'green', label:'Process + checkpoint' },
        ],
      },
    },
    {
      id: 'processing-time',
      shortTitle: 'processingTime Trigger',
      headline: 'processingTime runs micro-batches at fixed intervals.',
      paragraphs: [
        'processingTime triggers micro-batches every N seconds.',
        'Low latency but pays for idle compute between triggers.',
      ],
      keyInsight: 'processingTime is for low-latency needs—costs more than availableNow.',
      kpis: [
        { label: 'LATENCY', value: 'Seconds', tone: 'default', note: 'Fixed interval' },
        { label: 'COST', value: 'Higher', tone: 'warn', note: 'Idle compute' },
        { label: 'TRIGGER', value: 'Every N seconds', tone: 'default', note: 'Fixed' },
        { label: 'USE CASE', value: 'Dashboards, alerts', tone: 'default', note: 'Low latency' },
      ],
      code: {
        language: 'python',
        title: 'processingTime trigger',
        snippet: `(df.writeStream
   .trigger(processingTime='10 seconds')
   .toTable('sales.bronze.orders'))`,
      },
      diagram: {
        nodes: [
          { id: 'timer', label: 'Timer', sublabel: 'Every 10 seconds', shape: 'block', tone: 'amber', x: 185, y: 160, w: 140, h: 34, badge: 'FIRED', badgeTone: 'amber', definition: 'Timer fires micro-batches at fixed intervals.', description: 'Regardless of data availability—idle compute between triggers.', codeExamples: [], alternatives: [{ title:'availableNow', whenToUse:'Cost-sensitive', tradeOff:'Higher latency' }], relatedConcepts: ['timer', 'fixed interval'] },
          { id: 'micro-batch', label: 'Micro-Batch', sublabel: 'Process available', shape: 'hexagon', tone: 'sage', x: 475, y: 245, w: 150, h: 36, badge: 'RUNNING', badgeTone: 'sage', definition: 'Each trigger processes available data in a micro-batch.', description: 'Small batches run frequently for low latency.', codeExamples: [], alternatives: [], relatedConcepts: ['micro-batch', 'frequent'] },
          { id: 'idle', label: 'Idle Compute', sublabel: 'Waiting for next trigger', shape: 'stack', tone: 'coral', x: 745, y: 245, w: 135, h: 34, badge: 'PAYING', badgeTone: 'coral', definition: 'Compute sits idle between triggers.', description: 'You pay for idle time—higher cost than availableNow.', codeExamples: [], alternatives: [], relatedConcepts: ['idle compute', 'cost'] },
        ],
        edges: [
          { id:'e1', from:'timer', to:'micro-batch', color:'blue', packets:3 },
          { id:'e2', from:'micro-batch', to:'idle', color:'red', packets:1 },
        ],
        legend: [
          { color:'blue', label:'Trigger' },
          { color:'red', label:'Idle cost' },
        ],
      },
    },
  ],
};
