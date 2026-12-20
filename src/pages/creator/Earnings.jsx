import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { formatDate } from '../../lib/orders';
import { Alert, Badge, BusyLabel, ErrorState, PageHeader, PageSkeleton } from '../../components/ui';
import MoneyPanel from '../../components/MoneyPanel';

const METHOD = { bkash: 'bKash', nagad: 'Nagad', bank: 'Bank' };
const PAYOUT_STATUS = { requested: ['Requested', 'warning'], sent: ['Sent', 'success'], rejected: ['Returned', 'neutral'] };

export default function Earnings() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['wallet'], queryFn: () => api('/wallet') });
  const [amount, setAmount] = useState('');
  const [msg, setMsg] = useState(null);
  const request = useMutation({
    mutationFn: (n) => api('/wallet/payouts', { method: 'POST', body: { amount: n } }),
    onSuccess: () => { setAmount(''); setMsg({ kind: 'success', text: 'Payout requested. We usually send it within 2 working days.' }); qc.invalidateQueries({ queryKey: ['wallet'] }); },
    onError: (e) => setMsg({ kind: 'error', text: e.message }),
  });

  if (isPending) return <PageSkeleton shape="dashboard" />;
  if (isError && !data) return <ErrorState title="Could not load your earnings" onRetry={refetch} />;
  const { balance: b, payouts, payoutMethod: pm, minPayout } = data;
  const pending = payouts.some((p) => p.status === 'requested');

  const status = (p) => {
    const [label, tone] = PAYOUT_STATUS[p.status] || [p.status, 'neutral'];
    return <Badge tone={tone}>{label}</Badge>;
  };
  const note = (p) => [p.reference && `Ref ${p.reference}`, p.adminNote].filter(Boolean).join(' · ');

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Earnings" description="Money from approved orders, and payouts to your bKash, Nagad or bank account." />
      <div>
        <MoneyPanel light title="Available to withdraw" icon="wallet" lead={{ amount: b.available, hint: 'Ready to withdraw' }}
          rows={[
            { label: 'In escrow', hint: 'Accepted orders, not approved yet', amount: b.inEscrow },
            { label: 'Clearing', hint: 'Approved, available soon', amount: b.clearing },
            { label: 'Paid out', hint: 'Sent to you so far', amount: b.paidOut },
          ]} />
      </div>

      <section className="card flex flex-col gap-4 p-[clamp(1.125rem,3vw,1.5rem)]" aria-labelledby="wd">
        <h2 id="wd" className="text-h3 font-bold">Withdraw</h2>
        {!pm ? (
          <Alert kind="warn">Add your payout details first. <Link to="/creator/payout">Add payout details</Link></Alert>
        ) : (
          <>
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-ink-2">
              <span>To {METHOD[pm.method]} {pm.accountNumber ? `ending ${pm.accountNumber.slice(-4)}` : ''} ({pm.accountName}).</span>
              <Link to="/creator/payout" className="link inline-flex min-h-11 items-center">Change</Link>
            </p>
            {pending ? <Alert kind="info">You have a payout request waiting. You can request another once it's sent.</Alert> : (
              <form className="flex flex-col gap-3" onSubmit={(e) => { e.preventDefault(); setMsg(null); request.mutate(Number(amount)); }}>
                <label htmlFor="amt" className="label mb-0">Amount (৳)</label>
                <div className="flex flex-wrap items-start gap-3">
                  <div className="flex min-w-0 flex-[1_1_14rem] gap-2 sm:max-w-[20rem]">
                    <input id="amt" type="number" inputMode="numeric" min={minPayout} max={b.available} step={1} required aria-describedby="amt-hint" className="input tabular-nums" value={amount} onChange={(e) => setAmount(e.target.value)} />
                    <button type="button" className="btn-outline shrink-0 px-4" onClick={() => setAmount(String(b.available))} disabled={!b.available}>Max<span className="sr-only"> amount</span></button>
                  </div>
                  <button type="submit" className="btn-dark" disabled={request.isPending || b.available < minPayout}><BusyLabel busy={request.isPending} busyText="Requesting…">Request payout</BusyLabel></button>
                </div>
                <p id="amt-hint" className="text-sm text-muted">Minimum {formatBDT(minPayout)}. Available {formatBDT(b.available)}.</p>
              </form>
            )}
          </>
        )}
        {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      </section>

      <section className="card overflow-x-auto" aria-labelledby="hist">
        <h2 id="hist" className="px-[clamp(1.125rem,3vw,1.5rem)] pt-5 pb-3 text-h3 font-bold">Payout history</h2>
        {payouts.length === 0 ? <p className="px-[clamp(1.125rem,3vw,1.5rem)] pb-6 text-muted">No payouts yet.</p> : (
          <>
            <ul className="divide-y divide-line border-t border-line sm:hidden">
              {payouts.map((p) => (
                <li key={p._id} className="flex flex-col gap-1.5 px-4 py-3.5">
                  <div className="flex items-center justify-between gap-3"><span className="font-semibold tabular-nums">{formatBDT(p.amount)}</span>{status(p)}</div>
                  <p className="text-sm text-muted">{formatDate(p.createdAt)} · {METHOD[p.method?.method]}</p>
                  {note(p) && <p className="text-xs break-words text-muted">{note(p)}</p>}
                </li>
              ))}
            </ul>
            <table className="hidden w-full text-left text-sm sm:table">
              <thead className="border-t border-line bg-surface-2 text-xs tracking-wide text-muted uppercase"><tr>
                <th scope="col" className="px-6 py-3 font-semibold">Date</th><th scope="col" className="px-6 py-3 text-right font-semibold">Amount</th><th scope="col" className="px-6 py-3 font-semibold">To</th><th scope="col" className="px-6 py-3 font-semibold">Status</th>
              </tr></thead>
              <tbody>{payouts.map((p) => (
                <tr key={p._id} className="border-t border-line">
                  <td className="px-6 py-3.5 whitespace-nowrap">{formatDate(p.createdAt)}</td>
                  <td className="px-6 py-3.5 text-right font-semibold whitespace-nowrap tabular-nums">{formatBDT(p.amount)}</td>
                  <td className="px-6 py-3.5">{METHOD[p.method?.method]}</td>
                  <td className="px-6 py-3.5"><div className="flex flex-wrap items-center gap-2">{status(p)}{note(p) && <span className="text-xs break-words text-muted">{note(p)}</span>}</div></td>
                </tr>
              ))}</tbody>
            </table>
          </>
        )}
      </section>
    </div>
  );
}
