export type CloudinaryImagePreset =
  | 'logo'
  | 'avatar'
  | 'card'
  | 'profile'
  | 'hero'
  | 'thumb';

const PRESET_TRANSFORMS: Record<CloudinaryImagePreset, string> = {
  logo: 'f_auto,q_auto,w_128,h_128,c_limit',
  avatar: 'f_auto,q_auto,w_144,h_144,c_fill,g_face',
  card: 'f_auto,q_auto,w_640,h_800,c_fill,g_face',
  profile: 'f_auto,q_auto,w_960,c_limit',
  hero: 'f_auto,q_auto,w_1080,c_limit',
  thumb: 'f_auto,q_auto,w_280,h_280,c_fill,g_face',
};

const UPLOAD_MARKER = '/image/upload/';
const VERSION_SEGMENT_RE = /^v\d+$/;
const TRANSFORM_PREFIX_RE = /^(f|q|w|h|c|g|ar|dpr)_/;

function isAlreadyTransformed(firstSegment: string): boolean {
  if (!firstSegment || VERSION_SEGMENT_RE.test(firstSegment)) {
    return false;
  }
  return firstSegment.includes(',') || TRANSFORM_PREFIX_RE.test(firstSegment);
}

/**
 * Injects Cloudinary automatic format, quality, and responsive sizing
 * transformations into standard res.cloudinary.com image upload URLs.
 */
export function optimizeCloudinaryUrl(
  url: string | null | undefined,
  preset: CloudinaryImagePreset,
): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  // Skip non-Cloudinary assets and vector SVGs.
  if (!trimmed.includes('res.cloudinary.com') || !trimmed.includes(UPLOAD_MARKER)) {
    return trimmed;
  }
  const pathWithoutQuery = trimmed.split(/[?#]/)[0] ?? trimmed;
  if (pathWithoutQuery.toLowerCase().endsWith('.svg')) {
    return trimmed;
  }

  const markerIndex = trimmed.indexOf(UPLOAD_MARKER);
  const insertAt = markerIndex + UPLOAD_MARKER.length;
  const remainder = trimmed.slice(insertAt);
  const slashIndex = remainder.indexOf('/');
  const firstSegment = slashIndex === -1 ? '' : remainder.slice(0, slashIndex);

  if (isAlreadyTransformed(firstSegment)) {
    return trimmed;
  }

  const transform = PRESET_TRANSFORMS[preset];
  return `${trimmed.slice(0, insertAt)}${transform}/${remainder}`;
}
