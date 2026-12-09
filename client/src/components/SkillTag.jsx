import { Check, AlertTriangle, X } from 'lucide-react';

export default function SkillTag({ label, variant = 'default' }) {
  if (variant === 'verified') {
    return (
      <span className="tag tag-verified">
        <Check size={12} aria-hidden="true" />
        {label}
      </span>
    );
  }
  if (variant === 'high' || variant === 'missing') {
    return (
      <span className="tag tag-high">
        {variant === 'missing' && <X size={12} aria-hidden="true" />}
        {label}
      </span>
    );
  }
  if (variant === 'medium' || variant === 'partial') {
    return (
      <span className="tag tag-medium">
        {variant === 'partial' && <AlertTriangle size={12} aria-hidden="true" />}
        {label}
      </span>
    );
  }
  return <span className="tag">{label}</span>;
}
