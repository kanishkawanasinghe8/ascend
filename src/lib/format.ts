import { CURRENCY, TIMEZONE } from "./config";

/** Today's calendar date (YYYY-MM-DD) in the app's time zone, not the server's. */
export function today(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: TIMEZONE, year: "numeric", month: "2-digit", day: "2-digit",
  }).format(now);
}

export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function monthStart(date: string) {
  return `${date.slice(0, 7)}-01`;
}

export function shortDate(date: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));
}

export function num(value: number, digits = 0) {
  return new Intl.NumberFormat("en-US", { maximumFractionDigits: digits }).format(value);
}

export function money(value: number) {
  return new Intl.NumberFormat("en-US", {
    style: "currency", currency: CURRENCY, maximumFractionDigits: 0,
  }).format(value);
}

export const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
