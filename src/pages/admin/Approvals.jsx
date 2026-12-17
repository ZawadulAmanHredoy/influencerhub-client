import { useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, formatCount, PLATFORM_LABELS, nicheLabel } from '../../lib/format';
import { Alert, EmptyState, PageSpinner, Spinner } from '../../components/ui';

const TABS = { pending: 'Waiting for review', approved: 'Live', rejected: 'Rejected', draft: 'Drafts' };

function Review({ id, onClose }) {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ['admin-creator', id], queryFn: () => api(`/admin/creators/${id}`) });
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const decide = useMutation({
    mutationFn: (body) => api(`/admin/creators/${id}/review`, { method: 'POST', body }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-creators'] }); onClose(); },
    onError: (err) => setError(err.message),
  });

  if (isPending) return <div className="card p-6"><Spinner /></div>;
  const { profile: p, portfolio, packages } = data;

  return (
    <section className="card flex flex-col gap-4 p-6" aria-label={`Review ${p.displayName}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold">{p.displayName || 'No name'}</h2>
          <p className="text-sm text-muted">{p.user?.email}{p.user?.emailVerified ? ' (verified)' : ' (email not verified)'} · {[p.city, p.division].filter(Boolean).join(', ')}</p>
        </div>
        <div className="flex gap-2">
          {p.slug && <Link to={`/c/${p.slug}`} target="_blank" className="btn-outline">Open profile</Link>}
          <button type="button" className="btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
      {p.bio && <p className="whitespace-pre-line text-ink-2">{p.bio}</p>}
      <p className="text-sm"><strong>Categories:</strong> {p.niches?.map(nicheLabel).join(', ') || 'none'}</p>
      <div>
        <h3 className="font-bold">Social accounts (check these)</h3>
        <ul className="mt-2 flex flex-col gap-1 text-sm">
          {p.socials?.map((s) => <li key={s.platform + s.handle}>{PLATFORM_LABELS[s.platform]}: {s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="text-brand underline">@{s.handle}</a> : `@${s.handle}`} · {formatCount(s.followers)} followers</li>)}
        </ul>
      </div>
      <p className="text-sm"><strong>Portfolio:</strong> {portfolio.length} item(s). <strong>Packages:</strong> {packages.map((x) => `${x.title} (${formatBDT(x.price)})`).join(', ') || 'none'}</p>
      <p className="text-sm"><strong>Payout:</strong> {p.payout?.method ? `${p.payout.method}, ${p.payout.accountName}` : 'not set'}</p>

      {p.status === 'pending' && (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          {error && <Alert>{error}</Alert>}
          <label className="label" htmlFor="reason">Reason if rejecting (the creator sees this)</label>
          <textarea id="reason" rows={2} className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-primary" disabled={decide.isPending} onClick={() => decide.mutate({ approve: true, verified: true })}>Approve and verify</button>
            <button type="button" className="btn-outline" disabled={decide.isPending || !reason.trim()} onClick={() => decide.mutate({ approve: false, reason: reason.trim() })}>Reject</button>
          </div>
        </div>
      )}
    </section>
  );
}

export default function Approvals() {
  const [status, setStatus] = useState('pending');
  const [open, setOpen] = useState(null);
  const { data, isPending } = useQuery({ queryKey: ['admin-creators', status], queryFn: () => api('/admin/creators', { query: { status } }) });

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <h1 className="text-3xl font-bold">Creator approvals</h1>
      <div role="tablist" className="flex flex-wrap gap-2">
        {Object.entries(TABS).map(([k, v]) => (
          <button key={k} role="tab" type="button" aria-selected={status === k} onClick={() => { setStatus(k); setOpen(null); }}
            className={`min-h-10 rounded-full border px-4 text-sm font-semibold ${status === k ? 'border-ink bg-ink text-white' : 'border-line bg-white'}`}>{v}</button>
        ))}
      </div>
      {open && <Review id={open} onClose={() => setOpen(null)} />}
      {isPending ? <PageSpinner /> : data.items.length === 0 ? <EmptyState title="Nothing here" /> : (
        <ul className="flex flex-col gap-2">
          {data.items.map((c) => (
            <li key={c._id}>
              <button type="button" onClick={() => setOpen(c._id)} className="card flex w-full flex-wrap items-center justify-between gap-3 p-4 text-left hover:bg-soft">
                <span><strong>{c.displayName || 'No name'}</strong> <span className="text-sm text-muted">· {c.user?.email}</span></span>
                <span className="text-sm text-muted">{c.submittedAt ? `Submitted ${new Date(c.submittedAt).toLocaleDateString('en-GB')}` : `Joined ${new Date(c.createdAt).toLocaleDateString('en-GB')}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
