// Real photographs, all from Unsplash under the Unsplash License. The list
// lives in src/lib/photos.json: change a "src" there to swap a picture.
// `npm run photos:download` saves them into public/photos and switches the
// site to serve its own copies.
import { useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import manifest from '@/lib/photos.json';
import { cx } from './ui';

export type PhotoKey = keyof typeof manifest.photos;
export const PHOTOS = manifest.photos;

export function photoSrc(key: PhotoKey, width: number) {
  const p = PHOTOS[key];
  return manifest.selfHosted ? `/photos/${p.id}.jpg` : `${p.src}?auto=format&fit=crop&w=${Math.min(2400, width)}&q=72`;
}

/** Cover photo that fills its box. If it cannot load, a quiet brand tone shows instead. */
export function Photo({ name, width = 1200, eager, zoom, position, className, children }: { name: PhotoKey; width?: number; eager?: boolean; zoom?: boolean; position?: string; className?: string; children?: ReactNode }) {
  const [failed, setFailed] = useState(false);
  const style: CSSProperties = { objectPosition: position };
  return (
    <span className={cx('relative block overflow-hidden', className)} style={{ background: 'linear-gradient(140deg, #241a5c, #3d2c8f 55%, #7a4a86)' }}>
      {!failed && (
        <img
          src={photoSrc(name, width)}
          srcSet={manifest.selfHosted ? undefined : `${photoSrc(name, width)} 1x, ${photoSrc(name, width * 2)} 2x`}
          alt={PHOTOS[name].alt}
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          onError={() => setFailed(true)}
          className={cx('absolute inset-0 h-full w-full object-cover', zoom && 'kenburns')}
          style={style}
        />
      )}
      {children}
    </span>
  );
}

/** Photographer credits for every picture in use. */
export function PhotoCredits({ className }: { className?: string }) {
  const seen = new Map<string, string>();
  for (const p of Object.values(PHOTOS)) if (!seen.has(p.by)) seen.set(p.by, p.page);
  return (
    <span className={className}>
      {[...seen.entries()].map(([by, page], i) => (
        <span key={by}>
          {i > 0 && ', '}
          <a href={page} target="_blank" rel="noreferrer" className="underline decoration-white/30 underline-offset-2 hover:text-white">{by}</a>
        </span>
      ))}
    </span>
  );
}
