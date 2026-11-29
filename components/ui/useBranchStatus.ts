'use client';

import { useEffect, useState } from 'react';
import { getEffectiveBranchStatus, type BranchManualStatus, type EffectiveBranchStatus } from '@/lib/branchOpenStatus';

export interface BranchStatusInput {
  openingHours: string;
  manualStatus?: BranchManualStatus | null;
  manualStatusUntil?: string | null;
}

/** Effective open/closed status (schedule + manual override), null until hydrated. */
export function useBranchStatus({ openingHours, manualStatus, manualStatusUntil }: BranchStatusInput) {
  const [status, setStatus] = useState<EffectiveBranchStatus | null>(null);

  useEffect(() => {
    const compute = () =>
      setStatus(
        getEffectiveBranchStatus({
          opening_hours: openingHours,
          manual_status: manualStatus,
          manual_status_until: manualStatusUntil,
        })
      );
    compute();
    const interval = setInterval(compute, 60_000);
    return () => clearInterval(interval);
  }, [openingHours, manualStatus, manualStatusUntil]);

  return status;
}
