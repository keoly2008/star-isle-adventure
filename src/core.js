// 基础工具、精灵图鉴和属性、声音播放、存档写入及通用面板。

const $ = (id) => document.getElementById(id),
  all = (s, p = document) => Array.from(p.querySelectorAll(s)),
  clamp = (n, a, b) => Math.max(a, Math.min(n, b)),
  rnd = (n) => Math.floor(Math.random() * n),
  between = (a, b) => a + rnd(b - a + 1),
  pick = (a) => a[rnd(a.length)],
  delay = (n) => new Promise((r) => setTimeout(r, n)),
  abs = Math.abs,
  dist = (x, y, a, b) => Math.hypot(x - a, y - b);

const artIcon = (d, stroke = 'currentColor', w = 1.45) =>
  `<g fill="none" stroke="${stroke}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${d}</g>`;
const icons = {
  star: '<path fill="#fff4ad" stroke="#f7c553" stroke-width=".65" d="M8 .6Q8.75 7 15.5 8Q9 8.7 8 15.4Q7 9 0.5 8Q7 7.2 8 .6Z"/><path fill="#fff" d="M8 3L8.7 7.2L13 8L8.7 8.7L8 13L7.3 8.7L3 8L7.3 7.3Z"/>',
  arrow: artIcon('<path d="M6 3l5 5-5 5"/>', undefined, 1.7),
  go: artIcon('<path d="M1 8h13m-5-5 5 5-5 5"/>', undefined, 1.65),
  dice: artIcon(
    '<g transform="rotate(15 8 8)"><rect x="2" y="2" width="12" height="12" rx="3"/><path stroke-width="2.3" d="M5 5h.05M8 8h.05M11 11h.05"/></g>',
  ),
  sound: artIcon(
    '<path fill="currentColor" stroke-width="1" d="M1.3 6h2.8L8 2.6v10.8L4.1 10H1.3Z"/><path d="M10.4 5q2.5 3 0 6M12.6 2.9q4.3 5.1 0 10.2"/>',
  ),
  mute: artIcon(
    '<path fill="currentColor" stroke-width="1" d="M1.3 6h2.8L8 2.6v10.8L4.1 10H1.3Z"/><path d="m11 6 3.7 4m0-4L11 10"/>',
  ),
  close: artIcon('<path d="M3 3l10 10M13 3 3 13"/>'),
  edit: artIcon(
    '<path d="M2 14l.8-3.5L11 2.3q1.4-1.6 2.8 0t0 2.6L5.5 13Z M9.8 3.6l2.6 2.6"/>',
    undefined,
    1.3,
  ),
  male: artIcon('<circle cx="6.2" cy="9.7" r="4.4"/><path d="M9.5 6.6 14 2M9.5 2H14v4.5"/>', '#3587bb'),
  female: artIcon('<circle cx="8" cy="5.7" r="4.3"/><path d="M8 10.3v5M5.5 13h5"/>', '#db7394'),
  coin: '<circle cx="8" cy="8" r="7" fill="#e69b32" stroke="#ffdf78"/><circle cx="8" cy="7.6" r="5.35" stroke="#ffc636" stroke-width="1.45" fill="#edab30"/><path fill="#fff9b6" d="M8 3Q8 7 12 8Q8.5 8.4 8 13Q7.4 8.4 4 8Q7.4 7 8 3Z"/>',
  orb: '<circle cx="8" cy="8" r="7" fill="#1772a0" stroke="#f1d289"/><circle cx="7.5" cy="6.5" r="5.8" fill="#46cfdc"/><path d="M2.8 11Q8 14 14 6Q11 15 2.8 11" fill="#3d80cb"/><ellipse cx="5.2" cy="4.1" rx="2" ry=".95" fill="white" transform="rotate(-35 5 4)"/><path fill="#fffbbc" d="M9 3Q9 7 13.7 7.8Q9.6 8.3 9 12.8Q8.5 8.5 4.4 7.8Q8.5 7 9 3"/>',
  map: artIcon(
    '<path d="M1.5 3 6 1.8l4 1.4 4.5-1.4V13L10 14.3l-4-1.4-4.5 1.4ZM6 2v10.8m4-9.5v10.5"/>',
    '#ffedbf',
    1.2,
  ),
  book: artIcon(
    '<path d="M1.3 3q4.8-1.4 6.7 1.3Q10 1.5 14.7 3v10Q10 11.5 8 14q-2-2.5-6.7-1ZM8 4v9"/><path d="M3.5 5.5 6 6m-2.5 2L6 8.5"/>',
    '#ffedbf',
    1.2,
  ),
  bag: artIcon(
    '<path d="M3 13.4V6a5 4.3 0 0 1 10 0v7.4q0 1-1 1H4q-1 0-1-1ZM6 2.5q2-3 4 0M3 7H1.5v5H3m10-5h1.5v5H13M5 13V9h6v4M6.7 6h2.6"/>',
    '#ffedbf',
    1.15,
  ),
  menu: artIcon('<path d="M2 4h12M2 8h12M2 12h12"/>'),
  file: artIcon('<path d="M1.6 12V4q0-1 1-1H7l1.5 1.7H14V7m0 0H3.5l-2 6H13l1.8-6Z"/>', undefined, 1.25),
  help: artIcon(
    '<circle cx="8" cy="8" r="6.5"/><path d="M5.9 6A2.2 2 0 1 1 9 7.8q-1 .5-1 1.8M8 11.6v.1"/>',
    undefined,
    1.35,
  ),
  home: artIcon('<path d="M1 7l7-5 7 5M3 6v8h10V6M6.5 14V9h3v5"/>'),
  sword: artIcon('<path d="m4 10 8-8h2v2l-8 8M2 8l6 6m-6 0 3-3"/>'),
};

