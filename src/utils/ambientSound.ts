import type { ResolvedWeather } from '../components/SceneWeatherLayer';

/**
 * Pure Web Audio API ambient soundscape synthesizer for the lesson video & 2D stage.
 * Produces soft rain, swaying wind/breeze, gentle melodic birdsong, and subtle indoor
 * hush with smooth crossfading and auto-ducking while English speech plays.
 */
interface AmbientGraph {
  ctx: AudioContext;
  masterGain: GainNode;
  rainGain: GainNode;
  rainPatterGain: GainNode;
  windGain: GainNode;
  windFilter: BiquadFilterNode;
  windLfoOsc: OscillatorNode;
  rainSource: AudioBufferSourceNode;
  windSource: AudioBufferSourceNode;
}

let graph: AmbientGraph | null = null;
let birdTimerId: number | null = null;
let currentEnabled = false;
let currentWeather: ResolvedWeather = 'clear';
let currentVolume = 0.45;
let currentDucking = false;

function createPinkNoiseBuffer(ctx: AudioContext, seconds = 3.5): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  // Paul Kellet pink noise approximation for warm, natural rain & breeze texture
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < length; i += 1) {
    const white = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + white * 0.0555179;
    b1 = 0.99332 * b1 + white * 0.0750759;
    b2 = 0.96900 * b2 + white * 0.1538520;
    b3 = 0.86650 * b3 + white * 0.3104856;
    b4 = 0.55000 * b4 + white * 0.5329522;
    b5 = -0.7616 * b5 - white * 0.0168980;
    output[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
    b6 = white * 0.115926;
  }
  return buffer;
}

function ensureGraph(): AmbientGraph | null {
  if (typeof window === 'undefined') return null;
  if (graph && graph.ctx.state !== 'closed') {
    if (graph.ctx.state === 'suspended') {
      graph.ctx.resume().catch(() => {});
    }
    return graph;
  }

  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;

    const ctx = new Ctx();
    const noiseBuffer = createPinkNoiseBuffer(ctx, 4);

    const masterGain = ctx.createGain();
    masterGain.gain.value = 0;
    masterGain.connect(ctx.destination);

    // Rain body (warm lowpass pink noise)
    const rainSource = ctx.createBufferSource();
    rainSource.buffer = noiseBuffer;
    rainSource.loop = true;

    const rainFilter = ctx.createBiquadFilter();
    rainFilter.type = 'lowpass';
    rainFilter.frequency.value = 1350;
    rainFilter.Q.value = 0.6;

    const rainGain = ctx.createGain();
    rainGain.gain.value = 0;

    // Gentle patter shimmer (soft bandpass)
    const rainPatterFilter = ctx.createBiquadFilter();
    rainPatterFilter.type = 'bandpass';
    rainPatterFilter.frequency.value = 3400;
    rainPatterFilter.Q.value = 0.7;

    const rainPatterGain = ctx.createGain();
    rainPatterGain.gain.value = 0;

    rainSource.connect(rainFilter);
    rainFilter.connect(rainGain);
    rainGain.connect(masterGain);

    rainSource.connect(rainPatterFilter);
    rainPatterFilter.connect(rainPatterGain);
    rainPatterGain.connect(masterGain);

    // Gentle breeze / autumn wind (slowly LFO-modulated bandpass noise)
    const windSource = ctx.createBufferSource();
    windSource.buffer = noiseBuffer;
    windSource.loop = true;

    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'bandpass';
    windFilter.frequency.value = 340;
    windFilter.Q.value = 1.4;

    const windLfoOsc = ctx.createOscillator();
    windLfoOsc.type = 'sine';
    windLfoOsc.frequency.value = 0.14;
    const windLfoGain = ctx.createGain();
    windLfoGain.gain.value = 110;
    windLfoOsc.connect(windLfoGain);
    windLfoGain.connect(windFilter.frequency);

    const windGain = ctx.createGain();
    windGain.gain.value = 0;

    windSource.connect(windFilter);
    windFilter.connect(windGain);
    windGain.connect(masterGain);

    rainSource.start();
    windSource.start();
    windLfoOsc.start();

    graph = {
      ctx,
      masterGain,
      rainGain,
      rainPatterGain,
      windGain,
      windFilter,
      windLfoOsc,
      rainSource,
      windSource,
    };
    return graph;
  } catch {
    return null;
  }
}

