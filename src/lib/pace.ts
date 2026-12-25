import { jstDay } from './dates';

/** 24 to 31 December 2026: a run every twenty minutes, at the owner's wish. Pages say so only while it is so (they are built several times a day). */
export const isSprint = (now = new Date()): boolean => jstDay(now) < '2027-01-01';
