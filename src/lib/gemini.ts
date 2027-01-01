import { GoogleGenAI } from '@google/genai';

const LOCAL_KEY_STORAGE = 'lakehouse_gemini_api_key_v1';
const MODEL_NAME = 'gemini-2.5-flash';

export interface GeminiChatMessage {
  role: 'user' | 'model';
  content: string;
}

export interface AiStatus {
  configured: boolean;
  source: 'server' | 'browser' | 'none';
}

export function getSavedApiKey(): string {
  try {
    return window.localStorage.getItem(LOCAL_KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

export function saveApiKey(key: string): void {
  try {
    const trimmed = key.trim();
    if (trimmed) {
      window.localStorage.setItem(LOCAL_KEY_STORAGE, trimmed);
    } else {
      window.localStorage.removeItem(LOCAL_KEY_STORAGE);
    }
  } catch {
    // Ignore storage errors
  }
}

/**
 * Checks the secure Vercel serverless proxy (/api/ai) first so GEMINI_API_KEY
 * stays 100% server-side in production. Falls back to optional local key only
 * when running static local dev without Vercel Functions.
 */
export async function checkAiStatus(): Promise<AiStatus> {
  try {
    const res = await fetch('/api/ai', { method: 'GET', cache: 'no-store' });
    const ct = res.headers.get('content-type') ?? '';
    if (res.ok && ct.includes('application/json')) {
      const data = (await res.json()) as { configured?: boolean };
      if (data.configured) {
        return { configured: true, source: 'server' };
      }
    }
  } catch {
    // /api/ai unavailable (e.g., plain local vite dev)
  }

  if (getSavedApiKey()) {
    return { configured: true, source: 'browser' };
  }
  return { configured: false, source: 'none' };
}

const LOCAL_SYSTEM_INSTRUCTION = `You are a Senior Data Engineer and Principal Databricks Architect mentoring a learner inside "Lakehouse to Scale".

Teaching style:
- Start with a crisp plain-English **Analogy** when explaining concepts.
- Format cleanly in Markdown (headings, tables for trade-offs, fenced code blocks with language tags).
- Ground examples in the Databricks Lakehouse stack (Spark, Photon, Delta Lake, Liquid Clustering, Auto Loader, Lakeflow/DLT, DABs, dbt, Unity Catalog, System Tables, Vector Search).
- Include common beginner mistakes and production best practices.`;

export async function geminiChat(
  messages: GeminiChatMessage[],
  lessonContext?: string
): Promise<string> {
  // 1. Primary secure path: Vercel Serverless Function (/api/ai) using process.env.GEMINI_API_KEY
  try {
    const res = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      cache: 'no-store',
      body: JSON.stringify({ messages, lessonContext }),
    });
    const ct = res.headers.get('content-type') ?? '';
    if (ct.includes('application/json')) {
      const data = (await res.json()) as { reply?: string; error?: string };
      if (res.ok && data.reply) {
        return data.reply;
      }
      // If server returned an explicit API error (rate limit, validation, key missing)
      if (res.status === 429 || res.status === 400 || res.status === 403 || res.status === 502) {
        return `### Could Not Complete Request\n\n${data.error ?? 'Unexpected server error.'}`;
      }
      // 503 means server key not set; allow optional local browser key fallback below
    }
  } catch {
    // Fall through to optional local key fallback when running offline/static dev
  }

  // 2. Optional browser-local fallback (never bundled at build time)
  const localKey = getSavedApiKey();
  if (!localKey) {
    return `### API Key Not Configured

For **secure Vercel deployment**:
1. Open your Vercel project → **Settings → Environment Variables**.
2. Add \`GEMINI_API_KEY\` (do **not** use \`VITE_GEMINI_API_KEY\`, so your key stays strictly server-side!).
3. Redeploy.

*Running locally with \`npm run dev\`?* Click **Key Settings** above to store a temporary browser-only key in \`localStorage\`, or run \`vercel dev\`.`;
  }

  try {
    const client = new GoogleGenAI({ apiKey: localKey });
    const response = await client.models.generateContent({
      model: MODEL_NAME,
      contents: messages.map((m) => ({
        role: m.role,
        parts: [{ text: m.content }],
      })),
      config: {
        systemInstruction: lessonContext
          ? `${LOCAL_SYSTEM_INSTRUCTION}\n\nCurrent learner context: ${lessonContext}`
          : LOCAL_SYSTEM_INSTRUCTION,
        temperature: 0.3,
        maxOutputTokens: 1600,
      },
    });
    return response.text?.trim() || 'No response returned. Please try again.';
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return `### Could Not Reach Gemini\n\n\`${msg}\`\n\nDouble-check your key, network connection, or quota limit.`;
  }
}
