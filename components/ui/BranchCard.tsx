import Link from 'next/link';
import { Branch } from '@/types';
import OpenStatusBadge from '@/components/ui/OpenStatusBadge';

interface BranchCardProps {
  branch: Branch;
  displayName?: string;
}

export default function BranchCard({ branch, displayName }: BranchCardProps) {
  return (
    <Link
      href={`/sucursal/${branch.slug}`}
      className="group block rounded-2xl border border-metallic-500/22 bg-surface-800 p-5 transition-all duration-200 hover:-translate-y-[3px] hover:border-metallic-400/50 hover:shadow-[0_16px_34px_rgba(0,0,0,0.45)] sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <h2 className="font-display text-2xl font-semibold text-white sm:text-3xl">
          {displayName ?? branch.name}
        </h2>
        <div className="mt-1 flex-shrink-0">
          <OpenStatusBadge
            openingHours={branch.opening_hours}
            manualStatus={branch.manual_status}
            manualStatusUntil={branch.manual_status_until}
          />
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="mt-0.5 flex-shrink-0 text-metallic-400"
        >
          <path d="M12 22s7-7.58 7-13a7 7 0 1 0-14 0c0 5.42 7 13 7 13z" />
          <circle cx="12" cy="9" r="2.5" />
        </svg>
        <p className="text-[13px] leading-snug text-stone-400">{branch.address}</p>
      </div>

      <div className="mt-1.5 flex items-start gap-2">
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="mt-0.5 flex-shrink-0 text-metallic-400"
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </svg>
        <p className="text-xs leading-snug text-stone-500">{branch.opening_hours}</p>
      </div>

      <div className="mt-4 flex items-center justify-end">
        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-metallic-300 transition-colors duration-150 group-hover:text-metallic-200">
          Ver menú
          <svg
            width="14"
            height="14"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="transition-transform duration-150 group-hover:translate-x-1"
          >
            <path d="M5 12h14M13 6l6 6-6 6" />
          </svg>
        </span>
      </div>
    </Link>
  );
}
