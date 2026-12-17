// Business-hours rules for the Gorgias phone control. No I/O; used by server and browser.

export const TIMEZONE = "America/Chicago"; // CST/CDT
export const DEFAULT_HOURS = { from_time: "08:00", to_time: "17:30" };
export const CLOSED_HOURS = { from_time: "08:00", to_time: "08:01" };
export const DEFAULT_DAYS = "1,2,3,4,5"; // Gorgias: Monday=1 ... Sunday=7
export const AFTER_HOURS_ERROR =
  "The phones cannot be switched on, after normal business hours using this system.";

export type ScheduleEntry = { days: string | (string | number)[]; from_time: string; to_time: string };
type Hours = { from_time: string; to_time: string };

const WEEKDAYS: Record<string, number> = { Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6, Sun: 7 };

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

// Day of week (Mon=1) and minutes since midnight for `date` in `timeZone`.
export function localTime(date: Date, timeZone: string) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone,
      weekday: "short",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(date)
      .map((p) => [p.type, p.value]),
  );
  return { day: WEEKDAYS[parts.weekday], minutes: Number(parts.hour) * 60 + Number(parts.minute) };
}

const inRange = (minutes: number, { from_time, to_time }: Hours) => {
  const from = toMinutes(from_time);
  const to = to_time === "00:00" ? 24 * 60 : toMinutes(to_time); // 00:00 = midnight
  return minutes >= from && minutes < to;
};

const daysOf = (entry: ScheduleEntry) =>
  (Array.isArray(entry.days) ? entry.days : String(entry.days).split(",")).map((d) =>
    Number(String(d).trim()),
  );

export function isWithinSchedule(schedule: ScheduleEntry[], timeZone: string, date = new Date()) {
  const { day, minutes } = localTime(date, timeZone || TIMEZONE);
  return (schedule || []).some((entry) => daysOf(entry).includes(day) && inRange(minutes, entry));
}

// Time-of-day check against the default hours (8:00 AM to 5:30 PM Central).
export function isWithinDefaultHours(date = new Date()) {
  return inRange(localTime(date, TIMEZONE).minutes, DEFAULT_HOURS);
}

// Keep whichever days the account already uses, swap in the new times.
export function buildSchedule(current: ScheduleEntry[] | undefined, hours: Hours): ScheduleEntry[] {
  const days = [...new Set((current || []).flatMap(daysOf))].filter(Boolean).sort((a, b) => a - b);
  return [{ days: days.length ? days.join(",") : DEFAULT_DAYS, ...hours }];
}
