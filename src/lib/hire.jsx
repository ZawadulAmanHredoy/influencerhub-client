import { ApiError } from './api';
import { Badge as UiBadge } from '../components/ui';
import { Stars as StarRow } from '../components/icons';

// Hire post and proposal statuses, as each side sees them. Tones are the shared badge tones (purple and white).
export const POST_STATUS = {
  awaiting_payment: { label: 'Deposit not paid', tone: 'warning' },
  open: { label: 'Open', tone: 'success' },
  filled: { label: 'All places hired', tone: 'info' },
  closed: { label: 'Closed', tone: 'neutral' },
  cancelled: { label: 'Deleted', tone: 'neutral' },
};

export const PROPOSAL_STATUS = {
  submitted: { label: 'Sent', tone: 'neutral' },
  shortlisted: { label: 'Shortlisted', tone: 'info' },
  declined: { label: 'Not selected', tone: 'neutral' },
  hired: { label: 'Hired', tone: 'success' },
  withdrawn: { label: 'Withdrawn', tone: 'neutral' },
};

export function Badge({ map, status }) {
  const s = map[status] || { label: status, tone: 'neutral' };
  return <UiBadge tone={s.tone}>{s.label}</UiBadge>;
}

/** The message to show for a failed request, including which contact details were refused. */
export function errorText(err) {
  if (!err) return null;
  if (err instanceof ApiError && Array.isArray(err.details) && err.details.some((d) => d.found)) {
    return err.details.map((d) => d.message).join(' ');
  }
  return err.message;
}

export const isPlanLimit = (err) => err instanceof ApiError && err.details?.code === 'plan_limit';
export const needsPlan = (err) => err instanceof ApiError && err.details?.code === 'plan_required';

export function timeAgo(d) {
  const s = Math.max(0, (Date.now() - new Date(d)) / 1000);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'} ago`;
  if (s < 60) return 'just now';
  if (s < 3600) return plural(Math.round(s / 60), 'minute');
  if (s < 86400) return plural(Math.round(s / 3600), 'hour');
  const days = Math.round(s / 86400);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

export const Stars = ({ rating }) => <StarRow value={rating} />;
