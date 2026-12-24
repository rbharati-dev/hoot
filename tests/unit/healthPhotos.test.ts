import { describe, expect, it } from 'vitest';
import fs from 'node:fs';
import { photoFor } from '../../src/lib/healthPhotos';
import { OWN, SCENES } from '../../src/lib/scenes';

const lib = JSON.parse(fs.readFileSync('public/photos/health/photos.json', 'utf8'));
const TOPICS = ['intimacy', 'menopause', 'men', 'energy', 'sleep', 'memory', 'heart', 'joints', 'strength', 'weight', 'eating', 'digestion', 'bladder', 'senses', 'skin', 'mood', 'pain', 'lungs', 'staywell', 'longevity'];

describe('health photos', () => {
  it('every topic has photos to choose from, and each tip always gets the same one', () => {
    for (const t of TOPICS) {
      const a = photoFor(lib, t, 'h-x-1');
      expect(a, t).not.toBeNull();
      expect(photoFor(lib, t, 'h-x-1')).toEqual(a);
    }
  });
  it('every photo exists in both sizes and is needs no credit', () => {
    for (const list of Object.values(lib.photos) as { f: string; by: string; license: string; source: string }[][])
      for (const p of list) {
        expect(fs.existsSync(`public/photos/health/${p.f}.jpg`), p.f).toBe(true);
        expect(fs.existsSync(`public/photos/health/${p.f}-900.jpg`), p.f).toBe(true);
        expect(p.license).toMatch(/^(CC0|Public domain)$/);
        expect(p.source).toMatch(/^https:\/\/commons\.wikimedia\.org\//);
      }
  });
});

it('every story and Explore photo exists and needs no credit', () => {
  const free = new Set(Object.values(lib.photos as Record<string, { f: string }[]>).flat().map(p => p.f));
  for (const f of [...Object.values(SCENES), ...OWN]) {
    expect(free.has(f), f).toBe(true);
    expect(fs.existsSync(`public/photos/health/${f}-900.jpg`), f).toBe(true);
  }
});
