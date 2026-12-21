// ============================================================================
// Valeria+ · Acompañamiento musical offline para Canciones (Aventuras con Lúa)
//
// Genera melodías sencillas en memoria (WAV PCM 16-bit mono, envolvente suave
// tipo xilófono / caja de música) y las reproduce 100% offline con `expo-audio`
// cargado de forma perezosa (sin llamadas nativas al evaluar el módulo).
//
// Si en el futuro se graban pistas instrumentales reales en `assets/audio/`,
// basta con registrar su `require(...)` en `SONG_AUDIO_ASSETS` y el reproductor
// les dará prioridad automáticamente sobre la síntesis local.
// ============================================================================

export interface MelodyNote {
  /** Frecuencia en Hz. 0 representa silencio. */
  freq: number;
  /** Duración en pulsos (negras). */
  beats: number;
}

export interface SongMelody {
  bpm: number;
  beatsPerMeasure: number;
  notes: MelodyNote[];
}

/**
 * Mapa preparado para pistas instrumentales grabadas (pendientes de grabación).
 * Ejemplo futuro: `lua_song_01: require('../../assets/audio/song_01.m4a')`.
 */
export const SONG_AUDIO_ASSETS: Partial<Record<string, number>> = {};

// Frecuencias en Hz (escala de Do mayor octava 4-5)
const R = 0;
const C4 = 261.63;
const D4 = 293.66;
const E4 = 329.63;
const F4 = 349.23;
const G4 = 392.0;
const A4 = 440.0;
const B4 = 493.88;
const C5 = 523.25;
const D5 = 587.33;
const E5 = 659.25;
const F5 = 698.46;
const G5 = 783.99;

