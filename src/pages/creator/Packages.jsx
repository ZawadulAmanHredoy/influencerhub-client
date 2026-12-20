import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { PLATFORMS, PLATFORM_LABELS, formatBDT } from '../../lib/format';
import { Alert, Badge, BusyLabel, EmptyState, ErrorState, Field, PageHeader, PageSkeleton, PlatformIcon, apiErrors } from '../../components/ui';
import { FlipGroup, prefersReducedMotion, useUndoableDelete } from '../../components/motion';
import { useCreatorData, useRefreshCreator } from './useCreatorData';

const blank = { platform: 'tiktok', title: '', description: '', deliverables: '', deliveryDays: '5', revisions: '1', price: '', active: true };

function PackageForm({ initial, onDone, onCancel, embedded }) {
  const [f, setF] = useState(initial);
  const [error, setError] = useState(null);
  const [errs, setErrs] = useState({});
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const save = useMutation({
    mutationFn: (body) => (initial._id
      ? api(`/creator/packages/${initial._id}`, { method: 'PATCH', body })
      : api('/creator/packages', { method: 'POST', body })),
    onSuccess: onDone,
    onError: (err) => {
      const { fields, message } = apiErrors(err, ['platform', 'title', 'description', 'deliverables', 'deliveryDays', 'revisions', 'price', 'active']);
      setErrs(Object.fromEntries(Object.entries(fields).map(([k, v]) => [k.split('.')[0], v])));
      setError(message);
    },
  });

  function submit(e) {
    e.preventDefault();
    setError(null);
    setErrs({});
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
    <form onSubmit={submit} className={`grid animate-rise gap-4 sm:grid-cols-2 ${embedded ? '' : 'card border-brand-fg/30 p-[clamp(1.125rem,3vw,1.5rem)] shadow-raise'}`}>
      <h2 className="text-h3 font-bold sm:col-span-2">{initial._id ? 'Edit package' : 'New package'}</h2>
      <Field label="Platform" id="pk-platform" error={errs.platform}>
        <select id="pk-platform" className="input" value={f.platform} onChange={(e) => set('platform', e.target.value)}>
          {PLATFORMS.map((p) => <option key={p} value={p}>{PLATFORM_LABELS[p]}</option>)}
        </select>
      </Field>
      <Field label="Price (৳, BDT)" id="pk-price" hint="Whole taka, at least ৳100." error={errs.price}>
        <input id="pk-price" type="number" inputMode="numeric" min={100} step={1} required className="input" value={f.price} onChange={(e) => set('price', e.target.value)} />
      </Field>
      <div className="sm:col-span-2">
        <Field label="Title" id="pk-title" hint="e.g. 1 TikTok video, 30 to 60 seconds" error={errs.title}>
          <input id="pk-title" required minLength={3} maxLength={100} className="input" value={f.title} onChange={(e) => set('title', e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="What the brand gets" id="pk-deliv" hint="One item per line." error={errs.deliverables}>
          <textarea id="pk-deliv" rows={3} required className="input" placeholder={'1 video posted on my TikTok\nRaw file sent to the brand'} value={f.deliverables} onChange={(e) => set('deliverables', e.target.value)} />
        </Field>
      </div>
      <div className="sm:col-span-2">
        <Field label="Details" optional id="pk-desc" error={errs.description}>
          <textarea id="pk-desc" rows={2} maxLength={1000} className="input" value={f.description} onChange={(e) => set('description', e.target.value)} />
        </Field>
      </div>
      <Field label="Delivery time (days)" id="pk-days" error={errs.deliveryDays}>
        <input id="pk-days" type="number" min={1} max={90} required className="input" value={f.deliveryDays} onChange={(e) => set('deliveryDays', e.target.value)} />
      </Field>
      <Field label="Revisions included" id="pk-rev" error={errs.revisions}>
        <input id="pk-rev" type="number" min={0} max={10} required className="input" value={f.revisions} onChange={(e) => set('revisions', e.target.value)} />
      </Field>
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-medium sm:col-span-2">
        <input type="checkbox" className="h-5 w-5 accent-[var(--brand)]" checked={f.active} onChange={(e) => set('active', e.target.checked)} />
        Show this package on my profile
      </label>
      {error && <div className="sm:col-span-2"><Alert>{error}</Alert></div>}
      <div className={`flex flex-wrap gap-3 sm:col-span-2 ${embedded ? 'flex-row-reverse' : ''}`}>
        <button type="submit" className="btn-primary" disabled={save.isPending}><BusyLabel busy={save.isPending} busyText="Saving…">{embedded ? 'Save and continue' : 'Save package'}</BusyLabel></button>
        {onCancel && <button type="button" className="btn-ghost" onClick={onCancel} disabled={save.isPending}>Cancel</button>}
      </div>
    </form>
  );
}

export default function Packages({ embedded = false, onSaved }) {
  const { data, isPending, isError, refetch } = useCreatorData();
  const refresh = useRefreshCreator();
  // In the setup flow with nothing made yet, the form is already open.
  const [editing, setEditing] = useState(() => (embedded && data && !data.packages.length ? blank : null));
  const remove = useMutation({
    mutationFn: (id) => api(`/creator/packages/${id}`, { method: 'DELETE' }),
    onSuccess: () => refresh(),
  });
  // Delete hides the package at once and offers Undo; the delete is sent when the undo bar runs out.
  const undoable = useUndoableDelete((id) => remove.mutateAsync(id));

  // The form opens at the top of the page, so go there when Edit (or New package) is pressed further down.
  useEffect(() => {
    if (!editing) return;
    if (!embedded) window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
    document.getElementById('pk-title')?.focus({ preventScroll: true });
  }, [editing, embedded]);

  if (isPending) return <PageSkeleton shape="list" />;
  if (isError && !data) return <ErrorState title="Could not load your packages" onRetry={refetch} />;
  const done = async () => { await refresh(); setEditing(null); onSaved?.(); };

  return (
    <div className="flex flex-col gap-6">
      {!embedded && <PageHeader title="Packages" description="Fixed-price offers brands can order. Your lowest price shows as “From ৳…” in search."
        actions={!editing && <button type="button" className="btn-primary" onClick={() => setEditing(blank)}><span aria-hidden="true">+</span> New package</button>} />}

      {remove.isError && <Alert>Could not delete that package: {remove.error.message}</Alert>}

      {editing && <PackageForm key={editing._id || 'new'} initial={editing} embedded={embedded} onDone={done} onCancel={embedded && !data.packages.length ? undefined : () => setEditing(null)} />}

      {data.packages.filter((pk) => !undoable.isHidden(pk._id)).length === 0 && !editing ? (
        <EmptyState title="No packages yet" action={<button type="button" className="btn-primary" onClick={() => setEditing(blank)}>Create your first package</button>}>
          Most creators start with one package per platform.
        </EmptyState>
      ) : (
        <FlipGroup as="ul" flipKey={data.packages.filter((pk) => !undoable.isHidden(pk._id)).map((pk) => pk._id).join()} className="flex flex-col gap-3">
          {data.packages.filter((pk) => !undoable.isHidden(pk._id)).map((pk) => (
            <li key={pk._id} data-flip={pk._id} className={`card flex flex-wrap items-center gap-x-4 gap-y-3 p-[clamp(1rem,3vw,1.25rem)] ${pk.active ? '' : 'bg-surface-2'}`}>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-2"><PlatformIcon platform={pk.platform} className="h-5 w-5" /></span>
              <div className="min-w-0 flex-[1_1_12rem]">
                <p className="flex flex-wrap items-center gap-2 font-semibold"><span className="min-w-0 break-words">{pk.title}</span>{!pk.active && <Badge>Hidden</Badge>}</p>
                <p className="text-sm text-muted">{PLATFORM_LABELS[pk.platform]} · {pk.deliveryDays} days · {pk.revisions} revision{pk.revisions === 1 ? '' : 's'}</p>
              </div>
              <span className="font-display text-h3 font-bold tabular-nums">{formatBDT(pk.price)}</span>
              <div className="flex gap-2">
                <button type="button" className="btn-outline" onClick={() => setEditing({ ...pk, deliverables: pk.deliverables.join('\n'), description: pk.description || '', price: String(pk.price), deliveryDays: String(pk.deliveryDays), revisions: String(pk.revisions) })}>Edit<span className="sr-only"> {pk.title}</span></button>
                <button type="button" className="btn-danger-ghost" onClick={() => undoable.remove(pk._id, `“${pk.title}” deleted.`)}>Delete<span className="sr-only"> {pk.title}</span></button>
              </div>
            </li>
          ))}
        </FlipGroup>
      )}

      {embedded && !editing && data.packages.length > 0 && <button type="button" className="btn-outline self-start" onClick={() => setEditing(blank)}><span aria-hidden="true">+</span> Add another package</button>}

      {undoable.toast}
    </div>
  );
}
