// 探索界面的相机、行走输入、场景交互和绘制循环。

const foenames = ['泥泡怪', '紫雾蝠', '赤岩怪', '棘牙花', '雷云鬼', '磐石熊'],
  moneyTier = ['木', '银', '金'],
  ballNames = ['精灵球', '极光球', '星愿球'],
  cost = [25, 62, 150];
const world = $('world'),
  wc = world.getContext('2d'),
  art = [];
function makeSprites() {
  art.push(...images.slice(63));
}
let viewW = 620,
  viewH = 425;
function resize() {
  mapScale = clamp(Math.min(innerWidth / 620, innerHeight / 425), 1.45, 3.35);
  viewW = Math.min(innerWidth / mapScale, W * T);
  viewH = Math.min(innerHeight / mapScale, H * T);
  const density = Math.min(devicePixelRatio || 1, 2, 2600 / innerWidth);
  world.width = Math.round(innerWidth * density);
  world.height = Math.round(innerHeight * density);
  wc.setTransform(world.width / viewW, 0, 0, world.height / viewH, 0, 0);
  wc.imageSmoothingEnabled = true;
  wc.imageSmoothingQuality = 'medium';
}
function enterWorld() {
  b = null;
  deselect();
  dismiss();
  heroFrames = {};
  moving = false;
  face = 2;
  lastArea = '';
  trail = [];
  scene('game');
  resize();
  hud();
  nearby();
  draw(performance.now());
}
function hud() {
  if (!g) return;
  let lv = partyMon().lv,
    z = zone(g.x, g.y);
  $('hud').innerHTML =
    `<button class="navy location" onclick="atlas()">${I('map')}<span>${regions[z]}</span></button><div class="navy resources">${I('coin')}${g.coins}<i></i>${I('orb')}${g.balls.reduce((a, b) => a + b, 0)}</div>`;
  $('nav').innerHTML =
    `<button class="navy active" onclick="team()">${pic(g.active)}<div><small>Lv.${lv}</small>${dex[g.active].name}</div></button><div class="tools navy">${btn('team()', I('star') + '伙伴', '', '选择出战伙伴 Q') + btn('book()', I('book') + `图鉴 <small>${g.dex.length}/54</small>`, '', '精灵图鉴 B') + btn('bag()', I('bag') + '背包', '', '查看背包') + btn('atlas()', I('map') + '地图', '', '岛屿地图 M')}</div>`;
  if (g.cleared) $('hud').querySelector('.location').insertAdjacentHTML('beforeend', I('star'));
  lastArea = z;
}
const partyMon = (id = g.active) => g.party.find((m) => m.id === id);
function stopWalking() {
  keys = [];
  route = [];
  target = null;
}
function deselect() {
  stopWalking();
  hover = null;
  near = null;
  $('action').innerHTML = '';
}
const interactive = () => [...g.entities, ...props.filter((o) => o.kind)];
const reach = (o) =>
  ['home', 'shop', 'inn', 'tower'].includes(o.kind) ? 2.6 : o.kind === 'font' ? 1.55 : 1.6;
const label = (o) =>
  !o
    ? ''
    : o.kind === 'wild'
      ? dex[o.id].name + ' · 交战'
      : o.kind === 'foe'
        ? foenames[o.id] + ' · 挑战'
        : o.kind === 'chest'
          ? '开启' + moneyTier[o.id] + '宝箱'
          : o.kind === 'sign'
            ? '查看路标'
            : o.kind === 'font'
              ? '星愿喷泉'
              : o.title;
