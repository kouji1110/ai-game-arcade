/** The town's time. Apart from schedule.ts, so that a picture of the town does not bring the whole programme along. */
export const JST = 9 * 3600;
export type Sky = 'clear' | 'cloud' | 'rain' | 'snow' | 'fog' | 'wind';

interface JstTime {
  ymd: string;
  month: number;
  date: number;
  hour: number;
  minute: number;
  day: number;
}
export function jst(sec: number): JstTime {
  const d = new Date((sec + JST) * 1000);
  return {
    ymd: d.toISOString().slice(0, 10),
    month: d.getUTCMonth() + 1,
    date: d.getUTCDate(),
    hour: d.getUTCHours(),
    minute: d.getUTCMinutes(),
    day: Math.floor((sec + JST) / 86400),
  };
}
