/** 今日の夜: for every day from FIRST (a Monday) on, the number of its road and, as the last sign, how many cars may stop.
 * After 53 weeks they begin again. Written by scripts/jutai-ue-days.mjs. */
import { dailyUe } from './ue.js';

export const FIRST = '2026-12-21';
export const NIGHTS = (
  'kn9 29 2ku5 v15 2al7 3q58 jgzy aj9 97 a9 20g6 4l89 7gb5 aw0y l18 ar6 h5 35v8 1qd9 3g965 8w2y 4b77 15v5 15w5 b08 9r48 3xfp8 7gqy' + ' ' +
  '2vv8 1gd5 5qz7 li9 1gg8 y3b5 3qyy bb9 ln8 1qw5 1qx9 cwv7 j7m5 7h4y 1gq8 16g5 16h5 lw5 76y9 gn25 lzy m08 wc8 m25 bs5 wf8 o375 1rey' + ' ' +
  '2mc9 1m9 by5 bz9 3728 cn68 b7oy c35 1t6 1u7 2205 4ch9 qoc5 j8fy ml9 1787 mn5 mo5 62i7 1cfr5 104ny ch6 mt8 22d5 295 cl8 2vem5 17ky' + ' ' +
  '37q5 2e5 2n68 17o7 1sb8 r9j5 adjy 1se5 2nc5 2m5 cy6 hjb9 ie95 bt9y d28 xp5 2t5 22z5 d68 eoh5 ju0y 2y8 2z8 db5 319 83m8 ups5 g48y' + ' ' +
  '18d6 1ip5 nt5 y55 dk9 nw7 2dry 38p8 ya7 1t85 yc9 bjo6 14gk5 yfy 2dz5 1j38 dw9 18u6 3908 5jh6 166my 2oh9 1ja5 e35 of6 og8 ha75 4osy' + ' ' +
  '3x8 e97 ol8 406 e508 22tt8 8eyy 19c9 eg5 2z85 19f5 3u76 3ris6 c54y 59t5 4ex5 3k18 p05 6pg8 78c75 dv5y 5um7 p55 zh9 19t7 5kf7 11cd6 1k7y' + ' ' +
  'zm7 4q7 4r7 1kb5 4t8 1uo8 5ady 2519 2po7 3km5 4z9 9l39 srl5 11n3y 2fj6 548 fg9 1ae5 25c9 1ej05 5ary 3ky7 5b9 5c8 fo7 lmb9 xn65 5vky' + ' ' +
  'fs5 1l15 1ar5 10h5 25q8 9be7 4g8y 2g47 5p9 1ay5 25w9 4629 1n4r8 86ey 1le5 1vq5 g89 3bb5 kho8 2w2x6 4gmy 3w15 5bl5 2qv5 1125 b1s5 5fz75 5m1y' + ' ' +
  '4r56 qw7 gm9 3bp8 1bl6 gp5 wiyy 11d8 gs5 1wc9 r55 dcm9 1u0v5 9x0y 2re6 gz8 2rg5 26v9 2h79 as38 g7xy 26z8 4rr9 ri8 1mg7 3cb8 1mi7 1wuy' + ' ' +
  '2765 725 737 1wy7 1wz8 2v965 qjby 32a8 hk8 1mt5 3mz5 3cp8 13pj8 hycy hq5 2hw5 12e5 12f7 1xd8 qjo5 j3ry 1cu8 hy5 52v6 i07 sc5 vzo8 939y' + ' ' +
  '7t9 3d78 3nj6 12t6 1xr9 5dg5 7y8y 1xu6 12y5 so5 2885 7dr9 i9e8 133y 1df9 1nr5 895 il7 1385 ejm5 ajdy 8e5 1y95 13d8 2t85 hp59 2ta6 3dxy' + ' ' +
  '2tc5 1o59 6jd6 28t5 13m8 p5b5 5e9y 1e05 7eg9 j58 8v9 j79 f4t5 df0y 4997 3428 1ok7 925 9zh7 1j7s8 ol4y 1op5 1ef5 985 3ox6 1ot5 2x155 9cy' + ' ' +
  '34f5 jp6 2u67 1oz9 7zq7 b547 e07y 14h5 1p45 1zg5 1p65 4k99 2x1j5 x6vy 1pa6 2uj5 k46 9u9 5po9 1uz35 el7y k95 ka5 14x5 3fe7 uo9 1yp95 mlyy' + ' ' +
  '2aa9 a66 1ff9 2ad5 c0s9 2af5 iw6y'
).split(' ');

/** day: 'YYYY-MM-DD'. */
export function nightOf(day) {
  const n = Math.max(0, Math.round((Date.parse(`${day}T00:00:00Z`) - Date.parse(`${FIRST}T00:00:00Z`)) / 86400e3)) % NIGHTS.length;
  const s = NIGHTS[n];
  return dailyUe((n + 1) % 7, parseInt(s.slice(0, -1), 36), parseInt(s.at(-1), 36));
}
