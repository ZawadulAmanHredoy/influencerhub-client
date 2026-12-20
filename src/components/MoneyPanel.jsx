import { Link } from 'react-router';
import { Icon } from './icons';
import { CountUp, useSpotlight } from './motion';
import { formatBDT } from '../lib/format';

/** An amount counts up when given as a number (amount); text (value) is shown as it is. */
const show = (x) => (typeof x.amount === 'number' ? <CountUp value={x.amount} format={formatBDT} /> : x.value);

/**
 * The money panel used on dashboards: one lead amount, then a few ledger rows, on the purple panel or (light) a white card.
 * A footer (CardFooterLink) sits at the bottom when the panel is stretched to match a card beside it.
 * Same material as the order page's money trail, so money always reads the same way.
 */
export default function MoneyPanel({ title, icon = 'lock', lead, rows = [], footer, light = false }) {
  const spot = useSpotlight();
  // light: a white card with the amounts in deep purple (the Earnings page); otherwise the purple panel.
  const c = light
    ? { box: 'card spotlight text-ink', title: 'text-ink-2', icon: 'text-brand-fg', lead: 'text-brand-fg', hint: 'text-muted', line: 'border-line', label: 'text-ink', sub: 'text-muted', amount: 'text-brand-fg', hover: 'hover:bg-surface-2' }
    : { box: 'on-dark spotlight-light rounded-2xl bg-sidebar text-white', title: 'text-sidebar-text', icon: 'text-brand', lead: 'text-brand', hint: 'text-sidebar-text', line: 'border-sidebar-line', label: 'text-white', sub: 'text-sidebar-muted', amount: '', hover: 'hover:bg-sidebar-2' };
  return (
    <section aria-label={title} onPointerMove={spot} className={`${c.box} flex min-w-0 flex-col gap-5 p-[clamp(1.125rem,3vw,1.75rem)]`}>
      <div>
        <p className={`flex items-center gap-2 text-sm font-semibold ${c.title}`}><Icon name={icon} className={`h-5 w-5 ${c.icon}`} />{title}</p>
        <p className={`mt-3 font-display text-[clamp(2.25rem,1.6rem+2.4vw,3.25rem)] leading-none font-extrabold tracking-[-0.03em] tabular-nums ${c.lead}`}>{show(lead)}</p>
        {lead.hint && <p className={`mt-2 text-sm ${c.hint}`}>{lead.hint}</p>}
      </div>
      {rows.length > 0 && (
        <ul className={`flex flex-col border-t ${c.line}`}>
          {rows.map((r) => {
            const inner = (
              <>
                <span className="min-w-0 flex-1"><span className={`block text-sm ${c.label}`}>{r.label}</span>{r.hint && <span className={`block text-xs ${c.sub}`}>{r.hint}</span>}</span>
                <span className={`font-display text-lg font-bold tabular-nums ${c.amount}`}>{show(r)}</span>
                {r.to && <Icon name="chevronRight" className={`h-4 w-4 ${c.sub}`} />}
              </>
            );
            return (
              <li key={r.label} className={`border-b last:border-0 ${c.line}`}>
                {r.to
                  ? <Link to={r.to} className={`-mx-2 flex min-h-14 items-center gap-3 rounded-xl px-2 py-2 transition ${c.hover}`}>{inner}</Link>
                  : <div className="flex min-h-14 items-center gap-3 py-2">{inner}</div>}
              </li>
            );
          })}
        </ul>
      )}
      {footer}
    </section>
  );
}
