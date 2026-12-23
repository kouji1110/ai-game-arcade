/** Calendar files: apart from bangumi.ts, which knows the whole radio programme (40KB). */
import type { Show } from './bangumi';

export const midnight = (ymd: string) => Date.parse(`${ymd}T00:00:00+09:00`) / 1000;

/** One timed event for the visitor's own calendar, with a reminder when it begins. */
export function icsOf(ymd: string, show: Show, site: string, stamp: number): string {
  const utc = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '');
  const start = midnight(ymd) * 1000 + show.min * 60_000;
  const text = (s: string) => s.replace(/[\\;,]/g, (c) => `\\${c}`).replace(/\n/g, '\\n');
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//ai.degucha.com//bangumi//JA', 'BEGIN:VEVENT',
    `UID:bangumi-${ymd}-${show.min}-${show.ch}@ai.degucha.com`, `DTSTAMP:${utc(stamp)}`,
    `DTSTART:${utc(start)}`, `DTEND:${utc(start + Math.min(show.len, 30) * 60_000)}`,
    `SUMMARY:${text(show.title)}`, ...(show.note ? [`DESCRIPTION:${text(show.note)}`] : []), `URL:${new URL(show.href ?? '/', site).href}`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${text(show.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
