import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { Alert, PageSpinner, Spinner } from '../../components/ui';

/** Stand-in for a real payment page until a gateway is chosen. No money moves. */
export default function TestPayment() {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const qc = useQueryClient();
  const info = useQuery({ queryKey: ['payment', paymentId], queryFn: () => api(`/payments/${paymentId}`) });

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
    <div className="mx-auto flex max-w-md flex-col gap-4 px-6 py-16">
      <h1 className="text-2xl font-bold">Test payment</h1>
      {info.isPending ? <PageSpinner /> : info.data && (
        <div className="card flex items-center justify-between gap-4 p-5">
          <span className="font-semibold">{info.data.payment.title}</span>
          <span className="text-xl font-bold">{formatBDT(info.data.payment.amount)}</span>
        </div>
      )}
      {info.data?.payment.status === 'paid' && <Alert kind="success">This payment is already done.</Alert>}
      <Alert kind="warn">The real payment gateway isn't connected yet. This test payment marks it as paid without charging anything.</Alert>
      {error && <Alert>{error}</Alert>}
      <button type="button" className="btn-primary min-h-12" onClick={pay} disabled={busy || info.data?.payment.status === 'paid'}>{busy ? <Spinner /> : 'Complete test payment'}</button>
    </div>
  );
}
