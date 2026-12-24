import { sceneFor } from '../lib/scenes';
import { photoSrc } from '../lib/healthPhotos';

/** A photograph for a part of life. */
export default function Scene({ of, className = '', sizes = '(min-width: 760px) 50vw, 100vw' }: { of: string | null | undefined; className?: string; sizes?: string }) {
  const src = photoSrc(sceneFor(of));
  return (
    <span className={`scene ${className}`}>
      <img src={src.src} srcSet={src.srcSet} sizes={sizes} alt="" decoding="async" />
    </span>
  );
}
