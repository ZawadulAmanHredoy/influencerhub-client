import { useEffect, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { api } from '../../lib/api';
import { Alert, Field, PageSpinner, Spinner } from '../../components/ui';
import { useCreatorData, useRefreshCreator } from './useCreatorData';

const METHODS = { bkash: 'bKash', nagad: 'Nagad', bank: 'Bank account' };

export default function Payout() {
  const { data, isPending } = useCreatorData();
  const refresh = useRefreshCreator();
  const [f, setF] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    if (data && !f) setF({ method: 'bkash', accountName: '', accountNumber: '', bankName: '', branch: '' , ...data.profile.payout });
  }, [data, f]);

  const save = useMutation({
    mutationFn: (body) => api('/creator/payout', { method: 'PUT', body }),
    onSuccess: () => { setMsg({ kind: 'success', text: 'Payout details saved.' }); refresh(); },
    onError: (err) => setMsg({ kind: 'error', text: err.details?.map((d) => d.message).join('; ') || err.message }),
  });

  if (isPending || !f) return <PageSpinner />;
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const isBank = f.method === 'bank';

  function submit(e) {
    e.preventDefault();
    setMsg(null);
    const body = { method: f.method, accountName: f.accountName.trim(), accountNumber: f.accountNumber.trim() };
    if (isBank) Object.assign(body, { bankName: f.bankName.trim(), branch: f.branch.trim() });
    save.mutate(body);
  }

  return (
    <form onSubmit={submit} className="flex max-w-xl flex-col gap-6">
      <div>
        <h1 className="text-3xl font-bold">Payout details</h1>
        <p className="mt-1 text-muted">Where we send your earnings after a brand approves your work. Only you and our team can see this.</p>
      </div>
      <div className="card flex flex-col gap-4 p-6">
        <fieldset>
          <legend className="label">Method</legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(METHODS).map(([k, v]) => (
              <label key={k} className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border px-4 font-semibold ${f.method === k ? 'border-brand bg-brand-soft text-brand-dark' : 'border-line'}`}>
                <input type="radio" name="method" value={k} checked={f.method === k} onChange={() => set('method', k)} className="accent-[#5B3DF5]" />{v}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="Account holder name" id="accountName">
          <input id="accountName" required minLength={2} className="input" value={f.accountName} onChange={(e) => set('accountName', e.target.value)} />
        </Field>
        <Field label={isBank ? 'Account number' : `${METHODS[f.method]} number`} id="accountNumber" hint={isBank ? undefined : '11 digits, e.g. 017XXXXXXXX. Use a personal account.'}>
          <input id="accountNumber" required inputMode={isBank ? 'text' : 'numeric'} pattern={isBank ? undefined : '01[3-9][0-9]{8}'} className="input" value={f.accountNumber} onChange={(e) => set('accountNumber', e.target.value)} />
        </Field>
        {isBank && (
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Bank name" id="bankName"><input id="bankName" required className="input" value={f.bankName} onChange={(e) => set('bankName', e.target.value)} /></Field>
            <Field label="Branch" id="branch"><input id="branch" required className="input" value={f.branch} onChange={(e) => set('branch', e.target.value)} /></Field>
          </div>
        )}
      </div>
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <button type="submit" className="btn-primary self-start" disabled={save.isPending}>{save.isPending ? <Spinner /> : 'Save payout details'}</button>
    </form>
  );
}
