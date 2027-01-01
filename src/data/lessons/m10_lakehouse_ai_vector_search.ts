import { FullLesson } from '../../types/schema';

export const m10LakehouseAiVectorSearch: FullLesson = {
  id: 'm10-l4',
  moduleNumber: '10',
  moduleTitle: 'Large-Scale Lakehouse Systems',
  lessonNumber: 4,
  totalInModule: 4,
  title: 'Lakehouse AI & Vector Search',
  subtitle: 'Keep RAG document embeddings continuously synced with governed Unity Catalog Delta tables using Change Data Feed.',
  duration: '9 min',
  difficulty: 'Advanced',
  examTag: 'Databricks Pro',
  youWillLearn: [
    'How Databricks Vector Search Delta Sync keeps embeddings automatically fresh',
    'Why Change Data Feed (CDF) is required on the source chunk Delta table',
    'How RAG retrieval inherits Unity Catalog permissions and governance',
    'Best practices for chunking, metadata filtering, and evaluating RAG quality',
  ],
  steps: [
    {
      id: 'vector-sync',
      shortTitle: 'Delta Sync RAG',
      stepKind: 'concept',
      headline: 'Turn governed Delta tables into live, auto-updating RAG vector indexes',
      definition:
        '**Mosaic AI Vector Search (Delta Sync Index)** continuously watches a Delta table via **Change Data Feed (CDF)**, automatically embeds newly added or edited document chunks, deletes removed chunks, and serves millisecond similarity search with metadata filters.',
      paragraphs: [
        'Traditional RAG pipelines drift stale fast: PDFs get updated or deleted in SharePoint, while the separate vector database keeps serving outdated answers.',
        'By storing parsed document chunks inside a Unity Catalog Delta table with CDF enabled, the vector index automatically stays 100% synchronized with your governed source of truth.',
      ],
      processSteps: [
        'Ingest raw PDFs/Docs into a **Unity Catalog Volume**.',
        'Parse and chunk text into a Delta table (`knowledge_chunks`) with `delta.enableChangeDataFeed = true`.',
        'Create a **Delta Sync Vector Search Index** linked to an embedding model endpoint.',
        'Query the index from your RAG agent with metadata filters (tenant, region, doc_type).',
      ],
      kpis: [
        { label: 'INDEX SYNC', value: 'Auto via CDF', tone: 'good', note: 'Zero custom sync job' },
        { label: 'QUERY LATENCY', value: '~30–80 ms', tone: 'good', note: 'ANN similarity' },
        { label: 'GOVERNANCE', value: 'UC ACLs', tone: 'good', note: 'Metadata filtered' },
        { label: 'STALE CHUNKS', value: 'Auto-deleted', tone: 'good', note: 'Matches Delta state' },
      ],
      code: {
        language: 'sql',
        title: 'Prepare a Delta chunk table for Vector Search Delta Sync',
        snippet: `CREATE TABLE docs.silver.knowledge_chunks (
  chunk_id STRING NOT NULL,
  doc_id STRING,
  department STRING,
  updated_at TIMESTAMP,
  chunk_text STRING,
  CONSTRAINT pk_chunk PRIMARY KEY (chunk_id)
)
USING DELTA
TBLPROPERTIES ('delta.enableChangeDataFeed' = 'true');`,
      },
      diagram: {
        nodes: [
          { id: 'vol', label: 'UC Volume (PDFs)', sublabel: 'Raw docs & manuals', shape: 'stack', tone: 'amber', x: 120, y: 245, w: 132, h: 32, definition: 'Governed Volume holding raw PDFs, HTML, Markdown, and SOP documents.', role: 'Unstructured source' },
          { id: 'delta', label: 'knowledge_chunks', sublabel: 'Delta + CDF enabled', shape: 'cylinder', tone: 'sage', x: 345, y: 245, w: 146, h: 36, badge: 'CDF ON', badgeTone: 'sage', definition: 'Chunked text table with metadata tags and primary key.', role: 'Governed text table' },
          { id: 'vs', label: 'Vector Search Index', sublabel: 'Delta Sync + ANN', shape: 'hexagon', tone: 'lavender', x: 600, y: 245, w: 158, h: 36, badge: 'AUTO SYNC', badgeTone: 'lavender', definition: 'Automatically computes embeddings for changed CDF rows and deletes tombstoned chunks.', role: 'Semantic index' },
          { id: 'llm', label: 'RAG Agent Endpoint', sublabel: 'Grounded answers', shape: 'block', tone: 'sky', x: 825, y: 245, w: 130, h: 32, definition: 'Retrieves top-k relevant chunks with metadata filters and generates cited responses.', role: 'AI application' },
        ],
        edges: [
          { id: 'e1', from: 'vol', to: 'delta', color: 'amber', label: 'parse + chunk', packets: 2 },
          { id: 'e2', from: 'delta', to: 'vs', color: 'green', label: 'CDF sync', packets: 3 },
          { id: 'e3', from: 'vs', to: 'llm', color: 'purple', label: 'top-k chunks', packets: 3 },
        ],
        legend: [
          { color: 'amber', label: 'Unstructured ingestion' },
          { color: 'green', label: 'Automatic CDF embedding sync' },
          { color: 'purple', label: 'Low-latency RAG retrieval' },
        ],
      },
    },
    {
      id: 'rag-tradeoffs',
      shortTitle: 'Best Practices',
      stepKind: 'best-practice',
      headline: 'Pick Delta Sync vs Direct Vector Access—and chunk thoughtfully',
      paragraphs: [
        'Bad retrieval beats good prompts every time. Invest first in clean chunk boundaries, metadata columns, and automated evaluation datasets.',
      ],
      tradeoffs: [
        {
          option: 'Delta Sync Index (Databricks-managed embeddings)',
          pros: 'Zero embedding ETL code; auto-updates on CDF inserts/updates/deletes.',
          cons: 'Less custom control over batch pre-processing of vectors.',
          whenToUse: '90% of enterprise RAG knowledge bases stored in Delta Lake.',
        },
        {
          option: 'Direct Vector Access Index',
          pros: 'You push precomputed vectors from any custom model via REST API.',
          cons: 'You own sync, retry, and deletion hygiene yourself.',
          whenToUse: 'Ultra-custom external pipelines already generating embeddings elsewhere.',
        },
      ],
      bestPractices: [
        'Keep chunks focused (roughly 300–600 tokens with 10–15% overlap) and preserve section titles inside each chunk.',
        'Store ACL/tenant metadata (`department`, `region`, `classification`) on the chunk table for secure filtered retrieval.',
        'Use **Hybrid Search** (dense vectors + BM25 keyword search) for IDs, part numbers, and SQL identifiers.',
        'Evaluate retrieval recall and groundedness using MLflow Evaluation before promoting prompt or chunk changes.',
      ],
      examTip: 'Always remember: Vector Search **Delta Sync** requires `delta.enableChangeDataFeed = true` on the source Delta table.',
      kpis: [
        { label: 'CHUNK SIZE', value: '300–600 tok', tone: 'good', note: '10–15% overlap' },
        { label: 'SEARCH MODE', value: 'Hybrid ANN+BM25', tone: 'good', note: 'Better for IDs' },
        { label: 'EVALUATION', value: 'MLflow Eval', tone: 'good', note: 'Track recall@k' },
        { label: 'COST CONTROL', value: 'Triggered sync', tone: 'default', note: 'Vs continuous' },
      ],
      diagram: {
        nodes: [
          { id: 'q', label: 'User Query', sublabel: '+ user ACL filter', shape: 'block', tone: 'sky', x: 165, y: 245, w: 142, h: 32, definition: 'Natural language question paired with caller authorization metadata.', role: 'Input prompt' },
          { id: 'hyb', label: 'Hybrid Retrieval', sublabel: 'Vector + BM25 + filter', shape: 'hexagon', tone: 'lavender', x: 465, y: 245, w: 158, h: 34, badge: 'TOP-K CITED', badgeTone: 'lavender', definition: 'Combines semantic similarity with exact keyword matching scoped by metadata filters.', role: 'Retriever' },
          { id: 'eval', label: 'MLflow Trace & Eval', sublabel: 'Groundedness check', shape: 'diamond', tone: 'sage', x: 750, y: 245, w: 148, h: 34, definition: 'Logs latency, retrieved chunks, and hallucination checks for continuous improvement.', role: 'Quality loop' },
        ],
        edges: [
          { id: 'e1', from: 'q', to: 'hyb', color: 'blue', packets: 2 },
          { id: 'e2', from: 'hyb', to: 'eval', color: 'green', label: 'cited answer', packets: 3 },
        ],
        legend: [
          { color: 'blue', label: 'Query + ACL context' },
          { color: 'green', label: 'Evaluated grounded output' },
        ],
      },
    },
  ],
};
