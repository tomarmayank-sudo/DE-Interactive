import { GoogleGenAI } from '@google/genai';

interface IncomingMessage {
  role: 'user' | 'model';
  content: string;
}

interface ServerlessReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface ServerlessRes {
  setHeader: (name: string, value: string) => void;
  status: (code: number) => ServerlessRes;
  json: (payload: unknown) => void;
  end: () => void;
}

const MODEL_NAME = 'gemini-2.5-flash';
const MAX_MESSAGES = 20;
const MAX_MSG_CHARS = 4000;
const MAX_CONTEXT_CHARS = 300;
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 25;

// Best-effort in-memory sliding counter for warm serverless instances
const ipHits = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = ipHits.get(ip);
  if (!entry || now > entry.resetAt) {
    ipHits.set(ip, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return true;
  }
  if (entry.count >= RATE_LIMIT_MAX) return false;
  entry.count += 1;
  return true;
}

function getClientIp(req: ServerlessReq): string {
  const forwarded = req.headers?.['x-forwarded-for'];
  const raw = Array.isArray(forwarded) ? forwarded[0] : forwarded;
  return (raw ?? 'unknown').split(',')[0].trim();
}

function sanitizeMessages(raw: unknown): IncomingMessage[] | null {
  if (!Array.isArray(raw) || raw.length === 0 || raw.length > MAX_MESSAGES) {
    return null;
  }
  const clean: IncomingMessage[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') return null;
    const { role, content } = item as { role?: unknown; content?: unknown };
    if (role !== 'user' && role !== 'model') return null;
    if (typeof content !== 'string') return null;
    const trimmed = content.trim();
    if (!trimmed || trimmed.length > MAX_MSG_CHARS) return null;
    clean.push({ role, content: trimmed });
  }
  return clean;
}

const SYSTEM_INSTRUCTION = `You are a Senior Data Engineer and Principal Databricks Architect mentoring a learner inside "Lakehouse to Scale".

Teaching style:
- Start with a crisp, plain-English **Analogy** or 1-sentence intuition if the user asks to understand a concept.
- Explain step by step with zero unexplained jargon.
- Format cleanly in Markdown using concise headings (## / ###), Markdown tables for trade-offs, and fenced code blocks with language tags (\`\`\`sql, \`\`\`python, \`\`\`yaml, \`\`\`bash).
- Ground examples in the Databricks Lakehouse stack (Spark, Photon, Delta Lake, Liquid Clustering, Deletion Vectors, UniForm, Auto Loader, Structured Streaming, Lakeflow/DLT, Lakeflow Jobs, DABs, dbt-databricks, Unity Catalog, System Tables, Vector Search).
- Highlight common beginner mistakes and production best practices.`;

export default async function handler(req: ServerlessReq, res: ServerlessRes) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('X-Content-Type-Options', 'nosniff');

  const apiKey = process.env.GEMINI_API_KEY;

  if (req.method === 'GET') {
    const configured = Boolean(apiKey && apiKey.trim() && apiKey !== 'YOUR_GEMINI_API_KEY_HERE');
    return res.status(200).json({ configured, mode: 'server' });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  // Basic same-origin check when Origin header is present
  const originHeader = req.headers?.['origin'];
  const hostHeader = req.headers?.['host'];
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  if (origin && host) {
    try {
      const originHost = new URL(origin).host;
      if (originHost !== host) {
        return res.status(403).json({ error: 'Forbidden origin' });
      }
    } catch {
      return res.status(400).json({ error: 'Invalid origin header' });
    }
  }

  if (!checkRateLimit(getClientIp(req))) {
    return res.status(429).json({ error: 'Too many requests. Please wait a minute and retry.' });
  }

  if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
    return res.status(503).json({
      error: 'GEMINI_API_KEY is not configured on the server.',
    });
  }

  const body =
    typeof req.body === 'string'
      ? (() => {
          try {
            return JSON.parse(req.body) as Record<string, unknown>;
          } catch {
            return null;
          }
        })()
      : (req.body as Record<string, unknown> | null);

  if (!body || typeof body !== 'object') {
    return res.status(400).json({ error: 'Invalid JSON request body.' });
  }

  const messages = sanitizeMessages(body.messages);
  if (!messages) {
    return res.status(400).json({ error: 'Invalid messages payload.' });
  }

  const rawContext = typeof body.lessonContext === 'string' ? body.lessonContext.trim() : '';
  const lessonContext = rawContext.slice(0, MAX_CONTEXT_CHARS);

  try {
    const client = new GoogleGenAI({ apiKey });
    const contents = messages.map((m) => ({
      role: m.role,
      parts: [{ text: m.content }],
    }));

    const response = await client.models.generateContent({
      model: MODEL_NAME,
      contents,
      config: {
        systemInstruction: lessonContext
          ? `${SYSTEM_INSTRUCTION}\n\nCurrent learner context: ${lessonContext}`
          : SYSTEM_INSTRUCTION,
        temperature: 0.3,
        maxOutputTokens: 1600,
      },
    });

    const text = response.text?.trim() || 'No response returned. Please try rephrasing your question.';
    return res.status(200).json({ reply: text });
  } catch {
    // Do not leak upstream stack traces or secret details to clients
    return res.status(502).json({
      error: 'Unable to reach Gemini right now. Check server API key configuration and quota.',
    });
  }
}
