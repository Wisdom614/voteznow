import { getFapshiPayoutBalance, isFapshiPayoutConfigured } from '@/lib/fapshi/client';
import { getPlatformFinanceSummary, listPayoutRequests } from '@/lib/services/payouts';
import { AdminFinanceManager } from '@/features/payments/admin-finance-manager';

export const dynamic = 'force-dynamic';

export default async function AdminFinancePage() {
  const fapshiConfigured = isFapshiPayoutConfigured();

  const [summary, payouts, walletResult] = await Promise.all([
    getPlatformFinanceSummary(),
    listPayoutRequests(undefined, { includeSensitivePhone: true }),
    fapshiConfigured
      ? getFapshiPayoutBalance()
          .then((res) => ({ balanceFcfa: res.balanceFcfa, error: null as string | null }))
          .catch((err) => ({
            balanceFcfa: null as number | null,
            error: err instanceof Error ? err.message : 'Unable to read balance.',
          }))
      : Promise.resolve({ balanceFcfa: null as number | null, error: null as string | null }),
  ]);

  return (
    <AdminFinanceManager
      initialSummary={summary}
      initialPayouts={payouts}
      fapshiConfigured={fapshiConfigured}
      initialFapshiBalanceFcfa={walletResult.balanceFcfa}
      initialFapshiError={walletResult.error}
    />
  );
}
