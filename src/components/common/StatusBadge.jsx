import { AlertCircle, CheckCircle2, Info, ShieldAlert } from 'lucide-react';

export function StatusBadge({ status = 'neutral', children, showIcon = true }) {
  const variantMap = {
    pass: { className: 'rr-badge rr-badge-pass', Icon: CheckCircle2 },
    warn: { className: 'rr-badge rr-badge-warn', Icon: AlertCircle },
    risk: { className: 'rr-badge rr-badge-risk', Icon: ShieldAlert },
    gold: { className: 'rr-badge rr-badge-gold', Icon: Info },
    neutral: { className: 'rr-badge rr-badge-neutral', Icon: Info },
  };

  const { className, Icon } = variantMap[status] || variantMap.neutral;

  return (
    <span className={className}>
      {showIcon && <Icon size={13} strokeWidth={2} />}
      <span>{children}</span>
    </span>
  );
}