export const SONG_MELODIES: Record<string, SongMelody> = {
  // Sol, solecito
  lua_song_01: {
    bpm: 92,
    beatsPerMeasure: 4,
    notes: [
      { freq: G4, beats: 1 }, { freq: E4, beats: 1 }, { freq: G4, beats: 1 }, { freq: E4, beats: 1 },
      { freq: A4, beats: 1 }, { freq: G4, beats: 1 }, { freq: F4, beats: 1 }, { freq: E4, beats: 1 },
      { freq: D4, beats: 1 }, { freq: E4, beats: 1 }, { freq: F4, beats: 1 }, { freq: G4, beats: 1 },
      { freq: E4, beats: 2 }, { freq: C4, beats: 2 },
    ],
  },
  // Un elefante se balanceaba
  lua_song_02: {
    bpm: 100,
    beatsPerMeasure: 4,
    notes: [
      { freq: C4, beats: 0.5 }, { freq: C4, beats: 0.5 }, { freq: E4, beats: 1 }, { freq: G4, beats: 1 }, { freq: G4, beats: 1 },
      { freq: F4, beats: 0.5 }, { freq: E4, beats: 0.5 }, { freq: D4, beats: 1 }, { freq: G4, beats: 1 }, { freq: R, beats: 1 },
      { freq: C4, beats: 0.5 }, { freq: C4, beats: 0.5 }, { freq: E4, beats: 1 }, { freq: A4, beats: 1 }, { freq: G4, beats: 1 },
      { freq: F4, beats: 0.5 }, { freq: E4, beats: 0.5 }, { freq: D4, beats: 1 }, { freq: C4, beats: 2 },
    ],
  },
  // De colores
  lua_song_03: {
    bpm: 104,
    beatsPerMeasure: 3,
    notes: [
      { freq: G4, beats: 1 }, { freq: G4, beats: 1 }, { freq: A4, beats: 1 },
      { freq: B4, beats: 2 }, { freq: G4, beats: 1 },
      { freq: C5, beats: 1 }, { freq: B4, beats: 1 }, { freq: A4, beats: 1 },
      { freq: G4, beats: 2 }, { freq: R, beats: 1 },
      { freq: A4, beats: 1 }, { freq: A4, beats: 1 }, { freq: B4, beats: 1 },
      { freq: C5, beats: 2 }, { freq: A4, beats: 1 },
      { freq: B4, beats: 1 }, { freq: A4, beats: 1 }, { freq: G4, beats: 1 },
      { freq: G4, beats: 3 },
    ],
  },
  // La mar estaba serena
  lua_song_04: {
    bpm: 98,
    beatsPerMeasure: 4,
    notes: [
      { freq: G4, beats: 1 }, { freq: G4, beats: 1 }, { freq: A4, beats: 1 }, { freq: G4, beats: 1 },
      { freq: F4, beats: 1 }, { freq: E4, beats: 1 }, { freq: D4, beats: 2 },
      { freq: F4, beats: 1 }, { freq: F4, beats: 1 }, { freq: G4, beats: 1 }, { freq: F4, beats: 1 },
      { freq: E4, beats: 1 }, { freq: D4, beats: 1 }, { freq: C4, beats: 2 },
    ],
  },
  // Los pollitos dicen
  lua_song_05: {
    bpm: 96,
    beatsPerMeasure: 4,
    notes: [
      { freq: C4, beats: 0.5 }, { freq: D4, beats: 0.5 }, { freq: E4, beats: 0.5 }, { freq: F4, beats: 0.5 },
      { freq: G4, beats: 1 }, { freq: G4, beats: 1 },
      { freq: A4, beats: 0.5 }, { freq: A4, beats: 0.5 }, { freq: G4, beats: 1 }, { freq: F4, beats: 1 }, { freq: E4, beats: 1 },
      { freq: G4, beats: 0.5 }, { freq: G4, beats: 0.5 }, { freq: F4, beats: 1 }, { freq: E4, beats: 1 }, { freq: D4, beats: 1 },
      { freq: E4, beats: 1 }, { freq: D4, beats: 1 }, { freq: C4, beats: 2 },
    ],
  },
  // Pimpón
  lua_song_06: {
    bpm: 108,
    beatsPerMeasure: 4,
    notes: [
      { freq: G4, beats: 0.5 }, { freq: G4, beats: 0.5 }, { freq: E4, beats: 1 }, { freq: G4, beats: 1 }, { freq: C5, beats: 1 },
      { freq: A4, beats: 1 }, { freq: G4, beats: 1 }, { freq: F4, beats: 2 },
      { freq: F4, beats: 0.5 }, { freq: F4, beats: 0.5 }, { freq: D4, beats: 1 }, { freq: F4, beats: 1 }, { freq: B4, beats: 1 },
      { freq: A4, beats: 1 }, { freq: G4, beats: 1 }, { freq: E4, beats: 2 },
    ],
  },
  // Cabeza, hombros, rodillas y pies
  lua_song_07: {
    bpm: 106,
    beatsPerMeasure: 4,
    notes: [
      { freq: C5, beats: 1 }, { freq: C5, beats: 1 }, { freq: B4, beats: 0.5 }, { freq: A4, beats: 0.5 }, { freq: G4, beats: 1 },
      { freq: A4, beats: 1 }, { freq: G4, beats: 1 }, { freq: F4, beats: 1 }, { freq: E4, beats: 1 },
      { freq: G4, beats: 1 }, { freq: G4, beats: 1 }, { freq: A4, beats: 0.5 }, { freq: B4, beats: 0.5 }, { freq: C5, beats: 1 },
      { freq: C5, beats: 2 }, { freq: R, beats: 2 },
    ],
  },
  // Naranja dulce
  lua_song_08: {
    bpm: 94,
    beatsPerMeasure: 4,
    notes: [
      { freq: G4, beats: 1 }, { freq: E4, beats: 1 }, { freq: G4, beats: 1 }, { freq: E4, beats: 1 },
      { freq: F4, beats: 1 }, { freq: D4, beats: 1 }, { freq: F4, beats: 1 }, { freq: D4, beats: 1 },
      { freq: E4, beats: 0.5 }, { freq: F4, beats: 0.5 }, { freq: G4, beats: 1 }, { freq: A4, beats: 1 }, { freq: G4, beats: 1 },
      { freq: F4, beats: 1 }, { freq: E4, beats: 1 }, { freq: D4, beats: 1 }, { freq: C4, beats: 1 },
    ],
  },
  // Al corro de la patata
  lua_song_09: {
    bpm: 112,
    beatsPerMeasure: 3,
    notes: [
      { freq: C5, beats: 1 }, { freq: C5, beats: 1 }, { freq: A4, beats: 1 },
      { freq: G4, beats: 1 }, { freq: F4, beats: 1 }, { freq: E4, beats: 1 },
      { freq: D4, beats: 1 }, { freq: E4, beats: 1 }, { freq: F4, beats: 1 },
      { freq: G4, beats: 2 }, { freq: R, beats: 1 },
      { freq: C5, beats: 1 }, { freq: B4, beats: 1 }, { freq: A4, beats: 1 },
      { freq: G4, beats: 1 }, { freq: F4, beats: 1 }, { freq: E4, beats: 1 },
      { freq: D4, beats: 2 }, { freq: C4, beats: 1 },
    ],
  },
  // Estrellita, ¿dónde estás?
  lua_song_10: {
    bpm: 84,
    beatsPerMeasure: 4,
    notes: [
      { freq: C4, beats: 1 }, { freq: C4, beats: 1 }, { freq: G4, beats: 1 }, { freq: G4, beats: 1 },
      { freq: A4, beats: 1 }, { freq: A4, beats: 1 }, { freq: G4, beats: 2 },
      { freq: F4, beats: 1 }, { freq: F4, beats: 1 }, { freq: E4, beats: 1 }, { freq: E4, beats: 1 },
      { freq: D4, beats: 1 }, { freq: D4, beats: 1 }, { freq: C4, beats: 2 },
      { freq: G4, beats: 1 }, { freq: G4, beats: 1 }, { freq: F4, beats: 1 }, { freq: F4, beats: 1 },
      { freq: E4, beats: 1 }, { freq: E4, beats: 1 }, { freq: D4, beats: 2 },
    ],
  },
};

