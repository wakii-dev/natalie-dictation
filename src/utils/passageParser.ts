import type { VocabItem } from '../data/flyersDecks';

export interface ParsedSentenceSegment {
  en: string;
  vi: string;
  speaker?: string;
  startSec?: number;
  endSec?: number;
  clozeWords?: string[];
}

export interface DiffWordToken {
  word: string;
  normalized: string;
  status: 'correct' | 'wrong' | 'missing';
  typed?: string;
}

export interface AnswerDiffResult {
  isMatch: boolean;
  accuracy: number;
  tokens: DiffWordToken[];
}

const ABBREVIATIONS = [
  'Mr.',
  'Mrs.',
  'Ms.',
  'Dr.',
  'Prof.',
  'Sr.',
  'Jr.',
  'St.',
  'vs.',
  'etc.',
  'e.g.',
  'i.e.',
  'a.m.',
  'p.m.',
  'U.S.',
  'U.K.',
  'No.',
  'Fig.',
];

const STOP_WORDS = new Set([
  'a', 'an', 'the', 'is', 'am', 'are', 'was', 'were', 'be', 'been', 'being',
  'i', 'you', 'he', 'she', 'it', 'we', 'they', 'me', 'him', 'her', 'us', 'them',
  'my', 'your', 'his', 'its', 'our', 'their', 'this', 'that', 'these', 'those',
  'in', 'on', 'at', 'to', 'of', 'for', 'with', 'by', 'from', 'as', 'and', 'or',
  'but', 'if', 'so', 'do', 'does', 'did', 'have', 'has', 'had', 'not', 'no', 'yes',
]);

export function extractBracketClozeWords(rawSentence: string): {
  cleanText: string;
  clozeWords: string[];
} {
  const clozeWords: string[] = [];
  const cleanText = rawSentence.replace(/\[([^\[\]]+)\]/g, (_match, inner: string) => {
    const trimmed = inner.trim();
    if (trimmed) {
      clozeWords.push(trimmed);
    }
    return trimmed;
  });
  return { cleanText: cleanText.replace(/\s+/g, ' ').trim(), clozeWords };
}

export function extractSpeakerLabel(line: string): { speaker?: string; text: string } {
  const match = line.match(/^([A-Za-zÀ-ỹ0-9][A-Za-zÀ-ỹ0-9 ._-]{0,22}):\s+(.+)$/);
  if (!match) {
    return { text: line.trim() };
  }
  const candidate = match[1].trim();
  const rest = match[2].trim();
  if (/^\d+$/.test(candidate) || candidate.split(/\s+/).length > 3) {
    return { text: line.trim() };
  }
  return { speaker: candidate, text: rest };
}