function nearby() {
  if (!g || screen !== 'game') return;
  if (zone(g.x, g.y) !== lastArea) hud();
  const d = (o) => dist(g.x, g.y, o.x, o.y);
  const obj = interactive()
    .filter((o) => d(o) <= reach(o))
    .sort((a, b) => d(a) - d(b))[0];
  if (obj !== near || !obj) {
    near = obj;
    $('action').innerHTML = obj
      ? btn('interact()', `<kbd>E</kbd> ${label(obj)}`, 'gold')
      : `<div class="tip navy"><span>WASD 移动　·　E 互动</span>点击地面或目标前往</div>`;
  }
}
function interact(o = near) {
  if (!o || screen !== 'game' || !$('modal').hidden) return;
  if (dist(g.x, g.y, o.x, o.y) > reach(o)) return;
  stopWalking();
  if (o.kind === 'chest') {
    let n = between(
      ...[
        [22, 45],
        [46, 85],
        [90, 165],
      ][o.id],
    );
    g.coins += n;
    g.opened++;
    sfx('money');
    replaceEntity(o);
    toast(moneyTier[o.id] + '宝箱　获得 ' + n + ' 金币！');
    hud();
    nearby();
    save();
  } else if (o.kind === 'shop') shop();
  else if (o.kind === 'wild' || o.kind === 'foe') chooseBattle(o);
  else if (o.kind === 'tower' || o.kind === 'sign') atlas();
  else if (o.kind === 'inn') book();
  else if (o.kind === 'home') {
    start();
  } else if (o.kind === 'font') {
    how();
  }
}
function goTo(x, y, o = null) {
  stopWalking();
  let path = findPath(x, y, o ? reach(o) : 0);
  if (!path && !o) path = findPath(x, y, 1.5);
  if (!path) {
    toast('这里无法抵达，请选择附近的草地');
    return;
  }
  route = path;
  target = o;
  if (!path.length && o) interact(o);
}
function toWorld(e) {
  let x = ((e.clientX / innerWidth) * viewW + camera.x) / T,
    y = ((e.clientY / innerHeight) * viewH + camera.y) / T;
  let obj = interactive()
    .filter((o) => {
      let big = ['shop', 'tower', 'inn', 'home'].includes(o.kind);
      return (
        abs(o.x + 0.5 - x) < (big ? o.w * 0.49 : 0.72) &&
        y < o.y + 1.15 &&
        y > o.y - (big ? 3.25 : 0.48)
      );
    })
    .sort((a, b) => b.y - a.y)[0];
  return [Math.floor(x), Math.floor(y), obj];
}
world.addEventListener('pointermove', (e) => {
  hover = toWorld(e)[2];
  world.style.cursor = hover ? 'pointer' : 'crosshair';
});
world.addEventListener('pointerleave', () => (hover = null));
world.addEventListener('pointerdown', (e) => {
  if (e.button !== 0) return;
  let [x, y, o] = toWorld(e);
  goTo(o ? o.x : x, o ? o.y : y, o);
});
function tick(time) {
  if (moving && time - stepStart >= 133) {
    moving = false;
    nearby();
    if (target && !route.length) {
      let o = target;
      target = null;
      interact(o);
      return;
    }
  }
  if (!moving && $('modal').hidden) {
    let pt = route.shift();
    if (keys.length) {
      face = keys[keys.length - 1];
      let [dx, dy] = dirs[face];
      pt = [g.x + dx, g.y + dy];
    }
    if (pt && free(...pt)) {
      fromX = g.x;
      fromY = g.y;
      face = dirs.findIndex(([dx, dy]) => g.x + dx === pt[0] && g.y + dy === pt[1]);
      trail = [fromX, fromY];
      g.x = pt[0];
      g.y = pt[1];
      g.steps++;
      moving = true;
      walkSeq++;
      stepStart = time;
      if (g.steps % 6 === 0) save();
    }
  }
}
const mipCache = new WeakMap();
function mip(img, width, height) {
  let cache = mipCache.get(img);
  if (!cache) {
    cache = new Map();
    mipCache.set(img, cache);
  }
  const key = width * 1024 + height;
  if (cache.has(key)) return cache.get(key);
  let a = canvas(width, height),
    c = a.getContext('2d');
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'high';
  let source = img;
  if (img instanceof HTMLCanvasElement) {
    while (source.width > 1.95 * width) {
      const half = canvas(Math.ceil(source.width / 2), Math.ceil(source.height / 2));
      half.getContext('2d').drawImage(source, 0, 0, half.width, half.height);
      source = half;
    }
  }
  c.drawImage(source, 0, 0, width, height);
  if (cache.size > 18) cache.clear();
  cache.set(key, a);
  return a;
}

