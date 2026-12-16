import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  Flame,
  Heart,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
  Wind,
  XCircle,
} from 'lucide-react';
import { VocabItem } from '../data/flyersDecks';
import { formatPos, speakEnglish } from '../utils/speech';
import {
  playBoostDashFx,
  playBossHitPlayerFx,
  playCelebrationFanfareFx,
  playCollectStarFx,
} from '../utils/soundFx';
import { FireworksOverlay } from './FireworksOverlay';

interface SkyPilotGameProps {
  items: VocabItem[];
  deckTitle: string;
  onProgress?: (stats: {
    score: number;
    correctCount: number;
    wrongCount: number;
    completed: boolean;
  }) => void;
}

type GameState = 'TITLE_MENU' | 'PLAYING' | 'PAUSED' | 'VICTORY' | 'GAME_OVER';
type FlightSpeed = 'chill' | 'normal' | 'turbo';

interface SpeedPreset {
  label: string;
  desc: string;
  baseBannerSpeed: number;
  totalWaves: number;
  distractorCount: number;
  stormInterval: number;
}

const SPEED_PRESETS: Record<FlightSpeed, SpeedPreset> = {
  chill: {
    label: 'Thư giãn',
    desc: 'Bay êm · 8 đợt',
    baseBannerSpeed: 105,
    totalWaves: 8,
    distractorCount: 2,
    stormInterval: 5.5,
  },
  normal: {
    label: 'Tiêu chuẩn',
    desc: 'Cân bằng · 10 đợt',
    baseBannerSpeed: 138,
    totalWaves: 10,
    distractorCount: 3,
    stormInterval: 4.2,
  },
  turbo: {
    label: 'Siêu tốc',
    desc: 'Phản xạ cao · 12 đợt',
    baseBannerSpeed: 172,
    totalWaves: 12,
    distractorCount: 3,
    stormInterval: 3.1,
  },
};

const CANVAS_W = 860;
const CANVAS_H = 500;
const HUD_SAFE_TOP = 90;
const SAFE_BOTTOM = 44;
const MAX_HEARTS = 3;
const MAX_PARTICLES = 90;
const DASH_DURATION = 0.24;
const DASH_COOLDOWN = 1.7;

interface WordBannerEntity {
  id: string;
  label: string;
  isCorrect: boolean;
  x: number;
  y: number;
  baseY: number;
  w: number;
  h: number;
  vx: number;
  bobPhase: number;
  alive: boolean;
}

interface StormHazard {
  x: number;
  y: number;
  r: number;
  vx: number;
  state: 'telegraph' | 'active';
  timer: number;
  alive: boolean;
}

interface Particle {
  active: boolean;
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

interface FloatingText {
  x: number;
  y: number;
  vy: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

interface BgCloud {
  x: number;
  y: number;
  scale: number;
  speed: number;
  alpha: number;
}

interface SimulationState {
  gameState: GameState;
  preset: SpeedPreset;
  waveList: VocabItem[];
  waveIndex: number;
  player: {
    x: number;
    y: number;
    vx: number;
    vy: number;
    tilt: number;
    scaleX: number;
    scaleY: number;
    invulnTimer: number;
    dashTimer: number;
    dashCooldown: number;
    hitFlashTimer: number;
  };
  banners: WordBannerEntity[];
  storms: StormHazard[];
  stormSpawnTimer: number;
  particles: Particle[];
  floatingTexts: FloatingText[];
  clouds: BgCloud[];
  stars: Array<{ x: number; y: number; r: number; phase: number }>;
  hitstopTimer: number;
  shakeTimer: number;
  shakeMag: number;
  waveTransitionTimer: number;
  score: number;
  streak: number;
  maxStreak: number;
  hearts: number;
  correctCount: number;
  wrongCount: number;
  elapsedTime: number;
  pointerActive: boolean;
  pointerX: number;
  pointerY: number;
}

function shuffleList<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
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

function createInitialParticles(): Particle[] {
  return Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    life: 0,
    maxLife: 0.5,
    size: 4,
    color: '#FBBF24',
  }));
}

function createInitialClouds(): BgCloud[] {
  return Array.from({ length: 8 }, (_, idx) => ({
    x: (idx / 8) * (CANVAS_W + 220) - 60,
    y: HUD_SAFE_TOP + 20 + ((idx * 57) % (CANVAS_H - HUD_SAFE_TOP - 80)),
    scale: 0.65 + (idx % 3) * 0.28,
    speed: 18 + (idx % 4) * 10,
    alpha: 0.08 + (idx % 3) * 0.04,
  }));
}

function createInitialStars(): Array<{ x: number; y: number; r: number; phase: number }> {
  return Array.from({ length: 34 }, (_, idx) => ({
    x: ((idx * 137) % (CANVAS_W - 20)) + 10,
    y: ((idx * 89) % (CANVAS_H - 120)) + 12,
    r: idx % 4 === 0 ? 2.1 : 1.3,
    phase: idx * 0.7,
  }));
}

