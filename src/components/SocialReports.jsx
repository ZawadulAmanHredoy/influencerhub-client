import { useState } from 'react';
import { formatCount, PLATFORM_LABELS, socialLikes } from '../lib/format';
import { formatDate } from '../lib/orders';
import { Dialog, PlatformIcon, VerifiedBadge } from './ui';
import { Icon } from './icons';

const ACCOUNT_LABEL = { facebook: 'Facebook Page', instagram: 'Instagram', youtube: 'YouTube channel', tiktok: 'TikTok' };
const FOLLOWERS_LABEL = { youtube: 'Subscribers', facebook: 'Followers', instagram: 'Followers', tiktok: 'Followers' };
const POSTS_LABEL = { youtube: 'Videos', tiktok: 'Videos', instagram: 'Posts', facebook: 'Posts' };

/**
 * The creator's connected accounts, as brands see them: platform and numbers only. The account's
 * name, handle and link are never shown (the server doesn't send them), so deals stay on InfluencerHub.
 * Each one opens a report with everything we read from the platform.
 */
export default function SocialReports({ socials = [] }) {
  const [open, setOpen] = useState(null);
  const shown = socials.filter((s) => s.verified);
  if (!shown.length) return null;
  return (
    <>
      <ul className="mt-6 grid grid-cols-[repeat(auto-fill,minmax(min(100%,15rem),1fr))] gap-3">
        {shown.map((s) => (
          <li key={s.platform}>
            <button type="button" onClick={() => setOpen(s)} aria-haspopup="dialog"
              className="card card-hover flex min-h-11 w-full min-w-0 items-center gap-3 p-3.5 text-left">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-ink-2"><PlatformIcon platform={s.platform} decorative className="h-5 w-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 font-semibold">{ACCOUNT_LABEL[s.platform]}<VerifiedBadge className="h-4 w-4 ring-0" /></span>
                <span className="block text-sm text-muted">
                  {formatCount(s.followers)} {FOLLOWERS_LABEL[s.platform].toLowerCase()}
                  {socialLikes(s) ? ` · ${formatCount(socialLikes(s).value)} ${socialLikes(s).short.toLowerCase()}` : ''}
                  {s.engagementRate != null ? ` · ${s.engagementRate}% engagement` : ''}
                </span>
              </span>
              <Icon name="arrowRight" className="h-4 w-4 shrink-0 text-brand-fg" />
              <span className="sr-only">: open report</span>
            </button>
          </li>
        ))}
      </ul>
      <Dialog open={Boolean(open)} onClose={() => setOpen(null)} title={open ? `${ACCOUNT_LABEL[open.platform]} report` : ''}
        footer={<button type="button" className="btn-primary" onClick={() => setOpen(null)}>Close</button>}>
        {open && <Report s={open} />}
      </Dialog>
    </>
  );
}

function Report({ s }) {
  const pageLikes = s.platform === 'facebook' && s.pageLikes != null;
  const rows = [
    [FOLLOWERS_LABEL[s.platform], formatCount(s.followers)],
    pageLikes && ['Page likes', formatCount(s.pageLikes)],
    s.recentLikes != null && s.postsSampled > 0 && [`${s.platform === 'facebook' ? 'Reactions' : 'Likes'} on the last ${s.postsSampled} posts`, formatCount(s.recentLikes)],
    s.engagementRate != null && ['Engagement rate', `${s.engagementRate}%`],
    s.avgViews != null && ['Average views per post', formatCount(s.avgViews)],
    s.avgLikes != null && [s.platform === 'facebook' ? 'Average reactions per post' : 'Average likes per post', formatCount(s.avgLikes)],
    s.avgComments != null && ['Average comments per post', formatCount(s.avgComments)],
    s.avgEngagement != null && ['Average interactions per post', formatCount(s.avgEngagement)],
    s.postsCount != null && [`${POSTS_LABEL[s.platform]} in total`, formatCount(s.postsCount)],
    s.totalLikes != null && ['Likes in total', formatCount(s.totalLikes)],
    s.totalViews != null && ['Views in total', formatCount(s.totalViews)],
  ].filter(Boolean);
  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-2 text-sm text-muted">
        <PlatformIcon platform={s.platform} decorative className="h-4 w-4" />
        Verified with {PLATFORM_LABELS[s.platform]}{s.statsUpdatedAt ? `, updated ${formatDate(s.statsUpdatedAt)}` : ''}
      </p>
      <dl className="grid grid-cols-2 gap-2">
        {rows.map(([k, v]) => (
          <div key={k} className="rounded-xl border border-line bg-surface-2 px-3 py-2.5">
            <dt className="text-xs font-semibold text-muted">{k}</dt>
            <dd className="mt-0.5 font-display text-h3 font-bold tabular-nums">{v}</dd>
          </div>
        ))}
      </dl>
      {s.postsSampled > 0 && (
        <p className="text-xs text-muted">Averages and engagement rate come from the latest {s.postsSampled} posts. Engagement rate is the average likes, comments and shares per post, divided by followers.</p>
      )}
    </div>
  );
}
