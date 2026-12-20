import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, BusyLabel, ErrorState, Field, PageHeader, PageSkeleton, apiErrors } from '../../components/ui';
import { useCreatorData, useRefreshCreator } from './useCreatorData';
import { Icon, PayLogo } from '../../components/icons';

const METHODS = { bkash: 'bKash', nagad: 'Nagad', bank: 'Bank account' };
const MARK = { bkash: <PayLogo method="bkash" className="h-7" />, nagad: <PayLogo method="nagad" className="h-7" />, bank: <span aria-hidden="true" className="flex h-7 w-9 items-center justify-center rounded-lg bg-surface-2"><Icon name="bank" className="h-4 w-4" /></span> };

export default function Payout({ embedded = false, onSaved }) {
  const { data, isPending, isError, refetch } = useCreatorData();
  const refresh = useRefreshCreator();
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);
  const [errs, setErrs] = useState({});

  useEffect(() => {
    if (data && !f) setF({ method: 'bkash', accountName: '', accountNumber: '', bankName: '', branch: '' , ...data.profile.payout });
  }, [data, f]);

  const save = useMutation({
    mutationFn: (body) => api('/creator/payout', { method: 'PUT', body }),
    onSuccess: async () => {
      setErrs({});
      setMsg({ kind: 'success', text: 'Payout details saved.' });
      await refresh();
      onSaved?.();
    },
    onError: (err) => {
      const { fields, message } = apiErrors(err, ['method', 'accountName', 'accountNumber', 'bankName', 'branch']);
      setErrs(fields);
      setMsg({ kind: 'error', text: message });
    },
  });

  if (isError && !data) return <ErrorState title="Could not load your payout details" onRetry={refetch} />;
  if (isPending || !f) return <PageSkeleton shape="form" />;
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const isBank = f.method === 'bank';

  function submit(e) {
    e.preventDefault();
    setMsg(null);
    setErrs({});
    const body = { method: f.method, accountName: f.accountName.trim(), accountNumber: f.accountNumber.trim() };
    if (isBank) Object.assign(body, { bankName: f.bankName.trim(), branch: f.branch.trim() });
    save.mutate(body);
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-6">
      {!embedded && <PageHeader title="Payout details" description="Where we send your earnings after a brand approves your work. Only you and our team can see this." />}
      <div className={`flex flex-col gap-5 ${embedded ? '' : 'card p-[clamp(1.125rem,3vw,1.5rem)]'}`}>
        <fieldset>
          <legend className="label">Method</legend>
          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] gap-2">
            {Object.entries(METHODS).map(([k, v]) => (
              <label key={k} className={`flex min-h-12 cursor-pointer items-center gap-2.5 rounded-xl border px-4 font-semibold transition has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-accent ${f.method === k ? 'border-accent bg-accent-soft text-accent-fg' : 'border-line hover:border-line-strong'}`}>
                <input type="radio" name="method" value={k} checked={f.method === k} onChange={() => set('method', k)} className="h-4 w-4 accent-[var(--brand)] focus:outline-none" /><span className="min-w-0 flex-1">{v}</span>{MARK[k]}
              </label>
            ))}
          </div>
          {errs.method && <p className="mt-1.5 text-sm font-medium text-danger-fg" role="alert">{errs.method}</p>}
        </fieldset>
        <Field label="Account holder name" id="accountName" error={errs.accountName}>
          <input id="accountName" required minLength={2} autoComplete="name" className="input" value={f.accountName} onChange={(e) => set('accountName', e.target.value)} />
        </Field>
        <Field label={isBank ? 'Account number' : `${METHODS[f.method]} number`} id="accountNumber" hint={isBank ? undefined : '11 digits, e.g. 017XXXXXXXX. Use a personal account.'} error={errs.accountNumber}>
          <input id="accountNumber" required inputMode={isBank ? 'text' : 'numeric'} pattern={isBank ? undefined : '01[3-9][0-9]{8}'} className="input" value={f.accountNumber} onChange={(e) => set('accountNumber', e.target.value)} />
        </Field>
        {isBank && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bank name" id="bankName" error={errs.bankName}><input id="bankName" required className="input" value={f.bankName} onChange={(e) => set('bankName', e.target.value)} /></Field>
            <Field label="Branch" id="branch" error={errs.branch}><input id="branch" required className="input" value={f.branch} onChange={(e) => set('branch', e.target.value)} /></Field>
          </div>
        )}
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button type="submit" className={`btn-primary ${embedded ? 'self-end' : 'self-start'}`} disabled={save.isPending}><BusyLabel busy={save.isPending} busyText="Saving…">{embedded ? 'Save and continue' : 'Save payout details'}</BusyLabel></button>
    </form>
  );
}
