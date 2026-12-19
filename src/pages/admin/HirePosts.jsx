import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { formatBDT } from '../../lib/format';
import { POST_STATUS, Badge } from '../../lib/hire';
import { PageSpinner } from '../../components/ui';

export default function AdminHirePosts() {
  const [status, setStatus] = useState('');
  const { data, isPending } = useQuery({ queryKey: ['admin-hire-posts', status], queryFn: () => api(`/admin/hire-posts${status ? `?status=${status}` : ''}`) });
  return (
    <div className="flex max-w-5xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-3xl font-bold">Hire posts</h1>
        <label className="flex flex-col gap-1 text-sm"><span className="label">Status</span>
          <select className="input" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">All but cancelled</option>
            {Object.keys(POST_STATUS).map((k) => <option key={k} value={k}>{POST_STATUS[k].label}</option>)}
          </select>
        </label>
      </div>
      {isPending ? <PageSpinner /> : !data.items.length ? <div className="card p-8 text-center text-muted">No hire posts.</div> : (
        <div className="card overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line text-muted"><tr>{['Post', 'Brand', 'Status', 'Places', 'Applicants', 'Deposit', 'Apply by'].map((h) => <th key={h} className="px-4 py-3 font-medium">{h}</th>)}</tr></thead>
            <tbody>
              {data.items.map((p) => (
                <tr key={p._id} className="border-b border-[#EFEFF4] last:border-0">
                  <td className="px-4 py-3 font-semibold">{p.title}</td>
                  <td className="px-4 py-3">{p.brandProfile?.companyName || p.brandUser?.email || '—'}</td>
                  <td className="px-4 py-3"><Badge map={POST_STATUS} status={p.status} /></td>
                  <td className="px-4 py-3">{p.hiredCount}/{p.slots} hired{p.refundedSlots ? `, ${p.refundedSlots} refunded` : ''}</td>
                  <td className="px-4 py-3">{p.proposalCount || 0}</td>
                  <td className="px-4 py-3">{formatBDT(p.deposit)}</td>
                  <td className="px-4 py-3">{p.applyBy ? new Date(p.applyBy).toLocaleDateString('en-GB') : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
