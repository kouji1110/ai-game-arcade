import { TRICKS } from './damashie/list';
import { EXPERIMENTS } from './lab/list';
import { publishedTools } from './tools';
import { publishedCases } from '../data/uso';
import { ITEMS } from './zukan/items';
import { SEA } from './zukan/umi';
import { MICRO } from './zukan/mikuro';
import { KNOTS } from './zukan/musubi';

/** Everything on the site that can be opened and enjoyed by itself. The home page, the log and the about page all say this number, so it is added up in one place. */
export const countWorks = (n: { games: number; stories: number; mysteries: number; artworks: number }): number =>
  n.games + n.stories + n.mysteries + n.artworks + publishedCases().length + publishedTools().length + EXPERIMENTS.length + ITEMS.length + SEA.length + MICRO.length + KNOTS.length + 2 /* 図鑑「時間」, one garden, and 「穴」, one hole */ + TRICKS.length;
