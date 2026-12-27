// Los quince mundos de Construye con Lúa v2.0, del S0 al S14.
import { STEAM_WORLD_ORDER, type SteamWorldId, type WorldChallengeSpec, type WorldManifest } from '../types';
import { MANIFEST as S0 } from './s0_kit';
import { MANIFEST as S1 } from './s1_camino';
import { MANIFEST as S2 } from './s2_orquesta';
import { MANIFEST as S3 } from './s3_tobogan';
import { MANIFEST as S4 } from './s4_molino';
import { MANIFEST as S5 } from './s5_barco';
import { MANIFEST as S6 } from './s6_huerto';
import { MANIFEST as S7 } from './s7_casa';
import { MANIFEST as S8 } from './s8_rescate';
import { MANIFEST as S9 } from './s9_bomberos';
import { MANIFEST as S10 } from './s10_clinica';
import { MANIFEST as S11 } from './s11_tren';
import { MANIFEST as S12 } from './s12_teatro';
import { MANIFEST as S13 } from './s13_mercado';
import { MANIFEST as S14 } from './s14_isla';

const BY_ID: Record<SteamWorldId, WorldManifest> = { S0, S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12, S13, S14 };

export const STEAM_WORLDS: readonly WorldManifest[] = STEAM_WORLD_ORDER.map((id) => BY_ID[id]);

export function steamWorld(id: SteamWorldId): WorldManifest {
  return BY_ID[id];
}

export function steamChallenge(worldId: SteamWorldId, challengeId: string): WorldChallengeSpec | undefined {
  return BY_ID[worldId].challenges.find((c) => c.id === challengeId);
}
