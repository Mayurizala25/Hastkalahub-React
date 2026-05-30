export const DEFAULT_PRODUCT_IMAGE = '/images/fallback.svg';

const normalizeKey = (value) => String(value || '').trim().replace(/\\/g, '/');

const toPublicImagesPath = (value, fallback = DEFAULT_PRODUCT_IMAGE) => {
  const normalized = normalizeKey(value);
  if (!normalized) return fallback;
  if (/^(https?:|data:)/i.test(normalized)) return normalized;
  if (normalized.startsWith('/images/')) return normalized;
  if (normalized.startsWith('images/')) return `/${normalized}`;

  const fileName = normalized.split('/').filter(Boolean).pop();
  if (!fileName) return fallback;
  return `/images/${fileName}`;
};

export const resolveImageSrc = (image, fallback = DEFAULT_PRODUCT_IMAGE) => {
  const value = normalizeKey(image);
  if (!value) return fallback;
  return toPublicImagesPath(value, fallback);
};

export const getPrimaryImage = (images, fallback = DEFAULT_PRODUCT_IMAGE) => {
  if (!Array.isArray(images) || !images.length) return fallback;

  const normalizedImages = images
    .map((image) => String(image || '').trim())
    .filter(Boolean);

  if (!normalizedImages.length) return fallback;

  return resolveImageSrc(normalizedImages[0], fallback);
};