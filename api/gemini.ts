import { GoogleGenAI } from '@google/genai';

const MODEL = 'gemini-2.5-flash';

interface ProxyRequestBody {
  model?: string;
  prompt?: string;
  responseMimeType?: string;
  responseSchema?: unknown;
}

export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method not allowed' });
    return;
  }

  const serverKey = process.env.GEMINI_API_KEY;
  if (!serverKey) {
    res.status(503).json({
      error:
        'Server GEMINI_API_KEY is not configured. Paste your own Gemini API key in the top bar or set GEMINI_API_KEY in Vercel Environment Variables.',
    });
    return;
  }

  try {
    const body: ProxyRequestBody =
      typeof req.body === 'string' ? JSON.parse(req.body) : req.body ?? {};
    const prompt = body.prompt?.trim();
    if (!prompt) {
      res.status(400).json({ error: 'Missing prompt' });
      return;
    }

    const ai = new GoogleGenAI({ apiKey: serverKey });
    const config: Record<string, unknown> = {};
    if (body.responseMimeType) {
      config.responseMimeType = body.responseMimeType;
    }
    if (body.responseSchema) {
      config.responseSchema = body.responseSchema;
    }

    const response = await ai.models.generateContent({
      model: body.model || MODEL,
      contents: prompt,
      ...(Object.keys(config).length > 0 ? { config } : {}),
    });

    res.status(200).json({ text: response.text ?? '' });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Gemini request failed';
    res.status(500).json({ error: message });
  }
}
