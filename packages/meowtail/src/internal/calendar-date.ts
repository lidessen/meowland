/** Gregorian calendar arithmetic in civil dates, independent of the host time zone. */
export type WeekStart = 0 | 1 | 2 | 3 | 4 | 5 | 6;

const monthLengths = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const pad = (number: number) => String(number).padStart(2, "0");

function daysInMonth(year: number, month: number): number {
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return month === 2 && leap ? 29 : monthLengths[month - 1]!;
}

export function validMonth(value: string): boolean {
  return value.length === 7 && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) && !value.startsWith("0000");
}

export function validDate(value: string): boolean {
  if (value.length !== 10 || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !validMonth(monthOf(value)))
    return false;
  const [year, month, day] = value.split("-").map(Number) as [number, number, number];
  return day >= 1 && day <= daysInMonth(year, month);
}

export const monthOf = (date: string) => date.slice(0, 7);
export const dayOf = (date: string) => Number(date.slice(8));

export function localToday(now = new Date()): string {
  return `${String(now.getFullYear()).padStart(4, "0")}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function shiftMonth(value: string, amount: number): string | undefined {
  const index = Number(value.slice(0, 4)) * 12 + Number(value.slice(5, 7)) - 1 + amount;
  const year = Math.floor(index / 12);
  if (year < 1 || year > 9999) return;
  return `${String(year).padStart(4, "0")}-${pad((index % 12) + 1)}`;
}

export function dateInMonth(month: string, day: number): string {
  const limit = daysInMonth(Number(month.slice(0, 4)), Number(month.slice(5)));
  return `${month}-${pad(Math.min(day, limit))}`;
}

export function shiftDate(value: string, amount: number): string | undefined {
  let month = monthOf(value);
  let day = dayOf(value) + amount;
  while (day < 1) {
    const previous = shiftMonth(month, -1);
    if (!previous) return;
    month = previous;
    day += dayOf(dateInMonth(month, 31));
  }
  while (day > dayOf(dateInMonth(month, 31))) {
    day -= dayOf(dateInMonth(month, 31));
    const next = shiftMonth(month, 1);
    if (!next) return;
    month = next;
  }
  return dateInMonth(month, day);
}

export function weekday(date: string): WeekStart {
  const month = Number(date.slice(5, 7));
  const year = Number(date.slice(0, 4)) - (month < 3 ? 1 : 0);
  const offsets = [0, 3, 2, 5, 0, 3, 5, 1, 4, 6, 2, 4];
  return ((year +
    Math.floor(year / 4) -
    Math.floor(year / 100) +
    Math.floor(year / 400) +
    offsets[month - 1]! +
    dayOf(date)) %
    7) as WeekStart;
}

export function monthWeeks(month: string, weekStartsOn: WeekStart): (string | undefined)[][] {
  const first = dateInMonth(month, 1);
  const offset = (weekday(first) - weekStartsOn + 7) % 7;
  const count = Math.ceil((offset + dayOf(dateInMonth(month, 31))) / 7);
  return Array.from({ length: count }, (_, week) =>
    Array.from({ length: 7 }, (_, column) => shiftDate(first, week * 7 + column - offset)),
  );
}
