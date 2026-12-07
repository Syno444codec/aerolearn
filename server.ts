import 'dotenv/config';
import express, { type Express, type NextFunction, type Request, type Response } from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';
import {
  type AuthenticatedRequest,
  AuthServiceUnavailableError,
  AuthorizationDeniedError,
  createRequireFirebaseAuth,
  getFirebaseAdminApp,
  getUserFullMembershipDetails,
  type TokenVerifier,
} from './server/auth.ts';
import {
  createConfiguredRateLimiter,
  type RateLimiterOptions,
} from './server/rateLimit.ts';
import {
  createApiCorsMiddleware,
  securityHeadersMiddleware,
} from './server/security.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export class AiProviderUnavailableError extends Error {
  readonly statusCode = 503;

  constructor(message = 'AI service is temporarily unavailable because GEMINI_API_KEY is not configured.') {
    super(message);
    this.name = 'AiProviderUnavailableError';
  }
}

export class AiInvalidResponseError extends Error {
  readonly statusCode = 502;

  constructor(message = 'AI diagnostic engine returned an invalid response payload.') {
    super(message);
    this.name = 'AiInvalidResponseError';
  }
}

export function stripMarkdownJsonFence(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

export interface NormalizedWeaknessGap {
  topic: string;
  severity: 'Critical' | 'Moderate' | 'Monitor';
  diagnosis: string;
  recommendedChapterId: string;
  recommendedChapterTitle: string;
  studyAction: string;
}

export interface NormalizedRemedialExercise {
  id: string;
  topic: string;
  question: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export interface NormalizedWeaknessInsightsPayload {
  headlineSummary: string;
  strengths: string[];
  priorityGaps: NormalizedWeaknessGap[];
  remedialExercises: NormalizedRemedialExercise[];
}

function normalizeSeverity(val: unknown): 'Critical' | 'Moderate' | 'Monitor' {
  if (val === 'Critical' || val === 'Moderate' || val === 'Monitor') {
    return val;
  }
  const lower = typeof val === 'string' ? val.trim().toLowerCase() : '';
  if (lower.includes('crit')) return 'Critical';
  if (lower.includes('mod')) return 'Moderate';
  return 'Monitor';
}

export function normalizeWeaknessInsightsPayload(raw: unknown): NormalizedWeaknessInsightsPayload {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new AiInvalidResponseError('AI response must be a JSON object.');
  }
  const record = raw as Record<string, unknown>;
  const headlineSummary =
    typeof record.headlineSummary === 'string' && record.headlineSummary.trim()
      ? record.headlineSummary.trim().slice(0, 600)
      : '';

  if (!headlineSummary) {
    throw new AiInvalidResponseError('AI response missing headlineSummary.');
  }

  const strengths = Array.isArray(record.strengths)
    ? record.strengths
        .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
        .map((s) => s.trim().slice(0, 200))
        .slice(0, 8)
    : [];

  const priorityGaps: NormalizedWeaknessGap[] = Array.isArray(record.priorityGaps)
    ? record.priorityGaps
        .map((item) => {
          if (!item || typeof item !== 'object') return null;
          const gap = item as Record<string, unknown>;
          const topic = typeof gap.topic === 'string' ? gap.topic.trim().slice(0, 120) : '';
          const diagnosis =
            typeof gap.diagnosis === 'string' ? gap.diagnosis.trim().slice(0, 500) : '';
          if (!topic || !diagnosis) return null;
          return {
            topic,
            severity: normalizeSeverity(gap.severity),
            diagnosis,
            recommendedChapterId:
              typeof gap.recommendedChapterId === 'string'
                ? gap.recommendedChapterId.trim().slice(0, 60)
                : '',
            recommendedChapterTitle:
              typeof gap.recommendedChapterTitle === 'string'
                ? gap.recommendedChapterTitle.trim().slice(0, 160)
                : '',
            studyAction:
              typeof gap.studyAction === 'string' ? gap.studyAction.trim().slice(0, 400) : '',
          };
        })
        .filter((item): item is NormalizedWeaknessGap => item !== null)
        .slice(0, 8)
    : [];

  const remedialExercises: NormalizedRemedialExercise[] = Array.isArray(record.remedialExercises)
    ? record.remedialExercises
        .map((item, idx) => {
          if (!item || typeof item !== 'object') return null;
          const ex = item as Record<string, unknown>;
          const topic = typeof ex.topic === 'string' ? ex.topic.trim().slice(0, 120) : '';
          const question =
            typeof ex.question === 'string' ? ex.question.trim().slice(0, 600) : '';
          const options = Array.isArray(ex.options)
            ? ex.options
                .filter((opt): opt is string => typeof opt === 'string' && opt.trim().length > 0)
                .map((opt) => opt.trim().slice(0, 240))
                .slice(0, 4)
            : [];
          if (!topic || !question || options.length < 2) return null;
          const rawIdx =
            typeof ex.correctIndex === 'number' && Number.isFinite(ex.correctIndex)
              ? Math.trunc(ex.correctIndex)
              : 0;
          const correctIndex = Math.max(0, Math.min(options.length - 1, rawIdx));
          const explanation =
            typeof ex.explanation === 'string' && ex.explanation.trim()
              ? ex.explanation.trim().slice(0, 600)
              : 'Review the core aircraft engineering principles for this topic.';
          const id =
            typeof ex.id === 'string' && ex.id.trim()
              ? ex.id.trim().slice(0, 80)
              : `rem-ex-${idx + 1}`;
          return {
            id,
            topic,
            question,
            options,
            correctIndex,
            explanation,
          };
        })
        .filter((item): item is NormalizedRemedialExercise => item !== null)
        .slice(0, 5)
    : [];

  return {
    headlineSummary,
    strengths,
    priorityGaps,
    remedialExercises,
  };
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new AiProviderUnavailableError();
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

export interface ApiAppOptions {
  tokenVerifier?: TokenVerifier;
  rateLimitOptions?: Partial<RateLimiterOptions>;
  allowedOrigins?: Set<string>;
}

export function createBaseApp(options: ApiAppOptions = {}): Express {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(securityHeadersMiddleware);
  app.use(express.json({ limit: '512kb' }));
  app.use('/api', createApiCorsMiddleware(options.allowedOrigins));

  const requireAuth = createRequireFirebaseAuth(options.tokenVerifier);
  const aiRateLimiter = createConfiguredRateLimiter(options.rateLimitOptions);

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      ok: true,
      service: 'aerolearn-api',
      rateLimitMode:
        process.env.RATE_LIMIT_REDIS_URL && process.env.RATE_LIMIT_REDIS_TOKEN
          ? 'distributed-redis-rest'
          : 'in-memory-fallback',
    });
  });

  app.get('/api/auth/membership', requireAuth, async (req: AuthenticatedRequest, res: Response) => {
    try {
      if (!req.authUser) {
        res.status(401).json({ error: 'Authentication required.' });
        return;
      }
      const details = await getUserFullMembershipDetails(
        req.authUser.uid,
        req.authUser.email,
        req.authUser.emailVerified
      );
      res.json(details);
    } catch (err) {
      if (err instanceof AuthServiceUnavailableError) {
        res.status(503).json({
          error: isProd ? 'Server-side membership lookup is unavailable.' : err.message,
          iamUnavailable: err.iamUnavailable,
        });
        return;
      }
      if (err instanceof AuthorizationDeniedError) {
        res.status(403).json({ error: err.message });
        return;
      }
      console.error('Membership resolution error:', err);
      res.status(500).json({
        error: isProd
          ? 'Unable to verify membership authorization.'
          : err instanceof Error
            ? err.message
            : 'Unable to verify membership authorization.',
      });
    }
  });

  app.post(
    '/api/ai/tutor',
    requireAuth,
    aiRateLimiter,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const {
          question,
          level = 'Intermediate',
          mode = 'explain',
          contextText = '',
        } = (req.body || {}) as {
          question?: unknown;
          level?: unknown;
          mode?: unknown;
          contextText?: unknown;
        };

        if (typeof question !== 'string' || !question.trim()) {
          res.status(400).json({ error: 'Please provide a question or topic.' });
          return;
        }
        if (question.trim().length > 2000) {
          res.status(400).json({ error: 'Question exceeds 2000 character limit.' });
          return;
        }

        const safeLevel =
          level === 'Beginner' || level === 'Intermediate' || level === 'Advanced'
            ? level
            : 'Intermediate';
        const safeMode =
          mode === 'explain' ||
          mode === 'formula' ||
          mode === 'revision_questions' ||
          mode === 'summarize'
            ? mode
            : 'explain';
        const safeContext = typeof contextText === 'string' ? contextText.slice(0, 3000) : '';

        const ai = getAiClient();
        const systemInstruction = [
          'You are the AEROLEARN AI Aircraft Engineering Study Assistant for Aircraft Maintenance Engineering (AME) and Powerplant students.',
          `Adapt your explanation depth to the "${safeLevel}" level (Beginner: plain analogies and intuitive physics; Intermediate: AME/diploma textbook rigor with formulas; Advanced: thermodynamic cycle equations, material metallurgy, and failure analysis).`,
          `Task mode: "${safeMode}" (explain | formula | revision_questions | summarize).`,
          'Safety and accuracy boundaries: Clearly distinguish educational explanations from approved Aircraft Maintenance Manual (AMM) procedures. Never invent official aviation regulatory requirements, airworthiness directives, or claim maintenance approval/release authority.',
          'Format your answer clearly with numbered steps, key formulas in plain readable notation, and a brief Study Note reminder at the end.',
        ].join(' ');

        const prompt = safeContext
          ? `Reference Learning Context:\n${safeContext}\n\nStudent Request:\n${question.trim()}`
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
          disclaimer:
            'AI-generated educational guidance only. Always verify technical limits and procedures against the current approved AMM and training syllabus.',
        });
      } catch (err) {
        if (err instanceof AiProviderUnavailableError) {
          res.status(err.statusCode).json({
            error: isProd
              ? 'AI Study Assistant is temporarily unavailable.'
              : err.message,
          });
          return;
        }
        const message = err instanceof Error ? err.message : 'Failed to reach AI Study Assistant.';
        console.error('AI Tutor Error:', message);
        res.status(500).json({
          error: isProd
            ? 'Unable to process AI request at this time.'
            : message,
        });
      }
    }
  );

  app.post(
    '/api/ai/weakness-insights',
    requireAuth,
    aiRateLimiter,
    async (req: AuthenticatedRequest, res: Response) => {
      try {
        const {
          studentName = 'Student',
          topicMetrics = [],
          availableChapters = [],
        } = (req.body || {}) as {
          studentName?: unknown;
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
        if (topicMetrics.length > 30) {
          res.status(400).json({ error: 'Too many topic metric entries submitted.' });
          return;
        }

        const sanitizedMetrics = topicMetrics
          .map((item) => {
            if (!item || typeof item !== 'object') return null;
            const topic = typeof item.topic === 'string' ? item.topic.trim().slice(0, 120) : '';
            if (!topic) return null;
            const clampPct = (v: unknown) =>
              typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(100, v)) : 0;
            const clampCount = (v: unknown) =>
              typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.trunc(v)) : 0;
            return {
              topic,
              quizAccuracy: clampPct(item.quizAccuracy),
              quizAttempts: clampCount(item.quizAttempts),
              problemAccuracy: clampPct(item.problemAccuracy),
              problemAttempts: clampCount(item.problemAttempts),
              combinedAccuracy: clampPct(item.combinedAccuracy),
            };
          })
          .filter((item): item is NonNullable<typeof item> => item !== null);

        if (sanitizedMetrics.length === 0) {
          res.status(400).json({ error: 'Valid topic metric entries are required for weakness analysis.' });
          return;
        }

        const safeStudentName =
          typeof studentName === 'string' && studentName.trim()
            ? studentName.trim().slice(0, 120)
            : 'Student';
        const safeChapters = Array.isArray(availableChapters)
          ? availableChapters.slice(0, 40)
          : [];

        const ai = getAiClient();

        const prompt = [
          `Analyze the academic performance metrics for ${safeStudentName} in Aircraft Maintenance Engineering.`,
          'Metrics per topic (quiz accuracy %, problem-solving accuracy %, attempt counts):',
          JSON.stringify(sanitizedMetrics, null, 2),
          'Available academy chapters:',
          JSON.stringify(safeChapters, null, 2),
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
                  description:
                    'Concise 1-2 sentence diagnostic summary comparing strong topics vs weak topics.',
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

        const cleanedText = stripMarkdownJsonFence(response.text || '');
        if (!cleanedText) {
          throw new AiInvalidResponseError('AI diagnostic engine returned an empty response.');
        }

        let rawParsed: unknown;
        try {
          rawParsed = JSON.parse(cleanedText);
        } catch {
          throw new AiInvalidResponseError('AI diagnostic engine returned malformed JSON.');
        }

        const normalized = normalizeWeaknessInsightsPayload(rawParsed);
        res.json(normalized);
      } catch (err) {
        if (err instanceof AiProviderUnavailableError) {
          res.status(err.statusCode).json({
            error: isProd
              ? 'AI diagnostic engine is temporarily unavailable.'
              : err.message,
          });
          return;
        }
        if (err instanceof AiInvalidResponseError) {
          res.status(err.statusCode).json({
            error: isProd
              ? 'AI diagnostic engine returned an invalid response. Please try again.'
              : err.message,
          });
          return;
        }
        const message =
          err instanceof Error ? err.message : 'Failed to generate AI weakness insights.';
        console.error('Weakness Insights Error:', message);
        res.status(500).json({
          error: isProd
            ? 'Unable to generate diagnostic insights at this time.'
            : message,
        });
      }
    }
  );

  app.use('/api', (req: Request, res: Response) => {
    res.status(404).json({
      error: `API route not found: ${req.method} ${req.originalUrl}`,
    });
  });

  app.use(
    '/api',
    (err: unknown, _req: Request, res: Response, next: NextFunction) => {
      if (res.headersSent) {
        next(err);
        return;
      }

      const status =
        typeof err === 'object' &&
        err !== null &&
        'status' in err &&
        typeof (err as { status?: unknown }).status === 'number'
          ? (err as { status: number }).status
          : typeof err === 'object' &&
              err !== null &&
              'statusCode' in err &&
              typeof (err as { statusCode?: unknown }).statusCode === 'number'
            ? (err as { statusCode: number }).statusCode
            : 500;
      const safeStatus = status >= 400 && status < 600 ? status : 500;
      const isClientError = safeStatus >= 400 && safeStatus < 500;
      const rawMessage = err instanceof Error ? err.message : 'Unexpected server error.';

      res.status(safeStatus).json({
        error:
          isClientError && safeStatus === 400
            ? 'Invalid JSON request payload.'
            : isProd && !isClientError
              ? 'Unable to process API request at this time.'
              : rawMessage,
      });
    }
  );

  return app;
}

