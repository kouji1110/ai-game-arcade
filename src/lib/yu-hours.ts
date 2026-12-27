/** 熱すぎる温泉 (machi-yu.ts): when its water is fit to be in. Apart, because the pages' scripts and the guide need only this. */
export const YU_TIMES: readonly (readonly [number, number])[] = [[6, 40], [14, 40], [21, 20]];
/** Minutes. */
export const YU_LEN = 10;
/** Whether one can get in at this minute of the day (Japan time). */
export const yuOpen = (hour: number, minute: number): boolean => YU_TIMES.some(([h, m]) => hour === h && minute >= m && minute < m + YU_LEN);
