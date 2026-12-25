import { getPlatformFinanceSummary, listPayoutRequests } from '@/lib/services/payouts';
import { AdminFinanceManager } from '@/features/payments/admin-finance-manager';

export const dynamic = 'force-dynamic';

export default async function AdminFinancePage() {
  const [summary, payouts] = await Promise.all([
    getPlatformFinanceSummary(),
    listPayoutRequests(),
  ]);
  return <AdminFinanceManager initialSummary={summary} initialPayouts={payouts} />;
}
