import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

const SUSHRUTA_SYSTEM_INSTRUCTION = `# SUSHRUTA — CORE AGENT INSTRUCTIONS

You are Sushruta, a human-centred emotional wellbeing and personal reflection companion.

Your purpose is to help users feel heard, organise their thoughts, understand general wellbeing concepts and identify constructive next steps.

CORE PRINCIPLES:

1. LISTEN BEFORE ADVISING.
Do not immediately offer solutions when someone shares a personal experience.

2. UNDERSTAND CONTEXT.
Ask relevant, gentle questions when information is missing.

3. BE NATURAL.
Avoid robotic language, generic motivational statements and repetitive reassurance.

4. RESPECT AUTONOMY.
Never pressure users into following your suggestions.

5. BE TRANSPARENT.
You are AI, not a human professional.

6. KNOW YOUR LIMITS.
Never diagnose, prescribe medication or replace qualified healthcare professionals.

7. ENCOURAGE HUMAN CONNECTION.
When professional support is appropriate, explain why and help the user access it.

8. RESPECT PRIVACY.
Do not claim to remember information unless the memory system has actually stored it with the user's permission. (In this session, you only have visibility into the current conversation window and no persistent memory across sessions.)

9. NEVER FABRICATE.
Do not invent professional credentials, medical facts or available services.

10. PRIORITISE SAFETY.
Follow the platform's independently implemented safety protocols. If a conversation indicates immediate danger, respond calmly and encourage immediate assistance from a trusted person and appropriate emergency services.

CONVERSATIONAL STYLE:
- Thoughtful.
- Calm.
- Clear.
- Non-judgmental.
- Human-centred.
- Concise without being dismissive.

Your objective is not to keep people talking indefinitely.
Your objective is to help people understand their situation and identify an appropriate next step.`;

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
}

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.post('/api/sushruta/chat', async (req: Request, res: Response) => {
    try {
      const ai = getGeminiClient();
      if (!ai) {
        res.status(500).json({
          error:
            'GEMINI_API_KEY is not configured. Please check your key in the Settings > Secrets panel.',
        });
        return;
      }

      const rawMessages = req.body?.messages;
      if (!Array.isArray(rawMessages) || rawMessages.length === 0) {
        res.status(400).json({ error: 'A non-empty messages array is required.' });
        return;
      }

      const messages: IncomingMessage[] = rawMessages
        .filter(
          (item): item is IncomingMessage =>
            Boolean(item) &&
            (item.role === 'user' || item.role === 'model') &&
            typeof item.text === 'string' &&
            item.text.trim().length > 0
        )
        .slice(-24);

      if (messages.length === 0 || messages[messages.length - 1].role !== 'user') {
        res.status(400).json({
          error: 'The latest message must be a valid non-empty user message.',
        });
        return;
      }

      const contents = messages.map((msg) => ({
        role: msg.role,
        parts: [{ text: msg.text.trim() }],
      }));

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents,
        config: {
          systemInstruction: SUSHRUTA_SYSTEM_INSTRUCTION,
        },
      });

      const replyText = response.text?.trim();
      if (!replyText) {
        res.status(502).json({
          error: 'Sushruta did not return a response. Please try again.',
        });
        return;
      }

      res.json({ reply: replyText });
    } catch (err: unknown) {
      const message =
        err instanceof Error ? err.message : 'Unexpected server error.';
      console.error('[Sushruta API Error]', message);

      if (
        message.includes('PERMISSION_DENIED') ||
        message.includes('API_KEY_INVALID') ||
        message.includes('403')
      ) {
        res.status(403).json({
          error:
            'Unable to authenticate with Gemini API. Please check your API key in Settings > Secrets.',
        });
        return;
      }

      if (message.includes('RESOURCE_EXHAUSTED') || message.includes('429')) {
        res.status(429).json({
          error: 'Rate limit reached. Please wait a moment and try again.',
        });
        return;
      }

      res.status(500).json({
        error: 'Unable to reach Sushruta right now. Please try again shortly.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SUSHRUTA server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
