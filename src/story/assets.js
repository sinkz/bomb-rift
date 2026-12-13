import { getLocale } from '../i18n.js';

export const lang = () => getLocale() === 'en' ? 'en' : 'pt';
export const local = (pt,en) => lang() === 'pt' ? pt : en;
export const still = id => new URL(`../assets/song/${id}.webp`,import.meta.url).href;
export const voiceId = cue => lang() + '-' + cue.id;
export async function readVoice(ctx, file) {
  const response = await fetch(new URL(`../assets/song-voices/${file}.mp3`,import.meta.url));
  if (!response.ok) throw new Error(response.statusText);
  return ctx.decodeAudioData(await response.arrayBuffer());
}
