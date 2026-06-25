import {yieldToBackground} from '../utils/backgroundTask';

const MB = 1024 * 1024;
const SMALL_TEXT_CHARS = 256 * 1024;
const BYTE_COUNT_CHUNK = 500_000;

function utf8ByteLengthForCodeUnit(code: number, nextCode?: number): number {
  if (code <= 0x7f) {
    return 1;
  }
  if (code <= 0x7ff) {
    return 2;
  }
  if (code >= 0xd800 && code <= 0xdbff && nextCode !== undefined) {
    return 4;
  }
  return 3;
}

/** Estime la taille UTF-8 sans allouer un buffer complet pour les gros textes. */
export async function estimateTextByteSize(text: string): Promise<number> {
  if (text.length === 0) {
    return 0;
  }

  if (text.length <= SMALL_TEXT_CHARS) {
    return new TextEncoder().encode(text).length;
  }

  let bytes = 0;
  for (let start = 0; start < text.length; start += BYTE_COUNT_CHUNK) {
    await yieldToBackground();
    const end = Math.min(start + BYTE_COUNT_CHUNK, text.length);
    for (let i = start; i < end; i++) {
      const code = text.charCodeAt(i);
      if (code >= 0xd800 && code <= 0xdbff && i + 1 < end) {
        bytes += utf8ByteLengthForCodeUnit(code, text.charCodeAt(i + 1));
        i += 1;
        continue;
      }
      bytes += utf8ByteLengthForCodeUnit(code);
    }
  }

  return bytes;
}

/** Intervalle de sauvegarde auto (ms) selon la taille du texte, de 5 s à 60 s (≥ 50 Mo). */
export async function getAutoSaveIntervalMs(text: string): Promise<number> {
  const bytes = await estimateTextByteSize(text);

  if (bytes >= 50 * MB) {
    return 60_000;
  }
  if (bytes >= 35 * MB) {
    return 45_000;
  }
  if (bytes >= 20 * MB) {
    return 30_000;
  }
  if (bytes >= 10 * MB) {
    return 20_000;
  }
  if (bytes >= 5 * MB) {
    return 15_000;
  }
  if (bytes >= 1 * MB) {
    return 10_000;
  }
  return 5_000;
}
