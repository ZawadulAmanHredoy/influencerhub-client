import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatDate } from '../../lib/orders';
import { Alert, Badge, ConfirmDialog, EmptyState, ErrorState, PageHeader, PageSkeleton } from '../../components/ui';
import { Icon } from '../../components/icons';

const ACTIONS = { clear: 'Clear flag', ban: 'Ban account', unban: 'Unban' };

/** Accounts the server flagged for trying to share contact details; the team clears, bans or unbans them. */
export default function AdminFlagged() {
  const qc = useQueryClient();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: ['admin-flagged'], queryFn: () => api('/admin/flagged') });
  const [error, setError] = useState(null);
  const [banning, setBanning] = useState(null);
  const act = useMutation({
    mutationFn: ({ id, action }) => api(`/admin/flagged/${id}`, { method: 'POST', body: { action } }),
    onSuccess: () => { setBanning(null); setError(null); qc.invalidateQueries({ queryKey: ['admin-flagged'] }); qc.invalidateQueries({ queryKey: ['admin-stats'] }); },
    onError: (e) => { setBanning(null); setError(e.message); },
  });
  if (isPending) return <PageSkeleton shape="list" />;
  return (
    <div className="flex flex-col gap-6">
      <PageHeader title="Flagged accounts" description="Accounts that tried to share an email, phone number or link three times in a week. Their text was blocked each time." />
      {error && <Alert>{error}</Alert>}
      {isError && !data ? <ErrorState title="Could not load flagged accounts" onRetry={refetch} /> : !data.items.length ? (
        <EmptyState title="No flagged accounts" icon={<Icon name="flag" className="h-6 w-6" />}>Accounts show up here when they keep trying to move deals off InfluencerHub.</EmptyState>
      ) : (
        <ul className="stagger flex flex-col divide-y divide-line">
          {data.items.map((u) => (
            <li key={u._id} className="flex flex-wrap items-center justify-between gap-3 py-4">
              <div className="min-w-0 flex-[999_1_18rem]">
                <div className="flex flex-wrap items-center gap-2"><strong className="break-words">{u.name || u.email}</strong><Badge>{u.role ? u.role[0].toUpperCase() + u.role.slice(1) : 'No role'}</Badge>{u.status === 'banned' && <Badge tone="danger">Banned</Badge>}</div>
                <div className="text-sm break-words text-muted">{u.email} · {u.strikes} blocked attempt{u.strikes === 1 ? '' : 's'} · flagged {formatDate(u.flaggedAt)}</div>
              </div>
              <div className="flex flex-wrap gap-2">
                {(u.status === 'banned' ? ['unban'] : ['clear', 'ban']).map((a) => (
                  <button key={a} type="button" className={a === 'ban' ? 'btn-danger' : 'btn-outline'} disabled={act.isPending}
                    onClick={() => (a === 'ban' ? setBanning(u) : act.mutate({ id: u._id, action: a }))}>{ACTIONS[a]}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
      <ConfirmDialog open={Boolean(banning)} onClose={() => setBanning(null)} tone="danger" confirmLabel="Ban account" busy={act.isPending}
        title={banning ? `Ban ${banning.email}?` : 'Ban this account?'} onConfirm={() => act.mutate({ id: banning._id, action: 'ban' })}>
        They won’t be able to use InfluencerHub. You can unban them later from this page.
      </ConfirmDialog>
    </div>
  );
}
