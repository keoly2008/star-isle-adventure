// 背包、商店、地图、伙伴图鉴、游戏说明及存档导入导出。

function menu() {
  panel(
    '冒险手记',
    `<div class="box flex between"><button class="viewLook" title="查看角色" aria-label="查看角色" onclick="showLook()"><canvas id="faceMini" width="656" height="900"></canvas><strong>${esc(g.p.name)}　${g.cleared ? '星屿大师' : '冒险者'}</strong></button><small>${regions[zone(g.x, g.y)]} · ${storageOK ? '已自动保存' : '请导出存档'}</small></div>
 <p>图鉴 ${g.dex.length} / 54　·　胜场 ${g.victories}　·　宝箱 ${g.opened}</p>
 <div class="choices">${btn('backTown()', I('home') + '返回小镇') + btn('dismiss();start()', '编辑角色') + btn('how()', '玩法说明') + btn('atlas()', '岛屿地图') + btn('exportSave()', '导出存档') + btn('loadFile()', '导入存档') + btn('resetAsk()', '重新开始') + btn('dismiss()', '继续冒险', 'gold')}</div>`,
    '',
    'dismiss()',
    'book',
  );
  atelier.portrait(g.p, 2, $('faceMini'));
}
function backTown(shopNow = false) {
  stopWalking();
  moving = false;
  g.x = shopNow ? 54 : 48;
  g.y = shopNow ? 35 : 37;
  face = shopNow ? 0 : 2;
  dismiss();
  nearby();
  save();
  if (shopNow) shop();
  else toast('已回到星湾镇');
}
function resetAsk() {
  panel(
    '重新开始',
    `<p>创建新角色会清除当前进度。想保留这次旅行，可以先导出存档。</p><div class="choices">${btn('exportSave()', '导出存档') + btn('resetGame()', '确认重新开始')}</div>`,
    '',
    'menu()',
  );
}
function resetGame() {
  try {
    localStorage.removeItem(key);
  } catch {}
  g = null;
  dismiss();
  P.name = '小星';
  start();
}
function exportSave() {
  const link = document.createElement('a'),
    src = URL.createObjectURL(new Blob([JSON.stringify(g)], { type: 'application/json' }));
  link.href = src;
  link.download = '星屿奇旅-' + g.p.name + '-' + g.dex.length + '种.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(src), 10000);
}
function loadFile() {
  $('file').value = '';
  $('file').click();
}
function valid(s) {
  const integer = (n, a = 0, b = 1e9) => Number.isInteger(n) && n >= a && n <= b;
  const list = (a) =>
    Array.isArray(a) &&
    a.length <= 54 &&
    a.every((id) => integer(id, 0, 53)) &&
    new Set(a).size === a.length;
  return (
    s?.version === 1 &&
    integer(s.seed, 1, 2000000000) &&
    typeof s.p.name === 'string' &&
    s.p.name.length <= 10 &&
    [0, 1].includes(s.p.gender) &&
    Object.entries({ ...styles, ...palettes }).every(([key, values]) =>
      integer(s.p[key], 0, values.length - 1),
    ) &&
    list(s.seen) &&
    list(s.dex) &&
    list(s.capture) &&
    integer(s.x, 0, W - 1) &&
    integer(s.y, 0, H - 1) &&
    integer(s.coins) &&
    integer(s.victories) &&
    integer(s.steps) &&
    integer(s.opened) &&
    Array.isArray(s.balls) &&
    s.balls.length === 3 &&
    s.balls.every((n) => integer(n)) &&
    Array.isArray(s.party) &&
    s.party.some((m) => m.id === s.active) &&
    list(s.party.map((m) => m.id)) &&
    s.party.every((m) => s.dex.includes(m.id) && integer(m.lv, 1, 100) && integer(m.xp)) &&
    Array.isArray(s.entities) &&
    s.entities.length <= 200 &&
    s.entities.every(
      (o) =>
        ['wild', 'foe', 'chest'].includes(o.kind) &&
        integer(o.id, 0, o.kind === 'wild' ? 53 : o.kind === 'foe' ? 5 : 2) &&
        integer(o.z, 0, 6) &&
        integer(o.x, 1, W - 2) &&
        integer(o.y, 1, H - 2),
    )
  );
}
let importGame = null;
function restore(s) {
  g = s;
  g.cleared = g.dex.length === 54;
  buildLand();
  enterWorld();
  save();
}
$('file').onchange = async (event) => {
  let f = event.target.files[0];
  if (!f) return;
  try {
    if (f.size > 180000) throw 0;
    let s = JSON.parse(await f.text());
    if (!valid(s)) throw 0;
    importGame = s;
    panel(
      '读入冒险记录',
      `<h3>${esc(s.p.name)} · 图鉴 ${s.dex.length}/54</h3><p>${g ? '这会覆盖当前浏览器里的冒险记录。' : '将从上次停下的位置继续。'}</p><div class="choices">${btn('dismiss()', '取消') + btn('restore(importGame)', '读入存档', 'gold')}</div>`,
    );
  } catch {
    toast('无法读取，请使用本游戏导出的 JSON 存档。');
  }
};
function how() {
  panel(
    '冒险指南',
    `<div class="left">
 <p><b>探索星屿</b>　用 WASD、方向键或点击地面移动，靠近目标按 E 或空格。直接点击宝箱、精灵和房屋也能自动前往。按 M 打开地图，点击地点寻路。</p>
 <p><b>捕捉伙伴</b>　金色闪光表示尚未收集。战斗中先削弱野生精灵，再投球。击倒后无法捕捉。红色叹号标记的怪物只能挑战，不能收服。</p>
 <p><b>补给与成长</b>　宝箱、获胜和捕获会奖励随机金币。背包可以回镇购买精灵球。每新增一种图鉴，野外等级升一级。落后的伙伴出战时会获得等级补正。</p>
 <p><b>回合制战斗</b>　每战派一只伙伴，使用技能消耗 SP。蓄力可回补 SP 并减伤，战后全部回满。属性克制提升伤害。</p>
 <div class="box">草 → 水 → 火 → 草　<br>星 → 风 → 岩 → 雷 → 星</div>
 <p><b>进化与通关</b>　基础形态达到 6 级、中阶达到 12 级，在获胜后各进化一次。进化前的形态保留图鉴记录。捕获或进化集齐 54 种形态即可通关，通关后仍能自由旅行。</p>
 <p><b>存档</b>　进度自动保存在当前浏览器中。更换设备、移动网页或清理缓存前，请在菜单中导出存档。</p>
 <details><summary>制作信息与场景绘制提示词</summary><p>星屿奇旅 · 原创单机冒险。内置 ImageGen 工具绘制角色、背景、精灵和建筑，Sound 制作原创配乐与打击音效。程序负责换装、行走动画、地图地形和界面绘制。</p>${Object.entries(
   A.prompts,
 )
   .map(([k, v]) => `<details><summary>${k}</summary><p>${esc(v)}</p></details>`)
   .join('')}</details></div>`,
    '',
    'dismiss()',
    'help',
  );
}
const orb = (i) => I('orb', `font-size:23px;filter:hue-rotate(${[0, 85, 195][i]}deg)`);
function stock(sale) {
  return ballNames
    .map(
      (name, i) =>
        `<div class="shoprow box">${orb(i)}<div><b>${name} × ${g.balls[i]}</b><small>${['目标体力越低，效果越好', '捕捉率最多增加 26 个百分点', '必定收服野生精灵'][i]}</small></div>${sale ? btn(`buy(${i})`, I('coin') + cost[i], 'gold') : ''}</div>`,
    )
    .join('');
}
function shop() {
  panel(
    '星星商店',
    `<div class="flex between"><b>选择要购买的精灵球</b><span>${I('coin')} ${g.coins}</span></div>${stock(true)}<p class="desc">每次购买 1 颗，金币来自战斗和宝箱。</p>${btn('dismiss()', '离开商店')}`,
    '',
    'dismiss()',
    'orb',
  );
}
function buy(i) {
  if (g.coins < cost[i]) {
    toast('金币不足，开宝箱或战斗可获得金币');
    return;
  }
  g.coins -= cost[i];
  g.balls[i]++;
  save();
  hud();
  shop();
  sfx('money');
  toast('获得 ' + ballNames[i] + ' × 1', 900);
}
function bag() {
  panel(
    '旅行背包',
    `<div class="flex between"><b>持有金币</b><b>${I('coin')} ${g.coins}</b></div>${stock(false)}<p>在战斗时选择精灵球，就能尝试捕捉。</p>${btn('backTown(true)', I('home') + '回镇购买', 'gold')}`,
    '',
    'dismiss()',
    'bag',
  );
}
function atlas() {
  panel(
    '星屿地图',
    `<div class="mapwrap"><canvas id="mini" width="768" height="576"></canvas>
 ${regions.map((name, i) => `<span class="island" style="left:${i === 6 ? 50 : 17 + (i % 3) * 33}%;top:${i === 6 ? 41 : i < 3 ? 22 : 73}%">${name}</span>`).join('')}</div>
 <p>红色标记是你，金点是宝箱，白点是未收集的精灵。<br>点击地图前往目的地。</p><div class="flex">${btn('backTown()', I('home') + '回到小镇') + btn('seek(-1)', '寻找新精灵', 'gold')}</div>`,
    'wide',
    'dismiss()',
    'map',
  );
  let cv = $('mini'),
    c = cv.getContext('2d');
  c.imageSmoothingEnabled = false;
  c.drawImage(mini, 0, 0, 768, 576);
  function dot(x, y, color, size) {
    c.fillStyle = '#244766';
    c.beginPath();
    c.arc(x * 8 + 4, y * 8 + 4, size + 2, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = color;
    c.beginPath();
    c.arc(x * 8 + 4, y * 8 + 4, size, 0, Math.PI * 2);
    c.fill();
  }
  for (let o of g.entities)
    if (o.kind === 'chest' || (o.kind === 'wild' && !g.dex.includes(o.id)))
      dot(o.x, o.y, o.kind === 'chest' ? '#ffcc32' : '#fff', 4);
  dot(g.x, g.y, '#fff', 11);
  dot(g.x, g.y, '#ff554f', 7);
  cv.onclick = (e) => {
    let x = Math.floor((e.offsetX / cv.clientWidth) * W),
      y = Math.floor((e.offsetY / cv.clientHeight) * H);
    let o = g.entities.find((o) => dist(o.x, o.y, x, y) < 1.25);
    dismiss();
    if (o) goTo(o.x, o.y, o);
    else goTo(x, y);
  };
}
function seek(id) {
  let pool = g.entities.filter(
      (o) => o.kind === 'wild' && (id === -1 ? !g.dex.includes(o.id) : id === o.id),
    ),
    distance = (o) => dist(g.x, g.y, o.x, o.y);
  let o = pool.sort((a, b) => distance(a) - distance(b))[0];
  if (!o) {
    if (id < 0) {
      let a = dex.filter((d) => !g.dex.includes(d.id));
      if (!a.length) {
        toast('图鉴已集齐，尽情探索吧！');
        return;
      }
      id = pick(a).id;
    }
    let z = whichZone(id),
      options = g.entities.filter((e) => e.kind === 'wild' && e.z === z);
    if (!options.length) {
      toast('这里没有发现精灵');
      return;
    }
    o = pick(options);
    o.id = id;
    save();
  }
  dismiss();
  goTo(o.x, o.y, o);
  if ($('modal').hidden) toast('正在前往' + regions[o.z] + '寻找' + dex[o.id].name);
}
let filter = -1,
  bookPos = 0;
function book(k = -1, pos = 0) {
  filter = k;
  let entries = dex.filter((d) => k === -1 || (k === -2 ? !g.dex.includes(d.id) : d.t === k));
  panel(
    '精灵图鉴　' + g.dex.length + ' / 54',
    `<div class="filters">${['全部', '未收集', ...types].map((a, i) => btn(`book(${i === 0 ? -1 : i === 1 ? -2 : i - 2})`, a, 'sbtn ' + (k === (i === 0 ? -1 : i === 1 ? -2 : i - 2) ? 'on' : ''))).join('')}</div>
 <div class="dexgrid">${entries.map((d) => `<button class="dex ${g.dex.includes(d.id) ? 'on' : g.seen.includes(d.id) ? '' : 'unknown'}" onclick="detail(${d.id})"><span>No.${String(d.id + 1).padStart(3, '0')}</span>${pic(d.id)}${d.name}</button>`).join('')}</div>${entries.length ? '' : '<p>全部集齐了！</p>'}`,
    'wide',
    'dismiss()',
    'book',
  );
  $('modal').querySelector('.inside').scrollTop = pos;
}
function detail(id, teamView = false, chain = false) {
  if (!teamView && !chain) bookPos = $('modal').querySelector('.inside').scrollTop;
  let d = dex[id],
    m = partyMon(id),
    moves = skills(id),
    back = teamView ? 'team()' : 'book(filter,bookPos)';
  panel(
    d.name,
    `<div>${pic(id, 'splash')}</div><b>${badge(id)}　${['初始', '中阶', '最终'][d.j]}形态　·　${regions[whichZone(id)]}</b>
 <p>${m ? `Lv.${m.lv}　HP ${playerHP(m)}　SP ${maxSP(m)}　经验 ${m.lv >= 100 ? '已满' : m.xp + '/' + need(m.lv)}` : g.dex.includes(id) ? '已收集 · 进化记录保留' : '尚未收集'}</p>
 <div class="box">${moves.map((s) => `<div class="flex between"><b>${s.name}</b><small>${s.desc}　${s.cost} SP</small></div>`).join('')}</div>
 <div class="grow">${[0, 1, 2]
   .map((i) => {
     let n = d.f * 3 + i;
     return (
       (i ? `<small>Lv.${i === 1 ? 6 : 12}<br>→</small>` : '') +
       btn(`detail(${n},${teamView},true)`, pic(n) + dex[n].name, 'dex ' + (id === n ? 'on' : ''))
     );
   })
   .join('')}</div>
 <div class="flex">${btn(back, '返回') + btn(`seek(${id})`, '追踪位置') + (m ? btn(`activate(${id})`, g.active === id ? '当前伙伴' : '设为出战', 'gold') : '')}</div>`,
    '',
    back,
    'book',
  );
}
function activate(id) {
  g.active = id;
  save();
  dismiss();
  toast(dex[id].name + ' 已就绪');
}
function cards(action, enemy = null) {
  return `<div class="list">${[...g.party]
    .sort((a, b) => (b.id === g.active) - (a.id === g.active) || b.lv - a.lv)
    .map((m) => {
      const d = dex[m.id],
        edge = enemy ? effect(d.t, enemy.t) : 1;
      return btn(
        `${action}(${m.id})`,
        pic(m.id) +
          `<div>${d.name}<br><small>Lv.${m.lv}　${badge(m.id)}</small>${enemy ? `<small class="desc">${edge > 1 ? '属性占优 ↑' : edge < 1 ? '属性不利 ↓' : '普通效果'}</small>` : ''}</div>`,
        'sbtn ' + (m.id === g.active ? 'on' : ''),
      );
    })
    .join('')}</div>`;
}
function team() {
  panel(
    '我的伙伴',
    `<p>点击伙伴查看技能与进化路线，或设为首选出战。</p>${cards('teamDetail')}`,
    'wide',
  );
}
function teamDetail(id) {
  detail(id, true);
}
