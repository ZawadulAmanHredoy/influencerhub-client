import { formatBDT } from '../lib/format';
import { Icon } from './icons';

const HELD = ['pending_acceptance', 'in_progress', 'revision_requested', 'delivered', 'disputed'];
// The order page already tells brands their payment "has been returned" for these.
const RETURNED = ['refunded', 'declined', 'expired'];

/** Where the order's money is: unpaid, held by InfluencerHub, released, or returned. null for cancelled orders. */
export function moneyState(status) {
  if (status === 'awaiting_payment') return 'unpaid';
  if (HELD.includes(status)) return 'held';
  if (status === 'completed') return 'released';
  if (RETURNED.includes(status)) return 'returned';
  return null;
}

const SENTENCE = {
  unpaid: { brand: 'Not paid yet. The creator only sees this order after you pay.', admin: 'Not paid yet.' },
  held: { brand: 'Held by InfluencerHub until you approve the work.', creator: 'Held by InfluencerHub. You are paid when the brand approves.', admin: 'Held by InfluencerHub.' },
  released: { brand: 'Released to the creator.', creator: 'Added to your earnings.', admin: 'Released to the creator.' },
  returned: { brand: 'Returned to you.', creator: 'Returned to the brand.', admin: 'Returned to the brand.' },
};

/**
 * The money panel on the order page: the amount, where it is now, and the three stops it moves through.
 * Brands and admins see the order total; creators see what they earn.
 */
export default function MoneyTrail({ order, side }) {
  const state = moneyState(order.status);
  if (!state) return null;
  const amount = side === 'creator' ? order.creatorPayout : order.total;
  const last = state === 'returned' ? { label: 'Returned', icon: 'returned' } : { label: 'Released', icon: 'unlock' };
  const reached = { unpaid: 0, held: 2, released: 3, returned: 3 }[state];
  const stops = [{ label: 'Paid', icon: 'wallet' }, { label: 'Held', icon: 'lock' }, last];
  return (
    <section aria-label="Payment" className="on-dark flex min-w-0 flex-col gap-5 rounded-2xl bg-sidebar p-[clamp(1.125rem,3vw,1.5rem)] text-white">
      <div>
        <p className="text-sm text-sidebar-text">{side === 'creator' ? 'You earn' : 'Order total'}</p>
        <p key={state} className={`mt-1 animate-count font-display text-[clamp(2rem,1.5rem+2vw,2.75rem)] leading-none font-extrabold tracking-[-0.03em] tabular-nums ${state === 'held' || state === 'unpaid' ? 'text-brand' : 'text-white'}`}>{formatBDT(amount)}</p>
        <p className="mt-2 text-sm text-sidebar-text">{SENTENCE[state][side] || SENTENCE[state].admin}</p>
      </div>
      <ol className="grid grid-cols-3 gap-2">
        {stops.map((s, i) => {
          const done = i < reached;
          const current = state === 'held' && i === 1;
          return (
            <li key={s.label} className="flex min-w-0 flex-col gap-2">
              {/* Each reached stop fills in turn, so the bar reads as money moving to where it is now. */}
              <span aria-hidden="true" className="h-1 overflow-hidden rounded-full bg-sidebar-2">
                {(done || current) && <span key={state} style={{ animationDelay: `${150 + i * 180}ms` }} className={`block h-full origin-left animate-fill rounded-full ${current ? 'bg-brand' : 'bg-white/70'}`} />}
              </span>
              <span className={`flex items-center gap-1.5 text-xs font-semibold ${current ? 'text-brand' : done ? 'text-white' : 'text-sidebar-muted'}`}>
                <Icon name={s.icon} className="h-3.5 w-3.5" />{s.label}
                <span className="sr-only">{current ? ' (now)' : done ? ' (done)' : ' (not yet)'}</span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