export function splitParagraphIntoSentences(rawParagraph: string): string[] {
  const text = rawParagraph.replace(/\r\n/g, '\n').trim();
  if (!text) return [];

  // Preserve explicit line breaks if user already pasted multi-line lines/dialogue
  const rawLines = text
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean);

  const sentences: string[] = [];

  for (const line of rawLines) {
    const { speaker, text: body } = extractSpeakerLabel(line);
    // Protect abbreviations, ellipsis, and decimals
    let protectedText = body
      .replace(/\.{3}/g, '___ELLIPSIS___')
      .replace(/(\d)\.(\d)/g, '$1___DEC___$2');

    for (const abbr of ABBREVIATIONS) {
      const escaped = abbr.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      protectedText = protectedText.replace(
        new RegExp(`\\b${escaped}`, 'gi'),
        (m) => m.replace(/\./g, '___DOT___')
      );
    }

    const parts = protectedText
      .split(/(?<=[.!?])\s+(?=[A-Z0-9"“(\[])/)
      .map((part) =>
        part
          .replace(/___ELLIPSIS___/g, '...')
          .replace(/___DEC___/g, '.')
          .replace(/___DOT___/g, '.')
          .replace(/\s+/g, ' ')
          .trim()
      )
      .filter(Boolean);

    parts.forEach((part, idx) => {
      if (speaker && idx === 0) {
        sentences.push(`${speaker}: ${part}`);
      } else {
        sentences.push(part);
      }
    });
  }

  return sentences;
}

export function parsePassagePair(
  rawEn: string,
  rawVi = ''
): ParsedSentenceSegment[] {
  const enSentences = splitParagraphIntoSentences(rawEn);
  const viSentences = rawVi.trim() ? splitParagraphIntoSentences(rawVi) : [];

  return enSentences.map((rawLine, idx) => {
    const { speaker, text } = extractSpeakerLabel(rawLine);
    const { cleanText, clozeWords } = extractBracketClozeWords(text);
    const viCandidate = viSentences[idx] || '';
    const { text: viClean } = extractSpeakerLabel(viCandidate);
    return {
      en: cleanText,
      vi: viClean,
      ...(speaker ? { speaker } : {}),
      ...(clozeWords.length > 0 ? { clozeWords } : {}),
    };
  });
}

function parseTimestampToSec(raw: string): number {
  const clean = raw.trim().replace(',', '.');
  const parts = clean.split(':').map((p) => Number(p));
  if (parts.some((n) => !Number.isFinite(n))) return 0;
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return parts[0] || 0;
}

export function parseSrtOrVtt(rawSubtitle: string): ParsedSentenceSegment[] {
  const text = rawSubtitle
    .replace(/^\uFEFF/, '')
    .replace(/\r\n/g, '\n')
    .replace(/^WEBVTT[^\n]*\n+/i, '')
    .trim();

  if (!text) return [];

  const blocks = text.split(/\n{2,}/);
  const results: ParsedSentenceSegment[] = [];

  for (const block of blocks) {
    const lines = block
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) continue;

    const timingIdx = lines.findIndex((l) => l.includes('-->'));
    if (timingIdx === -1) continue;

    const [startRaw, endRawWithCue] = lines[timingIdx].split('-->');
    const endRaw = (endRawWithCue || '').trim().split(/\s+/)[0] || '';
    const startSec = Math.round(parseTimestampToSec(startRaw) * 100) / 100;
    const endSec = Math.round(Math.max(startSec + 0.5, parseTimestampToSec(endRaw)) * 100) / 100;

    const captionLines = lines
      .slice(timingIdx + 1)
      .map((l) => l.replace(/<[^>]+>/g, '').trim())
      .filter(Boolean);
    if (captionLines.length === 0) continue;

    const rawCaption = captionLines.join(' ').replace(/\s+/g, ' ').trim();
    const { speaker, text: captionNoSpeaker } = extractSpeakerLabel(rawCaption);
    const { cleanText, clozeWords } = extractBracketClozeWords(captionNoSpeaker);
    if (!cleanText) continue;

    results.push({
      en: cleanText,
      vi: '',
      ...(speaker ? { speaker } : {}),
      startSec,
      endSec,
      ...(clozeWords.length > 0 ? { clozeWords } : {}),
    });
  }

  return results;
}

export function normalizeForDictation(value: string): string {
  return value
    .replace(/[’‘`´]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[—–]/g, '-')
    .toLowerCase()
    .replace(/[.,!?;:"()[\]{}…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function normalizeWordToken(token: string): string {
  return token
    .replace(/[’‘`´]/g, "'")
    .toLowerCase()
    .replace(/^[^a-z0-9']+|[^a-z0-9']+$/gi, '');
}

export function stripPunctuationKeepDisplay(token: string): string {
  return token.trim();
}

export function buildWordMask(sentence: string): string {
  return sentence
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => {
      const clean = normalizeWordToken(tok);
      if (!clean) return tok;
      return `${tok[0]}${'_'.repeat(Math.max(2, clean.length - 1))}`;
    })
    .join('  ');
}

