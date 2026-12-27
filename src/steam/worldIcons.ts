import type { BlockIconName } from '../ValeriaBlockIcons';
import type { SteamWorldId } from './types';

/** El icono de cada mundo de Construye con Lúa: Hub, retos, RA y Modo aula usan este. */
export const WORLD_ICON: Readonly<Record<SteamWorldId, BlockIconName>> = {
  S0: 'world_kit', S1: 'world_path', S2: 'world_sound', S3: 'world_ramp', S4: 'world_wind',
  S5: 'world_ship', S6: 'world_garden', S7: 'world_house', S8: 'world_rescue', S9: 'world_fire',
  S10: 'world_vet', S11: 'world_train', S12: 'world_theatre', S13: 'world_market', S14: 'world_island',
};
