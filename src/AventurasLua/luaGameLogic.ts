// ============================================================================
// Valeria+ · Lógica pura de juegos (Aventuras con Lúa)
// Separada de LuaGamePlayerScreen para pruebas unitarias deterministas.
// ============================================================================
import type { LuaGameItem } from './Catalog/LuaGamesCatalog';

export interface MemoryGameState {
  flippedIds: number[];
  matchedIds: Record<number, boolean>;
  locked: boolean;
  justMatched: boolean;
  mismatchPair: [number, number] | null;
  completed: boolean;
}

export const initialMemoryState = (): MemoryGameState => ({
  flippedIds: [],
  matchedIds: {},
  locked: false,
  justMatched: false,
  mismatchPair: null,
  completed: false,
});

export function shuffleDeterministic<T>(items: T[], seedStart = 20260903): T[] {
  const deck = [...items];
  let seed = seedStart;
  for (let i = deck.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    const j = seed % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function pairDeck(items: LuaGameItem[], seed = 20260903): LuaGameItem[] {
  return shuffleDeterministic([...items, ...items], seed);
}

export interface SequenceCard<T = LuaGameItem> {
  item: T;
  expectedPos: number;
}

/**
 * Mezcla elementos garantizando explícitamente que el orden inicial NUNCA
 * coincida con el orden resuelto [0, 1, ..., n-1] cuando hay 2+ elementos.
 */
export function shuffleNotSolved<T>(items: T[], seed = 20260904): SequenceCard<T>[] {
  const indexed: SequenceCard<T>[] = items.map((item, expectedPos) => ({ item, expectedPos }));
  if (indexed.length <= 1) return indexed;
  let shuffled = shuffleDeterministic(indexed, seed);
  if (shuffled.every((c, i) => c.expectedPos === i)) {
    // Rotar si el seed produjo la identidad: garantiza orden distinto al resuelto.
    shuffled = [...shuffled.slice(1), shuffled[0]];
  }
  return shuffled;
}

export function sequenceDeck(items: LuaGameItem[], seed = 20260904): SequenceCard<LuaGameItem>[] {
  return shuffleNotSolved(items, seed);
}

export interface WordCompletionSpec {
  targetLetter: string;
  blankIndex: number;
  chars: string[];
}

const normalizeUpper = (s: string): string =>
  s.replace(/\s+/g, '').toUpperCase();

/**
 * Extrae la letra faltante y los caracteres de plantilla para word_completion.
 * Ej: ('Perro', 'PE_RO') -> { targetLetter: 'R', blankIndex: 2, chars: ['P','E','_','R','O'] }
 */
export function extractMissingLetter(label: string, template?: string): WordCompletionSpec {
  const word = normalizeUpper(label);
  const tpl = template ? normalizeUpper(template) : '';
  const blankIndex = tpl.indexOf('_');
  if (!tpl || blankIndex < 0) {
    const fallbackIdx = Math.min(1, Math.max(0, word.length - 1));
    const chars = word.split('');
    const targetLetter = chars[fallbackIdx] ?? '';
    if (chars.length > 0) chars[fallbackIdx] = '_';
    return { targetLetter, blankIndex: fallbackIdx, chars };
  }
  const targetLetter = word[blankIndex] ?? word[word.length - 1] ?? '';
  return {
    targetLetter,
    blankIndex,
    chars: tpl.split(''),
  };
}

const PHONETIC_DISTRACTORS: Record<string, string[]> = {
  A: ['E', 'O', 'I', 'U', 'L'],
  E: ['A', 'I', 'O', 'U', 'S'],
  I: ['E', 'A', 'O', 'U', 'L'],
  O: ['A', 'U', 'E', 'C', 'G'],
  U: ['O', 'A', 'I', 'E', 'N'],
  B: ['P', 'D', 'V', 'M', 'T'],
  C: ['K', 'S', 'Z', 'G', 'T'],
  D: ['B', 'T', 'P', 'L', 'N'],
  F: ['S', 'V', 'P', 'T', 'L'],
  G: ['J', 'C', 'K', 'T', 'P'],
  L: ['R', 'N', 'T', 'S', 'D'],
  M: ['N', 'P', 'B', 'L', 'S'],
  N: ['M', 'L', 'R', 'S', 'T'],
  Ñ: ['N', 'L', 'M', 'R', 'S'],
  P: ['B', 'T', 'M', 'D', 'C'],
  R: ['L', 'D', 'N', 'T', 'S'],
  S: ['Z', 'C', 'F', 'T', 'L'],
  T: ['D', 'P', 'L', 'N', 'C'],
  V: ['B', 'F', 'C', 'T', 'L'],
};

const FALLBACK_LETTERS = ['A', 'E', 'I', 'O', 'U', 'L', 'M', 'N', 'P', 'R', 'S', 'T', 'C', 'D'];

export function buildLetterChoices(targetLetter: string, seed = 20261221): string[] {
  const target = normalizeUpper(targetLetter).charAt(0) || 'A';
  const pool = [...(PHONETIC_DISTRACTORS[target] ?? []), ...FALLBACK_LETTERS];
  const chosen: string[] = [target];
  for (const ch of pool) {
    if (chosen.length >= 6) break;
    if (!chosen.includes(ch)) chosen.push(ch);
  }
  return shuffleDeterministic(chosen, seed);
}

export function shuffleSoundHunt(items: LuaGameItem[], seed = 20261222): LuaGameItem[] {
  if (items.length <= 1) return [...items];
  const shuffled = shuffleDeterministic(items, seed);
  // Evitar que todos los objetivos queden agrupados al inicio si hay distractores.
  const hasTargets = shuffled.some((x) => x.isTarget === true);
  const hasDistractors = shuffled.some((x) => !x.isTarget);
  if (hasTargets && hasDistractors) {
    const firstNonTarget = shuffled.findIndex((x) => !x.isTarget);
    const targetCount = shuffled.filter((x) => x.isTarget).length;
    if (firstNonTarget === targetCount) {
      const swapIdx = Math.min(1, targetCount - 1);
      [shuffled[swapIdx], shuffled[firstNonTarget]] = [shuffled[firstNonTarget], shuffled[swapIdx]];
    }
  }
  return shuffled;
}

export function areAllQuestionsCorrect(
  questions: Array<{ id: string; options: Array<{ id: string; isCorrect: boolean }> }>,
  selected: Record<string, string>,
): boolean {
  if (questions.length === 0) return true;
  return questions.every((q) => {
    const chosenId = selected[q.id];
    if (!chosenId) return false;
    return q.options.some((opt) => opt.id === chosenId && opt.isCorrect);
  });
}

const sameMemoryItem = (a: LuaGameItem | undefined, b: LuaGameItem | undefined): boolean =>
  !!a && !!b && a.label === b.label && (a.pic ?? '') === (b.pic ?? '');

export function stepMemoryTap(
  state: MemoryGameState,
  idx: number,
  deck: LuaGameItem[],
): MemoryGameState {
  if (state.locked || state.matchedIds[idx] || state.flippedIds.includes(idx)) {
    return state;
  }
  if (state.flippedIds.length === 0) {
    return {
      ...state,
      flippedIds: [idx],
      justMatched: false,
      mismatchPair: null,
    };
  }
  const first = state.flippedIds[0];
  if (sameMemoryItem(deck[first], deck[idx])) {
    const matchedIds = { ...state.matchedIds, [first]: true, [idx]: true };
    const completed = deck.length > 0 && Object.keys(matchedIds).length >= deck.length;
    return {
      flippedIds: [],
      matchedIds,
      locked: false,
      justMatched: true,
      mismatchPair: null,
      completed,
    };
  }
  return {
    ...state,
    flippedIds: [first, idx],
    locked: true,
    justMatched: false,
    mismatchPair: [first, idx],
  };
}

export function clearMemoryMismatch(state: MemoryGameState): MemoryGameState {
  return {
    ...state,
    flippedIds: [],
    locked: false,
    justMatched: false,
    mismatchPair: null,
  };
}
