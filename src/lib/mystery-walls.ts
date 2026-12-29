/** The page of a mystery begins on a wall in the colour its poster has at the edge (mystery-posters/<slug>.html). */
export const MYSTERY_WALLS: Record<string, string> = {
  toda: '#f1e7cf',
  kanransha: '#17171f',
  ebi: '#a8321f',
  jitensha: '#cfe6d6',
  hachiji: '#3a2351',
  bucho: '#1b3d7f',
  funa: '#42a2ba',
  tokei: '#f4e3bc',
  tebukuro: '#204742',
  yukidaruma: '#fde0d6',
  'saigo-no-juji': '#344b49',
  'shimaiyu-no-yoru': '#4a3e42',
};
/** For one whose colour has not been written down yet. */
export const mysteryWall = (slug: string): string => MYSTERY_WALLS[slug] ?? '#2b2e37';
