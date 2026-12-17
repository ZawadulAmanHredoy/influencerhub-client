import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { PLATFORMS, PLATFORM_LABELS, formatBDT } from '../../lib/format';
import { Alert, EmptyState, Field, PageSpinner, PlatformIcon, Spinner } from '../../components/ui';
import { useCreatorData, useRefreshCreator } from './useCreatorData';

const blank = { platform: 'tiktok', title: '', description: '', deliverables: '', deliveryDays: '5', revisions: '1', price: '', active: true };

function PackageForm({ initial, onDone, onCancel }) {
  const [f, setF] = useState(initial);
  const [error, setError] = useState(null);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = useMutation({
    mutationFn: (body) => (initial._id
      ? api(`/creator/packages/${initial._id}`, { method: 'PATCH', body })
      : api('/creator/packages', { method: 'POST', body })),
    onSuccess: onDone,
    onError: (err) => setError(err.details?.map((d) => `${d.path}: ${d.message}`).join('; ') || err.message),
  });

  function submit(e) {
    e.preventDefault();
    setError(null);
    save.mutate({
      platform: f.platform,
      title: f.title.trim(),
      description: f.description.trim() || undefined,
      deliverables: f.deliverables.split('\n').map((s) => s.trim()).filter(Boolean),
      deliveryDays: Number(f.deliveryDays),
      revisions: Number(f.revisions),
      price: Number(f.price),
      active: f.active,
    });
  }

  return (
    <form onSubmit={submit} className="card grid gap-4 p-6 sm:grid-cols-2">
      <h2 className="text-lg font-bold sm:col-span-2">{initial._id ? 'Edit package' : 'New package'}</h2>
      <Field label="Platform" id="pk-platform">
        <select id="pk-platform" className="input" value={f.platform} onChange={(e) => set('platform', e.target.value)}>
          {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
        </select>
      </Field>
      <Field label="Price (৳, BDT)" id="pk-price" hint="Whole taka, at least ৳100.">
        <input id="pk-price" type="number" min={100} step={1} required className="input" value={f.price} onChange={(e) => set('price', e.target.value)} />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Title" id="pk-title" hint="e.g. 1 TikTok video, 30 to 60 seconds">
          <input id="pk-title" required minLength={3} maxLength={100} className="input" value={f.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="What the brand gets" id="pk-deliv" hint="One item per line.">
          <textarea id="pk-deliv" rows={3} required className="input" placeholder={'1 video posted on my TikTok\nRaw file sent to the brand'} value={f.deliverables} onChange={(e) => set('deliverables', e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Details (optional)" id="pk-desc">
          <textarea id="pk-desc" rows={2} maxLength={1000} className="input" value={f.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
      </div>
      <Field label="Delivery time (days)" id="pk-days">
        <input id="pk-days" type="number" min={1} max={90} required className="input" value={f.deliveryDays} onChange={(e) => set('deliveryDays', e.target.value)} />
      </Field>
      <Field label="Revisions included" id="pk-rev">
        <input id="pk-rev" type="number" min={0} max={10} required className="input" value={f.revisions} onChange={(e) => set('revisions', e.target.value)} />
      </Field>
      <label className="flex items-center gap-2 font-medium sm:col-span-2">
        <input type="checkbox" className="h-5 w-5 accent-[#5B3DF5]" checked={f.active} onChange={(e) => set('active', e.target.checked)} />
        Show this package on my profile
      </label>
      {error && <div className="sm:col-span-2"><Alert>{error}</Alert></div>}
      <div className="flex gap-3 sm:col-span-2">
        <button type="submit" className="btn-primary" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save package'}</button>
        <button type="button" className="btn-ghost" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  );
}

export default function Packages() {
  const { data, isPending } = useCreatorData();
  const refresh = useRefreshCreator();
  const [editing, setEditing] = useState(null);
  const remove = useMutation({ mutationFn: (id) => api(`/creator/packages/${id}`, { method: 'DELETE' }), onSuccess: refresh });

  if (isPending) return <PageSpinner />;
  const done = async () => { await refresh(); setEditing(null); };

  return (
    <div className="flex max-w-3xl flex-col gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Packages</h1>
          <p className="mt-1 text-muted">Fixed-price offers brands can order. Your lowest price shows as “From ৳…” in search.</p>
        </div>
        {!editing && <button type="button" className="btn-primary" onClick={() => setEditing(blank)}>New package</button>}
      </div>

      {editing && <PackageForm key={editing._id || 'new'} initial={editing} onDone={done} onCancel={() => setEditing(null)} />}

      {data.packages.length === 0 && !editing ? (
        <EmptyState title="No packages yet" action={<button type="button" className="btn-primary" onClick={() => setEditing(blank)}>Create your first package</button>}>
          Most creators start with one package per platform.
        </EmptyState>
      ) : (
        <ul className="flex flex-col gap-3">
          {data.packages.map((pk) => (
            <li key={pk._id} className="card flex flex-wrap items-center gap-4 p-5">
              <PlatformIcon platform={pk.platform} className="h-6 w-6 text-ink-2" />
              <div className="min-w-0 flex-1">
                <p className="font-bold">{pk.title} {!pk.active && <span className="chip ml-1 bg-soft text-muted">Hidden</span>}</p>
                <p className="text-sm text-muted">{PLATFORM_LABELS[pk.platform]} · {pk.deliveryDays} days · {pk.revisions} revision{pk.revisions === 1 ? '' : 's'}</p>
              </div>
              <span className="text-lg font-bold">{formatBDT(pk.price)}</span>
              <div className="flex gap-2">
                <button type="button" className="btn-outline" onClick={() => setEditing({ ...pk, deliverables: pk.deliverables.join('\n'), description: pk.description || '', price: String(pk.price), deliveryDays: String(pk.deliveryDays), revisions: String(pk.revisions) })}>Edit</button>
                <button type="button" className="btn-ghost text-red-700" disabled={remove.isPending} onClick={() => window.confirm(`Delete “${pk.title}”?`) && remove.mutate(pk._id)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
