/*
 * 「投げる」の下に出すひとこと（sub）と、押したとき・押せないときのひとこと（say）。
 * reach は雪玉が当たる相手の数、near は4マス以内にいる相手の数、walls はくずせる壁の数。
 */
'use strict';

function yukiThrow({ ammo, reach, near, walls }) {
  if (ammo <= 0) return { sub: '雪玉がない', say: '雪玉がない。「雪玉を作る」で2つ増える' };
  if (reach) return { sub: `相手${reach}人に当たる`, say: walls ? '当てる相手をえらぶ（壁もくずせる）' : '当てる相手をえらぶ' };
  const why = near ? '相手は、木や壁のかげ' : '相手が遠い';
  if (walls) return { sub: near ? '相手はかげ・壁だけ' : '相手が遠い・壁だけ', say: `${why}。くずす壁なら、えらべる` };
  return { sub: near ? '相手は、かげ' : '相手が遠い', say: near ? `${why}。当たらない` : `${why}。雪玉は4マスまで` };
}

/** 動く場所をえらぶときの、上のひとこと。hit は相手に当てられるマス、risk はねらわれるマスがあるか。 */
function yukiMove(hit, risk) {
  if (!hit && !risk) return '動く場所をえらぶ。相手は、まだ遠い';
  return `動く場所${hit ? '　黄色＝当てられる' : 'をえらぶ'}${risk ? '　赤い数字＝ねらわれる' : ''}`;
}