function draw(t) {
  const c = wc,
    w = viewW,
    h = viewH,
    dt = moving ? clamp((t - stepStart) / 133, 0, 1) : 1;
  const hx = moving ? fromX * (1 - dt) + g.x * dt : g.x,
    hy = moving ? fromY * (1 - dt) + g.y * dt : g.y;
  const u = clamp((hx + 0.5) * T - w / 2, 0, W * T - w),
    v = clamp((hy + 0.6) * T - h / 2, 0, H * T - h);
  camera = { x: u, y: v };
  c.drawImage(mapCanvas, u * landScale, v * landScale, w * landScale, h * landScale, 0, 0, w, h);
  const visible = (o) =>
    (o.x + 3) * T > u && o.x * T < u + w + 60 && (o.y + 2) * T > v && o.y * T < v + h + 154;
  const ell = (x, y, r, s, color, angle = 0) => {
    c.fillStyle = color;
    c.beginPath();
    c.ellipse(x, y, r, s, angle, 0, Math.PI * 2);
    c.fill();
  };
  const shadow = (x, y, w, h) => {
    c.save();
    c.translate(x, y);
    c.scale(w, h);
    const l = c.createRadialGradient(0, 0, 0, 0, 0, 1.23);
    l.addColorStop(0, '#092e3590');
    l.addColorStop(0.65, '#17363c45');
    l.addColorStop(1, '#13232d00');
    c.fillStyle = l;
    c.fillRect(-1.3, -1.3, 2.6, 2.6);
    c.restore();
  };
  const shine = (x, y, r) => {
    c.save();
    c.translate(x, y);
    c.scale(r, r);
    let q = c.createRadialGradient(0, 0, 0, 0, 0, 1.75);
    q.addColorStop(0, '#fff9aa');
    q.addColorStop(1, '#ffe96800');
    c.fillStyle = q;
    c.fillRect(-1.8, -1.8, 3.6, 3.6);
    c.beginPath();
    c.moveTo(0, -1.4);
    c.quadraticCurveTo(0.12, -0.13, 1.05, 0);
    c.quadraticCurveTo(0.1, 0.13, 0, 1.4);
    c.quadraticCurveTo(-0.1, 0.13, -1.05, 0);
    c.quadraticCurveTo(-0.12, -0.13, 0, -1.4);
    c.fillStyle = '#ffffea';
    c.fill();
    c.restore();
  };
  for (let [x, y] of river) {
    if (x * T < u - 24 || y * T < v - 24 || x * T > u + w || y * T > v + h) continue;
    let s = Math.sin(t * 0.002 + x * 31.5 + y * 6.91),
      xx = x * T - u + 11 + s * 4 + 6 * Math.cos(y),
      yy = y * T - v + 11 + 5 * Math.sin(x);
    if (s > 0.2) ell(xx, yy, s * 4, 0.32, '#f7ffffb0');
    if (s > 0.75) shine(xx + 1.8, yy, (s - 0.75) * 6.3);
  }
  if (route.length) {
    let [x, y] = route[route.length - 1];
    c.strokeStyle = '#ffffee';
    c.lineWidth = 1;
    c.beginPath();
    c.ellipse((x + 0.5) * T - u, (y + 0.6) * T - v, 8, 5, 0, 0, Math.PI * 2);
    c.stroke();
    route.forEach(([x, y], i) => {
      if (i % 2 === 0) ell(x * T - u + 12, y * T - v + 14, 1.65, 1.3, '#fffad6');
    });
  }
  const objs = props
    .filter(visible)
    .concat(g.entities.filter(visible), [{ kind: 'player', x: hx, y: hy + 0.03 }]);
  const poke = (img, x, y, width, height = 0, flip = false) => {
    if (!img || !img.width || !img.height) return;
    height = height || (width * img.height) / img.width;
    if (img.width > ((width * world.width) / w) * 1.4)
      img = mip(img, Math.ceil((width * world.width) / w), Math.ceil((height * world.height) / h));
    if (flip) {
      c.save();
      c.translate(x, y);
      c.scale(-1, 1);
      c.drawImage(img, -width / 2, -height, width, height);
      c.restore();
    } else c.drawImage(img, x - width / 2, y - height, width, height);
  };
  const tags = [];
  for (let o of objs.sort((a, b) => a.y - b.y)) {
    let { kind, id } = o,
      x = (o.x + 0.5) * T - u,
      y = (o.y + 1) * T - v - 2,
      bob = Math.sin(t / 430 + o.x * 56 + o.y * 7) * 1.3,
      height = 22;
    if (kind === 'player') {
      let step = moving && dt > 0.11 && dt < 0.87 ? 1 + (walkSeq % 2) : 0;
      let sprite = (heroFrames[face + '_' + step] ??= avatar(g.p, face, step));
      shadow(x, y, 11.4, 3.2);
      poke(sprite, x, y + 0.4, 32.3);
      if (!moving && g.steps < 3) {
        let a = y - 47 + bob;
        c.beginPath();
        c.moveTo(x - 4, a - 2);
        c.lineTo(x, a + 1);
        c.lineTo(x + 4, a - 2);
        c.lineCap = 'round';
        c.strokeStyle = '#82501d';
        c.lineWidth = 2.8;
        c.stroke();
        c.strokeStyle = '#fff8b8';
        c.lineWidth = 1.6;
        c.stroke();
      }
      continue;
    }
    if (kind === 'chest') {
      shadow(x, y, 10.6, 2.6);
      poke(art[6 + id], x, y, 22);
      shine(x + 7, y - 18, 2 + bob);
      shine(x - 6, y - 15, 1.7 - bob);
    } else if (kind === 'wild' || kind === 'foe') {
      let img = kind === 'wild' ? images[id] : art[id],
        w1 = kind === 'wild' ? 25 + dex[id].j * 4 : 26;
      height = Math.min(35, (img.height / img.width) * w1 || 22);
      shadow(x, y, w1 * 0.44, 3);
      poke(img, x, y - 1 + bob, w1, height, x < w * 0.5);
      if (kind === 'wild' && !g.dex.includes(id)) shine(x + 10, y - height - 2, 2.1 + bob * 0.7);
      if (kind === 'foe' && hover !== o) tags.push([x, y - height - 6, '!', true]);
    } else if (id === 'fence') {
      shadow(x, y, 12, 1.9);
      poke(decor[2], x, y, 27.5, 14.5);
    } else if (id === 'rock') {
      shadow(x, y, 9, 2.6);
      poke(decor[3], x, y, 21);
    } else if (id === 'sign' || id === 'lamp') {
      let a = id === 'lamp';
      shadow(x, y, 7, 2);
      poke(decor[a ? 0 : 1], x + (a ? 2.5 : 0), y, a ? 14.5 : 18, a ? 36 : 24, x < w / 2 && !a);
      if (a) {
        let glow = c.createRadialGradient(x, y - 28, 0.1, x, y - 28, 9);
        glow.addColorStop(0, '#fff4a985');
        glow.addColorStop(1, '#ffe76600');
        ell(x, y - 28, 9, 9, glow);
      }
    } else {
      let ww = o.w * T,
        img = images[id];
      height = (img.height / img.width) * ww;
      if (!Number.isFinite(height)) continue;
      if (o.y > hy && o.y - hy < height / T && abs(o.x - hx) < o.w * 0.48) c.globalAlpha = 0.45;
      poke(img, x, y, ww, height, id >= 57 && id <= 61 && (o.x * 7 + o.y) % 2 === 1);
      c.globalAlpha = 1;
      if (kind === 'font') {
        for (let i = 0; i < 4; i++)
          shine(x + 19 * Math.cos(i * 1.8), y - 16 + 7 * Math.sin(i * 1.8) + bob, 0.8);
      }
      if (kind === 'tower' && g.cleared) shine(x, y - height + 13, 5 + bob);
      if (o.title) tags.push([x, y - height - 3, o.title]);
    }
    if (o === hover && !o.title && o.kind) tags.push([x, y - height - 12, label(o), false]);
  }
  const layer = $('labels');
  while (layer.children.length > tags.length) layer.lastChild.remove();
  tags.forEach(([x, y, l, danger], i) => {
    let a = layer.children[i] || layer.appendChild(document.createElement('b'));
    if (a.textContent !== l) a.textContent = l;
    const css = danger ? 'alert' : '';
    if (a.className !== css) a.className = css;
    a.style.left = (x / w) * 100 + '%';
    a.style.top = (y / h) * 100 + '%';
  });
  for (let i = 0; i < 32; i++) {
    let x = ((i * 233 + Math.sin(i + t / 1000) * 13 + t * 0.008) % (w + 50)) - 15,
      y = ((i * 137 + t * 0.012) % (h + 40)) - 20;
    if (i % 3 === 0) ell(x, y, 1.88, 0.83, '#ffc2c7d6', Math.cos(i + t * 0.002) * 1.3);
    else ell(x, y, 1.05, 0.75, '#fffcd1b3');
  }
}

function loop(t) {
  if (screen === 'game' && $('modal').hidden && t - lastTick >= 15) {
    tick(t);
    draw(t);
    lastTick = t;
  }

  requestAnimationFrame(loop);
}
