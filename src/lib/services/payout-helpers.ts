export type PayoutStatus =
  | 'pending'
  | 'approved'
  | 'processing'
  | 'settled'
  | 'failed'
  | 'rejected'
  | 'on_hold';

export type PayoutDisbursementMethod = 'fapshi' | 'manual';

export type PayoutRiskFlag =
  | 'phone_changed_recently'
  | 'different_destination_phone'
  | 'high_amount';

export const HIGH_AMOUNT_THRESHOLD_FCFA = 200_000;
export const PHONE_CHANGE_COOLING_OFF_MS = 24 * 60 * 60 * 1000;

const ALLOWED_TRANSITIONS: Record<PayoutStatus, readonly PayoutStatus[]> = {
  pending: ['approved', 'on_hold', 'rejected', 'processing', 'settled'],
  approved: ['on_hold', 'rejected', 'processing', 'settled'],
  on_hold: ['approved', 'rejected', 'processing', 'settled'],
  processing: ['settled', 'failed'],
  settled: [],
  failed: [],
  rejected: [],
};

export function isTransitionAllowed(from: PayoutStatus, to: PayoutStatus): boolean {
  return ALLOWED_TRANSITIONS[from]?.includes(to) ?? false;
}

export function isTerminalPayoutStatus(status: PayoutStatus): boolean {
  return status === 'settled' || status === 'failed' || status === 'rejected';
}

export function maskCameroonPhone(rawPhone: string | null | undefined): string {
  if (!rawPhone) return '••• ••• •••';
  const digits = rawPhone.replace(/\D+/g, '').replace(/^237/, '');
  if (digits.length < 6) {
    return `••• ${digits.slice(-4)}`;
  }
  return `${digits.slice(0, 3)} ••• ${digits.slice(-3)}`;
}

export function isReservedPayoutStatus(status: string): boolean {
  return (
    status === 'pending' ||
    status === 'approved' ||
    status === 'processing' ||
    status === 'on_hold'
  );
}
