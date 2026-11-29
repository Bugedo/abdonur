'use client';

import { getBranchClosedCustomerMessage, type EffectiveBranchStatus } from '@/lib/branchOpenStatus';

interface BranchClosedNoticeProps {
  openingHours: string;
  status?: EffectiveBranchStatus | null;
  className?: string;
}

export default function BranchClosedNotice({ openingHours, status, className = '' }: BranchClosedNoticeProps) {
  const manualClosed = status?.source === 'manual' && status.manualStatus === 'closed';
  return (
    <div
      className={`rounded-lg border border-amber-700/50 bg-amber-900/25 px-4 py-3 text-sm text-amber-200 ${className}`}
      role="status"
    >
      {manualClosed ? (
        <>
          <p className="font-semibold text-amber-100">Cerrado momentáneamente</p>
          <p className="mt-1">
            {getBranchClosedCustomerMessage(openingHours, status).replace('Cerrado momentáneamente', 'Local cerrado momentáneamente')}
          </p>
        </>
      ) : (
        <>
          <p className="font-semibold text-amber-100">El local está cerrado</p>
          <p className="mt-1">Podés armar el pedido y enviarlo cuando abra. Horario: {openingHours}</p>
        </>
      )}
    </div>
  );
}
