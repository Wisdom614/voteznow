import { createHash } from 'node:crypto';

export type CloudinaryFolder = 'events' | 'contestants' | 'profiles' | 'applications';

export interface SignedUploadParams {
  cloudName: string;
  apiKey: string;
  timestamp: number;
  folder: string;
  publicId?: string;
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

/**
 * Generates short-lived signed upload parameters on the server so clients
 * never see CLOUDINARY_API_SECRET and cannot upload unsigned files.
 */
export function createSignedUploadParams(
  folder: CloudinaryFolder,
  publicIdPrefix?: string,
): SignedUploadParams {
  const { cloudName, apiKey, apiSecret } = readCloudinaryConfig();
  const timestamp = Math.floor(Date.now() / 1000);
  const fullFolder = `voteznow/${folder}`;
  const publicId = publicIdPrefix ? `${publicIdPrefix}-${timestamp}` : undefined;

  const paramsToSign: Record<string, string | number> = {
    folder: fullFolder,
    timestamp,
  };
  if (publicId) {
    paramsToSign.public_id = publicId;
  }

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
    signature,
  };
}

export function cloudinaryImageUrl(publicId: string, transforms = 'f_auto,q_auto'): string {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName) return '';
  return `https://res.cloudinary.com/${cloudName}/image/upload/${transforms}/${publicId}`;
}
