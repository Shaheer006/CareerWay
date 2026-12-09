const MAP = {
  Saved: { cls: 'tag', label: 'Saved' },
  Applied: { cls: 'tag tag-applied', label: 'Applied' },
  Interview: { cls: 'tag tag-interview', label: 'Interview' },
  Offer: { cls: 'tag tag-offer', label: 'Offer' },
  Rejected: { cls: 'tag tag-rejected', label: 'Rejected' },
  Withdrawn: { cls: 'tag', label: 'Withdrawn' },
  claimed: { cls: 'tag tag-pending', label: 'Claimed' },
  submitted: { cls: 'tag tag-pending', label: 'Pending' },
  under_review: { cls: 'tag tag-pending', label: 'Under review' },
  approved: { cls: 'tag tag-approved', label: 'Approved' },
  changes_requested: { cls: 'tag', label: 'Needs changes' },
  expired: { cls: 'tag tag-rejected', label: 'Expired' },
  Active: { cls: 'tag tag-active', label: 'Active' },
  Draft: { cls: 'tag', label: 'Draft' },
};

export default function StatusBadge({ status }) {
  const entry = MAP[status] || { cls: 'tag', label: status };
  return <span className={entry.cls}>{entry.label}</span>;
}
