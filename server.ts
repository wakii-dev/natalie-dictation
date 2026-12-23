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

  // ── Whiteboard image OCR → structured Read-Aloud vocab items ──────────────
  const ALLOWED_IMAGE_MIMES = new Set(['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/gif']);
  const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
  const BOARD_EXTRACT_SCHEMA = {
    type: 'object',
    properties: {
      titleSuggested: { type: 'string' },
      subtitleSuggested: { type: 'string' },
      accent: { type: 'string', enum: ['en-GB', 'en-US'] },
      items: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            en: { type: 'string' },
            spokenText: { type: 'string' },
            pos: { type: 'string' },
            ipa: { type: 'string' },
            vi: { type: 'string' },
            example: { type: 'string' },
            exampleVi: { type: 'string' },
          },
          required: ['en', 'vi', 'example', 'exampleVi'],
        },
      },
    },
    required: ['titleSuggested', 'accent', 'items'],
  } as const;

  app.post('/api/admin/extract-board', async (req: Request, res: Response) => {
    try {
      const authHeader = req.headers.authorization || '';
      const idToken = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
      const verifiedUser = await verifyFirebaseIdToken(idToken);
      if (!verifiedUser) {
        res.status(401).json({ error: 'Bạn cần đăng nhập tài khoản giáo viên để tải ảnh bảng lên.' });
        return;
      }

      const clients = getGeminiClients();
      if (!clients) {
        res.status(503).json({
          error: 'Máy chủ chưa có GEMINI_API_KEY trong Settings > Secrets để nhận diện ảnh bảng.',
        });
        return;
      }

      const body = req.body as {
        imageBase64?: unknown;
        mimeType?: unknown;
        accentHint?: unknown;
      };

      if (typeof body.imageBase64 !== 'string' || !body.imageBase64.trim()) {
        res.status(400).json({ error: 'Thiếu dữ liệu hình ảnh.' });
        return;
      }

      const rawMime = typeof body.mimeType === 'string' ? body.mimeType : '';
      const baseMime = rawMime.split(';')[0].trim().toLowerCase();
      if (!ALLOWED_IMAGE_MIMES.has(baseMime)) {
        res.status(400).json({ error: 'Định dạng ảnh không hỗ trợ. Hãy dùng PNG, JPG, WEBP hoặc GIF.' });
        return;
      }
      const normalizedMime = baseMime === 'image/jpg' ? 'image/jpeg' : baseMime;

      const cleanBase64 = body.imageBase64.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
      const decodedBytes = Buffer.byteLength(cleanBase64, 'base64');
      if (decodedBytes <= 0 || decodedBytes > MAX_IMAGE_BYTES) {
        res.status(400).json({ error: 'Kích thước ảnh tối đa 8 MB.' });
        return;
      }

      const accentHint = body.accentHint === 'en-US' ? 'en-US' : 'en-GB';
      const prompt = [
        'You are an expert English teacher converting a photo of a classroom vocabulary whiteboard into a clean Read-Aloud lesson.',
        'Read EVERY numbered row on the board carefully in exact order without skipping any item:',
        '1. "en": the exact English word/phrase written on the board (preserve forms like "say – said – said", "don\'t mind / doesn\'t mind", "a piece of + N").',
        '2. "spokenText": natural English text to speak aloud. For shorthand like "+ N" omit "+ N" (e.g., "a piece of + N" -> "a piece of"). For slashes or dashes replace with ", " (e.g., "say – said – said" -> "say, said, said"). Otherwise keep identical to "en".',
        '3. "pos": part of speech written on the board (e.g. "n", "v", "adj", "adv", "phr", "n, v", "det").',
        '4. "ipa": clean British/international IPA transcription matching the word(s) (e.g. "/səˈpraɪz/").',
        '5. "vi": exact Vietnamese meaning shown on the board.',
        '6. "example": one SHORT, clear, kid-friendly English example sentence using the word/phrase naturally (6-11 words).',
        '7. "exampleVi": natural Vietnamese translation of the example sentence.',
        '8. "titleSuggested": concise lesson title from the board heading (e.g., "Unit 3: page 25 (Tập đọc)").',
        '9. "subtitleSuggested": brief Vietnamese summary including date/item count if visible.',
        `Preferred accent: ${accentHint}.`,
        'Return valid JSON matching the schema.',
      ].join('\n');

      const interaction = await clients.ai.interactions.create({
        model: 'gemini-helium',
        input: [
          { type: 'image', mime_type: normalizedMime, data: cleanBase64 },
          { type: 'text', text: prompt },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: BOARD_EXTRACT_SCHEMA,
        },
        generation_config: { thinking_level: 'low' },
        store: false,
      });

      const rawText = (interaction as { output_text?: string }).output_text?.trim() || '';
      const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/, '')
        .trim();

      let parsed: {
        titleSuggested?: string;
        subtitleSuggested?: string;
        accent?: 'en-GB' | 'en-US';
        items?: Array<Record<string, unknown>>;
      } | null = null;
      try {
        parsed = JSON.parse(cleaned);
      } catch {
        parsed = null;
      }

      if (!parsed || !Array.isArray(parsed.items) || parsed.items.length === 0) {
        res.status(502).json({
          error: 'Không đọc được danh sách từ từ ảnh này. Thầy/cô hãy chọn ảnh rõ nét hơn hoặc nhập bổ sung thủ công.',
        });
        return;
      }

      const items = parsed.items
        .map((row, idx) => {
          const en = typeof row.en === 'string' ? row.en.trim().slice(0, 200) : '';
          const vi = typeof row.vi === 'string' ? row.vi.trim().slice(0, 250) : '';
          if (!en || !vi) return null;
          const spokenText = typeof row.spokenText === 'string' ? row.spokenText.trim().slice(0, 200) : '';
          const pos = typeof row.pos === 'string' ? row.pos.trim().slice(0, 40) : '';
          const ipa = typeof row.ipa === 'string' ? row.ipa.trim().slice(0, 120) : '';
          const example = typeof row.example === 'string' ? row.example.trim().slice(0, 240) : '';
          const exampleVi = typeof row.exampleVi === 'string' ? row.exampleVi.trim().slice(0, 260) : '';
          return {
            id: `ra-${Date.now().toString(36)}-${idx + 1}`,
            en,
            ...(spokenText && spokenText !== en ? { spokenText } : {}),
            ...(pos ? { pos } : {}),
            ...(ipa ? { ipa } : {}),
            vi,
            ...(example ? { example } : {}),
            ...(exampleVi ? { exampleVi } : {}),
          };
        })
        .filter((it): it is NonNullable<typeof it> => it !== null)
        .slice(0, 120);

      if (items.length === 0) {
        res.status(502).json({ error: 'Không tìm thấy cặp từ Anh–Việt hợp lệ trong ảnh.' });
        return;
      }

      res.json({
        titleSuggested:
          typeof parsed.titleSuggested === 'string' && parsed.titleSuggested.trim()
            ? parsed.titleSuggested.trim().slice(0, 120)
            : 'Bảng từ tập đọc',
        subtitleSuggested:
          typeof parsed.subtitleSuggested === 'string' && parsed.subtitleSuggested.trim()
            ? parsed.subtitleSuggested.trim().slice(0, 220)
            : `${items.length} từ & cụm từ từ bảng học · Đọc 2 lần + 1 câu ví dụ`,
        accent: parsed.accent === 'en-US' ? 'en-US' : 'en-GB',
        items,
      });
    } catch (err) {
      console.error('Unexpected error in /api/admin/extract-board:', err);
      res.status(500).json({ error: 'Lỗi máy chủ khi nhận diện ảnh bảng học.' });
    }
  });

  // ── Cached Text-to-Speech (alternating teacher voices) for Read-Aloud & Video export ──
  const ALLOWED_TTS_VOICES = new Set(['Kore', 'Puck', 'Zephyr', 'Charon', 'Fenrir']);
  const MAX_TTS_TEXT_CHARS = 300;
  const MAX_TTS_CACHE_ITEMS = 120;
  const ttsCache = new Map<string, { audioBase64: string; mimeType: string }>();

  app.post('/api/readaloud/tts', async (req: Request, res: Response) => {
    try {
      const clients = getGeminiClients();
      if (!clients) {
        res.status(503).json({ error: 'Chưa cấu hình GEMINI_API_KEY để tạo giọng đọc AI.' });
        return;
      }

      const body = req.body as {
        text?: unknown;
        voice?: unknown;
        language?: unknown;
        style?: unknown;
      };

      const text = typeof body.text === 'string' ? body.text.trim() : '';
      if (!text || text.length > MAX_TTS_TEXT_CHARS) {
        res.status(400).json({ error: 'Nội dung đọc phải từ 1 đến 300 ký tự.' });
        return;
      }

      const voice =
        typeof body.voice === 'string' && ALLOWED_TTS_VOICES.has(body.voice) ? body.voice : 'Kore';
      const language: 'en-GB' | 'en-US' = body.language === 'en-US' ? 'en-US' : 'en-GB';
      const style =
        typeof body.style === 'string' && body.style.trim()
          ? body.style.trim().slice(0, 120)
          : 'Clear, friendly English teacher pronouncing slowly for students';

      const cacheKey = `${language}|${voice}|${style}|${text}`;
      const cached = ttsCache.get(cacheKey);
      if (cached) {
        // Refresh insertion order for simple LRU eviction
        ttsCache.delete(cacheKey);
        ttsCache.set(cacheKey, cached);
        res.json(cached);
        return;
      }

      const interaction = await clients.audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language,
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = (interaction as { output_audio?: { data?: string; mime_type?: string } }).output_audio;
      if (!audio?.data) {
        res.status(502).json({ error: 'Không nhận được dữ liệu âm thanh từ dịch vụ giọng đọc.' });
        return;
      }

      const payload = {
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      };

      if (ttsCache.size >= MAX_TTS_CACHE_ITEMS) {
        const oldestKey = ttsCache.keys().next().value;
        if (oldestKey) ttsCache.delete(oldestKey);
      }
      ttsCache.set(cacheKey, payload);

      res.json(payload);
    } catch (err) {
      console.error('Unexpected error in /api/readaloud/tts:', err);
      res.status(502).json({ error: 'Không tạo được giọng đọc lúc này. Vui lòng thử lại.' });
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

