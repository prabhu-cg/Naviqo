/** Local image processing. Files are resized in the browser and stored in the project; nothing is uploaded. */
import { isDataImage, MAX_DATA_IMAGE_CHARS } from '../model/url';

export const MAX_SOURCE_BYTES = 12_000_000;
export const MAX_EDGE = 720;
export const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

/** Scale to fit inside `max` on the longest side. Never enlarges. */
export function fitWithin(width: number, height: number, max = MAX_EDGE): { width: number; height: number } {
  const scale = Math.min(1, max / Math.max(width, height));
  return { width: Math.max(1, Math.round(width * scale)), height: Math.max(1, Math.round(height * scale)) };
}

export type ImageResult = { ok: true; dataUrl: string; width: number; height: number; bytes: number } | { ok: false; error: string };

/** Approximate stored size of a data URL in bytes. */
export const dataUrlBytes = (url: string) => Math.round(((url.length - url.indexOf(',') - 1) * 3) / 4);

export function validateFile(file: Pick<File, 'type' | 'size' | 'name'>): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) return 'Use a PNG, JPEG, WebP or GIF image. SVG files are not accepted because they can contain scripts.';
  if (file.size > MAX_SOURCE_BYTES) return 'That image is larger than 12 MB. Choose a smaller one.';
  return null;
}

function load(file: File): Promise<{ source: CanvasImageSource; width: number; height: number; release(): void }> {
  if (typeof createImageBitmap === 'function') {
    return createImageBitmap(file).then((bitmap) => ({ source: bitmap, width: bitmap.width, height: bitmap.height, release: () => bitmap.close() }));
  }
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve({ source: img, width: img.naturalWidth, height: img.naturalHeight, release: () => URL.revokeObjectURL(url) });
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('decode'));
    };
    img.src = url;
  });
}

/** Resize and re-encode (WebP, falling back to JPEG) until the result fits the project's per-image limit. */
export async function processImage(file: File): Promise<ImageResult> {
  const invalid = validateFile(file);
  if (invalid) return { ok: false, error: invalid };
  let loaded;
  try {
    loaded = await load(file);
  } catch {
    return { ok: false, error: 'That file could not be read as an image.' };
  }
  try {
    let edge = MAX_EDGE;
    for (let attempt = 0; attempt < 4; attempt++) {
      const { width, height } = fitWithin(loaded.width, loaded.height, edge);
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const context = canvas.getContext('2d');
      if (!context) return { ok: false, error: 'This browser cannot process images.' };
      context.drawImage(loaded.source, 0, 0, width, height);
      const quality = [0.85, 0.75, 0.65, 0.55][attempt];
      let dataUrl = canvas.toDataURL('image/webp', quality);
      if (!dataUrl.startsWith('data:image/webp')) dataUrl = canvas.toDataURL('image/jpeg', quality);
      if (dataUrl.length <= MAX_DATA_IMAGE_CHARS && isDataImage(dataUrl)) return { ok: true, dataUrl, width, height, bytes: dataUrlBytes(dataUrl) };
      edge = Math.round(edge * 0.75);
    }
    return { ok: false, error: 'That image is too detailed to store in the project even after resizing. Try a simpler image.' };
  } finally {
    loaded.release();
  }
}
