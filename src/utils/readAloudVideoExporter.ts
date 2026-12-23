import type { AccentCode, VocabItem } from '../data/flyersDecks';
import { formatSpokenReadAloudText } from '../data/readAloudDecks';
import { splitExampleHighlights } from './highlightExample';
import { formatPos } from './speech';

export type ReadAloudPhase = 'word1' | 'pause1' | 'word2' | 'pause2' | 'example' | 'gap';

export const READ_ALOUD_WORD_VOICE = 'Kore';
export const READ_ALOUD_EXAMPLE_VOICE = 'Puck';

const clientTtsCache = new Map<string, string>(); // key -> base64 WAV

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const len = binary.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes.buffer;
}

export async function fetchReadAloudTtsBase64(params: {
  text: string;
  voice: 'Kore' | 'Puck' | 'Zephyr' | 'Charon' | 'Fenrir';
  language: AccentCode;
  style: string;
  signal?: AbortSignal;
}): Promise<string> {
  const key = `${params.language}|${params.voice}|${params.style}|${params.text}`;
  const cached = clientTtsCache.get(key);
  if (cached) return cached;

  const resp = await fetch('/api/readaloud/tts', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      text: params.text,
      voice: params.voice,
      language: params.language,
      style: params.style,
    }),
    signal: params.signal,
  });

  if (!resp.ok) {
    let message = 'Không tạo được giọng đọc AI.';
    try {
      const errData = (await resp.json()) as { error?: string };
      if (errData?.error) message = errData.error;
    } catch {
      // ignore json error
    }
    throw new Error(message);
  }

  const data = (await resp.json()) as { audioBase64?: string };
  if (!data.audioBase64) {
    throw new Error('Không nhận được âm thanh giọng đọc.');
  }
  if (clientTtsCache.size > 160) {
    const oldest = clientTtsCache.keys().next().value;
    if (oldest) clientTtsCache.delete(oldest);
  }
  clientTtsCache.set(key, data.audioBase64);
  return data.audioBase64;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const lines: string[] = [];
  let line = words[0];
  for (let i = 1; i < words.length; i += 1) {
    const next = `${line} ${words[i]}`;
    if (ctx.measureText(next).width <= maxWidth) {
      line = next;
    } else {
      lines.push(line);
      line = words[i];
    }
  }
  lines.push(line);
  return lines;
}

interface SlideRenderState {
  deckTitle: string;
  item: VocabItem;
  index: number;
  total: number;
  phase: ReadAloudPhase;
  phaseProgress: number; // 0..1
  showVi: boolean;
  showIpa: boolean;
  repeatTwice: boolean;
}

