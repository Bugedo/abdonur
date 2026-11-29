// Spanish weekday abbreviations → JS getDay() (0=Sun, 1=Mon, …, 6=Sat)
const dayMap: Record<string, number> = {
  dom: 0,
  lun: 1,
  mar: 2,
  mié: 3,
  mie: 3,
  jue: 4,
  vie: 5,
  sáb: 6,
  sab: 6,
};

export function getArgentinaNowParts(now: Date = new Date()) {
  const formatter = new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });

  const parts = formatter.formatToParts(now);
  const weekday = parts.find((part) => part.type === 'weekday')?.value?.toLowerCase() ?? '';
  const hour = Number(parts.find((part) => part.type === 'hour')?.value ?? '0');
  const minute = Number(parts.find((part) => part.type === 'minute')?.value ?? '0');
  const dayKey = weekday.replace('.', '').slice(0, 3);
  const day = dayMap[dayKey];

  return {
    day: day ?? 0,
    minutes: hour * 60 + minute,
  };
}

export function isWithinMinuteRange(currentMinutes: number, openMinutes: number, closeMinutes: number) {
  // Overnight range that crosses midnight.
  if (closeMinutes < openMinutes) {
    return currentMinutes >= openMinutes || currentMinutes < closeMinutes;
  }
  return currentMinutes >= openMinutes && currentMinutes < closeMinutes;
}

function parseTimeToMinutes(value: string) {
  const match = value.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (Number.isNaN(hours) || Number.isNaN(minutes)) return null;
  return hours * 60 + minutes;
}

function isOpenWithDayRange(openingHours: string, currentDay: number, currentMinutes: number) {
  const match = openingHours.match(/^(\w+)\s+a\s+(\w+)\s+(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})$/i);
  if (!match) return null;

  const [, dayStart, dayEnd, openTime, closeTime] = match;
  const dayStartNum = dayMap[dayStart.toLowerCase()];
  const dayEndNum = dayMap[dayEnd.toLowerCase()];
  const openMinutes = parseTimeToMinutes(openTime);
  const closeMinutes = parseTimeToMinutes(closeTime);
  if (dayStartNum === undefined || dayEndNum === undefined || openMinutes === null || closeMinutes === null) {
    return false;
  }

  let isDayInRange = false;
  if (dayStartNum <= dayEndNum) {
    isDayInRange = currentDay >= dayStartNum && currentDay <= dayEndNum;
  } else {
    isDayInRange = currentDay >= dayStartNum || currentDay <= dayEndNum;
  }
  if (!isDayInRange) return false;

  return isWithinMinuteRange(currentMinutes, openMinutes, closeMinutes);
}

function isOpenWithTimeWindows(openingHours: string, currentMinutes: number) {
  // Example: "11:30 a 14:30 | 19:30 a 23:30 hs"
  const cleaned = openingHours.toLowerCase().replace(/\bhs\b/g, '').trim();
  const windows = cleaned
    .split('|')
    .map((segment) => segment.trim())
    .filter(Boolean);
  if (windows.length === 0) return null;

  const ranges = windows
    .map((segment) => {
      const match = segment.match(/^(\d{1,2}:\d{2})\s*a\s*(\d{1,2}:\d{2})$/i);
      if (!match) return null;
      const openMinutes = parseTimeToMinutes(match[1]);
      const closeMinutes = parseTimeToMinutes(match[2]);
      if (openMinutes === null || closeMinutes === null) return null;
      return { openMinutes, closeMinutes };
    })
    .filter((range): range is { openMinutes: number; closeMinutes: number } => Boolean(range));

  if (ranges.length === 0) return false;
  return ranges.some((range) => isWithinMinuteRange(currentMinutes, range.openMinutes, range.closeMinutes));
}

/** Pure open check for a given Argentina weekday + minutes-since-midnight. */
export function isBranchOpenAt(
  openingHours: string,
  currentDay: number,
  currentMinutes: number
): boolean {
  try {
    const byDayRange = isOpenWithDayRange(openingHours, currentDay, currentMinutes);
    if (byDayRange !== null) return byDayRange;

    const byWindows = isOpenWithTimeWindows(openingHours, currentMinutes);
    if (byWindows !== null) return byWindows;

    return false;
  } catch {
    return false;
  }
}

export function isBranchOpenNow(openingHours: string, now: Date = new Date()): boolean {
  const { day, minutes } = getArgentinaNowParts(now);
  return isBranchOpenAt(openingHours, day, minutes);
}

export type BranchManualStatus = 'auto' | 'open' | 'closed';

export interface EffectiveBranchStatus {
  isOpen: boolean;
  source: 'schedule' | 'manual';
  manualStatus: BranchManualStatus;
  manualUntil: string | null;
  scheduleOpen: boolean;
}

/**
 * Combines the automatic schedule with the manual override set by admins.
 * An override with an expired `manual_status_until` falls back to 'auto'.
 */
export function getEffectiveBranchStatus(
  branch: {
    opening_hours: string;
    manual_status?: BranchManualStatus | null;
    manual_status_until?: string | null;
  },
  now: Date = new Date()
): EffectiveBranchStatus {
  const scheduleOpen = isBranchOpenNow(branch.opening_hours, now);
  const rawStatus: BranchManualStatus =
    branch.manual_status === 'open' || branch.manual_status === 'closed' ? branch.manual_status : 'auto';
  const untilMs = branch.manual_status_until ? new Date(branch.manual_status_until).getTime() : null;
  const expired = untilMs !== null && !Number.isNaN(untilMs) && untilMs <= now.getTime();

  if (rawStatus === 'auto' || expired) {
    return { isOpen: scheduleOpen, source: 'schedule', manualStatus: 'auto', manualUntil: null, scheduleOpen };
  }

  return {
    isOpen: rawStatus === 'open',
    source: 'manual',
    manualStatus: rawStatus,
    manualUntil: branch.manual_status_until ?? null,
    scheduleOpen,
  };
}

function formatArgentinaTime(iso: string): string {
  return new Intl.DateTimeFormat('es-AR', {
    timeZone: 'America/Argentina/Buenos_Aires',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso));
}

export function getBranchClosedCustomerMessage(
  openingHours: string,
  status?: Pick<EffectiveBranchStatus, 'source' | 'manualStatus' | 'manualUntil'>
): string {
  if (status?.source === 'manual' && status.manualStatus === 'closed') {
    const reopen = status.manualUntil ? ` y vuelve a abrir a las ${formatArgentinaTime(status.manualUntil)}` : '';
    return `Cerrado momentáneamente${reopen}. Podés armar el pedido y enviarlo al abrir.`;
  }
  return `El local está cerrado. Podés armar el pedido y enviarlo al abrir. Horario: ${openingHours}`;
}