const I = (k, style = '') =>
  `<svg class="ico" style="${style}" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">${icons[k]}</svg>`;
const btn = (fn, body, css = 'sbtn', title = '') =>
    `<button type="button" class="${css}" onclick="${fn}" ${title ? `title="${title}" aria-label="${title}"` : ''}>${body}</button>`,
  arrow = (fn, back = false) =>
    btn(fn, I('arrow', back ? 'transform:scaleX(-1)' : ''), '', back ? '上一个' : '下一个');
const families = [
  ['叶耳兔 林跃兔 花冠灵兔', 0, '飞叶拍 翠叶连舞 春绽万华'],
  ['珠珠獭 珊瑚獭 潮汐海獭', 1, '珍珠弹 浪涌击 深海回响'],
  ['炭绒羊 火角羊 熔岩盘羊', 2, '火花角 爆炎冲 日轮焚野'],
  ['月芽鸮 暮羽鸮 星幕夜枭', 3, '夜羽 幻月啼 星幕裁决'],
  ['闪蜜蜂 电针蜂 霆刺蜂后', 4, '振翅 电光蛰 蜂群雷阵'],
  ['松果刺 磐甲刺 晶棘兽', 5, '针雨 岩刺突 翠晶崩落'],
  ['云朵鸭 卷云鹅 风翎天鹅', 6, '微风啄 云旋击 千羽风暴'],
  ['莓点菇 花伞菇 赤伞舞姬', 0, '孢子弹 伞旋舞 百花幻境'],
  ['冰锥仔 霜牙豹 极冰海象', 1, '冰针 霜牙咬 极地冰川'],
  ['火芽蜥 赤脊迅龙 焦土暴龙', 2, '炽牙 火爪裂地 熔核爆破'],
  ['亮斑猫 迅电豹 霆牙剑虎', 4, '电须 雷光爪 霹雳天袭'],
  ['杯灵 雾壶灵 幽焰壶王', 3, '雾团 暗香咒 魂火漩涡'],
  ['粉鳃螈 绸尾螈 莲华水龙', 1, '水泡 水绸缚 莲池涌流'],
  ['发条虫 铜齿甲 蒸汽锹王', 5, '铁撞 齿轮切 机甲轰鸣'],
  ['棉花驼 雷云驼 天风翼驼', 6, '风团 云雷踏 天空狂澜'],
  ['贝壳蟹 海螺蟹 沙堡巨蟹', 5, '钳击 沙浪钳 城垒冲撞'],
  ['椰芽宝 棕榈猴 雨林巨猿', 0, '果实弹 藤鞭甩 森林震怒'],
  ['眠星龙 星渊蛟 银河天龙', 3, '星屑 星尾扫 银河倒悬'],
];
const types = ['草', '水', '火', '星', '雷', '岩', '风'],
  colors = ['#27724b', '#237bad', '#bd442f', '#75459d', '#a7600b', '#8d583a', '#157877'],
  strong = [1, 2, 0, 6, 3, 4, 5];
const dex = families.flatMap(([names, t, s], f) =>
  names.split(' ').map((name, j) => ({ name, t, f, j, id: f * 3 + j, skill: s.split(' ')[j] })),
);
const pic = (id, cls = '') => `<img class="px ${cls}" src="${A.pic[id]}" alt="${dex[id]?.name || ''}">`,
  badge = (id) =>
    `<span class="tag" style="background:${colors[dex[id].t]}">${types[dex[id].t]}系</span>`;
