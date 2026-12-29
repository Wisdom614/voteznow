import { listEvents } from '@/lib/services/competitions';
import { listDisputes, searchPaymentTransactions } from '@/lib/services/disputes';
import { safeFetch } from '@/lib/utils/safe-fetch';
import { AdminDisputesCenter } from '@/features/admin/admin-disputes-center';

export const dynamic = 'force-dynamic';

export default async function AdminDisputesPage() {
  const [events, transactions, disputes] = await Promise.all([
    safeFetch(listEvents(), [], 'admin.disputes.events'),
    safeFetch(
      searchPaymentTransactions({ limit: 40 }),
      [],
      'admin.disputes.transactions',
    ),
    safeFetch(listDisputes(60), [], 'admin.disputes.list'),
  ]);

  return (
    <AdminDisputesCenter
      events={events}
      initialTransactions={transactions}
      initialDisputes={disputes}
    />
  );
}
