import React from 'react';
import { DocumentStatus } from '@/lib/enum';

export type StatusTone =
  | 'draft'
  | 'inProgress'
  | 'approved'
  | 'returned'
  | 'rejected'
  | 'delegated';

const TONE_STYLES: Record<StatusTone, { bg: string; text: string; border: string; dot: string }> = {
  draft: {
    bg: '#F5F5F4',
    text: '#57534E',
    border: '#E7E5E4',
    dot: '#78716C',
  },
  inProgress: {
    bg: '#EFF6FF',
    text: '#1E40AF',
    border: '#DBEAFE',
    dot: '#2563EB',
  },
  approved: {
    bg: '#ECFDF5',
    text: '#065F46',
    border: '#D1FAE5',
    dot: '#059669',
  },
  returned: {
    bg: '#FFFBEB',
    text: '#92400E',
    border: '#FEF3C7',
    dot: '#D97706',
  },
  rejected: {
    bg: '#FEF2F2',
    text: '#991B1B',
    border: '#FEE2E2',
    dot: '#DC2626',
  },
  delegated: {
    bg: '#F0FDFA',
    text: '#115E59',
    border: '#CCFBF1',
    dot: '#0F766E',
  },
};

export const documentStatusToTone = (status: DocumentStatus): StatusTone => {
  switch (status) {
    case DocumentStatus.Draft:
      return 'draft';
    case DocumentStatus.InProgress:
      return 'inProgress';
    case DocumentStatus.Approved:
      return 'approved';
    case DocumentStatus.Returned:
      return 'returned';
    case DocumentStatus.Rejected:
    case DocumentStatus.Cancelled:
      return 'rejected';
    default:
      return 'draft';
  }
};

interface StatusPillProps {
  tone: StatusTone;
  children: React.ReactNode;
  className?: string;
}

export const StatusPill: React.FC<StatusPillProps> = ({ tone, children, className = '' }) => {
  const style = TONE_STYLES[tone];
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 ${className}`}
      style={{
        backgroundColor: style.bg,
        color: style.text,
        border: `1px solid ${style.border}`,
      }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.dot }}
      />
      {children}
    </span>
  );
};

export default StatusPill;
