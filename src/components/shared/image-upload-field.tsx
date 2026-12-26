'use client';

import { CheckCircle2, ImagePlus, UploadCloud } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useId, useState, type ChangeEvent } from 'react';
import { optimizeCloudinaryUrl } from '@/lib/cloudinary/url';
import {
  uploadImageToCloudinary,
  type CloudinaryUploadResult,
  type UploadFolder,
} from '@/lib/cloudinary/upload';
import styles from './image-upload-field.module.css';

export function ImageUploadField({
  label,
  folder,
  currentUrl,
  hint,
  publicIdPrefix,
  signatureEndpoint,
  onUploaded,
}: {
  label: string;
  folder: UploadFolder;
  currentUrl?: string | null;
  hint?: string;
  publicIdPrefix?: string;
  signatureEndpoint?: string;
  onUploaded: (result: CloudinaryUploadResult) => void;
}) {
  const t = useTranslations('upload');
  const inputId = useId();
  const [previewUrl, setPreviewUrl] = useState<string | null>(currentUrl ?? null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploaded, setUploaded] = useState(false);

  const displayUrl = previewUrl ?? currentUrl ?? null;

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setError(null);
    setUploaded(false);
    setUploading(true);

    try {
      const result = await uploadImageToCloudinary(
        file,
        folder,
        publicIdPrefix,
        signatureEndpoint,
      );
      setPreviewUrl(result.secureUrl);
      setUploaded(true);
      onUploaded(result);
    } catch (err) {
      setError(err instanceof Error ? err.message : t('failed'));
    } finally {
      setUploading(false);
      event.target.value = '';
    }
  };

  return (
    <div className={styles.wrap}>
      <span className={styles.label}>{label}</span>
      <div className={styles.box}>
        <div className={styles.thumb}>
          {displayUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={optimizeCloudinaryUrl(displayUrl, 'thumb')}
              alt={label}
              loading="lazy"
              decoding="async"
            />
          ) : (
            <ImagePlus size={20} />
          )}
        </div>
        <div className={styles.controls}>
          <label
            htmlFor={inputId}
            className={`${styles.button} ${uploading ? styles.buttonDisabled : ''}`}
          >
            <UploadCloud size={14} />
            {uploading ? t('uploading') : displayUrl ? t('changeImage') : t('uploadImage')}
          </label>
          <input
            id={inputId}
            className={styles.input}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={handleFileChange}
            disabled={uploading}
          />
          <span className={styles.hint}>{hint ?? t('defaultHint')}</span>
          {uploaded && (
            <span className={styles.success}>
              <CheckCircle2 size={12} /> {t('uploaded')}
            </span>
          )}
          {error && <span className={styles.error}>{error}</span>}
        </div>
      </div>
    </div>
  );
}
