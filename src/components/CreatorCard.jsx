import { Link } from 'react-router';
import { formatBDT, formatCount, nicheLabel, PLATFORM_LABELS, PLATFORM_TINTS, cld } from '../lib/format';

export default function CreatorCard({ c }) {
  const main = c.platforms?.[0];
  const image = c.coverUrl || c.avatarUrl;
  return (
    <Link to={`/c/${c.slug}`} className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white text-ink transition hover:shadow-md">
      <div className="relative flex aspect-[4/5] items-end p-3" style={{ background: PLATFORM_TINTS[main] || '#ECE8FF' }}>
        {image && <img src={cld(image)} alt="" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />}
        {main && <span className="relative rounded-full bg-white px-2.5 py-1 text-xs font-semibold">{PLATFORM_LABELS[main]}{c.platforms.length > 1 ? ` +${c.platforms.length - 1}` : ''}</span>}
      </div>
      <div className="flex flex-col gap-1.5 px-4 pb-4 pt-3.5">
        <div className="flex justify-between gap-2">
          <strong className="truncate">{c.displayName}{c.verified && <span className="ml-1 text-brand" title="Verified">✓</span>}</strong>
          {c.ratingCount > 0 && <span className="shrink-0 text-sm text-muted">★ {c.ratingAvg.toFixed(1)}</span>}
        </div>
        <span className="truncate text-sm text-muted">
          {[c.niches?.[0] && nicheLabel(c.niches[0]), c.city || c.division, c.totalFollowers ? `${formatCount(c.totalFollowers)} followers` : null].filter(Boolean).join(' · ')}
        </span>
        <span className="font-semibold">From {formatBDT(c.startingPrice)}</span>
      </div>
    </Link>
  );
}
