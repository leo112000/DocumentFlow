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
    bg: '#F8FAFC',
    text: '#475569',
    border: '#E2E8F0',
    dot: '#94A3B8',
  },
  inProgress: {
    bg: '#F0F9FF',
    text: '#0284C7',
    border: '#BAE6FD',
    dot: '#0EA5E9',
  },
  approved: {
    bg: '#ECFDF5',
    text: '#059669',
    border: '#A7F3D0',
    dot: '#10B981',
  },
  returned: {
    bg: '#FFFBEB',
    text: '#D97706',
    border: '#FDE68A',
    dot: '#F59E0B',
  },
  rejected: {
    bg: '#FEF2F2',
    text: '#DC2626',
    border: '#FECACA',
    dot: '#EF4444',
  },
  delegated: {
    bg: '#F0F9FF',
    text: '#0369A1',
    border: '#BAE6FD',
    dot: '#0284C7',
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
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 ${className}`}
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
