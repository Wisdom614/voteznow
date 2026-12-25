export type CameroonCarrier = 'mtn' | 'orange';

/**
 * Strips formatting and any leading Cameroon country code (237 / +237),
 * returning up to 9 local digits.
 */
export function normalizeCameroonLocalPhone(raw: string): string {
  const digitsOnly = raw.replace(/\D/g, '');
  const withoutCountryCode =
    digitsOnly.length > 9 && digitsOnly.startsWith('237')
      ? digitsOnly.slice(3)
      : digitsOnly;
  return withoutCountryCode.slice(0, 9);
}

/**
 * Detects MTN Cameroon or Orange Cameroun from the number prefix while typing.
 * - MTN MoMo: 67X, 650–654, 680–683
 * - Orange Money: 69X, 655–659, 686–689
 */
export function detectCameroonCarrierFromPrefix(raw: string): CameroonCarrier | null {
  const local = normalizeCameroonLocalPhone(raw);
  if (local.length < 2) return null;

  if (local.startsWith('67')) return 'mtn';
  if (local.startsWith('69')) return 'orange';

  if (local.length >= 3) {
    const p3 = local.slice(0, 3);
    if (['650', '651', '652', '653', '654', '680', '681', '682', '683'].includes(p3)) {
      return 'mtn';
    }
    if (['655', '656', '657', '658', '659', '686', '687', '688', '689'].includes(p3)) {
      return 'orange';
    }
  }

  return null;
}

/**
 * Validates a full 9-digit Cameroon mobile number and returns its detected carrier.
 */
export function detectCameroonCarrier(raw: string): CameroonCarrier | null {
  const local = normalizeCameroonLocalPhone(raw);
  if (!/^6[0-9]{8}$/.test(local)) return null;
  return detectCameroonCarrierFromPrefix(local);
}

export function carrierLabel(carrier: CameroonCarrier): string {
  return carrier === 'mtn' ? 'MTN Mobile Money' : 'Orange Money';
}
