// 角色编辑与新冒险初始化。新游戏和已有存档共用换装界面。

function preview() {
  const row = (label, inner) => `<div class="row"><label>${label}</label>${inner}</div>`;
  const cycle = (k) =>
    `<div class="cycle">${arrow(`modify('${k}',-1,true)`, true)}${styles[k][P[k]]}${arrow(`modify('${k}',1,true)`)}</div>`;
  const palette = (k) =>
    `<div class="palette">${palettes[k].map((col, i) => btn(`modify('${k}',${i})`, '', 'color ' + (P[k] === i ? 'on' : ''), { hair: '发色', skin: '肤色', cloth: '衣色' }[k] + (i + 1)).replace('<button', `<button style="--c:${col}"`)).join('')}</div>`;
  $('options').innerHTML =
    row(
      '性别',
      `<div class="gender">${btn("modify('gender',0)", I('male') + '男', P.gender === 0 ? 'on' : '') + btn("modify('gender',1)", I('female') + '女', 'f ' + (P.gender === 1 ? 'on' : ''))}</div>`,
    ) +
    row('发型', cycle('cut')) +
    row('发色', palette('hair')) +
    row('肤色', palette('skin')) +
    row('服装', cycle('wear')) +
    row('衣色', palette('cloth'));
  $('starter').src = A.pic[starter];
  $('choice').innerHTML = g
    ? `<span style="padding:4px 12px">${esc(g.p.name)} 的伙伴 · ${dex[starter].name}</span>`
    : arrow('changeStarter(-1)', true) +
      '<small>初始伙伴</small>' +
      badge(starter) +
      '<b>' +
      dex[starter].name +
      '</b>' +
      arrow('changeStarter(1)');
  atelier.portrait(P, 2, $('portrait'));
}
function modify(k, i, cycle = false) {
  P[k] = cycle ? (P[k] + i + styles[k].length) % styles[k].length : i;
  preview();
}
function changeStarter(n) {
  starter = (starter + n * 3 + 9) % 9;
  preview();
  sfx('money');
}
function start() {
  if (g) {
    P = { ...g.p };
    starter = g.active;
  } else starter = 0;
  scene('start');
  $('name').value = P.name;
  $('label').innerHTML = I('star') + (g ? '编辑冒险者' : '创建冒险者');
  $('dice').innerHTML = I('dice') + ' 随机';
  $('dice').onclick = () => {
    for (let k in { ...styles, ...palettes }) P[k] = rnd((styles[k] || palettes[k]).length);
    P.gender = rnd(2);
    preview();
  };
  $('rename').innerHTML = I('edit');
  $('rename').onclick = () => {
    $('name').focus();
    $('name').select();
  };
  $('submit').innerHTML =
    (g ? btn('enterWorld()', '取消') : '') +
    btn('embark()', (g ? '保存造型' : '开始冒险') + I('go'), 'gold');
  $('sparks').innerHTML = Array.from(
    { length: 37 },
    () =>
      `<i style="width:${between(6, 17)}px;aspect-ratio:1;top:${between(14, 96)}%;left:${between(4, 95)}%;animation-delay:-${rnd(36) / 10}s"></i>`,
  ).join('');
  logo();
  preview();
}
function embark() {
  if (screen !== 'start' || !$('modal').hidden) return;
  let name = $('name').value.trim();
  if (!name) {
    $('name').focus();
    toast('请先为冒险者取个名字');
    return;
  }
  P.name = name;
  if (g) {
    g.p = { ...P };
    enterWorld();
    save();
    return;
  }
  g = {
    version: 1,
    p: { ...P },
    seed: 1 + rnd(2000000000),
    x: 48,
    y: 37,
    coins: 80,
    balls: [6, 1, 0],
    party: [{ id: starter, lv: 3, xp: 0 }],
    active: starter,
    seen: [starter],
    dex: [starter],
    capture: [],
    victories: 0,
    cleared: false,
    opened: 0,
    entities: [],
    steps: 0,
  };
  generate();
  enterWorld();
  save();
  sfx('star');
  toast('欢迎来到星湾镇！点击宝箱靠近并开启，出镇寻找精灵。', 4300);
}