const images = A.pic.map((src) => {
  const img = new Image();
  img.src = src;
  return img;
});
document.documentElement.style.setProperty('--sky', 'url(' + A.sky + ')');
document.documentElement.style.setProperty('--arena', 'url(' + A.arena + ')');
const key = 'star_isle_v1',
  soundKey = key + '_mute';
let g = null,
  screen = 'start',
  dialog = '',
  b = null,
  toastTimer,
  muted = false,
  soundReady = false,
  ctxAudio,
  track = '',
  storageOK = true;
try {
  muted = localStorage.getItem(soundKey) === '1';
} catch {}
const music = { field: new Audio(A.field), battle: new Audio(A.battle) },
  impact = new Audio(A.impact);
for (const m of Object.values(music)) {
  m.loop = true;
  m.volume = 0.31;
}
function setMusic(name) {
  if (track !== name) {
    if (music[track]) music[track].pause();
    track = name;
    if (name === 'battle') music.battle.currentTime = 0;
  }
  let m = music[name];
  if (!m) return;
  if (!soundReady || document.hidden || muted) m.pause();
  else if (m.paused) m.play().catch(() => {});
}
function unlock() {
  soundReady = true;
  if (!muted) {
    try {
      ctxAudio ??= new (window.AudioContext || window.webkitAudioContext)();
      if (ctxAudio.state === 'suspended') ctxAudio.resume();
    } catch {}
  }
  setMusic(track || 'field');
}
function sfx(kind) {
  if (muted) return;
  if (kind === 'hit') {
    impact.currentTime = 0;
    impact.volume = 0.65;
    impact.play().catch(() => {});
    return;
  }
  if (!ctxAudio) return;
  const sounds = {
    tap: [640, 360, 0.065],
    money: [880, 1760, 0.16],
    star: [350, 1500, 0.35],
    miss: [310, 90, 0.16],
    ball: [1200, 220, 0.35],
    shield: [220, 680, 0.22],
  };
  let [lo, hi, len] = sounds[kind] || sounds.tap,
    c = ctxAudio,
    t = c.currentTime,
    o = c.createOscillator(),
    a = c.createGain();
  o.type = 'triangle';
  o.frequency.value = lo;
  o.frequency.exponentialRampToValueAtTime(hi, t + len);
  a.gain.value = 0.12;
  a.gain.exponentialRampToValueAtTime(0.0001, t + len);
  o.connect(a).connect(c.destination);
  o.start();
  o.stop(t + len);
}
function toggleMusic() {
  muted = !muted;
  try {
    localStorage.setItem(soundKey, +muted);
  } catch {}
  unlock();
  utilities();
}
function utilities() {
  const sq = (fn, icon, label) => btn(fn, I(icon), 'square navy', label);
  $('util').innerHTML =
    sq('toggleMusic()', muted ? 'mute' : 'sound', muted ? '打开声音' : '关闭声音') +
    (screen == 'game'
      ? sq('menu()', 'menu', '游戏菜单')
      : screen === 'start'
        ? sq('how()', 'help', '玩法说明') + (!g ? sq('loadFile()', 'file', '导入存档') : '')
        : '');
}
function scene(n) {
  screen = n;
  for (let k of ['start', 'game', 'fight']) $(k).hidden = n !== k;
  utilities();
  setMusic(n === 'fight' ? 'battle' : 'field');
}
function toast(str, d = 2300) {
  clearTimeout(toastTimer);
  $('toast').hidden = false;
  $('toast').textContent = str;
  toastTimer = setTimeout(() => ($('toast').hidden = true), d);
}
function save() {
  if (!g) return;
  try {
    localStorage.setItem(key, JSON.stringify(g));
    storageOK = true;
  } catch {
    if (storageOK) toast('浏览器限制本地保存，请在菜单中导出存档', 4500);
    storageOK = false;
  }
}
function esc(s) {
  return s.replace(
    /[&<>"']/g,
    (i) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[i],
  );
}
function panel(title, content, style = '', close = 'dismiss()', icon = 'star') {
  $('toast').hidden = true;
  stopWalking();
  dialog = close;
  $('modal').hidden = false;
  $('modal').innerHTML =
    `<div role="dialog" aria-label="${title}" class="panel pop ${style}"><div class="bar"><span>${I(icon)}${title}</span>${close ? btn(close, I('close'), '', '关闭') : ''}</div><div class="inside">${content}</div></div>`;
}
function dismiss() {
  dialog = '';
  $('modal').hidden = true;
  $('modal').innerHTML = '';
  if (screen === 'game') hud();
}
function closeDialog() {
  if (!dialog) return;
  const el = $('modal').querySelector('.bar button');
  if (el) el.click();
}
