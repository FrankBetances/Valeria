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

export function pairDeck(items: LuaGameItem[]): LuaGameItem[] {
  return shuffleDeterministic([...items, ...items], 20260903);
}

export interface SequenceCard {
  item: LuaGameItem;
  expectedPos: number;
}

export function sequenceDeck(items: LuaGameItem[]): SequenceCard[] {
  const indexed = items.map((item, expectedPos) => ({ item, expectedPos }));
  if (indexed.length <= 1) return indexed;
  const shuffled = shuffleDeterministic(indexed, 20260904);
  if (shuffled.every((c, i) => c.expectedPos === i)) {
    [shuffled[0], shuffled[shuffled.length - 1]] = [shuffled[shuffled.length - 1], shuffled[0]];
  }
  return shuffled;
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
