'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getEffectiveBranchStatus, type BranchManualStatus } from '@/lib/branchOpenStatus';
import { setBranchStoreStatus } from '@/actions/setBranchStoreStatus';
import BottomSheet from '@/components/admin/BottomSheet';
import { formatClock } from '@/components/admin/orderUi';
import { useNow } from '@/components/admin/useNow';

interface BranchStatusControlProps {
  /** Branches whose status is changed together (merged operator panels). */
  branchIds: string[];
  openingHours: string;
  manualStatus?: BranchManualStatus | null;
  manualUntil?: string | null;
}

interface Option {
  key: string;
  label: string;
  hint: string;
  status: BranchManualStatus;
  minutes?: number;
}

const OPTIONS: Option[] = [
  { key: 'p30', label: 'Pausar 30 min', hint: 'Se reabre solo', status: 'closed', minutes: 30 },
  { key: 'p60', label: 'Pausar 1 hora', hint: 'Se reabre solo', status: 'closed', minutes: 60 },
  { key: 'closed', label: 'Cerrar hasta que lo reabra', hint: 'Queda cerrado hasta que lo cambies', status: 'closed' },
  { key: 'open', label: 'Abrir fuera de horario', hint: 'Recibís pedidos aunque el horario diga cerrado', status: 'open' },
  { key: 'auto', label: 'Volver al horario automático', hint: 'Abre y cierra según el horario', status: 'auto' },
];

export default function BranchStatusControl({
  branchIds,
  openingHours,
  manualStatus,
  manualUntil,
}: BranchStatusControlProps) {
  const router = useRouter();
  const nowMs = useNow();
  const [state, setState] = useState<{ status: BranchManualStatus; until: string | null }>({
    status: manualStatus ?? 'auto',
    until: manualUntil ?? null,
  });
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    setState({ status: manualStatus ?? 'auto', until: manualUntil ?? null });
  }, [manualStatus, manualUntil]);

  const effective = getEffectiveBranchStatus(
    { opening_hours: openingHours, manual_status: state.status, manual_status_until: state.until },
    new Date(nowMs || Date.now())
  );

  let subtitle: string;
  if (effective.source === 'schedule') {
    subtitle = effective.isOpen ? 'Según horario' : 'Fuera de horario';
  } else if (effective.isOpen) {
    subtitle = effective.manualUntil
      ? `Hasta ${formatClock(effective.manualUntil)}`
      : 'Sin hora de fin';
  } else {
    subtitle = effective.manualUntil
      ? `Hasta ${formatClock(effective.manualUntil)}`
      : 'Sin hora de fin';
  }

  const closedIndefinitely =
    effective.source === 'manual' && !effective.isOpen && !effective.manualUntil;

  async function apply(option: Option) {
    setBusy(true);
    setError('');
    const untilIso = option.minutes ? new Date(Date.now() + option.minutes * 60000).toISOString() : null;
    let failure = '';
    for (const branchId of branchIds) {
      const result = await setBranchStoreStatus({ branchId, status: option.status, untilIso });
      if (!result.ok) {
        failure = result.error || 'No se pudo cambiar el estado.';
        break;
      }
    }
    if (failure) {
      setError(failure);
      setBusy(false);
      // Some branches may have changed already: resync from the server.
      router.refresh();
      return;
    }
    setState({ status: option.status, until: untilIso });
    setBusy(false);
    setOpen(false);
    router.refresh();
  }

  const pillClasses = effective.isOpen
    ? 'bg-emerald-700 border-emerald-400 hover:bg-emerald-600'
    : 'bg-red-700 border-red-400 hover:bg-red-600';

  return (
    <div className="min-w-0 flex-1">
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        className={`flex min-h-14 w-full touch-manipulation items-center gap-3 rounded-xl border-2 px-4 text-left text-white transition active:scale-95 ${pillClasses}`}
      >
        <span aria-hidden className="text-xl">
          {effective.isOpen ? '🟢' : '⏸'}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-lg font-extrabold leading-tight">
            {effective.isOpen ? 'Abierto' : 'Cerrado'}
          </span>
          <span className="block text-sm leading-tight text-white/90">{subtitle}</span>
        </span>
        <span aria-hidden className="text-sm font-bold">
          Cambiar ▾
        </span>
      </button>

      {closedIndefinitely && (
        <div
          role="alert"
          className="mt-2 flex items-center justify-between gap-3 rounded-lg border-2 border-red-400 bg-red-900 px-3 py-2 text-base font-bold text-white"
        >
          <span>⚠ Local cerrado a mano: no está recibiendo pedidos.</span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void apply(OPTIONS[4])}
            className="min-h-11 shrink-0 touch-manipulation rounded-lg bg-white px-3 text-sm font-extrabold text-red-900 active:scale-95"
          >
            Reabrir
          </button>
        </div>
      )}

      <BottomSheet open={open} onClose={() => !busy && setOpen(false)} title="Estado del local">
        <div className="space-y-2">
          {OPTIONS.map((option) => {
            const current =
              (option.status === 'auto' && state.status === 'auto') ||
              (option.key === 'closed' && state.status === 'closed' && !state.until) ||
              (option.key === 'open' && state.status === 'open');
            return (
              <button
                key={option.key}
                type="button"
                disabled={busy}
                onClick={() => void apply(option)}
                className={`flex min-h-14 w-full touch-manipulation items-center justify-between gap-3 rounded-xl border px-4 py-2 text-left transition active:scale-95 disabled:opacity-50 ${
                  current
                    ? 'border-metallic-400 bg-metallic-400/15'
                    : 'border-surface-500 bg-surface-700 hover:bg-surface-600'
                }`}
              >
                <span>
                  <span className="block text-base font-bold text-white">{option.label}</span>
                  <span className="block text-sm text-stone-300">{option.hint}</span>
                </span>
                {current && <span className="text-sm font-bold text-metallic-300">✓ Actual</span>}
              </button>
            );
          })}
        </div>
        {error && (
          <p role="alert" className="mt-3 text-base font-semibold text-red-300">
            {error}
          </p>
        )}
      </BottomSheet>
    </div>
  );
}
