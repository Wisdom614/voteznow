import { createHash, randomBytes } from 'node:crypto';

export type CloudinaryFolder = 'events' | 'contestants' | 'profiles' | 'applications';
export const CLOUDINARY_ALLOWED_FORMATS = 'jpg,jpeg,png,webp';

export interface SignedUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId?: string;
  allowedFormats: string;
  signature: string;
}

function readCloudinaryConfig() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error(
      'Cloudinary is not configured. Set NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.',
    );
  }

  return { cloudName, apiKey, apiSecret };
}

function sanitizePublicIdPrefix(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 48);
}

/**
 * Generates short-lived signed upload parameters on the server so clients
 * never see CLOUDINARY_API_SECRET, cannot upload unsigned files, and can
 * only upload approved image formats (jpg, jpeg, png, webp).
 */
export function createSignedUploadParams(
  folder: CloudinaryFolder,
  publicIdPrefix?: string,
): SignedUploadParams {
  const { cloudName, apiKey, apiSecret } = readCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = `voteznow/${folder}`;
  const cleanPrefix = publicIdPrefix ? sanitizePublicIdPrefix(publicIdPrefix) : '';
  const publicId = cleanPrefix
    ? `${cleanPrefix}-${timestamp}`
    : `${folder}-${timestamp}-${randomBytes(4).toString('hex')}`;

  const paramsToSign: Record<string, string | number> = {
    allowed_formats: CLOUDINARY_ALLOWED_FORMATS,
    folder: fullFolder,
    public_id: publicId,
    timestamp,
  };

  const serialized = Object.keys(paramsToSign)
    .sort()
    .map((key) => `${key}=${paramsToSign[key]}`)
    .join('&');

  const signature = createHash('sha1').update(`${serialized}${apiSecret}`).digest('hex');

  return {
    cloudName,
    apiKey,
    timestamp,
    folder: fullFolder,
    publicId,
    allowedFormats: CLOUDINARY_ALLOWED_FORMATS,
    signature,
  };
}

export function cloudinaryImageUrl(publicId: string, transforms = 'f_auto,q_auto'): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return '';
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transforms}/${publicId}`;
}
