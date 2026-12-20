import { Badge } from '../components/ui';

// Labels and tones for order statuses, per viewer. Tones map to the design tokens (shades of purple; red for disputes).
export const STATUS = {
  awaiting_payment: { label: 'Awaiting payment', tone: 'neutral' },
  pending_acceptance: { label: 'Waiting for creator', brandLabel: 'Waiting for creator', creatorLabel: 'New request', tone: 'warning' },
  in_progress: { label: 'In progress', tone: 'info' },
  delivered: { label: 'Delivered', brandLabel: 'Needs your approval', creatorLabel: 'Waiting for approval', tone: 'warning' },
  revision_requested: { label: 'Revision requested', tone: 'orange' },
  completed: { label: 'Completed', tone: 'success' },
  declined: { label: 'Declined', tone: 'neutral' },
  expired: { label: 'Expired', tone: 'neutral' },
  cancelled: { label: 'Cancelled', tone: 'neutral' },
  disputed: { label: 'In dispute', tone: 'danger' },
  refunded: { label: 'Refunded', tone: 'neutral' },
};

export function statusLabel(status, side) {
  const s = STATUS[status] || { label: status };
  return (side === 'brand' && s.brandLabel) || (side === 'creator' && s.creatorLabel) || s.label;
}

export function StatusBadge({ status, side }) {
  const s = STATUS[status] || STATUS.cancelled;
  return <Badge tone={s.tone}>{statusLabel(status, side)}</Badge>;
}

export const STEPS = ['Paid', 'Accepted', 'Delivered', 'Approved'];
export function stepIndex(status) {
  return { pending_acceptance: 0, in_progress: 1, revision_requested: 1, delivered: 2, disputed: 2, completed: 3 }[status] ?? -1;
}

export const formatDate = (d) => (d ? new Date(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '');
export const formatDateTime = (d) => (d ? new Date(d).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : '');

export function timeLeft(date) {
  const ms = new Date(date) - Date.now();
  if (ms <= 0) return 'now';
  const h = Math.floor(ms / 3600000);
  if (h >= 48) return `${Math.floor(h / 24)} days`;
  if (h >= 1) return `${h} hours`;
  return `${Math.max(1, Math.floor(ms / 60000))} minutes`;
}

const sameDay = (a, b) => a.toDateString() === b.toDateString();
const time = (d) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

/** Short time for lists: the time today, "Yesterday", or the date. */
export function shortWhen(value) {
  if (!value) return '';
  const d = new Date(value);
  const now = new Date();
  if (sameDay(d, now)) return time(d);
  if (sameDay(d, new Date(now.getTime() - 86400000))) return 'Yesterday';
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(d.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
}

/** Day heading for a chat: Today, Yesterday, or the full date. */
export function dayLabel(value) {
  const d = new Date(value);
  const now = new Date();
  if (sameDay(d, now)) return 'Today';
  if (sameDay(d, new Date(now.getTime() - 86400000))) return 'Yesterday';
  return formatDate(d);
}

export const clockTime = (value) => (value ? time(new Date(value)) : '');
