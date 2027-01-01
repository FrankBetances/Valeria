import type { UiStrings } from '../i18n';
import type { ArStickerLabels } from './arStickers';

/** Rótulos que pinta el nativo en las pegatinas vivas. */
export const arStickerLabels = (t: UiStrings): ArStickerLabels => ({
  hint: t.ar.stkHint, found: t.ar.stkFound, all: t.ar.stkAll,
  mute: t.ar.stkMute, unmute: t.ar.stkUnmute, again: t.ar.stkAgain,
});
