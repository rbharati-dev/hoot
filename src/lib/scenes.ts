// The photograph for each part of life (chapters, and the questions that
// belong to them). They come from the same openly licensed library as the
// health photos: photos.json lists each one's author, licence and source.
import { loadHealthPhotos, type HealthPhoto } from './healthPhotos';

export const SCENES: Record<string, string> = {
  beginnings: 'memory-10',
  childhood: 'men-13',
  school: 'memory-4',
  findingWay: 'menopause-2',
  work: 'staywell-10',
  love: 'intimacy-18',
  travels: 'men-15',
  traditions: 'longevity-9',
  turningPoints: 'menopause-3',
  lessons: 'memory-1',
  today: 'weight-15',
  legacy: 'energy-5',
  // Explore
  news: 'longevity-14',
  health: 'menopause-13',
  years: 'skin-4',
  reflections: 'energy-5',
};
/** Chapters the person made themselves get one of these, always the same one. */
const OWN = ['lungs-12', 'mood-5', 'senses-13', 'energy-6'];

export function sceneFor(key: string | null | undefined): string {
  const k = (key ?? '').replace(/^ch_/, '');
  if (SCENES[k]) return SCENES[k];
  let h = 0;
  for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return OWN[h % OWN.length];
}
export async function creditFor(file: string): Promise<HealthPhoto | null> {
  const lib = await loadHealthPhotos();
  return (lib && Object.values(lib.photos).flat().find(p => p.f === file)) || null;
}
