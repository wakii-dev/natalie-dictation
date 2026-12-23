import type { VocabItem } from '../data/flyersDecks';

export type WorksheetTier = 'basic' | 'standard' | 'advanced';

export interface GrammarChoiceItem {
  id: string;
  sentence: string;
  options: string[];
  answer: string;
  answerLabel: string;
  viHint?: string;
  kind: 'article' | 'be_verb' | 'preposition' | 'tense' | 'connector' | 'word_form' | 'verb_s';
  instructionTag: string;
}

export interface UnscrambleItem {
  id: string;
  chunks: string[];
  answer: string;
  viHint?: string;
}

export interface GuidedPromptItem {
  id: string;
  word: string;
  vi: string;
  cueVi: string;
  starter?: string;
}

const VOWEL_SOUND_PREFIX_REGEX = /^(apple|aunt|uncle|elephant|egg|orange|octopus|umbrella|igloo|island|ice|insect|idea|unusual|old|open|interesting|important|amazing|exciting|excellent|awful|angry|early|easy|empty|hour|honest)/i;
const CONSONANT_SOUND_U_REGEX = /^(uni|use|useful|usual|euro|one-)/i;

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i += 1) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function seededShuffle<T>(arr: T[], seedInput: number): T[] {
  const copy = [...arr];
  let s = seedInput || 1;
  const next = () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 0x100000000;
  };
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(next() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function toUpperAlpha(idx: number): string {
  return String.fromCharCode(65 + (idx % 26));
}

function chooseArticle(phrase: string): 'a' | 'an' {
  const trimmed = phrase.trim().toLowerCase();
  if (CONSONANT_SOUND_U_REGEX.test(trimmed)) return 'a';
  if (VOWEL_SOUND_PREFIX_REGEX.test(trimmed)) return 'an';
  if (/^[aeiou]/.test(trimmed)) return 'an';
  return 'a';
}

function isCleanSingleOrCompoundNoun(item: VocabItem): boolean {
  const pos = (item.pos || '').toLowerCase();
  if (!pos.includes('n')) return false;
  const w = item.en.trim();
  if (!w || w.includes('...') || w.includes('/') || w.includes(',')) return false;
  if (/^(a|an|the|some|many|lots of)\s+/i.test(w)) return false;
  const parts = w.split(/\s+/);
  if (parts.length > 2) return false;
  // Skip obvious plurals ending in s (except words like glass/class/dress/bus/house)
  const last = parts[parts.length - 1].toLowerCase();
  if (last.length > 3 && last.endsWith('s') && !/(ss|us|is|as|os)$/.test(last)) return false;
  return /^[a-z][a-z\s-]*$/i.test(w);
}

function isCleanBaseVerb(item: VocabItem): boolean {
  const pos = (item.pos || '').toLowerCase();
  if (!/\bv\b/.test(pos)) return false;
  const w = item.en.trim();
  if (!w || w.includes(' ') || w.includes('...') || w.includes('/')) return false;
  return /^[a-z]+$/i.test(w);
}

function toThirdPersonSingular(verb: string): string {
  const v = verb.toLowerCase();
  if (v === 'have') return 'has';
  if (v === 'go') return 'goes';
  if (v === 'do') return 'does';
  if (/(s|sh|ch|x|z|o)$/.test(v)) return `${v}es`;
  if (/[^aeiou]y$/.test(v)) return `${v.slice(0, -1)}ies`;
  return `${v}s`;
}

function isCleanAdjective(item: VocabItem): boolean {
  const pos = (item.pos || '').toLowerCase();
  if (!pos.includes('adj')) return false;
  const w = item.en.trim();
  if (!w || w.includes(' ') || w.includes('...') || w.includes('/')) return false;
  return /^[a-z]+$/i.test(w);
}

function toComparativeForm(adj: string): string {
  const a = adj.toLowerCase();
  if (a === 'good') return 'better';
  if (a === 'bad') return 'worse';
  if (a === 'far') return 'farther';
  if (a === 'cosy' || a === 'cozy' || a === 'happy' || a === 'noisy' || a === 'funny' || a === 'busy' || a === 'easy' || a === 'sunny' || a === 'early') {
    return `${a.slice(0, -1)}ier`;
  }
  const syllableLike = (a.match(/[aeiouy]+/g) || []).length;
  if (a.length <= 5 && syllableLike <= 1) {
    if (a.endsWith('e')) return `${a}r`;
    if (/^[^aeiou]*[aeiou][^aeiouwxy]$/.test(a)) return `${a}${a[a.length - 1]}er`;
    return `${a}er`;
  }
  if (a.length >= 6 || syllableLike >= 2) {
    return `more ${a}`;
  }
  return `more ${a}`;
}

interface GrammarPatternRule {
  kind: GrammarChoiceItem['kind'];
  instructionTag: string;
  regex: RegExp;
  optionsFor: (matched: string) => string[];
  tiers: WorksheetTier[];
}

const CONTEXT_GRAMMAR_RULES: GrammarPatternRule[] = [
  // Advanced connectors & relative pronouns & perfect/passive
  {
    kind: 'connector',
    instructionTag: 'Liên từ / Đại từ',
    regex: /\b(because|although|however|while|which|who|where)\b/i,
    optionsFor: (m) => {
      const low = m.toLowerCase();
      if (low === 'because') return ['because', 'but', 'so', 'although'];
      if (low === 'although') return ['although', 'because', 'so', 'during'];
      if (low === 'while') return ['while', 'because', 'unless', 'since'];
      if (low === 'which') return ['which', 'who', 'where', 'when'];
      if (low === 'who') return ['who', 'which', 'where', 'whose'];
      if (low === 'where') return ['where', 'who', 'which', 'what'];
      return ['however', 'because', 'unless', 'so'];
    },
    tiers: ['standard', 'advanced'],
  },
  {
    kind: 'tense',
    instructionTag: 'Thì / Cấu trúc',
    regex: /\b(can be moved|has learned|have learned|learned|stayed|rented|moved|visited|watched|played|worked)\b/i,
    optionsFor: (m) => {
      const low = m.toLowerCase();
      if (low === 'can be moved') return ['can be moved', 'can move', 'is moving', 'moved'];
      if (low === 'has learned') return ['has learned', 'have learned', 'learned', 'is learning'];
      if (low === 'have learned') return ['have learned', 'has learned', 'learning', 'learns'];
      if (low === 'learned') return ['learned', 'learns', 'will learn', 'learning'];
      if (low === 'stayed') return ['stayed', 'stay', 'staying', 'stays'];
      if (low === 'rented') return ['rented', 'rent', 'renting', 'rents'];
      return [m, m.replace(/ed$/i, ''), m.replace(/ed$/i, 'ing'), m.replace(/ed$/i, 's')];
    },
    tiers: ['standard', 'advanced'],
  },
  // Prepositions in collocations / places
  {
    kind: 'preposition',
    instructionTag: 'Giới từ',
    regex: /\b(similar to|different from|from the outside|on the inside|in the countryside|around the world|next to|at night|in the morning|by the window)\b/i,
    optionsFor: (m) => {
      const low = m.toLowerCase();
      if (low === 'similar to') return ['similar to', 'similar with', 'similar from', 'similar at'];
      if (low === 'different from') return ['different from', 'different to', 'different with', 'different at'];
      if (low === 'from the outside') return ['from', 'on', 'in', 'at'];
      if (low === 'on the inside') return ['on', 'at', 'from', 'by'];
      if (low === 'in the countryside') return ['in', 'on', 'at', 'to'];
      if (low === 'around the world') return ['around', 'between', 'under', 'from'];
      if (low === 'next to') return ['next to', 'next at', 'next on', 'next in'];
      if (low === 'at night') return ['at', 'in', 'on', 'to'];
      if (low === 'in the morning') return ['in', 'at', 'on', 'to'];
      if (low === 'by the window') return ['by', 'into', 'between', 'off'];
      return ['in', 'on', 'at', 'to'];
    },
    tiers: ['standard', 'advanced'],
  },
  // Be verbs & have/has & articles in simple sentences
  {
    kind: 'be_verb',
    instructionTag: 'Động từ to be',
    regex: /\b(is|are|was|were)\b/i,
    optionsFor: (m) => {
      const low = m.toLowerCase();
      if (low === 'is') return ['is', 'are', 'am', 'be'];
      if (low === 'are') return ['are', 'is', 'am', 'be'];
      if (low === 'was') return ['was', 'were', 'is', 'are'];
      return ['were', 'was', 'are', 'is'];
    },
    tiers: ['basic', 'standard'],
  },
  {
    kind: 'article',
    instructionTag: 'Mạo từ a / an',
    regex: /\b(an|a)\s+([a-z]{3,})/i,
    optionsFor: (m) => {
      const art = m.split(/\s+/)[0].toLowerCase();
      return art === 'an' ? ['an', 'a', 'some'] : ['a', 'an', 'many'];
    },
    tiers: ['basic', 'standard'],
  },
];

function matchCapitalization(option: string, template: string): string {
  if (!option || !template) return option;
  if (template[0] === template[0].toUpperCase() && template[0] !== template[0].toLowerCase()) {
    return option[0].toUpperCase() + option.slice(1);
  }
  return option.toLowerCase();
}

function extractSentenceGrammarQuestion(
  item: VocabItem,
  tier: WorksheetTier,
  seed: number
): GrammarChoiceItem | null {
  const example = (item.example || '').trim();
  if (!example) return null;

  const eligibleRules = CONTEXT_GRAMMAR_RULES.filter((r) => r.tiers.includes(tier));
  const orderedRules = seededShuffle(eligibleRules, seed);

  for (const rule of orderedRules) {
    const match = rule.regex.exec(example);
    if (!match || match.index === undefined) continue;

    // For multi-word preposition collocations where only first word is blanked
    const fullMatch = match[0];
    const rawOptions = rule.optionsFor(fullMatch);

    let blankToken = fullMatch;
    let sentence = example;
    let answer = fullMatch;

    if (rule.kind === 'article' && match[1]) {
      blankToken = match[1];
      answer = blankToken;
      const before = example.slice(0, match.index);
      const after = example.slice(match.index + blankToken.length);
      sentence = `${before}______${after}`;
    } else if (
      rule.kind === 'preposition' &&
      /^(from the outside|on the inside|in the countryside|around the world|at night|in the morning|by the window)$/i.test(fullMatch)
    ) {
      const firstWord = fullMatch.split(/\s+/)[0];
      answer = firstWord;
      const before = example.slice(0, match.index);
      const after = example.slice(match.index + firstWord.length);
      sentence = `${before}______${after}`;
    } else {
      const before = example.slice(0, match.index);
      const after = example.slice(match.index + fullMatch.length);
      sentence = `${before}______${after}`;
      answer = fullMatch;
    }

    // Ensure answer is included and options share consistent capitalization
    const normalizedSet = new Map<string, string>();
    normalizedSet.set(answer.toLowerCase(), answer);
    for (const opt of rawOptions) {
      const cased = matchCapitalization(opt, answer);
      const k = cased.toLowerCase();
      if (!normalizedSet.has(k)) normalizedSet.set(k, cased);
      if (normalizedSet.size >= (tier === 'basic' ? 3 : 4)) break;
    }
    const options = seededShuffle(Array.from(normalizedSet.values()), seed + 7);
    const ansIdx = options.findIndex((o) => o.toLowerCase() === answer.toLowerCase());
    if (ansIdx === -1) continue;

    return {
      id: `g-${item.id}-${rule.kind}`,
      sentence,
      options,
      answer: options[ansIdx],
      answerLabel: toUpperAlpha(ansIdx),
      viHint: tier === 'advanced' ? undefined : item.exampleVi,
      kind: rule.kind,
      instructionTag: rule.instructionTag,
    };
  }

  return null;
}

export function extractGrammarItemForVocab(
  item: VocabItem,
  tier: WorksheetTier,
  seed: number
): GrammarChoiceItem | null {
  const fromSentence = extractSentenceGrammarQuestion(item, tier, seed);
  if (fromSentence) return fromSentence;

  if (tier === 'basic') {
    if (isCleanSingleOrCompoundNoun(item)) {
      const art = chooseArticle(item.en);
      const options = seededShuffle(['a', 'an', 'some'], seed + 13);
      const idx = options.indexOf(art);
      return {
        id: `g-art-${item.id}`,
        sentence: `Look! This is ______ ${item.en.trim()}.`,
        options,
        answer: art,
        answerLabel: toUpperAlpha(idx),
        viHint: item.vi,
        kind: 'article',
        instructionTag: 'Mạo từ a / an',
      };
    }
    if (isCleanBaseVerb(item)) {
      const third = toThirdPersonSingular(item.en.trim());
      const options = seededShuffle([item.en.trim(), third, `${item.en.trim()}ing`], seed + 19);
      const idx = options.indexOf(third);
      return {
        id: `g-v-${item.id}`,
        sentence: `She ______ every day.`,
        options,
        answer: third,
        answerLabel: toUpperAlpha(idx),
        viHint: item.vi,
        kind: 'verb_s',
        instructionTag: 'Hiện tại đơn',
      };
    }
  } else if (tier === 'standard') {
    if (isCleanAdjective(item)) {
      const adj = item.en.trim().toLowerCase();
      const comp = toComparativeForm(adj);
      const wrong = comp.startsWith('more ') ? `${adj}er` : `more ${adj}`;
      const options = seededShuffle([comp, adj, wrong, `the ${adj}`], seed + 23);
      const idx = options.indexOf(comp);
      return {
        id: `g-cmp-${item.id}`,
        sentence: `This picture looks ______ than the other one.`,
        options,
        answer: comp,
        answerLabel: toUpperAlpha(idx),
        viHint: `So sánh hơn của "${adj}" (${item.vi})`,
        kind: 'word_form',
        instructionTag: 'So sánh hơn',
      };
    }
    if (isCleanSingleOrCompoundNoun(item)) {
      const art = chooseArticle(item.en);
      const options = seededShuffle([art, art === 'a' ? 'an' : 'a', 'the', 'many'], seed + 29);
      const idx = options.indexOf(art);
      return {
        id: `g-std-n-${item.id}`,
        sentence: `Yesterday, we saw ______ ${item.en.trim()} near the school.`,
        options,
        answer: art,
        answerLabel: toUpperAlpha(idx),
        viHint: item.vi,
        kind: 'article',
        instructionTag: 'Mạo từ trong quá khứ đơn',
      };
    }
  } else if (tier === 'advanced') {
    if (isCleanAdjective(item)) {
      const adj = item.en.trim().toLowerCase();
      const comp = toComparativeForm(adj);
      const art = chooseArticle(adj);
      const options = seededShuffle(
        [`such ${art} ${adj}`, `so ${adj}`, `too ${adj}`, comp],
        seed + 37
      );
      const correct = `such ${art} ${adj}`;
      const idx = options.indexOf(correct);
      return {
        id: `g-adv-adj-${item.id}`,
        sentence: `I have never visited ______ place before.`,
        options,
        answer: correct,
        answerLabel: toUpperAlpha(idx),
        kind: 'word_form',
        instructionTag: 'Cấu trúc nhấn mạnh',
      };
    }
    if (isCleanSingleOrCompoundNoun(item)) {
      const noun = item.en.trim();
      const art = chooseArticle(noun);
      const options = seededShuffle(['which', 'who', 'where', 'whose'], seed + 43);
      const idx = options.indexOf('which');
      return {
        id: `g-adv-rel-${item.id}`,
        sentence: `We chose ${art} ${noun} ______ is both comfortable and practical.`,
        options,
        answer: 'which',
        answerLabel: toUpperAlpha(idx),
        kind: 'connector',
        instructionTag: 'Mệnh đề quan hệ',
      };
    }
  }

  return null;
}

export function buildGrammarChoiceItems(
  selectedItems: VocabItem[],
  tier: WorksheetTier,
  seed: number,
  maxCount?: number
): GrammarChoiceItem[] {
  const maxItems = maxCount ?? (tier === 'basic' ? 4 : 5);
  const out: GrammarChoiceItem[] = [];
  const shuffled = seededShuffle(selectedItems, seed + 701);

  for (const item of shuffled) {
    if (out.length >= maxItems) break;
    const g = extractGrammarItemForVocab(item, tier, seed + out.length * 41);
    if (g) out.push(g);
  }
  return out;
}

export function canBuildUnscrambleItem(item: VocabItem, tier: WorksheetTier): boolean {
  const minWords = tier === 'basic' ? 4 : tier === 'standard' ? 6 : 7;
  const maxWords = tier === 'basic' ? 8 : tier === 'standard' ? 11 : 13;
  const ex = (item.example || '').trim();
  if (!ex || ex.includes('?') || ex.split(/[.!]/).filter(Boolean).length > 1) return false;
  const words = ex.split(/\s+/);
  return words.length >= minWords && words.length <= maxWords;
}

export function buildUnscrambleItemForVocab(
  item: VocabItem,
  tier: WorksheetTier,
  seed: number
): UnscrambleItem | null {
  if (!canBuildUnscrambleItem(item, tier)) return null;
  const clean = (item.example || '').trim().replace(/[.!]$/, '');
  const words = clean.split(/\s+/);
  const chunks =
    tier === 'basic'
      ? words
      : words.map((w, idx) =>
          idx === 0 && w[0] === w[0].toUpperCase() && !['I', "I'm", "I've"].includes(w)
            ? w.toLowerCase()
            : w
        );
  const shuffledChunks = seededShuffle(chunks, hashString(item.id) + seed);
  if (
    shuffledChunks.join(' ').toLowerCase() === chunks.join(' ').toLowerCase() &&
    shuffledChunks.length > 1
  ) {
    [shuffledChunks[0], shuffledChunks[shuffledChunks.length - 1]] = [
      shuffledChunks[shuffledChunks.length - 1],
      shuffledChunks[0],
    ];
  }

  return {
    id: `us-${item.id}`,
    chunks: shuffledChunks,
    answer: (item.example || '').trim(),
    viHint: tier === 'advanced' ? undefined : item.exampleVi,
  };
}

export function buildUnscrambleItems(
  selectedItems: VocabItem[],
  tier: WorksheetTier,
  seed: number,
  maxCount = 2
): UnscrambleItem[] {
  const out: UnscrambleItem[] = [];
  for (const item of seededShuffle(selectedItems, seed + 811)) {
    if (out.length >= maxCount) break;
    const built = buildUnscrambleItemForVocab(item, tier, seed);
    if (built) out.push(built);
  }
  return out;
}

const GRAMMAR_CUES: Record<WorksheetTier, Array<{ cueVi: string; starter?: string }>> = {
  basic: [
    { cueVi: 'Dùng câu đơn hiện tại (This is / It is)', starter: 'This is ' },
    { cueVi: 'Dùng câu với I like / I have', starter: 'I ' },
  ],
  standard: [
    { cueVi: 'Dùng thì quá khứ đơn (yesterday / last week)' },
    { cueVi: 'Dùng cấu trúc tương lai gần (be going to)' },
    { cueVi: 'Dùng câu so sánh hoặc giới từ chỉ nơi chốn' },
  ],
  advanced: [
    { cueVi: 'Dùng thì hiện tại hoàn thành (have/has + V3)' },
    { cueVi: 'Dùng mệnh đề quan hệ (which / who / where)' },
    { cueVi: 'Dùng câu điều kiện (If ..., ... will/would ...)' },
    { cueVi: 'Dùng câu bị động hoặc liên từ tương phản (although / however)' },
  ],
};

export function buildGuidedWritingPrompts(
  selectedItems: VocabItem[],
  tier: WorksheetTier,
  seed: number,
  maxCount?: number
): GuidedPromptItem[] {
  const cues = GRAMMAR_CUES[tier];
  const limit = maxCount ?? cues.length;
  const picked = seededShuffle(selectedItems, seed + 907).slice(
    0,
    Math.min(limit, selectedItems.length)
  );
  return picked.map((item, idx) => ({
    id: `gw-${item.id}`,
    word: item.en,
    vi: item.vi,
    cueVi: cues[idx % cues.length].cueVi,
    starter: cues[idx % cues.length].starter,
  }));
}
