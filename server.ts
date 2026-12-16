import dotenv from 'dotenv';
import 'dotenv/config';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GoogleGenAI } from '@google/genai';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = 3000;
const HOST = '0.0.0.0';

const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const MAX_DURATION_SEC = 310; // ~5 phút
const MAX_TRANSCRIPT_CHARS = 25000;

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/ogg',
  'audio/mp4',
  'audio/m4a',
  'audio/x-m4a',
  'audio/aac',
  'audio/webm',
  'audio/flac',
]);

function readFirebaseWebApiKey(): string {
  if (process.env.VITE_FIREBASE_API_KEY) {
    return process.env.VITE_FIREBASE_API_KEY;
  }
  try {
    const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = fs.readFileSync(configPath, 'utf8');
    const parsed = JSON.parse(raw) as { apiKey?: string };
    return typeof parsed.apiKey === 'string' ? parsed.apiKey : '';
  } catch {
    return '';
  }
}

const FIREBASE_WEB_API_KEY = readFirebaseWebApiKey();

let cachedKey = '';
let cachedClients: { ai: GoogleGenAI; audioAi: GoogleGenAI } | null = null;

function getGeminiClients(): { ai: GoogleGenAI; audioAi: GoogleGenAI } | null {
  let key = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  if (!key) {
    dotenv.config({ override: false });
    key = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();
  }
  if (!key) return null;
  if (cachedClients && cachedKey === key) {
    return cachedClients;
  }
  cachedKey = key;
  cachedClients = {
    ai: new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    }),
    audioAi: new GoogleGenAI({
      apiKey: key,
      apiVersion: 'v1beta',
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    }),
  };
  return cachedClients;
}

interface TranscribedSegment {
  text: string;
  translationVi: string;
  speaker?: string;
  startSec: number;
  endSec: number;
  clozeWords: string[];
}

interface TranscribeResultPayload {
  titleSuggested: string;
  accent: 'en-GB' | 'en-US';
  segments: TranscribedSegment[];
}

const TRANSCRIBE_SCHEMA = {
  type: 'object',
  properties: {
    titleSuggested: { type: 'string' },
    accent: { type: 'string', enum: ['en-GB', 'en-US'] },
    segments: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          text: { type: 'string' },
          translationVi: { type: 'string' },
          speaker: { type: 'string' },
          startSec: { type: 'number' },
          endSec: { type: 'number' },
          clozeWords: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['text', 'translationVi', 'startSec', 'endSec'],
      },
    },
  },
  required: ['titleSuggested', 'accent', 'segments'],
} as const;

async function verifyFirebaseIdToken(idToken: string): Promise<{ uid: string; email: string } | null> {
  if (!idToken || !FIREBASE_WEB_API_KEY) return null;
  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      }
    );
    if (!resp.ok) return null;
    const data = (await resp.json()) as {
      users?: Array<{ localId?: string; email?: string; emailVerified?: boolean; disabled?: boolean }>;
    };
    const user = data.users?.[0];
    if (!user || user.disabled || !user.emailVerified || !user.localId || !user.email) {
      return null;
    }
    return { uid: user.localId, email: user.email };
  } catch {
    return null;
  }
}

function normalizeMimeType(raw: string): string {
  const base = raw.split(';')[0].trim().toLowerCase();
  if (base === 'audio/mp3') return 'audio/mpeg';
  if (base === 'audio/x-wav') return 'audio/wav';
  if (base === 'audio/x-m4a' || base === 'audio/m4a') return 'audio/mp4';
  return base;
}

function parseJsonResponse(rawText: string): TranscribeResultPayload | null {
  const trimmed = rawText.trim();
  const cleaned = trimmed
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/, '')
    .trim();
  try {
    const parsed = JSON.parse(cleaned) as Partial<TranscribeResultPayload>;
    if (!parsed || !Array.isArray(parsed.segments) || parsed.segments.length === 0) {
      return null;
    }
    const accent: 'en-GB' | 'en-US' = parsed.accent === 'en-US' ? 'en-US' : 'en-GB';
    const segments: TranscribedSegment[] = parsed.segments
      .map((seg) => {
        const text = typeof seg?.text === 'string' ? seg.text.trim() : '';
        if (!text) return null;
        const startSec = Number.isFinite(Number(seg.startSec)) ? Math.max(0, Number(seg.startSec)) : 0;
        const endSec = Number.isFinite(Number(seg.endSec))
          ? Math.max(startSec + 0.4, Number(seg.endSec))
          : startSec + 2.5;
        const clozeWords = Array.isArray(seg.clozeWords)
          ? seg.clozeWords
              .filter((w): w is string => typeof w === 'string' && w.trim().length > 0)
              .map((w) => w.trim())
              .slice(0, 3)
          : [];
        const speaker = typeof seg.speaker === 'string' && seg.speaker.trim() ? seg.speaker.trim() : undefined;
        const translationVi = typeof seg.translationVi === 'string' ? seg.translationVi.trim() : '';
        return {
          text,
          translationVi,
          ...(speaker ? { speaker } : {}),
          startSec: Math.round(startSec * 100) / 100,
          endSec: Math.round(endSec * 100) / 100,
          clozeWords,
        };
      })
      .filter((s): s is TranscribedSegment => s !== null);

    if (segments.length === 0) return null;

    return {
      titleSuggested:
        typeof parsed.titleSuggested === 'string' && parsed.titleSuggested.trim()
          ? parsed.titleSuggested.trim().slice(0, 80)
          : 'Bài nghe Dictation',
      accent,
      segments,
    };
  } catch {
    return null;
  }
}

