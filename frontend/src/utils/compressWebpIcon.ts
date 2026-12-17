/**
 * Compress an uploaded image file to a lightweight WebP Blob (with PNG fallback)
 * while preserving transparency and aspect ratio for crisp, fast-loading UI cards.
 */
export const compressImageToWebp = (
  file: File,
  maxWidth: number,
  maxHeight: number,
  quality = 0.85,
  fallbackName = 'custom-card'
): Promise<File> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, maxWidth / img.width, maxHeight / img.height);
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(file);
          return;
        }
        ctx.clearRect(0, 0, w, h);
        ctx.drawImage(img, 0, 0, w, h);
        const baseName = (file.name || fallbackName).replace(/\.[^.]+$/, '');
        canvas.toBlob(
          (webpBlob) => {
            if (webpBlob) {
              resolve(new File([webpBlob], `${baseName}.webp`, { type: 'image/webp' }));
              return;
            }
            canvas.toBlob(
              (pngBlob) => {
                if (!pngBlob) {
                  resolve(file);
                  return;
                }
                resolve(new File([pngBlob], `${baseName}.png`, { type: 'image/png' }));
              },
              'image/png'
            );
          },
          'image/webp',
          quality
        );
      };
      img.onerror = () => reject(new Error('Invalid image file'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('Failed to read image file'));
    reader.readAsDataURL(file);
  });
};