async function startServer() {
  try {
    getFirebaseAdminApp();
  } catch (err) {
    console.error(
      'Firebase Admin initialization warning:',
      err instanceof Error ? err.message : String(err)
    );
  }

  const app = createBaseApp();
  const PORT = Number(process.env.PORT) || 3000;
  const distPath = path.resolve(__dirname, 'dist');
  const hasDistBuild = fs.existsSync(path.join(distPath, 'index.html'));
  const lifecycleEvent = process.env.npm_lifecycle_event;

  const isDevMode =
    process.env.NODE_ENV === 'development' ||
    lifecycleEvent === 'dev' ||
    process.execArgv.some((arg) => arg.includes('tsx'));

  const useProductionStatic =
    !isDevMode &&
    (process.env.NODE_ENV === 'production' ||
      lifecycleEvent === 'start' ||
      (!process.env.NODE_ENV && hasDistBuild));

  const mountStaticDist = () => {
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (req, res) => {
        if (req.path.startsWith('/assets/video/')) {
          res.status(404).end();
          return;
        }
        res.sendFile(path.join(distPath, 'index.html'));
      });
    } else {
      console.warn('Production dist/ directory not found; serving API endpoints only.');
      app.get('/', (_req, res) => {
        res.status(200).json({ ok: true, service: 'aerolearn-api' });
      });
    }
  };

  const httpServer = http.createServer(app);

  if (!useProductionStatic) {
    try {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: {
          middlewareMode: true,
          ws: { server: httpServer },
        },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } catch (err) {
      console.warn(
        'Vite dev middleware unavailable, falling back to built dist/ assets:',
        err instanceof Error ? err.message : String(err)
      );
      mountStaticDist();
    }
  } else {
    mountStaticDist();
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AEROLEARN server running on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.AEROLEARN_NO_LISTEN !== '1') {
  startServer().catch((err) => {
    console.error('Server failed to start:', err);
    process.exit(1);
  });
}