function buildTranscribePrompt(options: {
  durationSec?: number;
  accentHint?: string;
  transcriptText?: string;
  transcriptViText?: string;
}): string {
  const durationLine = options.durationSec
    ? `Total audio duration is approximately ${options.durationSec.toFixed(1)} seconds. Every endSec must stay <= ${options.durationSec.toFixed(1)}.`
    : 'Estimate accurate startSec and endSec timestamps in seconds from the beginning of the audio.';
  const accentLine =
    options.accentHint === 'en-US'
      ? 'Expected accent hint: en-US (confirm from audio).'
      : options.accentHint === 'en-GB'
      ? 'Expected accent hint: en-GB (confirm from audio).'
      : 'Detect whether the speaker uses British (en-GB) or American (en-US) English.';

  if (options.transcriptText && options.transcriptText.trim()) {
    const viHintBlock =
      options.transcriptViText && options.transcriptViText.trim()
        ? `\nTeacher also supplied Vietnamese translations (align 1-to-1 when line count matches, or refine accurately):\n${options.transcriptViText.trim()}\n`
        : '';

    return [
      'You are an expert English teacher preparing a DailyDictation-style listening lesson for Vietnamese students.',
      'The teacher ALREADY PROVIDED the official English transcript below. Perform FORCED ALIGNMENT against the audio:',
      '1. Split the provided English transcript into natural dictation sentences (5-20 words per segment; if it is already split line-by-line, preserve those exact sentences verbatim without altering wording).',
      '2. Extract speaker labels if lines start with "Name: ..." (e.g., "Tom:", "Lucy:"), putting the name in "speaker" and removing the prefix from "text".',
      '3. Listen carefully to the audio and assign accurate [startSec, endSec] timestamps in seconds for EVERY sentence in chronological order.',
      '4. Provide a natural Vietnamese translation ("translationVi") for each sentence.',
      '5. Choose 1 or 2 meaningful key words per sentence for "clozeWords" (words that appear in "text").',
      durationLine,
      accentLine,
      '',
      'Provided English transcript:',
      options.transcriptText.trim(),
      viHintBlock,
      'Return valid JSON matching the schema.',
    ].join('\n');
  }

  return [
    'You are an expert English teacher preparing a DailyDictation-style listening lesson for Vietnamese students.',
    'Listen carefully to the uploaded English audio and return structured JSON:',
    '1. Transcribe the full spoken English accurately with standard punctuation and capitalization.',
    '2. Split the transcript into clear, natural dictation sentences (5-20 words per segment). Keep dialogue turns separate and set "speaker" when speakers alternate (e.g., "Speaker A", "Tom", "Narrator") or omit "speaker" for single-speaker narration.',
    '3. Assign accurate [startSec, endSec] timestamps in seconds for each sentence in chronological order.',
    '4. Translate each sentence into natural, kid-friendly Vietnamese in "translationVi".',
    '5. Select 1 or 2 important content words from each sentence for "clozeWords".',
    '6. Suggest a concise English lesson title in "titleSuggested".',
    durationLine,
    accentLine,
    'Return valid JSON matching the schema.',
  ].join('\n');
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '16mb' }));

  app.post('/api/admin/transcribe-audio', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization || '';
      const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verifiedUser = await verifyFirebaseIdToken(idToken);
      if (!verifiedUser) {
        res.status(401).json({ error: 'Bạn cần đăng nhập tài khoản Google đã xác thực để dùng tính năng AI.' });
        return;
      }

      const clients = getGeminiClients();
      if (!clients) {
        res.status(503).json({
          error:
            'Máy chủ chưa cấu hình GEMINI_API_KEY (hãy thêm GEMINI_API_KEY trong Settings > Secrets của AI Studio, hoặc dán transcript sẵn và dùng nút Căn mốc nhanh theo khoảng lặng miễn phí).',
        });
        return;
      }
      const { ai, audioAi } = clients;

      const body = req.body as {
        audioBase64?: unknown;
        mimeType?: unknown;
        durationSec?: unknown;
        accentHint?: unknown;
        transcriptText?: unknown;
        transcriptViText?: unknown;
      };

      if (typeof body.audioBase64 !== 'string' || !body.audioBase64.trim()) {
        res.status(400).json({ error: 'Thiếu dữ liệu audio.' });
        return;
      }

      const rawMime = typeof body.mimeType === 'string' ? body.mimeType : '';
      const baseMime = rawMime.split(';')[0].trim().toLowerCase();
      if (!ALLOWED_AUDIO_MIMES.has(baseMime)) {
        res.status(400).json({ error: 'Định dạng audio không được hỗ trợ. Hãy dùng MP3, WAV, M4A, OGG hoặc WebM.' });
        return;
      }
      const normalizedMime = normalizeMimeType(baseMime);

      const cleanBase64 = body.audioBase64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
      const decodedBytes = Buffer.byteLength(cleanBase64, 'base64');
      if (decodedBytes <= 0 || decodedBytes > MAX_AUDIO_BYTES) {
        res.status(400).json({ error: 'File audio vượt quá giới hạn 10 MB.' });
        return;
      }

      const durationSec =
        typeof body.durationSec === 'number' && Number.isFinite(body.durationSec) && body.durationSec > 0
          ? body.durationSec
          : undefined;
      if (durationSec && durationSec > MAX_DURATION_SEC) {
        res.status(400).json({ error: 'Audio tối đa 5 phút để đảm bảo tốc độ và độ chính xác.' });
        return;
      }

      const transcriptText =
        typeof body.transcriptText === 'string'
          ? body.transcriptText.slice(0, MAX_TRANSCRIPT_CHARS)
          : undefined;
      const transcriptViText =
        typeof body.transcriptViText === 'string'
          ? body.transcriptViText.slice(0, MAX_TRANSCRIPT_CHARS)
          : undefined;
      const accentHint = body.accentHint === 'en-US' || body.accentHint === 'en-GB' ? body.accentHint : undefined;

      const prompt = buildTranscribePrompt({
        durationSec,
        accentHint,
        transcriptText,
        transcriptViText,
      });

      let parsed: TranscribeResultPayload | null = null;
      let lastError: unknown = null;

      try {
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          input: [
            { type: 'audio', mime_type: normalizedMime, data: cleanBase64 },
            { type: 'text', text: prompt },
          ],
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: TRANSCRIBE_SCHEMA,
          },
          store: false,
        });
        const outputText = (interaction as { output_text?: string }).output_text || '';
        parsed = parseJsonResponse(outputText);
      } catch (err) {
        lastError = err;
      }

      if (!parsed && audioAi) {
        try {
          const fallbackPrompt = `${prompt}\n\nRespond ONLY with raw JSON matching: {"titleSuggested":"...","accent":"en-GB","segments":[{"text":"...","translationVi":"...","speaker":"","startSec":0,"endSec":3.2,"clozeWords":["..."]}]}`;
          const fallbackInteraction = await audioAi.interactions.create({
            model: 'gemini-3.5-transcribe',
            input: [
              { type: 'audio', mime_type: normalizedMime, data: cleanBase64 },
              { type: 'text', text: fallbackPrompt },
            ],
            store: false,
          });
          const outputText = (fallbackInteraction as { output_text?: string }).output_text || '';
          parsed = parseJsonResponse(outputText);
        } catch (err) {
          lastError = err;
        }
      }

      if (!parsed) {
        console.error('Audio transcription failed:', lastError);
        res.status(502).json({
          error: 'AI không thể phân tích file audio này lúc này. Thầy/cô có thể thử lại hoặc nhập đoạn văn trực tiếp.',
        });
        return;
      }

      res.json(parsed);
    } catch (err) {
      console.error('Unexpected error in /api/admin/transcribe-audio:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi xử lý audio.' });
    }
  });

  app.use((err: unknown, req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api/')) {
      const e = err as { status?: number; type?: string; message?: string };
      if (e?.status === 413 || e?.type === 'entity.too.large') {
        res.status(413).json({
          error: 'File audio quá lớn so với giới hạn truyền tải của máy chủ. Hãy nén nhẹ file MP3 hoặc dùng nút Căn mốc nhanh theo khoảng lặng.',
        });
        return;
      }
      res.status(e?.status && e.status >= 400 ? e.status : 400).json({
        error: e?.message || 'Yêu cầu gửi lên máy chủ không hợp lệ.',
      });
      return;
    }
    next(err);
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
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, HOST, () => {
    console.log(`Server listening on http://${HOST}:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});

