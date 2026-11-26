// Progressive media: a tiny WebP preview loads instantly, full JPEG follows.
export function lowQualitySrc(src: string): string {
  return src
    .replace('/assets/aistudio/', '/assets/aistudio/low/')
    .replace(/\.jpeg(\?.*)?$/, '.webp');
}

export function preloadFullImage(src: string, onReady: () => void): () => void {
  const img = new Image();
  img.decoding = 'async';
  img.onload = onReady;
  img.src = src;
  return () => {
    img.onload = null;
    img.src = '';
  };
}
