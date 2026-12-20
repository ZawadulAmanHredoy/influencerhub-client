import { Link } from 'react-router';
import { formatBDT, formatCount, nicheLabel, PLATFORM_LABELS } from '../lib/format';
import { PLATFORM_TINT_CLASS, PlatformIcon, Skeleton, VerifiedBadge } from './ui';
import { SafeImage } from './Media';
import { Icon } from './icons';
import { useSpotlight } from './motion';

export default function CreatorCard({ c }) {
  const spot = useSpotlight();
  const main = c.platforms?.[0];
  const image = c.coverUrl || c.avatarUrl;
  const meta = [c.niches?.[0] && nicheLabel(c.niches[0]), c.city || c.division].filter(Boolean).join(' · ');
  return (
    <Link to={`/c/${c.slug}`} onPointerMove={spot} className="group card card-hover spotlight flex min-w-0 flex-col overflow-hidden text-ink">
      <div className={`relative aspect-[4/5] overflow-hidden ${PLATFORM_TINT_CLASS[main] || 'bg-brand-tint'}`}>
        <SafeImage src={image} transform="c_fill,w_600,h_750,q_auto,f_auto" className="absolute inset-0 h-full w-full object-cover transition duration-500 group-hover:scale-[1.03]"
          fallback={main ? <PlatformIcon platform={main} decorative className="absolute inset-0 m-auto h-14 w-14 text-ink/25" />
            : <span aria-hidden="true" className="absolute inset-0 m-auto flex h-16 w-16 items-center justify-center rounded-full bg-white/70 font-display text-xl font-bold text-ink-2">{(c.displayName || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}</span>} />
        <div className="absolute inset-x-0 bottom-0 h-1/3 bg-linear-to-t from-scrim/45 to-transparent" aria-hidden="true" />
        {main && (
          <span className="absolute bottom-3 left-3 inline-flex items-center gap-1.5 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold text-ink shadow-card">
            <PlatformIcon platform={main} decorative className="h-3.5 w-3.5" />
            {PLATFORM_LABELS[main]}{c.platforms.length > 1 ? ` +${c.platforms.length - 1}` : ''}
          </span>
        )}
        {c.totalFollowers > 0 && (
          <span className="absolute right-3 bottom-3 rounded-full bg-scrim/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur-sm">
            {formatCount(c.totalFollowers)}<span className="sr-only"> followers</span>
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-1 px-4 pt-3.5 pb-4">
        <div className="flex items-start justify-between gap-2">
          <strong className="flex min-w-0 items-center gap-1 font-display text-[1.0625rem] leading-snug">
            <span className="truncate">{c.displayName}</span>
            {c.verified && <VerifiedBadge className="h-[1.125rem] w-[1.125rem] ring-0" />}
          </strong>
          {c.ratingCount > 0 && (
            <span className="flex shrink-0 items-center gap-1 text-sm font-semibold text-ink-2">
              <Icon name="star" className="h-4 w-4 text-brand" />{c.ratingAvg.toFixed(1)}<span className="sr-only"> out of 5 stars from {c.ratingCount} reviews</span>
            </span>
          )}
        </div>
        {meta && <span className="truncate text-sm text-muted">{meta}</span>}
        <span className="mt-auto pt-2 text-sm text-muted">{c.startingPrice != null ? <>From <span className="font-semibold text-ink tabular-nums">{formatBDT(c.startingPrice)}</span></> : 'No packages yet'}</span>
      </div>
    </Link>
  );
}

/** Same shape as a creator card, shown while the list loads. */
export function CreatorCardSkeleton() {
  return (
    <div className="card flex flex-col overflow-hidden" aria-hidden="true">
      <Skeleton className="aspect-[4/5] rounded-none" />
      <div className="flex flex-col gap-2 p-4"><Skeleton className="h-5 w-2/3" /><Skeleton className="h-4 w-1/2" /><Skeleton className="mt-2 h-4 w-1/3" /></div>
    </div>
  );
}

export const CREATOR_GRID = 'grid grid-cols-[repeat(auto-fill,minmax(min(100%,14.5rem),1fr))] gap-[clamp(1rem,2vw,1.5rem)]';
