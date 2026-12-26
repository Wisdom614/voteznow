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
const CLOUDINARY_PATH_RE = /^\/([a-zA-Z0-9_-]+)\/image\/upload\/(.+)$/;

function isAlreadyTransformed(firstSegment: string): boolean {
  if (!firstSegment || VERSION_SEGMENT_RE.test(firstSegment)) {
    return false;
  }
  return firstSegment.includes(',') || TRANSFORM_PREFIX_RE.test(firstSegment);
}

/**
 * Strictly validates that an image URL is a safe HTTPS Cloudinary upload URL
 * belonging to the configured VotezNow cloud (blocks SSRF, non-HTTPS, userinfo tricks,
 * path traversal, and SVG uploads).
 */
export function isAllowedCloudinaryImageUrl(
  url: string | null | undefined,
  expectedCloudName?: string,
): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.includes('@')) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (parsed.hostname.toLowerCase() !== 'res.cloudinary.com') return false;
  if (parsed.username || parsed.password || parsed.port) return false;

  const match = CLOUDINARY_PATH_RE.exec(parsed.pathname);
  if (!match) return false;

  const cloudName = match[1];
  const remainder = match[2];
  if (!remainder || remainder.includes('..') || parsed.pathname.includes('\\')) {
    return false;
  }

  if (parsed.pathname.toLowerCase().endsWith('.svg')) {
    return false;
  }

  const configuredCloud =
    expectedCloudName?.trim() || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME?.trim();
  if (configuredCloud && cloudName !== configuredCloud) {
    return false;
  }

  return true;
}

/**
 * Injects Cloudinary automatic format, quality, and responsive sizing
 * transformations into standard HTTPS res.cloudinary.com image upload URLs.
 * Returns empty string for unsafe non-HTTPS schemes (e.g., javascript:, http://, data:).
 */
export function optimizeCloudinaryUrl(
  url: string | null | undefined,
  preset: CloudinaryImagePreset,
): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return '';
  }

  if (parsed.protocol !== 'https:') {
    return '';
  }

  // Skip non-Cloudinary HTTPS assets and vector SVGs.
  if (
    parsed.hostname.toLowerCase() !== 'res.cloudinary.com' ||
    !parsed.pathname.includes(UPLOAD_MARKER)
  ) {
    return trimmed;
  }
  if (parsed.pathname.toLowerCase().endsWith('.svg')) {
    return trimmed;
  }

  const markerIndex = parsed.pathname.indexOf(UPLOAD_MARKER);
  const insertAt = markerIndex + UPLOAD_MARKER.length;
  const remainder = parsed.pathname.slice(insertAt);
  const slashIndex = remainder.indexOf('/');
  const firstSegment = slashIndex === -1 ? '' : remainder.slice(0, slashIndex);

  if (isAlreadyTransformed(firstSegment)) {
    return trimmed;
  }

  const transform = PRESET_TRANSFORMS[preset];
  parsed.pathname = `${parsed.pathname.slice(0, insertAt)}${transform}/${remainder}`;
  return parsed.toString();
}
