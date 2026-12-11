import { supabase } from './supabase';

export const BUCKET = 'listing-photos';

export async function compressImage(file: File, maxSide = 1280, quality = 0.82): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const w = Math.round(bitmap.width * scale);
  const h = Math.round(bitmap.height * scale);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Не удалось обработать фото');
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (b) => (b ? resolve(b) : reject(new Error('Не удалось обработать фото'))),
      'image/jpeg',
      quality,
    );
  });
}

export async function uploadPhotos(userId: string, files: File[]): Promise<string[]> {
  const urls: string[] = [];
  try {
    for (const file of files) {
      const blob = await compressImage(file);
      const path = `${userId}/${crypto.randomUUID()}.jpg`;
      const { error } = await supabase.storage
        .from(BUCKET)
        .upload(path, blob, { contentType: 'image/jpeg', cacheControl: '31536000' });
      if (error) throw error;
      urls.push(supabase.storage.from(BUCKET).getPublicUrl(path).data.publicUrl);
    }
  } catch (e) {
    await removePhotos(urls);
    throw e;
  }
  return urls;
}

export async function removePhotos(urls: string[]): Promise<void> {
  const marker = `/${BUCKET}/`;
  const paths = urls
    .map((u) => {
      const i = u.indexOf(marker);
      return i === -1 ? '' : decodeURIComponent(u.slice(i + marker.length).split('?')[0]);
    })
    .filter(Boolean);
  if (paths.length > 0) {
    await supabase.storage.from(BUCKET).remove(paths);
  }
}
