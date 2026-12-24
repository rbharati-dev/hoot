// The photograph for each part of life (chapters, and the questions that
// belong to them), from the same credit-free library as the health photos.
export const SCENES: Record<string, string> = {
  beginnings: 'energy-4',
  childhood: 'energy-2',
  school: 'senses-7',
  findingWay: 'menopause-6',
  work: 'men-17',
  love: 'intimacy-18',
  travels: 'men-15',
  traditions: 'eating-1',
  turningPoints: 'menopause-3',
  lessons: 'senses-5',
  today: 'joints-2',
  legacy: 'intimacy-16',
  // Explore
  news: 'senses-6',
  health: 'menopause-13',
  years: 'intimacy-14',
  reflections: 'intimacy-17',
};
/** Chapters the person made themselves get one of these, always the same one. */
export const OWN = ['energy-4', 'bladder-11', 'intimacy-19', 'joints-3'];

export function sceneFor(key: string | null | undefined): string {
  const k = (key ?? '').replace(/^ch_/, '');
  if (SCENES[k]) return SCENES[k];
  let h = 0;
  for (const c of k) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return OWN[h % OWN.length];
}