function playSingleBirdChirp(): void {
  if (!graph || !currentEnabled || graph.ctx.state !== 'running') return;
  try {
    const ctx = graph.ctx;
    const now = ctx.currentTime;
    const chirpCount = Math.random() < 0.45 ? 2 : 3;
    const baseFreq = 2050 + Math.random() * 950;
    const duckScale = currentDucking ? 0.48 : 1;

    for (let i = 0; i < chirpCount; i += 1) {
      const start = now + i * (0.14 + Math.random() * 0.08);
      const dur = 0.1 + Math.random() * 0.07;

      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      osc.type = i % 2 === 0 ? 'sine' : 'triangle';

      const pitchUp = Math.random() > 0.35;
      osc.frequency.setValueAtTime(pitchUp ? baseFreq : baseFreq * 1.18, start);
      osc.frequency.exponentialRampToValueAtTime(
        pitchUp ? baseFreq * (1.22 + Math.random() * 0.16) : baseFreq * 0.88,
        start + dur
      );

      const peak = Math.min(0.08, 0.055 * duckScale);
      noteGain.gain.setValueAtTime(0.0001, start);
      noteGain.gain.linearRampToValueAtTime(peak, start + 0.018);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, start + dur);

      osc.connect(noteGain);
      noteGain.connect(graph.masterGain);
      osc.start(start);
      osc.stop(start + dur + 0.03);
    }
  } catch {
    // Ignore transient audio scheduling errors
  }
}

function clearBirdTimer(): void {
  if (birdTimerId !== null && typeof window !== 'undefined') {
    window.clearTimeout(birdTimerId);
    birdTimerId = null;
  }
}

function scheduleBirds(): void {
  clearBirdTimer();
  if (!currentEnabled || typeof window === 'undefined') return;
  const shouldSing =
    currentWeather === 'sunny' || currentWeather === 'clear' || currentWeather === 'autumn';
  if (!shouldSing) return;

  const baseDelay =
    currentWeather === 'sunny' ? 2800 : currentWeather === 'autumn' ? 4600 : 5400;
  const jitter = Math.random() * 2800;

  birdTimerId = window.setTimeout(() => {
    if (currentEnabled && (currentWeather === 'sunny' || currentWeather === 'clear' || currentWeather === 'autumn')) {
      playSingleBirdChirp();
      scheduleBirds();
    }
  }, baseDelay + jitter);
}

function applyMixTargets(): void {
  if (!graph || graph.ctx.state === 'closed') return;
  const now = graph.ctx.currentTime;
  const tau = 0.28; // gentle ~280ms smoothing — zero clicks!

  const duckScale = currentDucking ? 0.56 : 1;
  const effectiveMaster = currentEnabled ? Math.min(1, Math.max(0, currentVolume)) * duckScale : 0;

  graph.masterGain.gain.setTargetAtTime(effectiveMaster, now, tau);

  // Target per-layer balance tuned so speech remains crystal clear
  let rainTarget = 0;
  let patterTarget = 0;
  let windTarget = 0;
  let windFreq = 320;

  if (currentWeather === 'rain') {
    rainTarget = 0.85;
    patterTarget = 0.34;
    windTarget = 0.14;
    windFreq = 260;
  } else if (currentWeather === 'autumn') {
    rainTarget = 0;
    patterTarget = 0;
    windTarget = 0.42;
    windFreq = 380;
  } else if (currentWeather === 'snow') {
    rainTarget = 0;
    patterTarget = 0;
    windTarget = 0.32;
    windFreq = 460;
  } else if (currentWeather === 'sunny') {
    rainTarget = 0;
    patterTarget = 0;
    windTarget = 0.16;
    windFreq = 280;
  } else {
    // clear: ultra-soft soothing hush
    rainTarget = 0;
    patterTarget = 0;
    windTarget = 0.08;
    windFreq = 230;
  }

  graph.rainGain.gain.setTargetAtTime(rainTarget, now, tau);
  graph.rainPatterGain.gain.setTargetAtTime(patterTarget, now, tau);
  graph.windGain.gain.setTargetAtTime(windTarget, now, tau);
  graph.windFilter.frequency.setTargetAtTime(windFreq, now, 0.5);
}

export function updateAmbientSound(opts: {
  enabled: boolean;
  weather: ResolvedWeather;
  volume: number;
  ducking?: boolean;
}): void {
  const prevEnabled = currentEnabled;
  const prevWeather = currentWeather;
  currentEnabled = opts.enabled;
  currentWeather = opts.weather;
  currentVolume = Math.min(1, Math.max(0, opts.volume));
  if (typeof opts.ducking === 'boolean') {
    currentDucking = opts.ducking;
  }

  if (currentEnabled) {
    const g = ensureGraph();
    if (!g) return;
    applyMixTargets();
    if (!prevEnabled || prevWeather !== currentWeather) {
      if (!prevEnabled && (currentWeather === 'sunny' || currentWeather === 'clear')) {
        // Gentle welcome chirp when learner turns ambient sound on in sunny/clear scenes
        window.setTimeout(() => {
          if (currentEnabled) playSingleBirdChirp();
        }, 420);
      }
      scheduleBirds();
    }
  } else {
    clearBirdTimer();
    if (graph) {
      applyMixTargets();
    }
  }
}

export function setAmbientDucking(isSpeaking: boolean): void {
  if (currentDucking === isSpeaking) return;
  currentDucking = isSpeaking;
  if (graph && currentEnabled) {
    applyMixTargets();
  }
}

export function stopAmbientSound(): void {
  currentEnabled = false;
  clearBirdTimer();
  if (!graph) return;
  try {
    const now = graph.ctx.currentTime;
    graph.masterGain.gain.setTargetAtTime(0, now, 0.12);
  } catch {
    // ignore teardown errors
  }
}
