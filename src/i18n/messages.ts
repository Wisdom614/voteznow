import type { AppLocale } from '@/lib/i18n/locale';
import enMessages from '../../messages/en.json';
import frMessages from '../../messages/fr.json';

export type AppMessages = typeof enMessages;
export type MessageNamespace = keyof AppMessages;

const MESSAGE_MAP: Record<AppLocale, AppMessages> = {
  en: enMessages,
  fr: frMessages,
};

export const PUBLIC_CLIENT_NAMESPACES = [
  'common',
  'nav',
  'templates',
  'publicPages',
  'candidate',
  'checkout',
  'apply',
  'upload',
  'emptyHome',
  'auth',
] as const satisfies readonly MessageNamespace[];

export const EVENT_OVERRIDE_CLIENT_NAMESPACES = [
  'common',
  'nav',
  'templates',
  'publicPages',
  'candidate',
  'checkout',
  'apply',
  'upload',
] as const satisfies readonly MessageNamespace[];

export const ADMIN_CLIENT_NAMESPACES = [
  'common',
  'nav',
  'admin',
  'organizer',
  'contestant',
  'templates',
  'upload',
  'checkout',
  'publicPages',
] as const satisfies readonly MessageNamespace[];

export const ORGANIZER_CLIENT_NAMESPACES = [
  'common',
  'nav',
  'organizer',
  'templates',
  'upload',
  'checkout',
  'publicPages',
] as const satisfies readonly MessageNamespace[];

export const CONTESTANT_CLIENT_NAMESPACES = [
  'common',
  'nav',
  'contestant',
  'organizer',
  'upload',
] as const satisfies readonly MessageNamespace[];

export function pickMessageNamespaces<K extends MessageNamespace>(
  messages: AppMessages,
  keys: readonly K[],
): Pick<AppMessages, K> {
  const picked = {} as Pick<AppMessages, K>;
  for (const key of keys) {
    if (key in messages) {
      picked[key] = messages[key];
    }
  }
  return picked;
}

export async function loadMessages(locale: AppLocale): Promise<AppMessages> {
  return MESSAGE_MAP[locale] ?? enMessages;
}
