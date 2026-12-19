import { ApiError } from './api';

// Hire post and proposal statuses, as each side sees them.
export const POST_STATUS = {
  awaiting_payment: { label: 'Deposit not paid', bg: '#FFF6E0', fg: '#7A4E00' },
  open: { label: 'Open', bg: '#E3F5EC', fg: '#13603F' },
  filled: { label: 'All places hired', bg: '#ECE8FF', fg: '#3A22B0' },
  closed: { label: 'Closed', bg: '#F1F1F5', fg: '#5A5C66' },
  cancelled: { label: 'Deleted', bg: '#F1F1F5', fg: '#5A5C66' },
};

export const PROPOSAL_STATUS = {
  submitted: { label: 'Sent', bg: '#F1F1F5', fg: '#3D3F4A' },
  shortlisted: { label: 'Shortlisted', bg: '#ECE8FF', fg: '#3A22B0' },
  declined: { label: 'Not selected', bg: '#F1F1F5', fg: '#5A5C66' },
  hired: { label: 'Hired', bg: '#E3F5EC', fg: '#13603F' },
  withdrawn: { label: 'Withdrawn', bg: '#F1F1F5', fg: '#5A5C66' },
};

export function Badge({ map, status }) {
  const s = map[status] || { label: status, bg: '#F1F1F5', fg: '#3D3F4A' };
  return <span className="inline-flex rounded-full px-3 py-1 text-sm font-bold" style={{ background: s.bg, color: s.fg }}>{s.label}</span>;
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

export const Stars = ({ rating }) => (
  <span className="text-[#B86E00]" aria-label={`${rating} out of 5 stars`}>{'★'.repeat(rating)}<span className="text-[#D5D6DD]">{'★'.repeat(5 - rating)}</span></span>
);