export function analyzeAnswerDiff(input: string, expected: string): AnswerDiffResult {
  const cleanExpectedWords = expected
    .split(/\s+/)
    .map((w) => w.trim())
    .filter((w) => normalizeWordToken(w).length > 0);

  const cleanInputWords = input
    .replace(/[’‘`´]/g, "'")
    .trim()
    .split(/\s+/)
    .map((w) => normalizeWordToken(w))
    .filter(Boolean);

  if (cleanExpectedWords.length === 0) {
    return { isMatch: false, accuracy: 0, tokens: [] };
  }

  const expectedNorms = cleanExpectedWords.map((w) => normalizeWordToken(w));

  // Direct fast check
  if (
    expectedNorms.length === cleanInputWords.length &&
    expectedNorms.every((w, i) => w === cleanInputWords[i])
  ) {
    return {
      isMatch: true,
      accuracy: 100,
      tokens: cleanExpectedWords.map((word, i) => ({
        word,
        normalized: expectedNorms[i],
        status: 'correct',
        typed: cleanInputWords[i],
      })),
    };
  }

  // Word-level LCS alignment so missing/extra words don't desync the rest of the sentence
  const n = expectedNorms.length;
  const m = cleanInputWords.length;
  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      if (expectedNorms[i] === cleanInputWords[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const matchedExpected = new Array<boolean>(n).fill(false);
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (expectedNorms[i] === cleanInputWords[j]) {
      matchedExpected[i] = true;
      i += 1;
      j += 1;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      i += 1;
    } else {
      j += 1;
    }
  }

  let correctCount = 0;
  const tokens: DiffWordToken[] = cleanExpectedWords.map((word, idx) => {
    const matched = matchedExpected[idx];
    if (matched) {
      correctCount += 1;
      return {
        word,
        normalized: expectedNorms[idx],
        status: 'correct',
      };
    }
    const status = idx < cleanInputWords.length ? 'wrong' : 'missing';
    return {
      word,
      normalized: expectedNorms[idx],
      status,
    };
  });

  const accuracy = Math.round((correctCount / n) * 100);
  return {
    isMatch: false,
    accuracy,
    tokens,
  };
}

export function isSingleWordMatch(typed: string, expected: string): boolean {
  const a = normalizeWordToken(typed);
  const b = normalizeWordToken(expected);
  return Boolean(a) && a === b;
}

export interface ClozeSegment {
  type: 'text' | 'blank';
  content: string;
  blankIndex?: number;
  expected?: string;
}

export type ClozeDifficulty = 'easy' | 'medium' | 'hard';

export function pickClozeTargets(
  item: VocabItem,
  difficulty: ClozeDifficulty = 'medium'
): string[] {
  const words = item.en
    .split(/\s+/)
    .map((w) => ({ raw: w, norm: normalizeWordToken(w) }))
    .filter((w) => w.norm.length >= 3);

  const nonStop = words.filter((w) => !STOP_WORDS.has(w.norm));
  const pool = nonStop.length > 0 ? nonStop : words;
  const sortedByLen = [...pool].sort((a, b) => b.norm.length - a.norm.length);

  if (item.clozeWords && item.clozeWords.length > 0) {
    const teacherNorms = item.clozeWords.map((w) => w.trim()).filter(Boolean);
    if (difficulty === 'easy') {
      return teacherNorms.slice(0, 1);
    }
    if (difficulty === 'hard') {
      const chosen = new Set(teacherNorms.map((t) => normalizeWordToken(t)));
      const targetCount = Math.min(4, Math.max(chosen.size + 1, Math.ceil(pool.length * 0.55)));
      const out = [...teacherNorms];
      for (const cand of sortedByLen) {
        if (out.length >= targetCount) break;
        if (!chosen.has(cand.norm)) {
          chosen.add(cand.norm);
          out.push(cand.norm);
        }
      }
      return out.slice(0, 4);
    }
    return teacherNorms.slice(0, 3);
  }

  if (pool.length === 0) return [];

  const targetCount =
    difficulty === 'easy'
      ? 1
      : difficulty === 'hard'
      ? Math.min(4, Math.max(pool.length >= 2 ? 2 : 1, Math.ceil(pool.length * 0.55)))
      : pool.length >= 6
      ? 2
      : 1;

  const chosen = new Set<string>();
  for (const cand of sortedByLen) {
    chosen.add(cand.norm);
    if (chosen.size >= targetCount) break;
  }
  return Array.from(chosen);
}

export function buildClozeSegments(
  item: VocabItem,
  difficulty: ClozeDifficulty = 'medium'
): {
  segments: ClozeSegment[];
  answers: string[];
} {
  const targets = pickClozeTargets(item, difficulty).map((t) => normalizeWordToken(t));
  const tokens = item.en.split(/(\s+)/);
  const usedTargets = new Set<number>();
  const segments: ClozeSegment[] = [];
  const answers: string[] = [];

  for (const tok of tokens) {
    if (!tok) continue;
    if (/^\s+$/.test(tok)) {
      segments.push({ type: 'text', content: tok });
      continue;
    }

    const match = tok.match(/^([^A-Za-z0-9']*)([A-Za-z0-9']+(?:[-'][A-Za-z0-9']+)*)([^A-Za-z0-9']*)$/);
    if (!match) {
      segments.push({ type: 'text', content: tok });
      continue;
    }
    const [, lead, core, trail] = match;
    const normCore = normalizeWordToken(core);
    const targetIdx = targets.findIndex((t, idx) => !usedTargets.has(idx) && t === normCore);

    if (targetIdx !== -1) {
      usedTargets.add(targetIdx);
      if (lead) segments.push({ type: 'text', content: lead });
      const blankIndex = answers.length;
      answers.push(core);
      segments.push({
        type: 'blank',
        content: core,
        blankIndex,
        expected: core,
      });
      if (trail) segments.push({ type: 'text', content: trail });
    } else {
      segments.push({ type: 'text', content: tok });
    }
  }

  // Fallback: if no word matched (e.g., very short sentence), blank the last word
  if (answers.length === 0) {
    const fallbackWord = item.en.trim().split(/\s+/).pop() || item.en;
    const norm = normalizeWordToken(fallbackWord) || fallbackWord;
    return {
      segments: [{ type: 'blank', content: norm, blankIndex: 0, expected: norm }],
      answers: [norm],
    };
  }

  return { segments, answers };
}

export function estimateProportionalTimestamps(
  segments: ParsedSentenceSegment[],
  totalDurationSec: number
): ParsedSentenceSegment[] {
  if (segments.length === 0 || !Number.isFinite(totalDurationSec) || totalDurationSec <= 0) {
    return segments;
  }
  const weights = segments.map((s) => Math.max(4, s.en.length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);
  let cursor = 0;

  return segments.map((seg, idx) => {
    const slice = (weights[idx] / totalWeight) * totalDurationSec;
    const startSec = Math.round(cursor * 100) / 100;
    cursor += slice;
    const endSec =
      idx === segments.length - 1
        ? Math.round(totalDurationSec * 100) / 100
        : Math.round(cursor * 100) / 100;
    return {
      ...seg,
      startSec,
      endSec: Math.max(startSec + 0.4, endSec),
    };
  });
}

export async function readAudioDuration(fileOrBlob: Blob): Promise<number | undefined> {
  if (typeof window === 'undefined') return undefined;
  return new Promise((resolve) => {
    const url = URL.createObjectURL(fileOrBlob);
    const audio = new Audio();
    const cleanup = () => {
      URL.revokeObjectURL(url);
    };
    const timer = window.setTimeout(() => {
      cleanup();
      resolve(undefined);
    }, 5000);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      const dur = Number.isFinite(audio.duration) ? audio.duration : undefined;
      cleanup();
      resolve(dur);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      cleanup();
      resolve(undefined);
    };
    audio.src = url;
  });
}

export async function refineTimestampsWithSilenceDetection(
  fileOrBlob: Blob,
  segments: ParsedSentenceSegment[]
): Promise<ParsedSentenceSegment[]> {
  if (typeof window === 'undefined' || segments.length <= 1) return segments;
  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return segments;

  try {
    const arrayBuffer = await fileOrBlob.arrayBuffer();
    const ctx = new AudioCtx();
    const audioBuffer = await ctx.decodeAudioData(arrayBuffer);
    void ctx.close().catch(() => {});

    const duration = audioBuffer.duration;
    const channelData = audioBuffer.getChannelData(0);
    const sampleRate = audioBuffer.sampleRate;

    // Frame size 25ms -> compute RMS energy per frame
    const hopSec = 0.025;
    const hopSamples = Math.max(1, Math.floor(sampleRate * hopSec));
    const frameCount = Math.floor(channelData.length / hopSamples);
    if (frameCount < 10) return segments;

    const rmsValues = new Float32Array(frameCount);
    let maxRms = 0;
    for (let f = 0; f < frameCount; f += 1) {
      const start = f * hopSamples;
      let sumSq = 0;
      for (let k = 0; k < hopSamples; k += 1) {
        const v = channelData[start + k];
        sumSq += v * v;
      }
      const rms = Math.sqrt(sumSq / hopSamples);
      rmsValues[f] = rms;
      if (rms > maxRms) maxRms = rms;
    }

    if (maxRms <= 0.001) return segments;

    const silenceThreshold = Math.max(0.012, maxRms * 0.08);
    const refined = segments.map((s) => ({ ...s }));

    // Snap boundaries between adjacent sentences to lowest-energy silent pause within +/- 0.85s
    for (let idx = 0; idx < refined.length - 1; idx += 1) {
      const cur = refined[idx];
      const next = refined[idx + 1];
      const approxBoundary = cur.endSec ?? next.startSec ?? ((idx + 1) / refined.length) * duration;
      const searchStartSec = Math.max(0.2, approxBoundary - 0.85);
      const searchEndSec = Math.min(duration - 0.2, approxBoundary + 0.85);

      const startFrame = Math.max(0, Math.floor(searchStartSec / hopSec));
      const endFrame = Math.min(frameCount - 1, Math.ceil(searchEndSec / hopSec));

      let bestFrame = -1;
      let bestEnergy = Number.POSITIVE_INFINITY;

      for (let f = startFrame; f <= endFrame; f += 1) {
        const energy = rmsValues[f];
        if (energy < bestEnergy) {
          bestEnergy = energy;
          bestFrame = f;
        }
      }

      if (bestFrame !== -1 && bestEnergy <= silenceThreshold * 1.8) {
        const snappedSec = Math.round(bestFrame * hopSec * 100) / 100;
        const minCurEnd = (cur.startSec ?? 0) + 0.4;
        const maxNextStart = (next.endSec ?? duration) - 0.4;
        if (snappedSec > minCurEnd && snappedSec < maxNextStart) {
          cur.endSec = snappedSec;
          next.startSec = snappedSec;
        }
      }
    }

    return refined;
  } catch {
    return segments;
  }
}

export function formatSecLabel(sec?: number): string {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec < 0) return '0:00';
  const total = Math.floor(sec);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function formatSecPrecise(sec?: number): string {
  if (typeof sec !== 'number' || !Number.isFinite(sec) || sec < 0) return '0:00.0';
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  const whole = Math.floor(rem);
  const tenths = Math.floor((rem - whole) * 10);
  return `${mins}:${whole.toString().padStart(2, '0')}.${tenths}`;
}

export function encodeWav16BitMono(samples: Float32Array, sampleRate: number): Blob {
  const dataBytes = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataBytes);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i += 1) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataBytes, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, 'data');
  view.setUint32(40, dataBytes, true);

  let offset = 44;
  for (let i = 0; i < samples.length; i += 1) {
    const s = Math.max(-1, Math.min(1, samples[i]));
    view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    offset += 2;
  }
  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Slices a Blob/File audio source to [trimStartSec, trimEndSec] purely in the browser
 * and returns a compact mono 16-bit WAV File guaranteed to stay lightweight for upload.
 */
export async function sliceAudioBlobToWavFile(
  source: Blob,
  trimStartSec: number,
  trimEndSec: number,
  originalName = 'audio'
): Promise<{ file: File; durationSec: number }> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx || typeof OfflineAudioContext === 'undefined') {
    throw new Error('Trình duyệt không hỗ trợ cắt audio trực tiếp.');
  }

  const ctx = new AudioCtx();
  let decoded: AudioBuffer;
  try {
    const arrayBuffer = await source.arrayBuffer();
    decoded = await ctx.decodeAudioData(arrayBuffer);
  } finally {
    void ctx.close().catch(() => {});
  }

  const safeStart = Math.max(0, Math.min(trimStartSec, Math.max(0, decoded.duration - 0.3)));
  const safeEnd = Math.max(safeStart + 0.3, Math.min(trimEndSec, decoded.duration));
  const sliceDuration = safeEnd - safeStart;

  // Choose clean speech sample rate that stays comfortably under 10 MB for up to 5 min
  const targetRate = sliceDuration > 180 ? 12000 : sliceDuration > 90 ? 16000 : 22050;
  const frameCount = Math.max(1, Math.ceil(sliceDuration * targetRate));
  const offline = new OfflineAudioContext(1, frameCount, targetRate);
  const bufferSrc = offline.createBufferSource();
  bufferSrc.buffer = decoded;
  bufferSrc.connect(offline.destination);
  bufferSrc.start(0, safeStart, sliceDuration);
  const rendered = await offline.startRendering();

  const wavBlob = encodeWav16BitMono(rendered.getChannelData(0), targetRate);
  const baseName = originalName.replace(/\.[^.]+$/, '').replace(/[^a-zA-Z0-9_-]+/g, '_') || 'audio';
  const file = new File([wavBlob], `${baseName}_trimmed.wav`, { type: 'audio/wav' });
  return {
    file,
    durationSec: Math.round(rendered.duration * 100) / 100,
  };
}

export async function prepareCompactAudioForAI(
  file: Blob,
  originalMime: string
): Promise<{ blob: Blob; mimeType: string }> {
  const fallbackMime = originalMime || file.type || 'audio/mpeg';
  // Keep compact MP3/M4A files untouched when <= 1.8 MB
  if (file.size <= 1.8 * 1024 * 1024) {
    return { blob: file, mimeType: fallbackMime };
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx || typeof OfflineAudioContext === 'undefined') {
      return { blob: file, mimeType: fallbackMime };
    }
    const ctx = new AudioCtx();
    const arrayBuffer = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(arrayBuffer);
    await ctx.close().catch(() => {});

    const targetRate = decoded.duration > 120 ? 8000 : 12000;
    const frameCount = Math.max(1, Math.ceil(decoded.duration * targetRate));
    const offline = new OfflineAudioContext(1, frameCount, targetRate);
    const source = offline.createBufferSource();
    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);
    const rendered = await offline.startRendering();
    const monoWav = encodeWav16BitMono(rendered.getChannelData(0), targetRate);
    if (monoWav.size < file.size) {
      return { blob: monoWav, mimeType: 'audio/wav' };
    }
    return { blob: file, mimeType: fallbackMime };
  } catch {
    return { blob: file, mimeType: fallbackMime };
  }
}
