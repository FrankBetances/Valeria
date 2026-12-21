// ============================================================================
// Aventuras con Lúa · Cuentos · Variante es-DO (República Dominicana)
// Conserva las formas afectivas dominicanas («gatico») separadas del
// castellano estándar (`es`).
// ============================================================================
import type { LuaStory } from '../LuaStoriesCatalog';

export type LuaStoryEsDOOverride = Partial<Pick<LuaStory,
  'title' | 'paragraphs' | 'drawingPrompt'>>;

export const LUA_STORIES_ESDO: Record<string, LuaStoryEsDOOverride> = {
  lua_story_02: {
    title: 'El gatico y la pelota',
    paragraphs: [
      'Mimi es un gatico muy juguetón.',
      'Rueda su pelota azul por el patio.',
      'La pelota llega hasta Toby, el perrito.',
      'Toby la trae moviendo la cola.',
      'Ahora el gatico y Toby juegan juntos.',
    ],
    drawingPrompt: 'Dibuja a Mimi el gatico y a Toby el perrito jugando con la pelota azul.',
  },
};
