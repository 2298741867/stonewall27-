export const ALLOWED_CLIENT_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
export const MAX_CLIENT_IMAGE_BYTES = Math.floor(7.5 * 1024 * 1024);

export function isAllowedImageType(mimeType: string | undefined | null): boolean {
  if (!mimeType) return false;
  return ALLOWED_CLIENT_IMAGE_TYPES.has(mimeType.toLowerCase());
}

export function validateImageFile(file: File): string | null {
  if (!isAllowedImageType(file.type)) {
    return 'Please select a JPEG, PNG, or WebP image.';
  }
  if (file.size > MAX_CLIENT_IMAGE_BYTES) {
    return 'Image exceeds the 7.5MB upload limit.';
  }
  return null;
}

function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read the selected image.'));
    };
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(blob);
  });
}

export async function imageSrcToDataUrl(src: string): Promise<string> {
  const trimmed = src.trim();
  if (!trimmed) {
    throw new Error('Image data is required.');
  }

  if (trimmed.startsWith('data:')) {
    const mimeMatch = trimmed.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/i);
    if (!mimeMatch || !isAllowedImageType(mimeMatch[1])) {
      throw new Error('Unsupported image format. Use JPEG, PNG, or WebP.');
    }
    return trimmed;
  }

  const response = await fetch(trimmed);
  if (!response.ok) {
    throw new Error('Could not load the selected room photo.');
  }

  const blob = await response.blob();
  const mimeType = (blob.type || 'image/jpeg').toLowerCase();
  if (!isAllowedImageType(mimeType)) {
    throw new Error('Unsupported image format. Use JPEG, PNG, or WebP.');
  }
  if (blob.size > MAX_CLIENT_IMAGE_BYTES) {
    throw new Error('Image exceeds the 7.5MB upload limit.');
  }

  return blobToDataUrl(blob);
}
