import { useEffect, useState } from 'react';
import { creditFor, sceneFor } from '../lib/scenes';
import { photoSrc, type HealthPhoto } from '../lib/healthPhotos';

/** A photograph for a part of life, with its credit (a condition of the licence). */
export default function Scene({ of, className = '', credit = true, sizes = '(min-width: 760px) 50vw, 100vw' }: { of: string | null | undefined; className?: string; credit?: boolean; sizes?: string }) {
  const file = sceneFor(of);
  const [by, setBy] = useState<HealthPhoto | null>(null);
  useEffect(() => {
    if (!credit) return;
    let live = true;
    void creditFor(file).then(p => live && setBy(p));
    return () => {
      live = false;
    };
  }, [file, credit]);
  const src = photoSrc({ f: file, by: '', license: '', source: '' });
  return (
    <span className={`scene ${className}`}>
      <img src={src.src} srcSet={src.srcSet} sizes={sizes} alt="" decoding="async" />
      {by && (
        <a className="scene-credit" href={by.source} target="_blank" rel="noopener noreferrer">
          {by.by.replace(/^Photo by /, '')} · {by.license}
        </a>
      )}
    </span>
  );
}
