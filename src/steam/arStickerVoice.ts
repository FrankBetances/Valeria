// La locución de cada pegatina para el nativo. Solo requiere los audios que se
// piden (voiceAsset es perezoso). En Android de publicación el `uri` es el nombre
// del recurso de res/raw sin extensión; en desarrollo, una URL http de Metro.
import { setArStickerVoice } from './arStickers';
import type { UiLang } from '../valeriaUiLang';

export function arStickerVoiceUri(word: string, lang: UiLang): string {
  try {
    const { Image } = require('react-native');
    const { voiceAsset } = require('../valeriaVoiceAssets');
    const { voiceCorpusId } = require('../valeriaVoiceCorpus');
    const asset = voiceAsset(voiceCorpusId('child', word, lang));
    return asset === undefined ? '' : Image.resolveAssetSource?.(asset)?.uri ?? '';
  } catch (e) {
    return '';
  }
}

setArStickerVoice(arStickerVoiceUri);
