import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { Alert, BusyLabel, Skeleton } from '../../components/ui';

/**
 * Stand-in for a real payment page until a gateway is chosen. No money moves. Orders, hire post deposits and plan
 * payments all come here; afterwards the server says where to go next.
 */
export default function TestPayment() {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const info = useQuery({ queryKey: ['payment', paymentId], queryFn: () => api(`/payments/${paymentId}`) });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const payment = info.data?.payment;
  const paid = payment?.status === 'paid';

  async function pay() {
    setBusy(true);
    try {
      const { next } = await api(`/payments/${paymentId}/confirm-test`, { method: 'POST' });
      await qc.invalidateQueries();
      navigate(next || '/account', { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="page flex justify-center py-[clamp(2.5rem,8vw,5rem)]">
      <div className="card flex w-full max-w-[28rem] animate-rise flex-col gap-4 p-[clamp(1.25rem,4vw,2rem)]">
        <h1 className="text-h1 font-bold">Test payment</h1>
        {info.isPending ? (
          <div role="status" className="flex items-center justify-between gap-4 rounded-xl bg-surface-2 p-4"><span className="sr-only">Loading the payment</span><Skeleton className="h-5 w-40" /><Skeleton className="h-7 w-24" /></div>
        ) : info.isError ? (
          <Alert>Could not load this payment. <button type="button" onClick={() => info.refetch()}>Try again</button></Alert>
        ) : payment && (
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 rounded-xl bg-surface-2 p-4">
            <span className="min-w-0 font-semibold break-words">{payment.title}</span>
            <span className="font-display text-h3 font-bold tabular-nums">{formatBDT(payment.amount)}</span>
          </div>
        )}
        {paid && <Alert kind="success">This payment is already done.</Alert>}
        <Alert kind="warn">The real payment gateway isn't connected yet. This test payment marks it as paid without charging anything.</Alert>
        {error && <Alert>{error}</Alert>}
        <button type="button" className="btn-primary min-h-12" onClick={pay} disabled={busy || paid || info.isPending}><BusyLabel busy={busy} busyText="Confirming…">Complete test payment</BusyLabel></button>
      </div>
    </div>
  );
}
