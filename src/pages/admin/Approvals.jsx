import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT, formatCount, nicheLabel } from '../../lib/format';
import { Alert, Badge, BusyLabel, EmptyState, ErrorState, FilterPills, PageHeader, PageSkeleton, PlatformIcon, Skeleton } from '../../components/ui';

const TABS = { pending: 'Waiting for review', approved: 'Live', rejected: 'Rejected', draft: 'Drafts' };

function Review({ id, onClose }) {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['admin-creator', id], queryFn: () => api(`/admin/creators/${id}`) });
  const [reason, setReason] = useState('');
  const [error, setError] = useState(null);
  const decide = useMutation({
    mutationFn: (body) => api(`/admin/creators/${id}/review`, { method: 'POST', body }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-creators'] }); onClose(); },
    onError: (err) => setError(err.message),
  });

  if (isPending) return <div className="card flex flex-col gap-3 p-6" role="status"><span className="sr-only">Loading profile</span><Skeleton className="h-7 w-1/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="h-20" /></div>;
  if (isError && !data) return <ErrorState title="Could not load this profile" onRetry={refetch} />;
  const { profile: p, portfolio, packages } = data;
  const row = (k, v) => <><dt className="text-sm font-semibold text-muted">{k}</dt><dd className="mb-2 min-w-0 text-sm break-words last:mb-0 sm:mb-0">{v}</dd></>;

  return (
    <section className="card flex animate-rise flex-col gap-5 border-brand-fg/30 p-[clamp(1.125rem,3vw,1.5rem)] shadow-raise" aria-label={`Review ${p.displayName}`}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-[1_1_16rem]">
          <h2 className="text-h2 font-bold break-words">{p.displayName || 'No name'}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted">
            <span className="break-all">{p.user?.email}</span>
            <Badge tone={p.user?.emailVerified ? 'success' : 'warning'}>{p.user?.emailVerified ? 'Email verified' : 'Email not verified'}</Badge>
            {[p.city, p.division].filter(Boolean).length > 0 && <span>{[p.city, p.division].filter(Boolean).join(', ')}</span>}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {p.slug && <Link to={`/c/${p.slug}`} target="_blank" className="btn-outline">Open profile<span className="sr-only"> (opens in a new tab)</span></Link>}
          <button type="button" className="btn-ghost" onClick={onClose}>Close</button>
        </div>
      </div>
      {p.bio && <p className="leading-relaxed whitespace-pre-line text-ink-2">{p.bio}</p>}
      <dl className="grid gap-x-6 gap-y-0.5 rounded-xl bg-surface-2 p-4 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-y-3">
        {row('Categories', p.niches?.map(nicheLabel).join(', ') || 'none')}
        {row('Portfolio', `${portfolio.length} item(s)`)}
        {row('Packages', packages.map((x) => `${x.title} (${formatBDT(x.price)})`).join(', ') || 'none')}
        {row('Payout', p.payout?.method ? `${p.payout.method}, ${p.payout.accountName}` : 'not set')}
      </dl>
      <div>
        <h3 className="font-display text-h3 font-bold">Social accounts <span className="font-sans text-sm font-normal text-muted">(check these)</span></h3>
        {p.socials?.length ? (
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {p.socials.map((s) => (
              <li key={s.platform + s.handle} className="flex min-w-0 items-center gap-3 rounded-xl border border-line px-3 py-2.5 text-sm">
                <PlatformIcon platform={s.platform} className="h-5 w-5 text-ink-2" />
                <span className="min-w-0 flex-1 truncate">{s.url ? <a href={s.url} target="_blank" rel="noopener noreferrer" className="link">@{s.handle}<span className="sr-only"> (opens in a new tab)</span></a> : `@${s.handle}`}</span>
                <span className="shrink-0 text-muted tabular-nums">{formatCount(s.followers)}</span>
                <Badge tone={s.verified ? 'success' : 'warning'}>{s.verified ? 'Connected' : 'Self-reported'}</Badge>
              </li>
            ))}
          </ul>
        ) : <p className="mt-2 text-sm text-muted">None added.</p>}
      </div>

      {p.status === 'pending' && (
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          {error && <Alert>{error}</Alert>}
          <label className="label mb-0" htmlFor="reason">Reason if rejecting <span className="font-normal text-muted">(the creator sees this)</span></label>
          <textarea id="reason" rows={2} className="input" value={reason} onChange={(e) => setReason(e.target.value)} />
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn-success" disabled={decide.isPending} onClick={() => decide.mutate({ approve: true })}><BusyLabel busy={decide.isPending} busyText="Saving…">Approve</BusyLabel></button>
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
  const reviewBox = useRef(null);
  // The review panel sits above the list, so bring it into view when a creator is picked.
  useEffect(() => { if (open) reviewBox.current?.scrollIntoView({ block: 'start' }); }, [open]);
  const { data, isPending, refetch } = useQuery({ queryKey: ['admin-creators', status], queryFn: () => api('/admin/creators', { query: { status } }) });

  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Creator approvals" description="Check each creator's accounts and samples before their profile goes live." />
      <FilterPills label="Filter creators" options={Object.entries(TABS)} value={status} onChange={(k) => { setStatus(k); setOpen(null); }} />
      {open && <div ref={reviewBox} className="scroll-mt-20 lg:scroll-mt-6"><Review id={open} onClose={() => setOpen(null)} /></div>}
      {isPending ? <PageSkeleton shape="rows" /> : !data ? <ErrorState title="Could not load creators" onRetry={refetch} /> : data.items.length === 0 ? <EmptyState title="Nothing here">No creators in this list right now.</EmptyState> : (
        <ul className="card flex flex-col divide-y divide-line overflow-hidden">
          {data.items.map((c) => (
            <li key={c._id}>
              <button type="button" onClick={() => setOpen(c._id)} aria-current={open === c._id ? 'true' : undefined} className={`flex min-h-16 w-full flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 py-3 text-left transition hover:bg-surface-2 ${open === c._id ? 'bg-accent-soft' : ''}`}>
                <span className="min-w-0 flex-[1_1_14rem]"><strong className="block truncate">{c.displayName || 'No name'}</strong><span className="block truncate text-sm text-muted">{c.user?.email}</span></span>
                <span className="text-sm text-muted">{c.submittedAt ? `Submitted ${new Date(c.submittedAt).toLocaleDateString('en-GB')}` : `Joined ${new Date(c.createdAt).toLocaleDateString('en-GB')}`}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
