import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, PageSpinner } from '../../components/ui';

const ACTIONS = { clear: 'Clear flag', ban: 'Ban account', unban: 'Unban' };

export default function AdminFlagged() {
  const qc = useQueryClient();
  const { data, isPending } = useQuery({ queryKey: ['admin-flagged'], queryFn: () => api('/admin/flagged') });
  const [error, setError] = useState(null);
  const act = useMutation({
    mutationFn: ({ id, action }) => api(`/admin/flagged/${id}`, { method: 'POST', body: { action } }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['admin-flagged'] }); qc.invalidateQueries({ queryKey: ['admin-stats'] }); },
    onError: (e) => setError(e.message),
  });
  if (isPending) return <PageSpinner />;
  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Flagged accounts</h1>
        <p className="mt-1 text-muted">Accounts that tried to share an email, phone number or link three times in a week. Their text was blocked each time.</p>
      </div>
      {error && <Alert>{error}</Alert>}
      {!data.items.length ? <div className="card p-8 text-center text-muted">No flagged accounts.</div> : (
        <ul className="flex flex-col gap-3">
          {data.items.map((u) => (
            <li key={u._id} className="card flex flex-wrap items-center justify-between gap-3 p-5">
              <div>
                <div className="font-semibold">{u.name || u.email} <span className="chip ml-1 capitalize">{u.role || 'no role'}</span>{u.status === 'banned' && <span className="chip ml-1 bg-[#FDECEC] text-[#B42318]">Banned</span>}</div>
                <div className="text-sm text-muted">{u.email} · {u.strikes} blocked attempt(s) · flagged {new Date(u.flaggedAt).toLocaleDateString('en-GB')}</div>
              </div>
              <div className="flex gap-2">
                {(u.status === 'banned' ? ['unban'] : ['clear', 'ban']).map((a) => (
                  <button key={a} type="button" className={a === 'ban' ? 'btn-dark' : 'btn-outline'} disabled={act.isPending}
                    onClick={() => { if (a !== 'ban' || window.confirm(`Ban ${u.email}? They will not be able to use the site.`)) act.mutate({ id: u._id, action: a }); }}>{ACTIONS[a]}</button>
                ))}
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
