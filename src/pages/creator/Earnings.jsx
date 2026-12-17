import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Alert, Field, PageSpinner, Spinner } from '../../components/ui';

const METHOD = { bkash: 'bKash', nagad: 'Nagad', bank: 'Bank' };
const PAYOUT_STATUS = { requested: ['Requested', '#FFF6E0', '#7A4E00'], sent: ['Sent', '#E3F5EC', '#13603F'], rejected: ['Returned', '#F1F1F5', '#5A5C66'] };

export default function Earnings() {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ['wallet'], queryFn: () => api('/wallet') });
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState(null);
  const request = useMutation({
    mutationFn: (n) => api('/wallet/payouts', { method: 'POST', body: { amount: n } }),
    onSuccess: () => { setAmount(''); setMsg({ kind: 'success', text: 'Payout requested. We usually send it within 2 working days.' }); qc.invalidateQueries({ queryKey: ['wallet'] }); },
    onError: (e) => setMsg({ kind: 'error', text: e.message }),
  });

  if (isPending) return <PageSpinner />;
  const { balance: b, payouts, payoutMethod: pm, minPayout } = data;
  const pending = payouts.some((p) => p.status === 'requested');

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Earnings</h1>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-4">
        {[
          ['In escrow', b.inEscrow, 'Accepted orders, not approved yet'],
          ['Clearing', b.clearing, 'Approved, available soon'],
          ['Available', b.available, 'Ready to withdraw'],
          ['Paid out', b.paidOut, 'Sent to you so far'],
        ].map(([l, v, hint]) => (
          <div key={l} className="card p-5"><div className="text-sm text-muted">{l}</div><div className="mt-1.5 text-2xl font-bold">{formatBDT(v)}</div><div className="mt-1 text-xs text-muted">{hint}</div></div>
        ))}
      </div>

      <section className="card flex flex-col gap-4 p-6" aria-labelledby="wd">
        <h2 id="wd" className="text-lg font-bold">Withdraw</h2>
        {!pm ? (
          <Alert kind="warn">Add your payout details first. <Link to="/creator/payout" className="font-semibold underline">Add payout details</Link></Alert>
        ) : (
          <>
            <p className="text-sm text-ink-2">To {METHOD[pm.method]} {pm.accountNumber ? `ending ${pm.accountNumber.slice(-4)}` : ''} ({pm.accountName}). <Link to="/creator/payout" className="font-semibold text-brand">Change</Link></p>
            {pending ? <Alert kind="info">You have a payout request waiting. You can request another once it's sent.</Alert> : (
              <form className="flex flex-wrap items-end gap-3" onSubmit={(e) => { e.preventDefault(); setMsg(null); request.mutate(Number(amount)); }}>
                <div className="w-48">
                  <Field label="Amount (৳)" id="amt" hint={`Minimum ${formatBDT(minPayout)}`}>
                    <input id="amt" type="number" min={minPayout} max={b.available} step={1} required className="input" value={amount} onChange={(e) => setAmount(e.target.value)} />
                  </Field>
                </div>
                <button type="button" className="btn-ghost mb-6" onClick={() => setAmount(String(b.available))} disabled={!b.available}>Max</button>
                <button type="submit" className="btn-dark mb-6" disabled={request.isPending || b.available < minPayout}>{request.isPending ? <Spinner /> : 'Request payout'}</button>
              </form>
            )}
          </>
        )}
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      </section>

      <section className="card overflow-x-auto" aria-labelledby="hist">
        <h2 id="hist" className="px-6 pt-5 text-lg font-bold">Payout history</h2>
        {payouts.length === 0 ? <p className="px-6 pb-6 pt-2 text-muted">No payouts yet.</p> : (
          <table className="mt-2 w-full min-w-[520px] text-left text-sm">
            <thead className="text-muted"><tr><th className="px-6 py-2 font-semibold">Date</th><th className="px-6 py-2 font-semibold">Amount</th><th className="px-6 py-2 font-semibold">To</th><th className="px-6 py-2 font-semibold">Status</th></tr></thead>
            <tbody>{payouts.map((p) => {
              const [label, bg, fg] = PAYOUT_STATUS[p.status];
              return (
                <tr key={p._id} className="border-t border-[#F4F4F7]">
                  <td className="px-6 py-3">{formatDate(p.createdAt)}</td>
                  <td className="px-6 py-3 font-semibold">{formatBDT(p.amount)}</td>
                  <td className="px-6 py-3">{METHOD[p.method?.method]}</td>
                  <td className="px-6 py-3"><span className="chip" style={{ background: bg, color: fg }}>{label}</span>{p.reference && <span className="ml-2 text-xs text-muted">Ref {p.reference}</span>}{p.adminNote && <span className="ml-2 text-xs text-muted">{p.adminNote}</span>}</td>
                </tr>
              );
            })}</tbody>
          </table>
        )}
      </section>
    </div>
  );
}
