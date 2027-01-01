// La Lúa física durante las pegatinas vivas. El ritmo lo pone el nativo (con la
// escena delante no corren los temporizadores de JS): aquí solo se traducen sus
// eventos PEG. Nunca sonido en el aparato.
import { LUA_LIGHT, LUA_OP, luaFrame } from '../valeriaLuaProtocol';
import { isLuaLinked, luaSteamCaps, luaSteamFrames, luaSteamGrant, luaSteamIdle } from '../valeriaLuaSession';
import { LUA_OFFICIAL_FACES, translateExpression, type LuaOfficialFace } from './engine/LuaLink';
import { adjustmentsFor, loadAdaptationProfile } from './profiles';
import { arSticker } from './arStickers';
import { PICTO_KEYS } from '../ValeriaPixelArt';

export const isArStickerEvent = (eventId: string): boolean => eventId.startsWith('PEG:');

const face = (id: string): LuaOfficialFace =>
  LUA_OFFICIAL_FACES.find((f) => f.id === id) ?? translateExpression('atenta');

/**
 * Abre la concesión y devuelve quién atiende los eventos PEG y el cierre.
 * Con `active` a false (set abierto sin Lúa, o sin aparato) no se manda nada.
 * La vibración la decide el adulto y aquí no hay interruptor: queda apagada.
 */
export function startArStickerLua(active: boolean = isLuaLinked()): { onEvent: (eventId: string) => void; close: () => void } {
  const on = active && isLuaLinked();
  let calm = adjustmentsFor(null).calmReactions;
  const grant = () => luaSteamGrant(luaSteamCaps({ calm, vibration: false }));
  const say = (f: LuaOfficialFace) => luaSteamFrames([luaFrame(f.opcode, f.param)]);
  if (on) {
    grant();
    loadAdaptationProfile().then((p) => { calm = adjustmentsFor(p).calmReactions; });
  }
  return {
    onEvent(eventId: string) {
      if (!on || !isArStickerEvent(eventId)) return;
      const [, what, step] = eventId.split(':');
      if (what === 'LATIDO') { grant(); return; }
      if (what === 'FIN') { say(translateExpression('atenta')); return; }
      if (what === 'TODAS') { grant(); say(translateExpression('celebra_exito')); return; }
      const s = arSticker(Number(what));
      if (!s) return;
      if (step === 'CARA') { say(face(s.face)); return; }
      grant();
      // linkLua manda la cara la última y taparía el dibujo: el PICTO va suelto.
      const index = (PICTO_KEYS as readonly string[]).indexOf(s.picto);
      luaSteamFrames([
        ...(calm ? [] : [luaFrame(LUA_OP.LIGHT, LUA_LIGHT.CALMA)]),
        ...(index >= 0 ? [luaFrame(LUA_OP.PICTO, index)] : []),
      ]);
    },
    close() { if (on) luaSteamIdle(); },
  };
}
