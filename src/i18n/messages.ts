import type { AppLocale } from '@/lib/i18n/locale';
import enMessages from '../../messages/en.json';
import frMessages from '../../messages/fr.json';

export type AppMessages = typeof enMessages;

const MESSAGE_MAP: Record<AppLocale, AppMessages> = {
  en: enMessages,
  fr: frMessages,
};

export async function loadMessages(locale: AppLocale): Promise<AppMessages> {
  return MESSAGE_MAP[locale] ?? enMessages;
}
