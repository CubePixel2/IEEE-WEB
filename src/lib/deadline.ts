export type DeadlineStatus = "upcoming" | "ending-soon" | "expired" | "none";

export interface DeadlineCountdown {
  status: DeadlineStatus;
  /** True when the deadline is in the future and less than 3 days away. */
  isUrgent: boolean;
  /** Epoch milliseconds of the target deadline, or null when absent/invalid. */
  targetMs: number | null;
  remainingMs: number;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  /** Concise card pill text: "12 days left", "Ends tomorrow", "Ending in 8 hours", "Expired". */
  label: string;
  /** Human-readable status chip: "Upcoming", "Ending Soon", or "Expired". */
  statusLabel: string;
}

const MS_SECOND = 1000;
const MS_MINUTE = 60 * MS_SECOND;
const MS_HOUR = 60 * MS_MINUTE;
const MS_DAY = 24 * MS_HOUR;

export const URGENT_THRESHOLD_MS = 3 * MS_DAY;
export const ENDING_SOON_THRESHOLD_MS = 7 * MS_DAY;

const IST_OFFSET_MS = 5.5 * MS_HOUR;

function getIstCalendarDayKey(ms: number): string {
  const istDate = new Date(ms + IST_OFFSET_MS);
  const y = istDate.getUTCFullYear();
  const m = String(istDate.getUTCMonth() + 1).padStart(2, "0");
  const d = String(istDate.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDeadlineTimestamp(
  deadline: string | null | undefined
): number | null {
  if (!deadline) return null;
  const trimmed = deadline.trim();
  if (!trimmed) return null;
  // Date-only values (YYYY-MM-DD) close at end-of-day IST.
  const iso = trimmed.includes("T") ? trimmed : `${trimmed}T23:59:59+05:30`;
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? null : parsed;
}

export function getDeadlineCountdown(
  deadline: string | null | undefined,
  nowMs: number = Date.now()
): DeadlineCountdown {
  const targetMs = parseDeadlineTimestamp(deadline);

  if (targetMs === null) {
    return {
      status: "none",
      isUrgent: false,
      targetMs: null,
      remainingMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      label: "",
      statusLabel: "",
    };
  }

  const remainingMs = targetMs - nowMs;

  if (remainingMs <= 0) {
    return {
      status: "expired",
      isUrgent: false,
      targetMs,
      remainingMs: 0,
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      label: "Expired",
      statusLabel: "Expired",
    };
  }

  const days = Math.floor(remainingMs / MS_DAY);
  const hours = Math.floor((remainingMs % MS_DAY) / MS_HOUR);
  const minutes = Math.floor((remainingMs % MS_HOUR) / MS_MINUTE);
  const seconds = Math.floor((remainingMs % MS_MINUTE) / MS_SECOND);

  const isUrgent = remainingMs < URGENT_THRESHOLD_MS;
  const status: DeadlineStatus =
    remainingMs <= ENDING_SOON_THRESHOLD_MS ? "ending-soon" : "upcoming";
  const statusLabel = status === "ending-soon" ? "Ending Soon" : "Upcoming";

  // Check if deadline falls on tomorrow's calendar date in IST.
  const tomorrowKey = getIstCalendarDayKey(nowMs + MS_DAY);
  const targetKey = getIstCalendarDayKey(targetMs);

  let label: string;
  if (remainingMs < MS_MINUTE) {
    label = "Ending in < 1 min";
  } else if (remainingMs < MS_HOUR) {
    const mins = Math.max(1, Math.ceil(remainingMs / MS_MINUTE));
    label = mins === 1 ? "Ending in 1 min" : `Ending in ${mins} mins`;
  } else if (remainingMs < MS_DAY) {
    const hrs = Math.max(1, Math.floor(remainingMs / MS_HOUR));
    label = hrs === 1 ? "Ending in 1 hour" : `Ending in ${hrs} hours`;
  } else if (targetKey === tomorrowKey || (days === 1 && remainingMs < 2 * MS_DAY)) {
    label = "Ends tomorrow";
  } else {
    const roundedDays = Math.ceil(remainingMs / MS_DAY);
    label = roundedDays === 1 ? "1 day left" : `${roundedDays} days left`;
  }

  return {
    status,
    isUrgent,
    targetMs,
    remainingMs,
    days,
    hours,
    minutes,
    seconds,
    label,
    statusLabel,
  };
}
