import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api } from '../lib/api';
import { formatCount, PLATFORM_LABELS, socialLikes } from '../lib/format';
import { useRefreshCreator } from '../pages/creator/useCreatorData';
import { Alert, Badge, BusyLabel, Dialog, Field, PlatformIcon, Skeleton, VerifiedBadge } from './ui';

export const SOCIAL_KEY = ['social-connections'];

// Order on the page, and what each platform needs from the creator.
const PLATFORMS = [
  { key: 'youtube', label: 'YouTube channel', note: 'Paste your channel link, then add a short code to your channel description.' },
  { key: 'instagram', label: 'Instagram', note: 'Business or Creator account linked to a Facebook Page. Log in with Facebook.' },
  { key: 'facebook', label: 'Facebook Page', note: 'Log in with Facebook and pick your Page. Personal profiles can\'t be read.' },
  { key: 'tiktok', label: 'TikTok', note: 'Log in with TikTok and allow access to your stats and videos.' },
];

const REASONS = {
  declined: 'You cancelled the login, so nothing was connected.',
  expired: 'That login took too long. Please try again.',
  taken: 'That account is already connected to another creator profile. Contact support if it is yours.',
  failed: 'We couldn\'t read that account. Please try again in a minute.',
  nochannel: 'That Google account has no YouTube channel. Connect again and pick the account that owns your channel.',
};
const YOUTUBE_LOGIN_NOTE = 'Sign in with Google and pick the account that owns your channel.';

function ago(date) {
  if (!date) return '';
  const mins = Math.round((Date.now() - new Date(date).getTime()) / 60000);
  if (mins < 2) return 'just now';
  if (mins < 60) return `${mins} minutes ago`;
  const hours = Math.round(mins / 60);
  if (hours < 36) return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  return `${Math.round(hours / 24)} days ago`;
}

/** Followers, engagement and views of one connected account, as small labelled numbers. */
export function SocialStats({ s, className = '' }) {
  const likes = socialLikes(s);
  const items = [
    [s.platform === 'youtube' ? 'Subscribers' : 'Followers', formatCount(s.followers)],
    likes && [likes.short, formatCount(likes.value)],
    s.engagementRate != null && ['Engagement', `${s.engagementRate}%`],
    s.avgViews != null && ['Avg. views', formatCount(s.avgViews)],
  ].filter(Boolean);
  return (
    <dl className={`flex flex-wrap gap-x-4 gap-y-1 text-sm ${className}`}>
      {items.map(([k, v]) => (
        <div key={k} className="flex gap-1"><dt className="text-muted">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
      ))}
    </dl>
  );
}

/**
 * "Connect your account" for each platform. Connected accounts show verified numbers that refresh
 * every day, and turn on the verified badge.
 */
