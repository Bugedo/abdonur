'use client';

import type { OrderStatus } from '@/types';
import { useNow } from '@/components/admin/useNow';

function format(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const mm = String(m).padStart(2, '0');
  const ss = String(s).padStart(2, '0');
  return h > 0 ? `${h}:${mm}:${ss}` : `${mm}:${ss}`;
}

/** New orders: <5 min neutral, 5-10 amber, >10 red. Others use looser thresholds. */
function tone(status: OrderStatus, ms: number): 'neutral' | 'amber' | 'red' {
  const min = ms / 60000;
  const [amber, red] = status === 'new' ? [5, 10] : [20, 40];
  if (min < amber) return 'neutral';
  if (min < red) return 'amber';
  return 'red';
}

const TONE_CLASSES = {
  neutral: 'border-stone-500 bg-surface-700 text-stone-100',
  amber: 'border-amber-400 bg-amber-900/50 text-amber-200',
  red: 'border-red-400 bg-red-900/60 text-red-100',
};

export default function OrderTimer({ createdAt, status }: { createdAt: string; status: OrderStatus }) {
  const now = useNow();
  if (!now) return null;
  const ms = now - new Date(createdAt).getTime();
  const t = tone(status, ms);
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-base font-extrabold tabular-nums ${TONE_CLASSES[t]}`}
      aria-label={`Hace ${Math.floor(ms / 60000)} minutos`}
    >
      <span aria-hidden>⏱</span>
      {format(ms)}
      {t === 'red' && <span className="text-xs font-bold uppercase">Demorado</span>}
      {t === 'amber' && <span className="text-xs font-bold uppercase">Atender</span>}
    </span>
  );
}
