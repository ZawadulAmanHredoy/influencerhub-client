import { useState } from 'react';
import { useNavigate, useParams } from 'react-router';
import { api } from '../../lib/api';
import { Alert, Spinner } from '../../components/ui';

/** Stand-in for a real payment page until a gateway is chosen. No money moves. */
export default function TestPayment() {
  const { paymentId } = useParams();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  async function pay() {
    setBusy(true);
    try {
      const { orderId } = await api(`/payments/${paymentId}/confirm-test`, { method: 'POST' });
      navigate(`/brand/orders/${orderId}`, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto flex max-w-md flex-col gap-4 px-6 py-16">
      <h1 className="text-2xl font-bold">Test payment</h1>
      <Alert kind="warn">The real payment gateway isn't connected yet. This test payment marks the order as paid without charging anything.</Alert>
      {error && <Alert>{error}</Alert>}
      <button type="button" className="btn-primary min-h-12" onClick={pay} disabled={busy}>{busy ? <Spinner /> : 'Complete test payment'}</button>
    </div>
  );
}
