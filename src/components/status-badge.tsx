'use client';

import { Badge } from '@/components/ui/badge';
import { useTheme } from '@/lib/theme-provider';

type StatusType = 'draft' | 'ready' | 'generating' | 'completed';

function getStatusConfig(status: StatusType, theme: string) {
  const isDark = theme === 'dark';

  const configs: Record<StatusType, { label: string; className: string }> = {
    draft: {
      label: 'Draft',
      className: isDark
        ? 'bg-zinc-500/20 text-zinc-400 border-zinc-500/30'
        : 'bg-gray-500/10 text-gray-500 border-gray-500/30',
    },
    ready: {
      label: 'Ready',
      className: isDark
        ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/30'
        : 'bg-blue-500/10 text-blue-600 border-blue-500/30',
    },
    generating: {
      label: 'Generating',
      className: 'bg-yellow-500/20 text-yellow-400 border-yellow-500/30 animate-pulse',
    },
    completed: {
      label: 'Completed',
      className: isDark
        ? 'bg-teal-500/20 text-teal-400 border-teal-500/30'
        : 'bg-blue-500/15 text-blue-500 border-blue-500/30',
    },
  };

  return configs[status] || configs.draft;
}

interface StatusBadgeProps {
  status: StatusType;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const { theme } = useTheme();
  const config = getStatusConfig(status, theme);

  return (
    <Badge variant="outline" className={`text-[10px] font-medium ${config.className}`}>
      {config.label}
    </Badge>
  );
}
