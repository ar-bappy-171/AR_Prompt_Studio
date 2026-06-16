'use client';

import { Badge } from '@/components/ui/badge';

type StatusType = 'draft' | 'ready' | 'generating' | 'completed';

const statusConfig: Record<StatusType, { label: string; className: string }> = {
  draft: {
    label: 'Draft',
    className: 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30',
  },
  ready: {
    label: 'Ready',
    className: 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30',
  },
  generating: {
    label: 'Generating',
    className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30 animate-pulse',
  },
  completed: {
    label: 'Completed',
    className: 'bg-teal-500/20 text-teal-400 border-teal-500/30',
  },
};

interface StatusBadgeProps {
  status: StatusType;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const config = statusConfig[status] || statusConfig.draft;

  return (
    <Badge variant="outline" className={`text-[10px] font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}
