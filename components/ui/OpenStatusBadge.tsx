'use client';

import type { BranchManualStatus } from '@/lib/branchOpenStatus';
import { useBranchStatus } from '@/components/ui/useBranchStatus';

interface OpenStatusBadgeProps {
  openingHours: string; // e.g. "Lun a Dom 10:00 - 23:00"
  manualStatus?: BranchManualStatus | null;
  manualStatusUntil?: string | null;
}

export default function OpenStatusBadge({ openingHours, manualStatus, manualStatusUntil }: OpenStatusBadgeProps) {
  const status = useBranchStatus({ openingHours, manualStatus, manualStatusUntil });
  const open = status ? status.isOpen : null;

  // Hide badge until hydrated to avoid SSR mismatch
  if (open === null) {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-medium text-stone-500">
        <span className="h-2 w-2 rounded-full bg-stone-500" />
        ...
      </span>
    );
  }

  if (open) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-open-400">
        <span className="h-1.5 w-1.5 rounded-full bg-open-500" />
        Abierto
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 text-xs font-medium text-red-400">
      <span className="h-2 w-2 rounded-full bg-red-500" />
      Cerrado
    </span>
  );
}
