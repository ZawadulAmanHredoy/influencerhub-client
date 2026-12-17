import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, PageSpinner, Spinner } from '../../components/ui';
import { useCreatorData, useRefreshCreator } from './useCreatorData';

const STATUS = {
  draft: { kind: 'info', text: 'Your profile is a draft. Finish the steps below and submit it for review.' },
  pending: { kind: 'warn', text: 'Submitted. Our team is reviewing your profile, usually within 2 working days.' },
  approved: { kind: 'success', text: 'Your profile is live. Brands can find and hire you.' },
  rejected: { kind: 'error', text: 'Your profile needs changes before it can go live.' },
};

export default function CreatorOverview() {
  const { data, isPending } = useCreatorData();
  const refresh = useRefreshCreator();
  const [error, setError] = useState(null);
  const submit = useMutation({
    mutationFn: () => api('/creator/submit', { method: 'POST' }),
    onSuccess: () => { setError(null); refresh(); },
    onError: (err) => setError(err.message),
  });

  if (isPending) return <PageSpinner />;
  const { profile: p, portfolio, packages } = data;
  const steps = [
    { done: Boolean(p.displayName && p.bio && p.niches?.length), label: 'Fill in your profile: name, bio and categories', to: '/creator/profile' },
    { done: p.socials?.length > 0, label: 'Add your social accounts and follower counts', to: '/creator/profile#socials' },
    { done: portfolio.length > 0, label: 'Upload sample videos to your portfolio', to: '/creator/portfolio' },
    { done: packages.some((x) => x.active), label: 'Create at least one package with a price', to: '/creator/packages' },
    { done: Boolean(p.payout?.method), label: 'Add payout details (bKash, Nagad or bank)', to: '/creator/payout' },
  ];
  const ready = steps.every((s) => s.done);
  const status = STATUS[p.status];

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Welcome{p.displayName ? `, ${p.displayName}` : ''}</h1>
      <Alert kind={status.kind}>
        {status.text}
        {p.status === 'rejected' && p.rejectionReason && <><br /><strong>Reason:</strong> {p.rejectionReason}</>}
      </Alert>

      {(p.status === 'draft' || p.status === 'rejected') && (
        <section className="card p-6" aria-labelledby="steps">
          <h2 id="steps" className="text-lg font-bold">Get your profile live</h2>
          <ol className="mt-4 flex flex-col gap-2">
            {steps.map((s) => (
              <li key={s.label}>
                <Link to={s.to} className="flex min-h-12 items-center gap-3 rounded-xl border border-[#EFEFF4] px-4 hover:bg-soft">
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.done ? 'bg-ok text-white' : 'border-2 border-[#DADAE3]'}`} aria-hidden="true">{s.done ? '✓' : ''}</span>
                  <span className={s.done ? 'text-muted line-through' : 'font-medium'}>{s.label}</span>
                  <span className="sr-only">{s.done ? '(done)' : '(to do)'}</span>
                </Link>
              </li>
            ))}
          </ol>
          {error && <div className="mt-4"><Alert>{error}</Alert></div>}
          <button type="button" className="btn-primary mt-5" disabled={!ready || submit.isPending} onClick={() => submit.mutate()}>
            {submit.isPending ? <Spinner /> : 'Submit for review'}
          </button>
        </section>
      )}

      <div className="grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-4">
        {[['Pending (in escrow)', '৳0'], ['Available to withdraw', '৳0'], ['Paid out', '৳0']].map(([l, v]) => (
          <div key={l} className="card p-5"><div className="text-sm text-muted">{l}</div><div className="mt-1.5 text-2xl font-bold">{v}</div></div>
        ))}
      </div>
      <p className="text-sm text-muted">Orders and earnings open in the next release.</p>
      {p.slug && <Link to={`/c/${p.slug}`} className="font-semibold text-brand">View my public profile →</Link>}
    </div>
  );
}