export default function ConnectedAccounts({ socials = [] }) {
  const qc = useQueryClient();
  const refreshCreator = useRefreshCreator();
  const { data, isPending, isError } = useQuery({ queryKey: SOCIAL_KEY, queryFn: () => api('/social') });
  const [params, setParams] = useSearchParams();
  const [msg, setMsg] = useState(null);
  const [grant, setGrant] = useState(null);
  // With the Google login on, the description code is a fallback the creator opens themselves.
  const [ytCode, setYtCode] = useState(false);

  // Coming back from a platform's login page.
  useEffect(() => {
    const outcome = params.get('social');
    if (!outcome) return;
    const platform = params.get('platform');
    const label = PLATFORM_LABELS[platform] || 'Your account';
    if (outcome === 'connected') setMsg({ kind: 'success', text: `${label} is connected. Your numbers are now verified.` });
    if (outcome === 'error') setMsg({ kind: 'error', text: REASONS[params.get('reason')] || REASONS.failed });
    if (outcome === 'choose' && params.get('grant')) setGrant({ id: params.get('grant'), platform });
    const next = new URLSearchParams(params);
    ['social', 'platform', 'reason', 'grant', 'handle'].forEach((k) => next.delete(k));
    setParams(next, { replace: true });
    qc.invalidateQueries({ queryKey: SOCIAL_KEY });
    refreshCreator();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const done = async (text) => {
    await Promise.all([qc.invalidateQueries({ queryKey: SOCIAL_KEY }), refreshCreator()]);
    if (text) setMsg({ kind: 'success', text });
  };

  const connect = useMutation({
    mutationFn: (platform) => api(`/social/${platform}/connect`, { method: 'POST' }),
    onSuccess: ({ url }) => { window.location.assign(url); },
    onError: (err) => setMsg({ kind: 'error', text: err.message }),
  });
  const refresh = useMutation({
    mutationFn: (platform) => api(`/social/${platform}/refresh`, { method: 'POST' }),
    onSuccess: () => done('Numbers updated.'),
    onError: (err) => { setMsg({ kind: 'error', text: err.message }); qc.invalidateQueries({ queryKey: SOCIAL_KEY }); },
  });
  const [confirmOff, setConfirmOff] = useState(null);
  const disconnect = useMutation({
    mutationFn: (platform) => api(`/social/${platform}`, { method: 'DELETE' }),
    onSuccess: () => { setConfirmOff(null); done('Disconnected. Brands no longer see that account.'); },
    onError: (err) => setMsg({ kind: 'error', text: err.message }),
  });

  if (isError) return <Alert kind="error">Could not load your connected accounts.</Alert>;
  if (isPending) return <Skeleton className="h-40 w-full" />;

  const conn = Object.fromEntries((data.connections || []).map((c) => [c.platform, c]));
  const shown = PLATFORMS.filter((p) => data.available[p.key] || conn[p.key]);
  if (!shown.length) return null;

  return (
    <div className="flex flex-col gap-3">
      {msg && <Alert kind={msg.kind}>{msg.text}</Alert>}
      <ul className="grid gap-3 lg:grid-cols-2">
        {shown.map((p) => {
          const c = conn[p.key];
          const s = socials.find((x) => x.platform === p.key && x.verified);
          const busy = (m) => m.isPending && m.variables === p.key;
          return (
            <li key={p.key} className="flex min-w-0 flex-col gap-3 rounded-xl border border-line bg-surface-2 p-4">
              <div className="flex items-start gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-ink-2"><PlatformIcon platform={p.key} decorative className="h-5 w-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <strong>{p.label}</strong>
                    {c?.status === 'active' && <Badge tone="success">Connected</Badge>}
                    {c?.status === 'reconnect' && <Badge tone="warning">Connect again</Badge>}
                    {c?.status === 'pending' && <Badge tone="info">Waiting for code</Badge>}
                  </div>
                  {c?.status === 'active' && s ? (
                    <>
                      <p className="mt-0.5 flex items-center gap-1 truncate text-sm">@{String(s.handle).replace(/^@/, '')}<VerifiedBadge className="h-4 w-4 ring-0" /></p>
                      <SocialStats s={s} className="mt-1.5" />
                      <p className="mt-1 text-xs text-muted">Updated {ago(c.lastRefreshedAt)}. Refreshed every day.</p>
                    </>
                  ) : (
                    <p className="mt-0.5 text-sm text-muted">{c?.status === 'reconnect' ? 'We can no longer read this account, so its numbers are no longer verified.' : p.key === 'youtube' && data.youtubeLogin && !ytCode && c?.status !== 'pending' ? YOUTUBE_LOGIN_NOTE : p.note}</p>
                  )}
                  {c?.status === 'active' && c.lastError && <p className="mt-1 text-xs text-warning-fg">Last update failed: {c.lastError}</p>}
                </div>
              </div>

              {p.key === 'youtube' && (!c || c.status !== 'active') && data.available.youtube && (!data.youtubeLogin || ytCode || c?.status === 'pending') && (
                <YouTubeConnect pending={c?.status === 'pending' ? c : null} onDone={() => done('YouTube is connected. Your numbers are now verified.')} />
              )}

              <div className="flex flex-wrap justify-end gap-2">
                {p.key === 'youtube' && data.youtubeLogin && !c && (
                  <button type="button" className="btn-ghost" aria-expanded={ytCode} onClick={() => setYtCode((v) => !v)}>
                    {ytCode ? 'Hide code method' : 'Use a code instead'}
                  </button>
                )}
                {(p.key !== 'youtube' || data.youtubeLogin) && (!c || c.status === 'reconnect' || (p.key === 'youtube' && c.status === 'pending')) && data.available[p.key] && (
                  <button type="button" className="btn-primary" disabled={connect.isPending} onClick={() => connect.mutate(p.key)}>
                    <BusyLabel busy={busy(connect)} busyText="Opening…">{c?.status === 'reconnect' ? 'Connect again' : p.key === 'youtube' ? 'Connect with Google' : `Connect ${PLATFORM_LABELS[p.key]}`}</BusyLabel>
                  </button>
                )}
                {c?.status === 'active' && (
                  <button type="button" className="btn-outline" disabled={refresh.isPending} onClick={() => refresh.mutate(p.key)}>
                    <BusyLabel busy={busy(refresh)} busyText="Updating…">Update now</BusyLabel>
                  </button>
                )}
                {c && c.status !== 'pending' && (
                  <button type="button" className="btn-danger-ghost" onClick={() => setConfirmOff(p.key)}>Disconnect</button>
                )}
              </div>
            </li>
          );
        })}
      </ul>

      <Dialog open={Boolean(confirmOff)} onClose={() => setConfirmOff(null)} title={`Disconnect ${PLATFORM_LABELS[confirmOff] || ''}?`}
        footer={<>
          <button type="button" className="btn-outline" onClick={() => setConfirmOff(null)}>Cancel</button>
          <button type="button" className="btn-danger" disabled={disconnect.isPending} onClick={() => disconnect.mutate(confirmOff)}><BusyLabel busy={disconnect.isPending} busyText="Disconnecting…">Disconnect</BusyLabel></button>
        </>}>
        <p className="text-sm text-ink-2">Brands will no longer see this account's numbers. If no other account is connected, your verified badge goes away.</p>
      </Dialog>

      {grant && <MetaChooser grant={grant} onClose={() => setGrant(null)} onDone={(text) => { setGrant(null); done(text); }} />}
    </div>
  );
}

/** YouTube: paste the channel link, put the code in the description, then check. */
function YouTubeConnect({ pending, onDone }) {
  const [channel, setChannel] = useState('');
  const [started, setStarted] = useState(pending ? { code: pending.verifyCode, channel: { handle: pending.handle } } : null);
  const [error, setError] = useState(null);
  const [copied, setCopied] = useState(false);

  const start = useMutation({
    mutationFn: () => api('/social/youtube/start', { method: 'POST', body: { channel } }),
    onSuccess: (r) => { setError(null); setStarted(r); },
    onError: (err) => setError(err.message),
  });
  const verify = useMutation({
    mutationFn: () => api('/social/youtube/verify', { method: 'POST' }),
    onSuccess: () => { setError(null); setStarted(null); onDone(); },
    onError: (err) => setError(err.message),
  });

  async function copy() {
    try {
      await navigator.clipboard.writeText(started.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* the code is on screen to copy by hand */ }
  }

  if (started) {
    return (
      <div className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-3 text-sm">
        <p>To prove <strong>{started.channel?.name || `@${started.channel?.handle}`}</strong> is yours, add this code anywhere in your channel description on YouTube Studio (Customization › Basic info), save, then check.</p>
        <div className="flex flex-wrap items-center gap-2">
          <code className="rounded-md bg-surface-3 px-3 py-2 font-mono text-base font-bold tracking-wider">{started.code}</code>
          <button type="button" className="btn-outline" onClick={copy}>{copied ? 'Copied' : 'Copy code'}</button>
        </div>
        <p className="text-muted">You can remove the code once your channel is connected.</p>
        {error && <p className="font-medium text-danger-fg" role="alert">{error}</p>}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className="btn-ghost" onClick={() => { setStarted(null); setError(null); }}>Use another channel</button>
          <button type="button" className="btn-primary" disabled={verify.isPending} onClick={() => verify.mutate()}><BusyLabel busy={verify.isPending} busyText="Checking…">Check and connect</BusyLabel></button>
        </div>
      </div>
    );
  }
  return (
    <form className="flex flex-col gap-2 sm:flex-row sm:items-end" onSubmit={(e) => { e.preventDefault(); start.mutate(); }}>
      <div className="min-w-0 flex-1">
        <Field label="Channel link" id="yt-channel" error={error}>
          <input id="yt-channel" required className="input" placeholder="youtube.com/@yourchannel" value={channel} onChange={(e) => setChannel(e.target.value)} />
        </Field>
      </div>
      <button type="submit" className="btn-primary" disabled={start.isPending}><BusyLabel busy={start.isPending} busyText="Finding…">Find channel</BusyLabel></button>
    </form>
  );
}

/** After Facebook login: pick the Page and/or Instagram account to connect. */
function MetaChooser({ grant, onClose, onDone }) {
  const { data, isPending, error } = useQuery({ queryKey: ['meta-grant', grant.id], queryFn: () => api(`/social/meta/grants/${grant.id}`), retry: false });
  const [pageId, setPageId] = useState('');
  const [igId, setIgId] = useState('');
  const pages = data?.pages || [];
  const withIg = pages.filter((p) => p.instagram);

  useEffect(() => {
    if (!data) return;
    // Pre-pick the only choice for the platform they clicked.
    if (data.want === 'facebook' && pages.length === 1) setPageId(pages[0].id);
    if (data.want === 'instagram' && withIg.length === 1) setIgId(withIg[0].instagram.id);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const save = useMutation({
    mutationFn: () => api(`/social/meta/grants/${grant.id}`, { method: 'POST', body: { ...(pageId && { facebookPageId: pageId }), ...(igId && { instagramId: igId }) } }),
    onSuccess: (r) => onDone(`${r.connected.map((p) => PLATFORM_LABELS[p]).join(' and ')} connected. Your numbers are now verified.`),
  });

  return (
    <Dialog open onClose={onClose} title="Choose what to connect"
      footer={<>
        <button type="button" className="btn-outline" onClick={onClose}>Cancel</button>
        <button type="button" className="btn-primary" disabled={save.isPending || (!pageId && !igId)} onClick={() => save.mutate()}><BusyLabel busy={save.isPending} busyText="Connecting…">Connect</BusyLabel></button>
      </>}>
      {isPending && <Skeleton className="h-24 w-full" />}
      {error && <Alert kind="error">{error.message}</Alert>}
      {save.error && <Alert kind="error">{save.error.message}</Alert>}
      {data && !pages.length && <Alert kind="warn">We didn't find a Facebook Page you manage. Instagram needs a Business or Creator account linked to a Facebook Page, and personal Facebook profiles can't be connected.</Alert>}
      {pages.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="label">Facebook Page</legend>
          <Choice name="fb" value="" checked={!pageId} onChange={() => setPageId('')} title="Don't connect a Page" />
          {pages.map((p) => <Choice key={p.id} name="fb" value={p.id} checked={pageId === p.id} onChange={() => setPageId(p.id)} title={p.name} sub={`${formatCount(p.followers)} followers`} />)}
        </fieldset>
      )}
      {pages.length > 0 && (
        <fieldset className="flex flex-col gap-2">
          <legend className="label">Instagram account</legend>
          {withIg.length ? (
            <>
              <Choice name="ig" value="" checked={!igId} onChange={() => setIgId('')} title="Don't connect Instagram" />
              {withIg.map((p) => <Choice key={p.instagram.id} name="ig" value={p.instagram.id} checked={igId === p.instagram.id} onChange={() => setIgId(p.instagram.id)} title={`@${p.instagram.username}`} sub={`${formatCount(p.instagram.followers)} followers`} />)}
            </>
          ) : <p className="text-sm text-muted">None of your Pages has an Instagram professional account linked. Switch Instagram to a Business or Creator account and link it to your Page in Instagram settings, then connect again.</p>}
        </fieldset>
      )}
    </Dialog>
  );
}

function Choice({ name, value, checked, onChange, title, sub }) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-line px-3 py-2 has-[:checked]:border-brand has-[:checked]:bg-brand-tint">
      <input type="radio" name={name} value={value} checked={checked} onChange={onChange} className="h-4 w-4 accent-brand" />
      <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{title}</span>{sub && <span className="block text-sm text-muted">{sub}</span>}</span>
    </label>
  );
}
