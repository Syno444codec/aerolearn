import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in the environment.');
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

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'aerolearn-api' });
});

app.post('/api/ai/tutor', async (req, res) => {
  try {
    const { question, level = 'Intermediate', mode = 'explain', contextText = '' } = req.body as {
      question?: string;
      level?: string;
      mode?: string;
      contextText?: string;
    };

    if (!question || typeof question !== 'string' || !question.trim()) {
      res.status(400).json({ error: 'Please provide a question or topic.' });
      return;
    }

    const ai = getAiClient();
    const systemInstruction = [
      'You are the AEROLEARN AI Aircraft Engineering Study Assistant for Aircraft Maintenance Engineering (AME) and Powerplant students.',
      `Adapt your explanation depth to the "${level}" level (Beginner: plain analogies and intuitive physics; Intermediate: AME/diploma textbook rigor with formulas; Advanced: thermodynamic cycle equations, material metallurgy, and failure analysis).`,
      `Task mode: "${mode}" (explain | formula | revision_questions | summarize).`,
      'Safety and accuracy boundaries: Clearly distinguish educational explanations from approved Aircraft Maintenance Manual (AMM) procedures. Never invent official aviation regulatory requirements, airworthiness directives, or claim maintenance approval/release authority.',
      'Format your answer clearly with numbered steps, key formulas in plain readable notation, and a brief Study Note reminder at the end.',
    ].join(' ');

    const prompt = contextText
      ? `Reference Learning Context:\n${contextText.slice(0, 3000)}\n\nStudent Request:\n${question.trim()}`
      : question.trim();

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction,
      },
    });

    res.json({
      answer: response.text || 'No response generated.',
      model: 'gemini-4-hydrogen',
      disclaimer: 'AI-generated educational guidance only. Always verify technical limits and procedures against the current approved AMM and training syllabus.',
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to reach AI Study Assistant.';
    console.error('AI Tutor Error:', message);
    res.status(500).json({ error: message });
  }
});

app.post('/api/ai/weakness-insights', async (req, res) => {
  try {
    const {
      studentName = 'Student',
      topicMetrics = [],
      availableChapters = [],
    } = req.body as {
      studentName?: string;
      topicMetrics?: Array<{
        topic: string;
        quizAccuracy: number;
        quizAttempts: number;
        problemAccuracy: number;
        problemAttempts: number;
        combinedAccuracy: number;
      }>;
      availableChapters?: Array<{ id: string; title: string; category: string }>;
    };

    if (!Array.isArray(topicMetrics) || topicMetrics.length === 0) {
      res.status(400).json({ error: 'Performance metrics are required for weakness analysis.' });
      return;
    }

    const ai = getAiClient();

    const prompt = [
      `Analyze the academic performance metrics for ${studentName} in Aircraft Maintenance Engineering.`,
      'Metrics per topic (quiz accuracy %, problem-solving accuracy %, attempt counts):',
      JSON.stringify(topicMetrics, null, 2),
      'Available academy chapters:',
      JSON.stringify(availableChapters, null, 2),
      'Identify the strongest areas, the highest-priority knowledge gaps (lowest accuracy or low attempts with errors), specific chapters to review from the available chapters list, and 3 targeted remedial exercises (each with a concrete engineering question, 4 concise choices, correctIndex 0-3, and step-by-step explanation).',
      'Keep everything grounded in real aircraft engineering education without inventing regulatory rules.',
    ].join('\n\n');

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        systemInstruction:
          'You are an Aircraft Engineering Academic Diagnostic Engine. Output strictly valid JSON matching the requested schema.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headlineSummary: {
              type: Type.STRING,
              description: 'Concise 1-2 sentence diagnostic summary comparing strong topics vs weak topics.',
            },
            strengths: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
            },
            priorityGaps: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  topic: { type: Type.STRING },
                  severity: { type: Type.STRING, description: 'Critical | Moderate | Monitor' },
                  diagnosis: { type: Type.STRING },
                  recommendedChapterId: { type: Type.STRING },
                  recommendedChapterTitle: { type: Type.STRING },
                  studyAction: { type: Type.STRING },
                },
              },
            },
            remedialExercises: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  topic: { type: Type.STRING },
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING },
                },
              },
            },
          },
        },
      },
    });

    const rawText = (response.text || '{}').trim();
    const parsed = JSON.parse(rawText);
    res.json(parsed);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Failed to generate AI weakness insights.';
    console.error('Weakness Insights Error:', message);
    res.status(500).json({ error: message });
  }
});

async function startServer() {
  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`AEROLEARN server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