export function SkyPilotGame({ items, deckTitle, onProgress }: SkyPilotGameProps) {
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [speedMode, setSpeedMode] = useState<FlightSpeed>('normal');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);
  const [score, setScore] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [maxStreak, setMaxStreak] = useState<number>(0);
  const [hearts, setHearts] = useState<number>(MAX_HEARTS);
  const [waveIndex, setWaveIndex] = useState<number>(0);
  const [totalWaves, setTotalWaves] = useState<number>(SPEED_PRESETS.normal.totalWaves);
  const [currentTarget, setCurrentTarget] = useState<VocabItem | null>(null);
  const [dashReadyPct, setDashReadyPct] = useState<number>(100);
  const [feedbackToast, setFeedbackToast] = useState<{
    text: string;
    tone: 'good' | 'bad';
  } | null>(null);
  const [missedItems, setMissedItems] = useState<VocabItem[]>([]);
  const [correctCount, setCorrectCount] = useState<number>(0);
  const [wrongCount, setWrongCount] = useState<number>(0);
  const [celebrationKey, setCelebrationKey] = useState<number>(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const heldKeysRef = useRef<Set<string>>(new Set());
  const soundEnabledRef = useRef<boolean>(soundEnabled);
  soundEnabledRef.current = soundEnabled;

  const reducedMotionRef = useRef<boolean>(false);
  useEffect(() => {
    if (typeof window !== 'undefined' && window.matchMedia) {
      reducedMotionRef.current = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  }, []);

  const uniquePool = useMemo(() => {
    const seenEn = new Set<string>();
    const seenVi = new Set<string>();
    const list: VocabItem[] = [];
    for (const item of items) {
      const enKey = item.en.trim().toLowerCase();
      const viKey = item.vi.trim().toLowerCase();
      if (!enKey || !viKey) continue;
      if (seenEn.has(enKey) || seenVi.has(viKey)) continue;
      seenEn.add(enKey);
      seenVi.add(viKey);
      list.push(item);
    }
    return list;
  }, [items]);

  const simRef = useRef<SimulationState>({
    gameState: 'TITLE_MENU',
    preset: SPEED_PRESETS.normal,
    waveList: [],
    waveIndex: 0,
    player: {
      x: 130,
      y: 270,
      vx: 0,
      vy: 0,
      tilt: 0,
      scaleX: 1,
      scaleY: 1,
      invulnTimer: 0,
      dashTimer: 0,
      dashCooldown: 0,
      hitFlashTimer: 0,
    },
    banners: [],
    storms: [],
    stormSpawnTimer: 3.5,
    particles: createInitialParticles(),
    floatingTexts: [],
    clouds: createInitialClouds(),
    stars: createInitialStars(),
    hitstopTimer: 0,
    shakeTimer: 0,
    shakeMag: 0,
    waveTransitionTimer: 0,
    score: 0,
    streak: 0,
    maxStreak: 0,
    hearts: MAX_HEARTS,
    correctCount: 0,
    wrongCount: 0,
    elapsedTime: 0,
    pointerActive: false,
    pointerX: 130,
    pointerY: 270,
  });

  const toastTimerRef = useRef<number | null>(null);
  const showToast = useCallback((text: string, tone: 'good' | 'bad') => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setFeedbackToast({ text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setFeedbackToast(null);
      toastTimerRef.current = null;
    }, 1800);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const spawnBurst = useCallback(
    (x: number, y: number, color: string, count: number, speedScale = 1) => {
      const particles = simRef.current.particles;
      let spawned = 0;
      for (let i = 0; i < particles.length && spawned < count; i += 1) {
        if (!particles[i].active) {
          const angle = (Math.PI * 2 * spawned) / count + (Math.random() - 0.5) * 0.45;
          const spd = (75 + Math.random() * 145) * speedScale;
          particles[i].active = true;
          particles[i].x = x;
          particles[i].y = y;
          particles[i].vx = Math.cos(angle) * spd;
          particles[i].vy = Math.sin(angle) * spd;
          particles[i].maxLife = 0.35 + Math.random() * 0.32;
          particles[i].life = particles[i].maxLife;
          particles[i].size = 3 + Math.random() * 3.5;
          particles[i].color = color;
          spawned += 1;
        }
      }
    },
    []
  );

  const spawnWaveBanners = useCallback(
    (target: VocabItem, waveIdx: number, preset: SpeedPreset) => {
      const seenEn = new Set<string>([target.en.trim().toLowerCase()]);
      const distractors: VocabItem[] = [];
      for (const cand of shuffleList(uniquePool)) {
        if (cand.id === target.id) continue;
        const key = cand.en.trim().toLowerCase();
        if (seenEn.has(key)) continue;
        seenEn.add(key);
        distractors.push(cand);
        if (distractors.length >= preset.distractorCount) break;
      }

      const entries = shuffleList([
        { id: target.id, label: target.en, isCorrect: true },
        ...distractors.map((d) => ({ id: d.id, label: d.en, isCorrect: false })),
      ]);

      const laneTop = HUD_SAFE_TOP + 34;
      const laneBottom = CANVAS_H - SAFE_BOTTOM - 26;
      const laneCount = entries.length;
      const laneSpan = (laneBottom - laneTop) / Math.max(1, laneCount - 1);
      const speedRamp = 1 + waveIdx * 0.045;

      const ctx = canvasRef.current?.getContext('2d');
      if (ctx) {
        ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
      }

      simRef.current.banners = entries.map((entry, idx) => {
        const textWidth = ctx ? ctx.measureText(entry.label).width : entry.label.length * 9;
        const w = Math.max(114, Math.min(230, Math.ceil(textWidth + 36)));
        const h = 42;
        const baseY =
          laneCount === 1 ? (laneTop + laneBottom) / 2 : laneTop + idx * laneSpan;
        return {
          id: entry.id,
          label: entry.label,
          isCorrect: entry.isCorrect,
          x: CANVAS_W + 70 + idx * 145 + Math.random() * 45,
          y: baseY,
          baseY,
          w,
          h,
          vx: preset.baseBannerSpeed * speedRamp,
          bobPhase: idx * 1.4,
          alive: true,
        };
      });
    },
    [uniquePool]
  );

  const emitProgressNow = useCallback(
    (state: GameState) => {
      if (state === 'TITLE_MENU') return;
      const sim = simRef.current;
      onProgress?.({
        score: sim.score,
        correctCount: sim.correctCount,
        wrongCount: sim.wrongCount,
        completed: state === 'VICTORY' || state === 'GAME_OVER',
      });
    },
    [onProgress]
  );

  const startGame = useCallback(
    (chosenSpeed: FlightSpeed = speedMode) => {
      const pool = uniquePool.length > 0 ? uniquePool : items;
      if (pool.length === 0) return;

      const preset = SPEED_PRESETS[chosenSpeed];
      const shuffled = shuffleList(pool);
      const waveList: VocabItem[] = [];
      for (let i = 0; i < preset.totalWaves; i += 1) {
        waveList.push(shuffled[i % shuffled.length]);
      }

      const sim = simRef.current;
      sim.preset = preset;
      sim.waveList = waveList;
      sim.waveIndex = 0;
      sim.score = 0;
      sim.streak = 0;
      sim.maxStreak = 0;
      sim.hearts = MAX_HEARTS;
      sim.correctCount = 0;
      sim.wrongCount = 0;
      sim.storms = [];
      sim.floatingTexts = [];
      sim.stormSpawnTimer = chosenSpeed === 'turbo' ? 1.8 : 3.2;
      sim.hitstopTimer = 0;
      sim.shakeTimer = 0;
      sim.waveTransitionTimer = 0;
      sim.pointerActive = false;
      sim.player = {
        x: 130,
        y: (HUD_SAFE_TOP + CANVAS_H) / 2,
        vx: 0,
        vy: 0,
        tilt: 0,
        scaleX: 1,
        scaleY: 1,
        invulnTimer: 0,
        dashTimer: 0,
        dashCooldown: 0,
        hitFlashTimer: 0,
      };
      for (const p of sim.particles) p.active = false;
      sim.gameState = 'PLAYING';

      spawnWaveBanners(waveList[0], 0, preset);

      setSpeedMode(chosenSpeed);
      setTotalWaves(preset.totalWaves);
      setWaveIndex(0);
      setCurrentTarget(waveList[0]);
      setScore(0);
      setStreak(0);
      setMaxStreak(0);
      setHearts(MAX_HEARTS);
      setCorrectCount(0);
      setWrongCount(0);
      setMissedItems([]);
      setFeedbackToast(null);
      setDashReadyPct(100);
      setGameState('PLAYING');
      emitProgressNow('PLAYING');
    },
    [items, uniquePool, speedMode, spawnWaveBanners, emitProgressNow]
  );

  const triggerDash = useCallback(() => {
    const sim = simRef.current;
    if (sim.gameState !== 'PLAYING') return;
    if (sim.player.dashCooldown > 0 || sim.player.dashTimer > 0) return;

    sim.player.dashTimer = DASH_DURATION;
    sim.player.dashCooldown = DASH_COOLDOWN;
    sim.player.scaleX = 1.28;
    sim.player.scaleY = 0.78;
    spawnBurst(sim.player.x - 16, sim.player.y, '#38BDF8', 14, 1.1);
    if (soundEnabledRef.current) playBoostDashFx();
  }, [spawnBurst]);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (sim.gameState === 'PLAYING') {
      sim.gameState = 'PAUSED';
      heldKeysRef.current.clear();
      setGameState('PAUSED');
    } else if (sim.gameState === 'PAUSED') {
      sim.gameState = 'PLAYING';
      setGameState('PLAYING');
    }
  }, []);

  // Keyboard handling: separate held movement keys from edge-triggered actions + clear on blur
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)
      ) {
        if (simRef.current.gameState === 'PLAYING' || simRef.current.gameState === 'PAUSED') {
          e.preventDefault();
        }
      }

      if (e.code === 'Escape') {
        if (simRef.current.gameState === 'PLAYING' || simRef.current.gameState === 'PAUSED') {
          e.preventDefault();
          togglePause();
        }
        return;
      }

      if (e.code === 'Enter' || e.code === 'Space') {
        if (simRef.current.gameState === 'TITLE_MENU') {
          e.preventDefault();
          startGame(speedMode);
          return;
        }
        if (
          (simRef.current.gameState === 'VICTORY' || simRef.current.gameState === 'GAME_OVER') &&
          e.code === 'Enter'
        ) {
          e.preventDefault();
          startGame(speedMode);
          return;
        }
      }

      if (e.code === 'Space' && !e.repeat && simRef.current.gameState === 'PLAYING') {
        triggerDash();
      }

      heldKeysRef.current.add(e.code);
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };

    const onBlur = () => {
      heldKeysRef.current.clear();
      simRef.current.pointerActive = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
    };
  }, [speedMode, startGame, togglePause, triggerDash]);

  // High-DPI canvas sizing
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const syncDpr = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = CANVAS_W * dpr;
      canvas.height = CANVAS_H * dpr;
    };
    syncDpr();
    window.addEventListener('resize', syncDpr);
    return () => window.removeEventListener('resize', syncDpr);
  }, []);

  // Isolated 60fps simulation & render loop
  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();
    let lastHudDashPct = 100;

    const stepSimulation = (dt: number) => {
      const sim = simRef.current;
      sim.elapsedTime += dt;

      // Ambient clouds always drift nicely on Title & Playing
      if (sim.gameState !== 'PAUSED') {
        for (const c of sim.clouds) {
          c.x -= c.speed * dt;
          if (c.x < -140) {
            c.x = CANVAS_W + 120;
          }
        }
      }

      if (sim.gameState === 'TITLE_MENU') {
        // Gentle autopilot idle glide on title backdrop
        sim.player.x = 160 + Math.sin(sim.elapsedTime * 0.9) * 18;
        sim.player.y = 290 + Math.sin(sim.elapsedTime * 1.6) * 22;
        sim.player.tilt = Math.cos(sim.elapsedTime * 1.6) * 0.08;
        return;
      }

      if (sim.gameState !== 'PLAYING') return;

      if (sim.shakeTimer > 0) {
        sim.shakeTimer = Math.max(0, sim.shakeTimer - dt);
      }

      // Simulation hitstop on heavy impacts
      if (sim.hitstopTimer > 0) {
        sim.hitstopTimer = Math.max(0, sim.hitstopTimer - dt);
        return;
      }

      const p = sim.player;
      if (p.invulnTimer > 0) p.invulnTimer = Math.max(0, p.invulnTimer - dt);
      if (p.hitFlashTimer > 0) p.hitFlashTimer = Math.max(0, p.hitFlashTimer - dt);
      if (p.dashTimer > 0) p.dashTimer = Math.max(0, p.dashTimer - dt);
      if (p.dashCooldown > 0) p.dashCooldown = Math.max(0, p.dashCooldown - dt);

      const pct =
        p.dashCooldown <= 0
          ? 100
          : Math.round((1 - p.dashCooldown / DASH_COOLDOWN) * 100);
      if (pct !== lastHudDashPct) {
        lastHudDashPct = pct;
        setDashReadyPct(pct);
      }

      // Recover squash-and-stretch smoothly
      p.scaleX += (1 - p.scaleX) * Math.min(1, dt * 12);
      p.scaleY += (1 - p.scaleY) * Math.min(1, dt * 12);

      // Movement from held keys OR active pointer drag
      const held = heldKeysRef.current;
      let moveX = 0;
      let moveY = 0;
      if (held.has('ArrowLeft') || held.has('KeyA')) moveX -= 1;
      if (held.has('ArrowRight') || held.has('KeyD')) moveX += 1;
      if (held.has('ArrowUp') || held.has('KeyW')) moveY -= 1;
      if (held.has('ArrowDown') || held.has('KeyS')) moveY += 1;

      const speedBoost = p.dashTimer > 0 ? 1.95 : 1;
      const maxSpd = 320 * speedBoost;

      if (moveX !== 0 || moveY !== 0) {
        const len = Math.hypot(moveX, moveY) || 1;
        p.vx = (moveX / len) * maxSpd;
        p.vy = (moveY / len) * maxSpd;
      } else if (sim.pointerActive) {
        const dx = sim.pointerX - p.x;
        const dy = sim.pointerY - p.y;
        const dist = Math.hypot(dx, dy);
        if (dist > 6) {
          const factor = Math.min(1, dist / 36);
          p.vx = (dx / dist) * maxSpd * factor;
          p.vy = (dy / dist) * maxSpd * factor;
        } else {
          p.vx *= 0.8;
          p.vy *= 0.8;
        }
      } else {
        p.vx *= Math.max(0, 1 - dt * 10);
        p.vy *= Math.max(0, 1 - dt * 10);
      }

      p.x = Math.max(36, Math.min(CANVAS_W - 44, p.x + p.vx * dt));
      p.y = Math.max(HUD_SAFE_TOP + 22, Math.min(CANVAS_H - 30, p.y + p.vy * dt));
      const targetTilt = Math.max(-0.34, Math.min(0.34, p.vy / 480));
      p.tilt += (targetTilt - p.tilt) * Math.min(1, dt * 14);

      // Trail particle when dashing
      if (p.dashTimer > 0 && Math.random() < 0.75) {
        spawnBurst(p.x - 20, p.y, '#7DD3FC', 1, 0.35);
      }

      // Particles update
      for (const pt of sim.particles) {
        if (!pt.active) continue;
        pt.life -= dt;
        if (pt.life <= 0) {
          pt.active = false;
          continue;
        }
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
        pt.vx *= 0.96;
        pt.vy += 90 * dt;
      }

      // Floating score text update
      for (let i = sim.floatingTexts.length - 1; i >= 0; i -= 1) {
        const ft = sim.floatingTexts[i];
        ft.life -= dt;
        ft.y += ft.vy * dt;
        if (ft.life <= 0) sim.floatingTexts.splice(i, 1);
      }

      // Wave transition countdown after catching correct word
      if (sim.waveTransitionTimer > 0) {
        sim.waveTransitionTimer -= dt;
        if (sim.waveTransitionTimer <= 0) {
          const nextIdx = sim.waveIndex + 1;
          if (nextIdx >= sim.waveList.length) {
            sim.gameState = 'VICTORY';
            setGameState('VICTORY');
            if (soundEnabledRef.current) playCelebrationFanfareFx();
            setCelebrationKey((k) => k + 1);
            emitProgressNow('VICTORY');
            return;
          }
          sim.waveIndex = nextIdx;
          setWaveIndex(nextIdx);
          const nextTarget = sim.waveList[nextIdx];
          setCurrentTarget(nextTarget);
          spawnWaveBanners(nextTarget, nextIdx, sim.preset);
        }
        return;
      }

      // Spawn storm cloud hazards with windup telegraph
      if (sim.waveIndex >= 1 || sim.preset === SPEED_PRESETS.turbo) {
        sim.stormSpawnTimer -= dt;
        if (sim.stormSpawnTimer <= 0) {
          sim.stormSpawnTimer = Math.max(
            2.1,
            sim.preset.stormInterval - sim.waveIndex * 0.12
          );
          const laneY =
            HUD_SAFE_TOP + 42 + Math.random() * (CANVAS_H - HUD_SAFE_TOP - 88);
          sim.storms.push({
            x: CANVAS_W + 40,
            y: laneY,
            r: 23,
            vx: 210 + sim.waveIndex * 10,
            state: 'telegraph',
            timer: 1.05,
            alive: true,
          });
        }
      }

      // Update storm hazards
      for (let i = sim.storms.length - 1; i >= 0; i -= 1) {
        const st = sim.storms[i];
        if (!st.alive) {
          sim.storms.splice(i, 1);
          continue;
        }
        if (st.state === 'telegraph') {
          st.timer -= dt;
          if (st.timer <= 0) {
            st.state = 'active';
          }
        } else {
          st.x -= st.vx * dt;
          if (st.x < -60) {
            st.alive = false;
            continue;
          }
          // Check collision with player
          if (p.invulnTimer <= 0 && p.dashTimer <= 0) {
            const dx = p.x - st.x;
            const dy = p.y - st.y;
            if (dx * dx + dy * dy < (st.r + 16) * (st.r + 16)) {
              st.alive = false;
              p.invulnTimer = 1.35;
              p.hitFlashTimer = 0.25;
              p.scaleX = 0.78;
              p.scaleY = 1.24;
              sim.hitstopTimer = 0.055;
              sim.shakeTimer = reducedMotionRef.current ? 0 : 0.26;
              sim.shakeMag = 7;
              sim.hearts = Math.max(0, sim.hearts - 1);
              sim.streak = 0;
              sim.wrongCount += 1;

              spawnBurst(st.x, st.y, '#F87171', 18, 1.1);
              sim.floatingTexts.push({
                x: p.x,
                y: p.y - 24,
                vy: -45,
                text: '-1 Tim!',
                color: '#FDA4AF',
                life: 0.85,
                maxLife: 0.85,
              });
              if (soundEnabledRef.current) playBossHitPlayerFx();

              setHearts(sim.hearts);
              setStreak(0);
              setWrongCount(sim.wrongCount);
              showToast('Chạm mây sấm sét! Hãy né vùng cảnh báo vàng.', 'bad');

              if (sim.hearts <= 0) {
                const target = sim.waveList[sim.waveIndex];
                if (target) {
                  setMissedItems((prev) =>
                    prev.some((m) => m.id === target.id) ? prev : [...prev, target]
                  );
                }
                sim.gameState = 'GAME_OVER';
                setGameState('GAME_OVER');
                emitProgressNow('GAME_OVER');
                return;
              }
              emitProgressNow('PLAYING');
            }
          }
        }
      }

      // Update word banners
      let anyAlive = false;
      for (const b of sim.banners) {
        if (!b.alive) continue;
        b.x -= b.vx * dt;
        b.bobPhase += dt * 2.4;
        b.y = b.baseY + Math.sin(b.bobPhase) * 8;

        if (b.x + b.w / 2 < -24) {
          b.alive = false;
          continue;
        }
        anyAlive = true;

        // Player AABB vs Banner collision
        const halfW = b.w / 2 + 16;
        const halfH = b.h / 2 + 12;
        if (Math.abs(p.x - b.x) <= halfW && Math.abs(p.y - b.y) <= halfH) {
          b.alive = false;
          const target = sim.waveList[sim.waveIndex];

          if (b.isCorrect) {
            // Clear remaining banners on wave win
            for (const other of sim.banners) other.alive = false;
            sim.streak += 1;
            sim.maxStreak = Math.max(sim.maxStreak, sim.streak);
            sim.correctCount += 1;
            const gained = 100 + Math.min(sim.streak - 1, 5) * 25;
            sim.score += gained;
            p.scaleX = 1.25;
            p.scaleY = 0.82;

            spawnBurst(b.x, b.y, '#FBBF24', 24, 1.25);
            spawnBurst(b.x, b.y, '#34D399', 12, 0.9);
            sim.floatingTexts.push({
              x: b.x,
              y: b.y - 18,
              vy: -55,
              text: `+${gained}`,
              color: '#FDE68A',
              life: 0.95,
              maxLife: 0.95,
            });
            if (soundEnabledRef.current) {
              playCollectStarFx(sim.streak);
              if (target) speakEnglish(target.en);
            }

            setScore(sim.score);
            setStreak(sim.streak);
            setMaxStreak(sim.maxStreak);
            setCorrectCount(sim.correctCount);
            if (target) {
              showToast(`Chuẩn xác! ${target.en} — ${target.vi}`, 'good');
            }
            emitProgressNow('PLAYING');
            sim.waveTransitionTimer = 0.55;
            return;
          } else {
            // Wrong word hit
            if (p.invulnTimer <= 0) {
              p.invulnTimer = 1.15;
              p.hitFlashTimer = 0.24;
              p.scaleX = 0.8;
              p.scaleY = 1.22;
              sim.hitstopTimer = 0.05;
              sim.shakeTimer = reducedMotionRef.current ? 0 : 0.24;
              sim.shakeMag = 6;
              sim.hearts = Math.max(0, sim.hearts - 1);
              sim.streak = 0;
              sim.wrongCount += 1;

              spawnBurst(b.x, b.y, '#FB7185', 16, 1.0);
              sim.floatingTexts.push({
                x: b.x,
                y: b.y - 18,
                vy: -42,
                text: 'Sai từ!',
                color: '#FDA4AF',
                life: 0.85,
                maxLife: 0.85,
              });
              if (soundEnabledRef.current) playBossHitPlayerFx();

              setHearts(sim.hearts);
              setStreak(0);
              setWrongCount(sim.wrongCount);
              if (target) {
                setMissedItems((prev) =>
                  prev.some((m) => m.id === target.id) ? prev : [...prev, target]
                );
                showToast(`Nhầm "${b.label}" rồi! Đang tìm "${target.vi}".`, 'bad');
              }

              if (sim.hearts <= 0) {
                sim.gameState = 'GAME_OVER';
                setGameState('GAME_OVER');
                emitProgressNow('GAME_OVER');
                return;
              }
              emitProgressNow('PLAYING');
            }
          }
        }
      }

      // If all banners exited left without collecting target, smoothly respawn wave pass
      if (!anyAlive && sim.waveTransitionTimer <= 0) {
        const target = sim.waveList[sim.waveIndex];
        if (target) {
          spawnWaveBanners(target, sim.waveIndex, sim.preset);
        }
      }
    };

    const drawScene = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const sim = simRef.current;
      const dpr = canvas.width / CANVAS_W;

      ctx.save();
      ctx.scale(dpr, dpr);

      // Camera shake offset
      if (sim.shakeTimer > 0 && !reducedMotionRef.current) {
        const decay = sim.shakeTimer / 0.26;
        const ox = (Math.random() * 2 - 1) * sim.shakeMag * decay;
        const oy = (Math.random() * 2 - 1) * sim.shakeMag * decay;
        ctx.translate(ox, oy);
      }

      // 1. Atmospheric twilight sky backdrop
      const skyGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_H);
      skyGrad.addColorStop(0, '#09152B');
      skyGrad.addColorStop(0.55, '#0F294A');
      skyGrad.addColorStop(1, '#16426E');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(0, 0, CANVAS_W, CANVAS_H);

      // Subtle stars
      for (const s of sim.stars) {
        const twinkle = reducedMotionRef.current
          ? 0.45
          : 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(sim.elapsedTime * 1.8 + s.phase));
        ctx.fillStyle = `rgba(226, 232, 240, ${twinkle.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Parallax drifting clouds
      for (const c of sim.clouds) {
        ctx.save();
        ctx.translate(c.x, c.y);
        ctx.scale(c.scale, c.scale);
        ctx.fillStyle = `rgba(255, 255, 255, ${c.alpha})`;
        ctx.beginPath();
        ctx.arc(0, 0, 24, 0, Math.PI * 2);
        ctx.arc(24, -8, 28, 0, Math.PI * 2);
        ctx.arc(54, -2, 22, 0, Math.PI * 2);
        ctx.arc(28, 10, 22, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 2. Storm hazard telegraphs & active thunderclouds
      for (const st of sim.storms) {
        if (!st.alive) continue;
        if (st.state === 'telegraph') {
          const pulse = 0.35 + 0.35 * Math.sin(sim.elapsedTime * 14);
          ctx.save();
          ctx.strokeStyle = `rgba(251, 191, 36, ${pulse.toFixed(2)})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([8, 8]);
          ctx.beginPath();
          ctx.moveTo(40, st.y);
          ctx.lineTo(CANVAS_W - 26, st.y);
          ctx.stroke();
          ctx.setLineDash([]);

          // Warning indicator on right edge
          ctx.fillStyle = '#F59E0B';
          ctx.beginPath();
          ctx.arc(CANVAS_W - 24, st.y, 13, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0F172A';
          ctx.font = '800 14px system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('!', CANVAS_W - 24, st.y + 0.5);
          ctx.restore();
        } else {
          ctx.save();
          ctx.translate(st.x, st.y);
          // Dark thundercloud body
          ctx.fillStyle = '#334155';
          ctx.beginPath();
          ctx.arc(-12, 2, 16, 0, Math.PI * 2);
          ctx.arc(4, -6, 19, 0, Math.PI * 2);
          ctx.arc(18, 3, 14, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#94A3B8';
          ctx.lineWidth = 1.5;
          ctx.stroke();

          // Lightning bolt inside cloud
          ctx.fillStyle = '#FACC15';
          ctx.beginPath();
          ctx.moveTo(3, -5);
          ctx.lineTo(-5, 6);
          ctx.lineTo(1, 6);
          ctx.lineTo(-4, 17);
          ctx.lineTo(9, 4);
          ctx.lineTo(2, 4);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }

      // 3. Word sky banners
      for (const b of sim.banners) {
        if (!b.alive) continue;
        const left = b.x - b.w / 2;
        const top = b.y - b.h / 2;

        ctx.save();
        // Subtle shadow
        ctx.fillStyle = 'rgba(2, 6, 23, 0.35)';
        drawRoundedRect(ctx, left + 2, top + 4, b.w, b.h, 12);
        ctx.fill();

        // Crisp high-contrast card
        ctx.fillStyle = '#FFFFFF';
        drawRoundedRect(ctx, left, top, b.w, b.h, 12);
        ctx.fill();

        ctx.lineWidth = 2.5;
        ctx.strokeStyle = '#38BDF8';
        ctx.stroke();

        // Small sky-tag dot on left
        ctx.fillStyle = '#0284C7';
        ctx.beginPath();
        ctx.arc(left + 13, b.y, 3.5, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#0F172A';
        ctx.font = '700 15px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(b.label, b.x + 4, b.y + 0.5, b.w - 28);
        ctx.restore();
      }

      // 4. Player origami / sky-pilot plane
      const p = sim.player;
      const blinkHide =
        p.invulnTimer > 0 && Math.floor(p.invulnTimer * 16) % 2 === 0;
      if (!blinkHide) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.tilt);
        ctx.scale(p.scaleX, p.scaleY);

        // Dash glow aura
        if (p.dashTimer > 0) {
          ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
          ctx.beginPath();
          ctx.ellipse(-4, 0, 32, 18, 0, 0, Math.PI * 2);
          ctx.fill();
        }

        // Paper/sky plane wings
        ctx.fillStyle = p.hitFlashTimer > 0 ? '#FCA5A5' : '#FFC93C';
        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(26, 0);
        ctx.lineTo(-18, -16);
        ctx.lineTo(-10, -2);
        ctx.lineTo(-22, 0);
        ctx.lineTo(-10, 4);
        ctx.lineTo(-18, 16);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Inner fuselage accent
        ctx.fillStyle = p.hitFlashTimer > 0 ? '#EF4444' : '#1769AA';
        ctx.beginPath();
        ctx.moveTo(26, 0);
        ctx.lineTo(-10, -2);
        ctx.lineTo(-18, 6);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }

      // 5. Particles
      for (const pt of sim.particles) {
        if (!pt.active) continue;
        const alpha = Math.max(0, pt.life / pt.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.4 + 0.6 * alpha), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // 6. Floating combat/score popups
      for (const ft of sim.floatingTexts) {
        const alpha = Math.max(0, ft.life / ft.maxLife);
        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.font = '800 16px "Plus Jakarta Sans", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.fillStyle = ft.color;
        ctx.fillText(ft.text, ft.x, ft.y);
        ctx.restore();
      }

      ctx.restore();
    };

    const tick = (now: number) => {
      const rawDt = (now - lastTs) / 1000;
      lastTs = now;
      const dt = Math.min(Math.max(rawDt, 0), 0.05);

      stepSimulation(dt);
      drawScene();

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [emitProgressNow, showToast, spawnBurst, spawnWaveBanners]);

  const updatePointerTarget = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const x = ((clientX - rect.left) / rect.width) * CANVAS_W;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_H;
    simRef.current.pointerX = Math.max(36, Math.min(CANVAS_W - 44, x));
    simRef.current.pointerY = Math.max(HUD_SAFE_TOP + 22, Math.min(CANVAS_H - 30, y));
  };

  if (uniquePool.length < 2) {
    return (
      <section className="bg-white border border-slate-200 rounded-2xl p-8 text-center">
        <p className="text-sm font-semibold text-slate-700">
          Bộ từ vựng cần ít nhất 2 từ khác nhau để mở khóa trò chơi Phi Cơ Săn Từ.
        </p>
      </section>
    );
  }

  return (
    <section
      ref={containerRef}
      className="relative bg-[#09152B] border border-slate-700/60 rounded-2xl overflow-hidden shadow-sm select-none"
    >
      <FireworksOverlay active={gameState === 'VICTORY'} triggerKey={celebrationKey} />

      {/* Game Viewport (Canvas mounted in isolated container) */}
      <div className="relative w-full aspect-[860/500] min-h-[340px] sm:min-h-[440px]">
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            if (simRef.current.gameState !== 'PLAYING') return;
            simRef.current.pointerActive = true;
            updatePointerTarget(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!simRef.current.pointerActive || simRef.current.gameState !== 'PLAYING') return;
            updatePointerTarget(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            simRef.current.pointerActive = false;
          }}
          onPointerCancel={() => {
            simRef.current.pointerActive = false;
          }}
          onPointerLeave={() => {
            simRef.current.pointerActive = false;
          }}
          className="w-full h-full block touch-none cursor-crosshair"
        />

        {/* World-Matched Low-Occlusion HUD (only during PLAYING/PAUSED) */}
        {(gameState === 'PLAYING' || gameState === 'PAUSED') && currentTarget && (
          <div className="pointer-events-none absolute inset-x-0 top-0 p-2.5 sm:p-3.5 flex items-start justify-between gap-2 z-10">
            {/* Target Vietnamese Word Prompt */}
            <div className="pointer-events-auto bg-[#0F294A]/95 border border-sky-300/35 rounded-xl px-3 py-2 text-white max-w-[58%] shadow-md">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-semibold text-sky-300">
                  Tìm từ ({waveIndex + 1}/{totalWaves})
                </span>
                {currentTarget.pos && (
                  <span className="text-[11px] text-amber-300 font-medium">
                    · {formatPos(currentTarget.pos)}
                  </span>
                )}
                <button
                  type="button"
                  onClick={() => speakEnglish(currentTarget.en)}
                  title="Nghe gợi ý phát âm"
                  className="p-1 rounded-md text-sky-200 hover:bg-white/10 hover:text-white transition-colors"
                >
                  <Volume2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-sm sm:text-base font-bold text-white leading-snug truncate">
                {currentTarget.vi}
              </p>
            </div>

            {/* Perimeter Telemetry & Quick Actions */}
            <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
              <div className="bg-[#0F294A]/95 border border-sky-300/35 rounded-xl px-2.5 py-1.5 flex items-center gap-2.5 sm:gap-3 text-white text-xs tabular-nums shadow-md">
                <span className="inline-flex items-center gap-1 font-bold text-rose-300" title="Sinh lực">
                  <Heart className="w-3.5 h-3.5 fill-rose-400 text-rose-400" />
                  {hearts}/{MAX_HEARTS}
                </span>
                <span className="font-bold text-amber-300" title="Điểm số">
                  {score} đ
                </span>
                {streak > 0 && (
                  <span className="hidden sm:inline-flex items-center gap-0.5 font-bold text-emerald-300">
                    <Flame className="w-3.5 h-3.5" />
                    x{streak}
                  </span>
                )}
              </div>

              <button
                type="button"
                onClick={() => setSoundEnabled((prev) => !prev)}
                aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                title={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                className="w-9 h-9 rounded-xl bg-[#0F294A]/95 border border-sky-300/35 text-sky-100 hover:bg-[#163861] grid place-items-center transition-colors"
              >
                {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
              </button>

              <button
                type="button"
                onClick={togglePause}
                aria-label={gameState === 'PAUSED' ? 'Tiếp tục' : 'Tạm dừng'}
                title="Tạm dừng (Esc)"
                className="w-9 h-9 rounded-xl bg-[#0F294A]/95 border border-sky-300/35 text-sky-100 hover:bg-[#163861] grid place-items-center transition-colors"
              >
                {gameState === 'PAUSED' ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
              </button>
            </div>
          </div>
        )}

        {/* Toast Feedback inside lower edge */}
        {gameState === 'PLAYING' && feedbackToast && (
          <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center px-4 z-10">
            <div
              className={`px-3.5 py-1.5 rounded-lg border text-xs font-bold shadow-md ${
                feedbackToast.tone === 'good'
                  ? 'bg-emerald-950/90 border-emerald-400/50 text-emerald-200'
                  : 'bg-rose-950/90 border-rose-400/50 text-rose-200'
              }`}
            >
              {feedbackToast.text}
            </div>
          </div>
        )}

        {/* Bottom-right Dash Action Button (for touch & quick boost) */}
        {gameState === 'PLAYING' && (
          <div className="pointer-events-none absolute right-3 bottom-3 z-10">
            <button
              type="button"
              onClick={triggerDash}
              disabled={dashReadyPct < 100}
              title="Tăng tốc (Space)"
              className={`pointer-events-auto inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition-colors whitespace-nowrap ${
                dashReadyPct >= 100
                  ? 'bg-sky-500 border-sky-300 text-slate-950 hover:bg-sky-400 shadow-md'
                  : 'bg-[#0F294A]/90 border-sky-300/25 text-sky-200/75 tabular-nums'
              }`}
            >
              <Wind className="w-3.5 h-3.5" />
              <span>{dashReadyPct >= 100 ? 'Tăng tốc' : `${dashReadyPct}%`}</span>
            </button>
          </div>
        )}

        {/* TITLE SCREEN */}
        {gameState === 'TITLE_MENU' && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-between p-5 sm:p-8 text-center bg-gradient-to-b from-[#09152B]/70 via-[#09152B]/45 to-[#09152B]/85">
            <div className="pt-2 sm:pt-4 flex flex-col items-center">
              {/* Bespoke inline SVG Title Lockup */}
              <svg
                viewBox="0 0 380 86"
                className="w-[270px] sm:w-[340px] h-auto"
                aria-label="Phi Cơ Săn Từ"
              >
                <defs>
                  <linearGradient id="skyTitleGrad" x1="0" x2="1" y1="0" y2="1">
                    <stop offset="0%" stopColor="#FDE68A" />
                    <stop offset="100%" stopColor="#F59E0B" />
                  </linearGradient>
                </defs>
                <path
                  d="M28 50 L62 28 L52 54 L42 46 Z"
                  fill="#FFC93C"
                  stroke="#E2E8F0"
                  strokeWidth="2"
                  strokeLinejoin="round"
                />
                <path
                  d="M16 58 Q 28 53 38 49"
                  stroke="#38BDF8"
                  strokeWidth="2.5"
                  strokeDasharray="4 4"
                  strokeLinecap="round"
                />
                <text
                  x="76"
                  y="45"
                  fill="url(#skyTitleGrad)"
                  fontSize="30"
                  fontWeight="800"
                  fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                  letterSpacing="-0.5"
                >
                  PHI CƠ SĂN TỪ
                </text>
                <text
                  x="78"
                  y="68"
                  fill="#BAE6FD"
                  fontSize="13"
                  fontWeight="600"
                  fontFamily="Plus Jakarta Sans, system-ui, sans-serif"
                >
                  {deckTitle} · {uniquePool.length} từ vựng
                </text>
              </svg>

              <p className="mt-1 text-xs sm:text-sm text-slate-200 max-w-md">
                Lái phi cơ vượt mây sấm sét và đón đúng biển từ Tiếng Anh khớp với nghĩa Tiếng Việt.
              </p>
            </div>

            <div className="w-full max-w-md space-y-3">
              <div className="grid grid-cols-3 gap-2">
                {(Object.keys(SPEED_PRESETS) as FlightSpeed[]).map((key) => {
                  const preset = SPEED_PRESETS[key];
                  const active = speedMode === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setSpeedMode(key)}
                      className={`px-2.5 py-2 rounded-xl border text-left transition-colors ${
                        active
                          ? 'bg-sky-500/20 border-sky-300 text-white'
                          : 'bg-[#0F294A]/85 border-slate-600/60 text-slate-300 hover:border-slate-400'
                      }`}
                    >
                      <p className="text-xs font-bold">{preset.label}</p>
                      <p className="text-[11px] text-sky-200/80 mt-0.5">{preset.desc}</p>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={() => startGame(speedMode)}
                  className="flex-1 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#FFC93C] hover:bg-[#FFD666] text-slate-950 font-extrabold text-sm sm:text-base transition-colors whitespace-nowrap shadow-md"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Cất cánh ngay
                </button>
                <button
                  type="button"
                  onClick={() => setSoundEnabled((prev) => !prev)}
                  aria-label={soundEnabled ? 'Tắt âm thanh' : 'Bật âm thanh'}
                  className="px-3.5 py-3 rounded-xl bg-[#0F294A]/90 border border-slate-500/60 text-slate-100 hover:bg-[#163861] transition-colors"
                >
                  {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
                </button>
              </div>

              <p className="text-[11px] sm:text-xs text-sky-200/85 font-medium">
                WASD / Mũi tên hoặc Rê chuột Di chuyển · Space Tăng tốc · Esc Tạm dừng
              </p>
            </div>
          </div>
        )}

        {/* PAUSED MODAL */}
        {gameState === 'PAUSED' && (
          <div className="absolute inset-0 z-20 bg-[#09152B]/80 flex items-center justify-center p-4">
            <div className="w-full max-w-xs bg-[#0F294A] border border-sky-300/35 rounded-2xl p-6 text-center text-white shadow-xl space-y-4">
              <h2 className="text-lg font-extrabold">Đang tạm dừng</h2>
              <p className="text-xs text-sky-200">
                Điểm hiện tại: <span className="font-bold text-amber-300 tabular-nums">{score}</span> · Đợt {waveIndex + 1}/{totalWaves}
              </p>
              <div className="space-y-2">
                <button
                  type="button"
                  onClick={togglePause}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#FFC93C] hover:bg-[#FFD666] text-slate-950 font-bold text-sm transition-colors"
                >
                  <Play className="w-4 h-4 fill-current" />
                  Tiếp tục bay
                </button>
                <button
                  type="button"
                  onClick={() => startGame(speedMode)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors"
                >
                  <RotateCcw className="w-4 h-4" />
                  Chơi lại
                </button>
                <button
                  type="button"
                  onClick={() => {
                    simRef.current.gameState = 'TITLE_MENU';
                    setGameState('TITLE_MENU');
                  }}
                  className="w-full px-4 py-2 text-xs font-semibold text-sky-200 hover:text-white transition-colors"
                >
                  Về màn hình chính
                </button>
              </div>
            </div>
          </div>
        )}

        {/* VICTORY / GAME OVER MODAL */}
        {(gameState === 'VICTORY' || gameState === 'GAME_OVER') && (
          <div className="absolute inset-0 z-20 bg-[#09152B]/88 flex items-center justify-center p-4 overflow-y-auto">
            <div className="w-full max-w-md bg-[#0F294A] border border-sky-300/35 rounded-2xl p-5 sm:p-6 text-white shadow-xl space-y-4">
              <div className="flex items-center gap-3">
                <div
                  className={`w-11 h-11 rounded-xl grid place-items-center shrink-0 ${
                    gameState === 'VICTORY'
                      ? 'bg-amber-400/20 text-amber-300 border border-amber-300/40'
                      : 'bg-rose-400/20 text-rose-300 border border-rose-300/40'
                  }`}
                >
                  {gameState === 'VICTORY' ? (
                    <Trophy className="w-6 h-6" />
                  ) : (
                    <XCircle className="w-6 h-6" />
                  )}
                </div>
                <div>
                  <h2 className="text-lg sm:text-xl font-extrabold">
                    {gameState === 'VICTORY' ? 'Hạ cánh xuất sắc!' : 'Hết sinh lực rồi!'}
                  </h2>
                  <p className="text-xs text-sky-200">
                    {gameState === 'VICTORY'
                      ? `Em đã hoàn thành toàn bộ ${totalWaves} đợt săn từ!`
                      : `Em đã vượt qua ${correctCount}/${totalWaves} từ vựng.`}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="bg-[#09152B]/80 border border-sky-300/20 rounded-xl p-2.5">
                  <p className="text-[11px] text-sky-200">Điểm số</p>
                  <p className="text-lg font-extrabold text-amber-300">{score}</p>
                </div>
                <div className="bg-[#09152B]/80 border border-sky-300/20 rounded-xl p-2.5">
                  <p className="text-[11px] text-sky-200">Chuỗi max</p>
                  <p className="text-lg font-extrabold text-emerald-300">x{maxStreak}</p>
                </div>
                <div className="bg-[#09152B]/80 border border-sky-300/20 rounded-xl p-2.5">
                  <p className="text-[11px] text-sky-200">Đúng / Sai</p>
                  <p className="text-lg font-extrabold text-white">
                    {correctCount}/{wrongCount}
                  </p>
                </div>
              </div>

              {missedItems.length > 0 && (
                <div className="bg-[#09152B]/70 border border-sky-300/20 rounded-xl p-3 max-h-32 overflow-y-auto">
                  <p className="text-[11px] font-bold text-amber-300 mb-1.5">
                    Từ cần ôn lại ({missedItems.length}):
                  </p>
                  <div className="space-y-1 text-xs">
                    {missedItems.map((it) => (
                      <div key={it.id} className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-white">{it.en}</span>
                        <span className="text-sky-200 truncate">{it.vi}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {missedItems.length === 0 && gameState === 'VICTORY' && (
                <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300 bg-emerald-950/50 border border-emerald-400/30 rounded-xl px-3 py-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Không mắc lỗi nào — phi công săn từ siêu hạng!</span>
                </div>
              )}

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => startGame(speedMode)}
                  className="flex-1 inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#FFC93C] hover:bg-[#FFD666] text-slate-950 font-extrabold text-sm transition-colors whitespace-nowrap"
                >
                  <RotateCcw className="w-4 h-4" />
                  Chơi lại
                </button>
                <button
                  type="button"
                  onClick={() => {
                    simRef.current.gameState = 'TITLE_MENU';
                    setGameState('TITLE_MENU');
                  }}
                  className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-sm transition-colors whitespace-nowrap"
                >
                  Đổi độ khó
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
