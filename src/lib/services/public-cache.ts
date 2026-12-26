import { revalidateTag } from 'next/cache';

export const PUBLIC_COMPETITION_TAG = 'public-competition';
export const PLATFORM_SETTINGS_TAG = 'platform-settings';

export function revalidatePublicCompetitionCache(): void {
  try {
    revalidateTag(PUBLIC_COMPETITION_TAG);
  } catch {
    // Ignore when invoked outside a Next.js request context (e.g. CLI scripts or tests).
  }
}

export function revalidatePlatformSettingsCache(): void {
  try {
    revalidateTag(PLATFORM_SETTINGS_TAG);
  } catch {
    // Ignore when invoked outside a Next.js request context (e.g. CLI scripts or tests).
  }
}