function renderSlideToCanvas(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: SlideRenderState
) {
  const { deckTitle, item, index, total, phase, phaseProgress, showVi, showIpa, repeatTwice } =
    state;

  // Clean bright classroom background
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#F8FBFF');
  bg.addColorStop(1, '#EEF5FD');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle decorative border card
  const padX = 56;
  const padY = 48;
  const cardW = width - padX * 2;
  const cardH = height - padY * 2;

  ctx.save();
  ctx.shadowColor = 'rgba(26, 58, 92, 0.08)';
  ctx.shadowBlur = 32;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#FFFFFF';
  drawRoundedRect(ctx, padX, padY, cardW, cardH, 32);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#D7E5F5';
  ctx.lineWidth = 3;
  drawRoundedRect(ctx, padX, padY, cardW, cardH, 32);
  ctx.stroke();

  // Top progress bar inside card
  const barW = cardW - 96;
  const barX = padX + 48;
  const barY = padY + 34;
  ctx.fillStyle = '#E6EFF9';
  drawRoundedRect(ctx, barX, barY, barW, 8, 4);
  ctx.fill();
  ctx.fillStyle = '#1769AA';
  const overallFrac = (index + 1) / Math.max(1, total);
  drawRoundedRect(ctx, barX, barY, Math.max(16, barW * overallFrac), 8, 4);
  ctx.fill();

  // Header metadata row
  ctx.textBaseline = 'middle';
  ctx.font = '700 22px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = '#5C7A99';
  ctx.textAlign = 'left';
  ctx.fillText(deckTitle, barX, barY + 38);

  ctx.textAlign = 'right';
  ctx.fillStyle = '#1A3A5C';
  ctx.fillText(`${index + 1} / ${total}`, barX + barW, barY + 38);

  // Phase badge center top
  const phaseMeta: Record<ReadAloudPhase, { label: string; bg: string; fg: string }> = {
    word1: {
      label: repeatTwice ? 'LẦN 1 · NGHE TỪ (GIỌNG CÔ)' : 'NGHE TỪ (GIỌNG CÔ)',
      bg: '#E4F5FF',
      fg: '#07539B',
    },
    pause1: {
      label: 'LẶP LẠI THEO NHÉ…',
      bg: '#FFF3CC',
      fg: '#8A5A00',
    },
    word2: {
      label: 'LẦN 2 · ĐỌC CHẬM RÕ',
      bg: '#DFF6F3',
      fg: '#0B7A6F',
    },
    pause2: {
      label: 'ĐỌC LẠI LẦN NỮA…',
      bg: '#FFF3CC',
      fg: '#8A5A00',
    },
    example: {
      label: 'VÍ DỤ · GIỌNG ĐỌC XEN KẼ',
      bg: '#FFE8F0',
      fg: '#B01E59',
    },
    gap: {
      label: 'CHUẨN BỊ TỪ TIẾP THEO',
      bg: '#EEF2F6',
      fg: '#475569',
    },
  };
  const pm = phaseMeta[phase];
  ctx.font = '800 20px "Plus Jakarta Sans", system-ui, sans-serif';
  const badgeW = ctx.measureText(pm.label).width + 44;
  const badgeH = 44;
  const badgeX = (width - badgeW) / 2;
  const badgeY = padY + 112;
  ctx.fillStyle = pm.bg;
  drawRoundedRect(ctx, badgeX, badgeY, badgeW, badgeH, 22);
  ctx.fill();
  ctx.fillStyle = pm.fg;
  ctx.textAlign = 'center';
  ctx.fillText(pm.label, width / 2, badgeY + badgeH / 2 + 1);

  // Big clean target word/phrase
  const isWordFocus = phase === 'word1' || phase === 'word2' || phase === 'pause1' || phase === 'pause2';
  const mainLen = item.en.length;
  const mainFontSize = mainLen <= 12 ? 96 : mainLen <= 20 ? 78 : mainLen <= 28 ? 64 : 52;
  ctx.font = `800 ${mainFontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.fillStyle = isWordFocus ? '#102A43' : '#2E4C6B';
  ctx.textAlign = 'center';

  const wordLines = wrapTextLines(ctx, item.en, cardW - 140);
  const wordLineH = mainFontSize * 1.15;
  const wordStartY = showVi || showIpa ? 292 : 330;
  wordLines.slice(0, 2).forEach((ln, li) => {
    ctx.fillText(ln, width / 2, wordStartY + li * wordLineH);
  });

  // Optional POS + IPA row
  let cursorY = wordStartY + Math.min(2, wordLines.length) * wordLineH - mainFontSize * 0.28 + 26;
  const metaParts: string[] = [];
  if (item.pos) metaParts.push(`(${formatPos(item.pos)})`);
  if (showIpa && item.ipa) metaParts.push(item.ipa);
  if (metaParts.length > 0) {
    ctx.font = '600 28px "JetBrains Mono", monospace';
    ctx.fillStyle = '#1769AA';
    ctx.fillText(metaParts.join('   '), width / 2, cursorY);
    cursorY += 44;
  }

  // Optional Vietnamese meaning
  if (showVi && item.vi) {
    ctx.font = '700 36px "Plus Jakarta Sans", system-ui, sans-serif';
    ctx.fillStyle = '#334E68';
    const viLines = wrapTextLines(ctx, item.vi, cardW - 160);
    viLines.slice(0, 2).forEach((ln, li) => {
      ctx.fillText(ln, width / 2, cursorY + li * 44);
    });
    cursorY += Math.min(2, viLines.length) * 44 + 16;
  }

  // Example sentence box
  if (item.example) {
    const boxW = cardW - 140;
    const boxX = (width - boxW) / 2;
    const boxY = Math.max(438, Math.min(478, cursorY + 4));
    const boxH = 148;
    const isExampleActive = phase === 'example';

    ctx.fillStyle = isExampleActive ? '#FFF6F9' : '#F4F8FC';
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 22);
    ctx.fill();
    ctx.strokeStyle = isExampleActive ? '#ED2455' : '#D7E5F5';
    ctx.lineWidth = isExampleActive ? 3.5 : 2;
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 22);
    ctx.stroke();

    // Render sentence with target highlight using segment measurements
    const segments = splitExampleHighlights(item.example, item);
    ctx.font = '700 32px "Plus Jakarta Sans", system-ui, sans-serif';
    const fullLineWidth = ctx.measureText(item.example).width;
    const exCenterY = item.exampleVi && showVi ? boxY + 54 : boxY + boxH / 2;

    if (fullLineWidth <= boxW - 64) {
      let x = (width - fullLineWidth) / 2;
      ctx.textAlign = 'left';
      for (const seg of segments) {
        ctx.fillStyle = seg.bold ? '#C22568' : '#102A43';
        ctx.font = `${seg.bold ? '800' : '600'} 32px "Plus Jakarta Sans", system-ui, sans-serif`;
        ctx.fillText(seg.text, x, exCenterY);
        x += ctx.measureText(seg.text).width;
      }
    } else {
      ctx.textAlign = 'center';
      ctx.fillStyle = '#102A43';
      ctx.font = '600 28px "Plus Jakarta Sans", system-ui, sans-serif';
      const exLines = wrapTextLines(ctx, item.example, boxW - 64);
      exLines.slice(0, 2).forEach((ln, li) => {
        ctx.fillText(ln, width / 2, boxY + 42 + li * 34);
      });
    }

    if (showVi && item.exampleVi) {
      ctx.textAlign = 'center';
      ctx.font = '500 23px "Plus Jakarta Sans", system-ui, sans-serif';
      ctx.fillStyle = '#52606D';
      const evLines = wrapTextLines(ctx, item.exampleVi, boxW - 64);
      ctx.fillText(evLines[0] || '', width / 2, boxY + 108);
    }
  }

  // Animated phase progress line at bottom of card (great visual cue during pauses!)
  const pBarW = cardW - 140;
  const pBarX = (width - pBarW) / 2;
  const pBarY = padY + cardH - 36;
  ctx.fillStyle = '#E6EFF9';
  drawRoundedRect(ctx, pBarX, pBarY, pBarW, 10, 5);
  ctx.fill();
  ctx.fillStyle =
    phase === 'pause1' || phase === 'pause2'
      ? '#F59E0B'
      : phase === 'example'
      ? '#E11D48'
      : '#1769AA';
  const fillW = Math.max(8, pBarW * Math.max(0, Math.min(1, phaseProgress)));
  drawRoundedRect(ctx, pBarX, pBarY, fillW, 10, 5);
  ctx.fill();
}

function chooseBestVideoMimeType(): string {
  const candidates = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];
  for (const mime of candidates) {
    if (typeof MediaRecorder !== 'undefined' && MediaRecorder.isTypeSupported(mime)) {
      return mime;
    }
  }
  return '';
}

function waitWithSignal(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Cancelled', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Cancelled', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

export interface ExportReadAloudVideoOptions {
  deckTitle: string;
  items: VocabItem[];
  accent: AccentCode;
  repeatTwice: boolean;
  repeatPauseSec: number;
  speed: number;
  showVi: boolean;
  showIpa: boolean;
  signal?: AbortSignal;
  onProgress?: (info: { phaseLabel: string; done: number; total: number }) => void;
}

export async function exportReadAloudVideo(
  options: ExportReadAloudVideoOptions
): Promise<{ blob: Blob; filename: string; mimeType: string }> {
  const {
    deckTitle,
    items,
    accent,
    repeatTwice,
    repeatPauseSec,
    speed,
    showVi,
    showIpa,
    signal,
    onProgress,
  } = options;

  if (items.length === 0) {
    throw new Error('Không có từ vựng nào để xuất video.');
  }

  const mimeType = chooseBestVideoMimeType();
  if (!mimeType || typeof MediaRecorder === 'undefined') {
    throw new Error('Trình duyệt hiện tại chưa hỗ trợ xuất video trực tiếp. Vui lòng dùng Chrome hoặc Edge.');
  }

  const audioCtx = new AudioContext();
  await audioCtx.resume().catch(() => {});

  // Step 1: Pre-fetch & decode real WAV speech clips for every item (alternating Kore + Puck)
  type ItemAudioClips = {
    item: VocabItem;
    wordFast: AudioBuffer;
    wordSlow: AudioBuffer;
    exampleBuf: AudioBuffer | null;
  };
  const clips: ItemAudioClips[] = [];

  for (let i = 0; i < items.length; i += 1) {
    if (signal?.aborted) {
      void audioCtx.close();
      throw new DOMException('Cancelled', 'AbortError');
    }
    const item = items[i];
    onProgress?.({
      phaseLabel: `Đang tạo giọng đọc ${i + 1}/${items.length}: ${item.en}`,
      done: i,
      total: items.length * 2,
    });

    const spokenWord = formatSpokenReadAloudText(item);
    const wordB64 = await fetchReadAloudTtsBase64({
      text: spokenWord,
      voice: READ_ALOUD_WORD_VOICE,
      language: accent,
      style: 'Clear, warm English teacher pronouncing carefully for young learners',
      signal,
    });
    const wordFast = await audioCtx.decodeAudioData(base64ToArrayBuffer(wordB64).slice(0));

    let wordSlow = wordFast;
    if (repeatTwice) {
      const slowB64 = await fetchReadAloudTtsBase64({
        text: spokenWord,
        voice: READ_ALOUD_WORD_VOICE,
        language: accent,
        style: 'Read very clearly and slowly, emphasizing every syllable for students to repeat',
        signal,
      });
      wordSlow = await audioCtx.decodeAudioData(base64ToArrayBuffer(slowB64).slice(0));
    }

    let exampleBuf: AudioBuffer | null = null;
    if (item.example && item.example.trim()) {
      const exB64 = await fetchReadAloudTtsBase64({
        text: item.example.trim(),
        voice: READ_ALOUD_EXAMPLE_VOICE,
        language: accent,
        style: 'Friendly, natural young storyteller reading a short easy example sentence',
        signal,
      });
      exampleBuf = await audioCtx.decodeAudioData(base64ToArrayBuffer(exB64).slice(0));
    }

    clips.push({ item, wordFast, wordSlow, exampleBuf });
  }

  // Step 2: Record HD canvas + mixed AudioContext stream into a downloadable video file
  const width = 1280;
  const height = 720;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    void audioCtx.close();
    throw new Error('Không khởi tạo được khung vẽ video.');
  }

  const dest = audioCtx.createMediaStreamDestination();
  const canvasStream = canvas.captureStream(30);
  const combinedStream = new MediaStream([
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ]);

  const chunks: BlobPart[] = [];
  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 2_600_000,
    audioBitsPerSecond: 128_000,
  });
  recorder.ondataavailable = (ev) => {
    if (ev.data && ev.data.size > 0) chunks.push(ev.data);
  };

  const stopPromise = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => resolve(new Blob(chunks, { type: mimeType }));
    recorder.onerror = () => reject(new Error('Lỗi khi ghi file video.'));
  });

  recorder.start(250);

  const playSegment = async (
    item: VocabItem,
    index: number,
    phase: ReadAloudPhase,
    buffer: AudioBuffer | null,
    durationMsFallback: number
  ) => {
    const startTs = performance.now();
    let totalMs = durationMsFallback;
    let source: AudioBufferSourceNode | null = null;

    if (buffer) {
      const rate = Math.max(0.75, Math.min(1.2, speed));
      totalMs = (buffer.duration / rate) * 1000;
      source = audioCtx.createBufferSource();
      source.buffer = buffer;
      source.playbackRate.value = rate;
      source.connect(dest);
      source.start();
    }

    const stepTick = 40;
    try {
      while (true) {
        if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError');
        const elapsed = performance.now() - startTs;
        const frac = Math.min(1, elapsed / Math.max(1, totalMs));
        renderSlideToCanvas(ctx, width, height, {
          deckTitle,
          item,
          index,
          total: clips.length,
          phase,
          phaseProgress: frac,
          showVi,
          showIpa,
          repeatTwice,
        });
        if (elapsed >= totalMs) break;
        await waitWithSignal(Math.min(stepTick, totalMs - elapsed), signal);
      }
    } finally {
      if (source) {
        try {
          source.stop();
        } catch {
          // already finished
        }
        source.disconnect();
      }
    }
  };

  try {
    const pauseMs = Math.max(0, repeatPauseSec) * 1000;
    for (let i = 0; i < clips.length; i += 1) {
      const clip = clips[i];
      onProgress?.({
        phaseLabel: `Đang ghi video slide ${i + 1}/${clips.length}: ${clip.item.en}`,
        done: items.length + i,
        total: items.length * 2,
      });

      await playSegment(clip.item, i, 'word1', clip.wordFast, 1200);
      if (pauseMs > 0) {
        await playSegment(clip.item, i, 'pause1', null, pauseMs);
      }
      if (repeatTwice) {
        await playSegment(clip.item, i, 'word2', clip.wordSlow, 1400);
        if (pauseMs > 0) {
          await playSegment(clip.item, i, 'pause2', null, pauseMs);
        }
      }
      if (clip.exampleBuf) {
        await playSegment(clip.item, i, 'example', clip.exampleBuf, 2000);
      }
      await playSegment(clip.item, i, 'gap', null, i === clips.length - 1 ? 650 : 450);
    }

    onProgress?.({
      phaseLabel: 'Đang hoàn tất file video…',
      done: items.length * 2,
      total: items.length * 2,
    });
    recorder.stop();
    const blob = await stopPromise;
    const ext = mimeType.includes('mp4') ? 'mp4' : 'webm';
    const safeSlug = deckTitle
      .toLowerCase()
      .replace(/[^a-z0-9\u00C0-\u024F\u1E00-\u1EFF]+/gi, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'read-aloud';
    return {
      blob,
      filename: `${safeSlug}.${ext}`,
      mimeType,
    };
  } finally {
    if (recorder.state !== 'inactive') {
      try {
        recorder.stop();
      } catch {
        // ignore
      }
    }
    canvasStream.getTracks().forEach((t) => t.stop());
    dest.stream.getTracks().forEach((t) => t.stop());
    void audioCtx.close();
  }
}
