// Date helpers that work in the browser's local time zone and use
// YYYY-MM-DD strings, which is what the API expects for weekly plans.

const pad = (n: number) => String(n).padStart(2, "0");

export function toISODate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function parseISODate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(value: string, days: number): string {
  const date = parseISODate(value);
  date.setDate(date.getDate() + days);
  return toISODate(date);
}

// Monday of the week that contains `date`.
export function startOfWeek(date: Date = new Date()): string {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const offset = (d.getDay() + 6) % 7; // Sunday (0) -> 6, Monday (1) -> 0
  d.setDate(d.getDate() - offset);
  return toISODate(d);
}

// e.g. "12/14"
export function formatMonthDay(value: string): string {
  const date = parseISODate(value);
  return `${date.getMonth() + 1}/${date.getDate()}`;
}