export function getMelodyDurationSec(melody: SongMelody): number {
  const secPerBeat = 60 / Math.max(40, melody.bpm);
  return melody.notes.reduce((sum, n) => sum + n.beats * secPerBeat, 0);
}

// Codificador Base64 puro en JS (sin Buffer de Node ni dependencias externas)
const B64_CHARS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
function bytesToBase64(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const a = bytes[i];
    const b = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const c = i + 2 < bytes.length ? bytes[i + 2] : 0;
    const triplet = (a << 16) | (b << 8) | c;
    out += B64_CHARS[(triplet >> 18) & 63];
    out += B64_CHARS[(triplet >> 12) & 63];
    out += i + 1 < bytes.length ? B64_CHARS[(triplet >> 6) & 63] : '=';
    out += i + 2 < bytes.length ? B64_CHARS[triplet & 63] : '=';
  }
  return out;
}

const wavCache = new Map<string, string>();

/**
 * Sintetiza una melodía en formato data URI WAV (PCM 16-bit mono, 16 kHz).
 * Tono cálido de caja de música/xilófono con envolvente suave y volumen bajo.
 */
export function buildMelodyWavDataUri(songId: string): string | null {
  if (wavCache.has(songId)) return wavCache.get(songId)!;
  const melody = SONG_MELODIES[songId];
  if (!melody) return null;

  const sampleRate = 16000;
  const secPerBeat = 60 / Math.max(40, melody.bpm);
  const totalSamples = Math.max(1, Math.ceil(getMelodyDurationSec(melody) * sampleRate));
  const dataSize = totalSamples * 2;
  const buf = new Uint8Array(44 + dataSize);
  const view = new DataView(buf.buffer);

  const writeStr = (offset: number, s: string) => {
    for (let i = 0; i < s.length; i++) buf[offset + i] = s.charCodeAt(i);
  };

  // Cabecera RIFF/WAVE PCM mono 16-bit
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  let cursor = 0;
  for (const note of melody.notes) {
    const nSamples = Math.max(1, Math.round(note.beats * secPerBeat * sampleRate));
    const attack = Math.min(Math.floor(sampleRate * 0.015), Math.floor(nSamples / 3));
    for (let i = 0; i < nSamples && cursor < totalSamples; i++, cursor++) {
      let sample = 0;
      if (note.freq > 0) {
        const t = i / sampleRate;
        // Fundamental + 2º armónico suave para timbre infantil agradable
        const wave = Math.sin(2 * Math.PI * note.freq * t) * 0.78
          + Math.sin(4 * Math.PI * note.freq * t) * 0.18
          + Math.sin(6 * Math.PI * note.freq * t) * 0.04;
        const envAttack = attack > 0 && i < attack ? i / attack : 1;
        const relPos = i / nSamples;
        const envDecay = Math.exp(-relPos * 2.8) * (1 - Math.pow(relPos, 8));
        sample = wave * envAttack * envDecay * 0.36;
      }
      const clamped = Math.max(-1, Math.min(1, sample));
      view.setInt16(44 + cursor * 2, Math.round(clamped * 32767), true);
    }
  }

  const uri = `data:audio/wav;base64,${bytesToBase64(buf)}`;
  wavCache.set(songId, uri);
  return uri;
}

// Reproductor único con carga perezosa (cumple check-startup-native-calls.js)
let activePlayer: any = null;
let activeSongId: string | null = null;
let audioModeReady = false;

function getExpoAudio(): any | null {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('expo-audio');
    return mod && typeof mod.createAudioPlayer === 'function' ? mod : null;
  } catch {
    return null;
  }
}

export function stopSongAccompaniment(): void {
  if (activePlayer) {
    try { activePlayer.pause?.(); } catch { /* noop */ }
    try { activePlayer.remove?.(); } catch { /* noop */ }
    activePlayer = null;
  }
  activeSongId = null;
}

export function pauseSongAccompaniment(): void {
  if (activePlayer) {
    try { activePlayer.pause?.(); } catch { /* noop */ }
  }
}

export function playSongAccompaniment(songId: string, restart = false): boolean {
  const ExpoAudio = getExpoAudio();
  if (!ExpoAudio) return false;

  try {
    if (!audioModeReady) {
      audioModeReady = true;
      void ExpoAudio.setAudioModeAsync?.({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: 'mixWithOthers',
      });
    }

    if (activePlayer && activeSongId === songId && !restart) {
      activePlayer.play?.();
      return true;
    }

    stopSongAccompaniment();
    const asset = SONG_AUDIO_ASSETS[songId];
    const source = asset ?? buildMelodyWavDataUri(songId);
    if (!source) return false;

    activePlayer = ExpoAudio.createAudioPlayer(source);
    activePlayer.loop = true;
    activePlayer.volume = 0.7;
    activeSongId = songId;
    activePlayer.play?.();
    return true;
  } catch {
    stopSongAccompaniment();
    return false;
  }
}
