import type { Film } from './engine';

/** One film at a time for the pages that play them: all of them together weigh a hundred kilobytes. */
export const LOAD: Readonly<Record<string, () => Promise<Film>>> = {
  'aminata-diallo': () => import('./aminata').then((m) => m.aminata),
  'lucia-berti': () => import('./lucia').then((m) => m.lucia),
  'ravi-menon': () => import('./ravi').then((m) => m.ravi),
  'park-minjun': () => import('./minjun').then((m) => m.minjun),
  'gilson-amaral': () => import('./gilson').then((m) => m.gilson),
  'toma-kautu': () => import('./toma').then((m) => m.toma),
  'sevim-arslan': () => import('./sevim').then((m) => m.sevim),
  'wagih-nassar': () => import('./wagih').then((m) => m.wagih),
  'edna-piercey': () => import('./edna').then((m) => m.edna),
  'toribio-condori': () => import('./toribio').then((m) => m.toribio),
  'nguyen-thi-thu': () => import('./thu').then((m) => m.thu),
  'dorjiin-enebish': () => import('./enebish').then((m) => m.enebish),
  'iwanaga-teruyo': () => import('./teruyo').then((m) => m.teruyo),
};
