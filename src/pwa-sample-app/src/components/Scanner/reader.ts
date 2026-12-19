import { createScanner } from '../../examples/scanner';

export interface Scan {
  text: string;
  format: string;
  engine: string;
}

type Source = HTMLImageElement | HTMLVideoElement;

export async function makeReader() {
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('Canvas is unavailable');

  const fallback =
    typeof window.WebAssembly?.instantiate === 'function'
      ? async () => {
          const { decode } = await import('./zxing');
          return decode(context.getImageData(0, 0, canvas.width, canvas.height));
        }
      : undefined;
  const scan = await createScanner(fallback);

  return async (source: Source): Promise<Scan | null> => {
    const live = source instanceof HTMLVideoElement;
    const width = live ? source.videoWidth : source.naturalWidth;
    const height = live ? source.videoHeight : source.naturalHeight;
    if (!width || !height) return null;
    const scale = Math.min(1, (live ? 1280 : 2400) / Math.max(width, height));
    const w = Math.max(1, Math.round(width * scale));
    const h = Math.max(1, Math.round(height * scale));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    context.fillStyle = 'white';
    context.fillRect(0, 0, w, h);
    context.drawImage(source, 0, 0, w, h);
    return scan(canvas);
  };
}

export async function scanImage(source: File | string) {
  const image = new Image();
  const url = typeof source === 'string' ? source : URL.createObjectURL(source);
  try {
    image.src = url;
    await image.decode();
    const read = await makeReader();
    return await read(image);
  } finally {
    if (typeof source !== 'string') URL.revokeObjectURL(url);
  }
}
