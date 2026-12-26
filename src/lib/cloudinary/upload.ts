export type UploadFolder = 'events' | 'contestants' | 'profiles' | 'applications';

export interface CloudinaryUploadResult {
  secureUrl: string;
  publicId: string;
  width: number;
  height: number;
}

const ALLOWED_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function uploadImageToCloudinary(
  file: File,
  folder: UploadFolder,
  publicIdPrefix?: string,
  signatureEndpoint = '/api/media/signature',
): Promise<CloudinaryUploadResult> {
  if (!ALLOWED_TYPES.has(file.type)) {
    throw new Error('Only JPEG, PNG, and WebP images are supported.');
  }
  if (file.size > MAX_BYTES) {
    throw new Error('Images must be 5 MB or smaller.');
  }

  const sigResponse = await fetch(signatureEndpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ folder, publicIdPrefix }),
  });

  const sigPayload = (await sigResponse.json().catch(() => ({}))) as {
    error?: string;
    cloudName?: string;
    apiKey?: string;
    timestamp?: number;
    folder?: string;
    publicId?: string;
    allowedFormats?: string;
    signature?: string;
  };

  if (!sigResponse.ok || !sigPayload.cloudName || !sigPayload.apiKey || !sigPayload.signature) {
    throw new Error(sigPayload.error ?? 'Could not authorize image upload.');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('api_key', sigPayload.apiKey);
  formData.append('timestamp', String(sigPayload.timestamp));
  formData.append('folder', sigPayload.folder ?? `voteznow/${folder}`);
  formData.append('signature', sigPayload.signature);
  if (sigPayload.allowedFormats) {
    formData.append('allowed_formats', sigPayload.allowedFormats);
  }
  if (sigPayload.publicId) {
    formData.append('public_id', sigPayload.publicId);
  }

  const uploadResponse = await fetch(
    `https://api.cloudinary.com/v1_1/${sigPayload.cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    },
  );

  const uploadPayload = (await uploadResponse.json().catch(() => ({}))) as {
    secure_url?: string;
    public_id?: string;
    width?: number;
    height?: number;
    error?: { message?: string };
  };

  if (!uploadResponse.ok || !uploadPayload.secure_url || !uploadPayload.public_id) {
    throw new Error(uploadPayload.error?.message ?? 'Image upload failed.');
  }

  return {
    secureUrl: uploadPayload.secure_url,
    publicId: uploadPayload.public_id,
    width: uploadPayload.width ?? 0,
    height: uploadPayload.height ?? 0,
  };
}
