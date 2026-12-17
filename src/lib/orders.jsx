// Labels and colours for order statuses, per viewer.
export const STATUS = {
  awaiting_payment: { label: 'Awaiting payment', bg: '#F1F1F5', fg: '#3D3F4A' },
  pending_acceptance: { label: 'Waiting for creator', brandLabel: 'Waiting for creator', creatorLabel: 'New request', bg: '#FFF6E0', fg: '#7A4E00' },
  in_progress: { label: 'In progress', bg: '#ECE8FF', fg: '#3A22B0' },
  delivered: { label: 'Delivered', brandLabel: 'Needs your approval', creatorLabel: 'Waiting for approval', bg: '#FFF6E0', fg: '#7A4E00' },
  revision_requested: { label: 'Revision requested', bg: '#FFE9DD', fg: '#8A3A14' },
  completed: { label: 'Completed', bg: '#E3F5EC', fg: '#13603F' },
  declined: { label: 'Declined', bg: '#F1F1F5', fg: '#5A5C66' },
  expired: { label: 'Expired', bg: '#F1F1F5', fg: '#5A5C66' },
  cancelled: { label: 'Cancelled', bg: '#F1F1F5', fg: '#5A5C66' },
  disputed: { label: 'In dispute', bg: '#FDECEC', fg: '#B42318' },
  refunded: { label: 'Refunded', bg: '#F1F1F5', fg: '#5A5C66' },
};

export function statusLabel(status, side) {
  const s = STATUS[status] || { label: status };
  return (side === 'brand' && s.brandLabel) || (side === 'creator' && s.creatorLabel) || s.label;
}

export function StatusBadge({ status, side }) {
  const s = STATUS[status] || STATUS.cancelled;
  return (
    <span className="inline-flex rounded-full px-3 py-1 text-sm font-bold" style={{ background: s.bg, color: s.fg }}>
      {statusLabel(status, side)}
    </span>
  );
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
