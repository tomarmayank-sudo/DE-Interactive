import { GoogleGenAI } from '@google/genai';

let ai: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI | null {
  if (ai) return ai;
  const apiKey = import.meta.env.VITE_GEMINI_API_KEY || import.meta.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  try {
    ai = new GoogleGenAI({ apiKey });
    return ai;
  } catch {
    return null;
  }
}

export interface GeminiChatMessage {
  role: 'user' | 'model';
  content: string;
}

export async function geminiChat(messages: GeminiChatMessage[]): Promise<string> {
  const client = getGemini();
  if (!client) {
    return 'AI assistant is not available. Please configure GEMINI_API_KEY in .env.local';
  }
  try {
    const history = messages.slice(0, -1).map((m) => ({
      role: m.role === 'user' ? 'user' : 'model',
      parts: [{ text: m.content }],
    }));
    const last = messages[messages.length - 1];
    const response = await client.models.generateContentStream({
      model: 'gemini-3.5-flash-lite',
      contents: last.role === 'user' ? [{ text: last.content }] : [{ text: last.content }],
      config: {
        systemInstruction: `You are a Data Engineering expert assistant for a Lakehouse learning app. 
        Users are viewing interactive isometric diagrams of data engineering architectures (Spark, Delta Lake, Unity Catalog, etc.).
        Explain concepts clearly, concisely, and technically accurate. Use formatting like bullet points and code blocks.
        Focus on: definitions, how things work, best practices, common pitfalls, and code examples.
        Keep responses under 200 words unless asked for more detail.`,
        temperature: 0.3,
        maxOutputTokens: 500,
      },
    });
    let text = '';
    for await (const chunk of response) {
      text += chunk.text ?? '';
    }
    return text;
  } catch (err: any) {
    console.error('Gemini error:', err);
    return `AI error: ${err?.message ?? 'Unknown error'}`;
  }
}

export async function explainComponent(nodeLabel: string, nodeDef?: string, context?: string): Promise<string> {
  const client = getGemini();
  if (!client) {
    return 'AI assistant not configured. Add GEMINI_API_KEY to .env.local';
  }
  try {
    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Explain this data engineering component: "${nodeLabel}". 
${nodeDef ? `Definition: ${nodeDef}` : ''}
${context ? `Context: ${context}` : ''}
Provide: 1) What it is, 2) What it does, 3) When to use it, 4) A code example, 5) Common pitfalls.
Keep it concise but technical. Use markdown.`,
            },
          ],
        },
      ],
      config: {
        temperature: 0.3,
        maxOutputTokens: 600,
      },
    });
    return response.text ?? 'No explanation available.';
  } catch (err: any) {
    console.error('Gemini explain error:', err);
    return `AI error: ${err?.message ?? 'Unknown error'}`;
  }
}

export async function generateCodeExample(component: string, language: 'sql' | 'python' | 'yaml' | 'json' = 'python'): Promise<string> {
  const client = getGemini();
  if (!client) return 'AI not configured.';
  try {
    const response = await client.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: `Write a ${language} code example for: ${component}. 
Include inline comments explaining each line. Keep it production-ready and concise.
Return only the code block, no extra text.`,
            },
          ],
        },
      ],
      config: {
        temperature: 0.2,
        maxOutputTokens: 400,
      },
    });
    return response.text ?? '// No code generated.';
  } catch (err: any) {
    return `// AI error: ${err?.message ?? 'Unknown'}`;
  }
}
