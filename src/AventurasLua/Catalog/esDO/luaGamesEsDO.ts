// ============================================================================
// Aventuras con Lúa · Juegos · Variante es-DO (República Dominicana)
// Conserva el léxico dominicano (tambora, Frutas de mi isla, guineo, etc.)
// separado del castellano estándar (`es`).
// ============================================================================
import type { LuaGame } from '../LuaGamesCatalog';

export type LuaGameEsDOOverride = Partial<Pick<LuaGame,
  'title' | 'subtitle' | 'instructions' | 'items'>>;

export const LUA_GAMES_ESDO: Record<string, LuaGameEsDOOverride> = {
  lua_game_02: {
    items: [
      { pic: 'tambora', label: 'Tambora' },
      { pic: 'pandereta', label: 'Pandereta' },
      { pic: 'maracas', label: 'Maracas' },
      { pic: 'guitarra', label: 'Guitarra' },
    ],
  },
  lua_game_03: {
    title: 'Frutas de mi isla',
    subtitle: 'Une cada fruta con su nombre',
    instructions: 'Nombra cada fruta en voz alta y únela con su nombre escrito.',
    items: [
      { pic: 'mango', label: 'Mango' },
      { pic: 'lechosa', label: 'Lechosa' },
      { pic: 'chinola', label: 'Chinola' },
      { pic: 'platano', label: 'Guineo' },
    ],
  },
};
