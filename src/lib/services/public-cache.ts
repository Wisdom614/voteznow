import { revalidateTag } from 'next/cache';

export const PUBLIC_COMPETITION_TAG = 'public-competition';
export const PLATFORM_SETTINGS_TAG = 'platform-settings';
export const ADMIN_OVERVIEW_TAG = 'admin-overview';
export const ADMIN_FINANCE_TAG = 'admin-finance';
export const USER_PROFILE_TAG = 'user-profile';

function safeRevalidateTag(tag: string): void {
  try {
    revalidateTag(tag);
  } catch {
    // Ignore when invoked outside a Next.js request context (e.g. CLI scripts or tests).
  }
}

export function revalidatePublicCompetitionCache(): void {
  safeRevalidateTag(PUBLIC_COMPETITION_TAG);
  safeRevalidateTag(ADMIN_OVERVIEW_TAG);
}

export function revalidatePlatformSettingsCache(): void {
  safeRevalidateTag(PLATFORM_SETTINGS_TAG);
  safeRevalidateTag(ADMIN_OVERVIEW_TAG);
}

export function revalidateAdminOverviewCache(): void {
  safeRevalidateTag(ADMIN_OVERVIEW_TAG);
}

export function revalidateAdminFinanceCache(): void {
  safeRevalidateTag(ADMIN_FINANCE_TAG);
  safeRevalidateTag(ADMIN_OVERVIEW_TAG);
}

export function revalidateUserProfileCache(): void {
  safeRevalidateTag(USER_PROFILE_TAG);
}
