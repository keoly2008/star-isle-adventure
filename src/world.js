// 按存档种子生成岛屿地形，绘制地表，维护可通行区域、野外刷新及寻路。

const W = 96,
  H = 72,
  T = 24,
  X = 48,
  Y = 36,
  dirs = [
    [0, -1],
    [-1, 0],
    [0, 1],
    [1, 0],
  ];
const regions = ['雾松岭', '晴风原', '赤枫坡', '花语林', '潮汐滩', '星落谷', '星湾镇'];
const groups = [
  [3, 5, 8],
  [0, 4, 6],
  [2, 9, 10],
  [7, 14, 16],
  [1, 12, 15],
  [11, 13, 17],
];
const zone = (x, y) =>
  abs(x - X) <= 10 && abs(y - Y) <= 7 ? 6 : Math.min(2, Math.floor(x / 32)) + (y >= 36 ? 3 : 0);
const whichZone = (id) => groups.findIndex((a) => a.includes(dex[id].f));
const makeRand = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) | 0;
  return (seed >>> 0) / 4294967296;
};
const canvas = (w, h) => {
  let c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
};
const mapCanvas = canvas(T * W, T * H),
  mc = mapCanvas.getContext('2d'),
  mini = canvas(W, H);
let tiles,
  props,
  blocked,
  walkable,
  zones,
  trees,
  river,
  heroFrames = {},
  camera = { x: 0, y: 0 },
  lastTick = 0,
  route = [],
  target = null,
  face = 2,
  stepStart = 0,
  moving = false,
  fromX,
  fromY,
  keys = [],
  walkSeq = 0,
  hover = null,
  lastArea = '',
  near = null,
  trail = [],
  mapScale = 2;
function buildLand() {
  const rand = makeRand(g.seed),
    dice = (n) => Math.floor(rand() * n),
    one = (a) => a[dice(a.length)];
  const index = (x, y) => y * W + x;
  blocked = new Set();
  tiles = [];
  props = [];
  trees = [];
  river = [];
  zones = groups.map(() => []);
  function add(x, y, id, w, block = 0, h = 1, kind = '', title = '') {
    let o = { x, y, id, w, kind, title };
    props.push(o);
    if (block)
      for (let xx = x - block + 1; xx <= x + block - 1; xx++)
        for (let yy = y - h + 1; yy <= y; yy++) blocked.add(index(xx, yy));
    return o;
  }
  const r1 = 10 + rand() * 6,
    r2 = 76 + rand() * 7,
    r3 = 49 + rand() * 8;
  const edge = (x, y) =>
    Math.pow(abs(x - 47.5) / 46, 4) +
    Math.pow(abs(y - 35.5) / 33, 4) +
    0.06 * Math.sin(x * 0.45 + y * 0.33) +
    0.05 * Math.cos(y * 0.83 - x * 0.18);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let dx = x - X,
        dy = y - Y,
        a = abs(dx),
        q = abs(dy),
        z = zone(x, y),
        water = edge(x, y) > 1 || x < 2 || y < 2 || x >= W - 2 || y >= H - 2;
      let branch =
        abs(x - (r1 + Math.sin(y / 5) * 3 + Math.cos(y / 8) * 2)) < 1.8 ||
        abs(x - (r2 + Math.cos(y / 5) * 4 + Math.sin(y * 0.39))) < 1.9 ||
        (x > 33 && x < 66 && abs(y - (r3 + Math.sin(x / 5) * 3)) < 2);
      if (
        (x - 27) ** 2 / 45 + (y - 17) ** 2 / 16 < 1 ||
        (x - 65) ** 2 / 44 + (y - 19) ** 2 / 32 < 1 ||
        (x - 25) ** 2 / 36 + (y - 51) ** 2 / 42 < 1 ||
        (x - 67) ** 2 / 36 + (y - 53) ** 2 / 39 < 1
      )
        branch = true;
      let path =
        a <= 1 ||
        q <= 1 ||
        ((abs(dy + 14) <= 1 || abs(dy - 18) <= 1) && x > 6 && x < 90) ||
        ((x === 22 || x === 23 || x === 71 || x === 72) && q < 20);
      if (z === 6)
        path = a <= 1 || q <= 1 || (a <= 4 && q <= 3) || ((a === 6 || a === 7) && dy >= -2 && dy <= 4);
      let kind = water
        ? 'water'
        : branch
          ? path
            ? q <= 1 || abs(dy + 14) <= 1 || abs(dy - 18) <= 1
              ? 'east'
              : 'north'
            : 'water'
          : path
            ? z == 6
              ? 'stone'
              : 'path'
            : 'grass';
      tiles.push(kind);
      if (kind === 'water') {
        river.push([x, y]);
        blocked.add(index(x, y));
      }
    }
  add(42, 34, 54, 4.3, 2, 3, 'home', '旅人小屋');
  add(54, 34, 55, 4.55, 2, 3, 'shop', '星星商店');
  add(48, 35, 62, 2.55, 1, 2, 'font', '');
  add(40, 42, 56, 3.35, 2, 3, 'tower', '星湾灯塔');
  add(55, 42, 54, 4, 2, 3, 'inn', '图鉴小屋');
  for (let [x, y, id] of [
    [38, 33, 57],
    [39, 34, 59],
    [45, 32, 57],
    [51, 32, 57],
    [57, 33, 59],
    [58, 34, 57],
    [38, 41, 57],
    [43, 42, 57],
    [44, 43, 59],
    [51, 43, 57],
    [52, 42, 59],
    [58, 41, 57],
    [40, 31, 57],
    [56, 31, 57],
    [45, 29, 59],
    [50, 29, 59],
  ])
    add(x, y, id, 2.55, 1);
  for (let [x, y] of [
    [39, 35],
    [44, 35],
    [52, 35],
    [57, 35],
    [44, 40],
    [52, 40],
    [45, 41],
    [51, 41],
    [45, 34],
    [51, 34],
    [39, 38],
    [57, 38],
  ])
    add(x, y, 61, 1.34, 1);
  for (let y of [31, 39])
    for (let dx of [-9, -8, -7, -6, -5, -4, -3, 3, 4, 5, 6, 7, 8, 9])
      if (!(y === 39 && abs(dx) === 7)) add(X + dx, y, 'fence', 1, 1);
  for (let dx of [-3, 3]) for (let dy of [-1, 2]) add(X + dx, Y + dy, 'lamp', 0.6, 1);
  for (let dx of [-10, 10]) add(X + dx, 35, 'sign', 0.85, 1, 'sign', '');
  for (let dy of [-7, 7]) add(46, Y + dy, 'sign', 0.85, 1, 'sign', '');
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      if (tiles[index(x, y)] !== 'grass' || zone(x, y) === 6 || abs(x - X) <= 2 || abs(y - Y) <= 2)
        continue;
      if (abs(x - X) < 4 && abs(y - Y) <= 10) continue;
      let z = zone(x, y),
        clump = Math.sin(x * 0.52) + Math.sin(y * 0.61) + Math.cos(x * 0.55 - y * 0.72);
      if (rand() < 0.125 + clump * 0.06 && !(tiles[index(x, y - 1)] !== 'grass' && rand() < 0.9)) {
        let tree = one(
          [
            [60, 60, 60, 57],
            [57, 57, 57, 59],
            [58, 58, 58, 57],
            [59, 59, 59, 57],
            [57, 57, 60, 59],
            [60, 60, 59, 58],
          ][z],
        );
        if (rand() < 0.23) tree = 61;
        if ((!blocked.has(index(x, y - 1)) && !blocked.has(index(x - 1, y))) || rand() < 0.45)
          trees.push(add(x, y, tree, tree === 61 ? 1.23 : 1.85 + rand() * 0.9, 1));
      } else if (rand() < 0.026) add(x, y, 'rock', 0.74, 1);
    }
  walkable = new Set([index(X, 37)]);
  let arr = [X + W * 37];
  for (let i = 0; i < arr.length; i++) {
    let a = arr[i],
      x = a % W,
      y = Math.floor(a / W);
    for (let [dx, dy] of dirs) {
      let p = a + dy * W + dx;
      if (!walkable.has(p) && !blocked.has(p)) {
        walkable.add(p);
        arr.push(p);
      }
    }
    let z = zone(x, y);
    if (
      z < 6 &&
      tiles[a] === 'grass' &&
      abs(y - Y) > 1 &&
      !blocked.has(a + W) &&
      !blocked.has(a + 2 * W)
    )
      zones[z].push([x, y]);
  }
  if (!walkable.has(g.x + g.y * W)) {
    g.x = X;
    g.y = 37;
  }
  paintLand(makeRand(g.seed ^ 13871));
}

const landScale = 2,
  ground = new Image(),
  decor = A.decor.map((src) => {
    let i = new Image();
    i.src = src;
    return i;
  });
ground.src = A.floor;
const redrawLand = () => {
  if (g && tiles) paintLand(makeRand(g.seed ^ 13871));
};
Promise.all([ground, ...decor, ...images].map((i) => i.decode().catch(() => {}))).then(redrawLand);
const surfaces = [];
function pattern(q, unit) {
  if (!ground.naturalWidth) return ['#9acb5f', '#f1c886', '#fde9bf', '#55caca'][q];
  if (!surfaces[q]) {
    const l = ground.width / 2;
    const tile = canvas(768, 768),
      a = tile.getContext('2d');
    a.imageSmoothingQuality = 'high';
    for (let j = 0; j < 2; j++)
      for (let i = 0; i < 2; i++) {
        a.setTransform(i ? -1 : 1, 0, 0, j ? -1 : 1, i * 768, j * 768);
        a.drawImage(ground, (q % 2) * l + 4, Math.floor(q / 2) * l + 4, l - 8, l - 8, 0, 0, 384, 384);
      }
    surfaces[q] = mc.createPattern(tile, 'repeat');
  }
  surfaces[q].setTransform(new DOMMatrix().scaleSelf(unit / 384, (unit / 384) * 0.84));
  return surfaces[q];
}
// Follow each island outline, rounding corners while keeping the walkable cell centres fixed.
function contour(check, seed, amp, detail) {
  const rand = makeRand(seed),
    map = new Map(),
    p = new Path2D();
  const match = (x, y) => x >= 0 && x < W && y >= 0 && y < H && check(tiles[x + y * W]);
  function seg(x, y, a, b) {
    let k = y * (W + 1) + x;
    if (!map.has(k)) map.set(k, []);
    map.get(k).push(b * (W + 1) + a);
  }
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++)
      if (match(x, y)) {
        if (!match(x, y - 1)) seg(x, y, x + 1, y);
        if (!match(x + 1, y)) seg(x + 1, y, x + 1, y + 1);
        if (!match(x, y + 1)) seg(x + 1, y + 1, x, y + 1);
        if (!match(x - 1, y)) seg(x, y + 1, x, y);
      }
  while (map.size) {
    let start = map.keys().next().value,
      k = start,
      arr = [];
    do {
      const a = map.get(k);
      if (!a) break;
      arr.push([(k % (W + 1)) * T, (0 | (k / (W + 1))) * T]);
      const nxt = a.pop();
      if (!a.length) map.delete(k);
      k = nxt;
    } while (k !== start);
    const n = arr.length;
    if (!n) break;
    let pts = [];
    for (let i = 0; i < n; i++) {
      let [a, b] = arr[(i + n - 1) % n],
        [x, y] = arr[i],
        [l, f] = arr[(i + 1) % n];
      let smooth = (t, m, r) => t * 0.25 + 0.5 * m + 0.25 * r;
      pts.push([smooth(a, x, l) + (rand() - 0.5) * amp, smooth(b, y, f) + (rand() - 0.5) * amp]);
    }
    let line = [];
    for (let i = 0; i < n; i++) {
      const [a, b] = pts[i],
        [x, y] = pts[(i + 1) % n];
      line.push([a, b]);
      if (detail)
        for (let t of [0.33, 0.66])
          line.push([
            a + (x - a) * t + (rand() - 0.5) * amp * 0.55,
            b + (y - b) * t + (rand() - 0.5) * amp * 0.55,
          ]);
    }
    p.moveTo((line.at(-1)[0] + line[0][0]) / 2, (line.at(-1)[1] + line[0][1]) / 2);
    for (let i = 0; i < line.length; i++) {
      let [x, y] = line[i],
        [a, b] = line[(i + 1) % line.length];
      p.quadraticCurveTo(x, y, (x + a) / 2, (y + b) / 2);
    }
    p.closePath();
  }
  return p;
}
function paintLand(rand) {
  let c = mc,
    w = W * T,
    h = H * T,
    ready = decor.every((i) => i.naturalWidth > 0);
  if (mapCanvas.width !== w * landScale) {
    mapCanvas.width = w * landScale;
    mapCanvas.height = h * landScale;
  }
  c.setTransform(landScale, 0, 0, landScale, 0, 0);
  c.imageSmoothingEnabled = true;
  c.imageSmoothingQuality = 'medium';
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const one = (a) => a[Math.floor(rand() * a.length)],
    at = (x, y) => tiles[x + W * y];
  const road = (k) => k === 'stone' || k === 'path' || k === 'east' || k === 'north',
    land = (k) => k !== 'water' && k !== 'east' && k !== 'north';
  const shore = contour(land, g.seed, 6.1, true),
    paths = contour(road, g.seed ^ 91, 5.1, true),
    paved = contour((k) => k === 'stone', g.seed, 1, false);
  const rect = (x, y, a, b, col) => {
    c.fillStyle = col;
    c.fillRect(x, y, a, b);
  };
  const fill = (p, col) => {
    c.fillStyle = col;
    c.fill(p, 'evenodd');
  };
  const stroke = (p, color, width, offset = 0) => {
    c.save();
    c.translate(0, offset);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(p);
    c.restore();
  };
  const ellipse = (x, y, r, s, col) => {
    c.fillStyle = col;
    c.beginPath();
    c.ellipse(x, y, r, s, 0, 0, 2 * Math.PI);
    c.fill();
  };
  function wash(x, y, r, s, color) {
    c.save();
    c.translate(x, y);
    c.scale(r, s);
    let sm = c.createRadialGradient(0, 0, 0.03, 0, 0, 1);
    sm.addColorStop(0, color);
    sm.addColorStop(1, color.slice(0, 7) + '00');
    rect(-1, -1, 2, 2, sm);
    c.restore();
  }
  // Shallow water and the warm rock lip
  rect(0, 0, w, h, pattern(3, 194));
  let ocean = c.createLinearGradient(0, 0, w, h);
  ocean.addColorStop(0, '#1a70b69c');
  ocean.addColorStop(0.56, '#1978a361');
  ocean.addColorStop(1, '#186fae8f');
  rect(0, 0, w, h, ocean);
  for (let n = 52; n >= 10; n -= 3) stroke(shore, '#7bf9e416', n);
  stroke(shore, '#ffffee44', 11, 3);
  stroke(shore, '#fffedaad', 7.2, 4.3);
  stroke(shore, '#9f703d', 5.6, 4);
  stroke(shore, '#eab673', 5, 2);
  stroke(shore, '#7d974b', 4);
  stroke(shore, '#bed76b', 2);
  fill(shore, pattern(0, 146));
  c.save();
  c.clip(shore, 'evenodd');
  for (const [x, y, r, s, t] of [
    [245, 260, 720, 770, '#237f7a85'],
    [1160, 224, 585, 570, '#57b66947'],
    [1955, 390, 880, 860, '#ffab4058'],
    [230, 1390, 700, 800, '#339b704a'],
    [1150, 1510, 570, 540, '#edeb923b'],
    [1911, 1320, 850, 850, '#307b9573'],
  ])
    wash(x, y, r, s, t);
  for (let i = 0; i < 450; i++) {
    let x = rand() * w,
      y = rand() * h;
    wash(
      x,
      y,
      45 + rand() * 105,
      25 + rand() * 66,
      one(['#147d8245', '#fff97844', '#20796033', '#fff49a22']),
    );
  }
  // Fading trail shoulders
  stroke(paths, '#a2914130', 10);
  stroke(paths, '#d3b6646b', 6);
  stroke(paths, '#e2bc7288', 3.5);
  fill(paths, pattern(1, 153));
  stroke(paths, '#ffd17a33', 3);
  c.save();
  c.clip(paths, 'evenodd');
  stroke(paved, '#9b7642ad', 4.9);
  stroke(paved, '#fff1c3', 3);
  fill(paved, pattern(2, 208));
  fill(paved, '#fff3dc3d');
  c.restore();
  // Stone compass in the plaza
  let sx = (X + 0.5) * T,
    sy = (Y + 0.5) * T;
  c.save();
  c.translate(sx, sy);
  c.scale(1, 0.82);
  function ring(r, w, color) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }
  ring(69, 11, '#f4db9b80');
  for (let r of [52, 61, 65, 74]) {
    ring(r, 1.6, '#ad86466a');
    ring(r + 0.9, 0.85, '#fffadae8');
  }
  for (let j = 0; j < 32; j++) {
    c.rotate(Math.PI / 16);
    c.beginPath();
    c.moveTo(-2, 69);
    c.lineTo(0, 65);
    c.lineTo(2, 69);
    c.lineTo(0, 73);
    c.closePath();
    c.fillStyle = j % 4 ? '#be91476b' : '#a17a47a6';
    c.fill();
    if (j % 4 === 0) {
      let length = j % 8 === 0 ? 61 : 47;
      c.beginPath();
      c.moveTo(0, -length);
      c.lineTo(9, -14);
      c.lineTo(0, -21);
      c.lineTo(-9, -14);
      c.closePath();
      c.strokeStyle = '#b18b4c99';
      c.lineWidth = 1.2;
      c.stroke();
      c.fillStyle = '#fffadba6';
      c.fill();
      c.beginPath();
      c.moveTo(0, -length);
      c.lineTo(0, -21);
      c.lineTo(-9, -14);
      c.closePath();
      c.fillStyle = '#b58c5480';
      c.fill();
    }
  }
  c.restore();
  const grass = (x, y, q = 1) => {
    let a = one(['#548948ba', '#80a634bf', '#a4ca46a8', '#577f48b0', '#e1e86b99']);
    for (let m = -1; m <= 1; m++) {
      let v = q * (1.1 + rand() * 2);
      c.beginPath();
      c.moveTo(x, y);
      c.quadraticCurveTo(x + v * m * 0.2, y - 1, x + m * v, y - v);
      c.quadraticCurveTo(x + m * v * 0.8 + q * 0.15, y - 0.5, x + q * 0.77, y + 0.5);
      c.fillStyle = a;
      c.fill();
    }
  };
  for (let y = 1; y < H - 1; y++)
    for (let x = 1; x < W - 1; x++) {
      let k = at(x, y),
        xx = (x + 0.5) * T,
        yy = (y + 0.5) * T,
        z = zone(x, y);
      if (k === 'grass') {
        for (let [dx, dy] of dirs) {
          let other = at(x + dx, y + dy);
          if (other === 'grass') continue;
          let a = xx + dx * 11,
            b = yy + dy * 11;
          for (let j = 0; j < 14; j++) {
            let x1 = a + (rand() - 0.5) * (dy ? 25 : 7),
              y1 = b + (rand() - 0.5) * (dx ? 25 : 7);
            if (rand() < 0.29)
              ellipse(
                x1,
                y1,
                rand() * 1.5 + 0.45,
                rand() + 0.33,
                one(['#fff4b1ad', '#c2914d96', '#859745bb', '#f1c479a3']),
              );
            else grass(x1, y1, 0.68 + rand() * 0.55);
          }
        }
        let times = 2 + Math.floor(rand() * 4);
        for (let j = 0; j < times; j++)
          grass(xx + (rand() - 0.5) * 22, yy + (rand() - 0.5) * 22, rand() + 0.38);
        if (ready && rand() < (z === 6 ? 0.54 : 0.27)) {
          let id = one(
            [
              [4, 5, 8],
              [4, 6, 8, 8],
              [6, 6, 8],
              [7, 4, 5],
              [4, 5, 6, 8],
              [5, 5, 4],
              [4, 4, 7, 5, 6, 8],
            ][z],
          );
          let img = decor[id],
            r = 6 + rand() * 7,
            ay = yy + rand() * 13 - 4;
          wash(xx, ay, r * 0.65, 2.8, '#16472855');
          c.drawImage(img, xx - r / 2, ay - r * 0.95, r, r);
          for (let m = 0; m < 11; m++) {
            let px = xx + rand() * 19 - 10,
              py = ay + rand() * 12 - 6;
            ellipse(px, py + 0.5, 0.83, 0.66, '#6166316b');
            ellipse(px, py, 0.8, 0.6, one(['#fffbdb', '#ffffef', '#ffd560', '#ffeba5']));
          }
        }
      } else if (k === 'path' && rand() < 0.28) {
        for (let m = 0; m < 4; m++) {
          let a = xx + 9 * rand(),
            d = yy + 6 * rand(),
            r = rand() * 1.3;
          ellipse(a, d, r, r * 0.76, '#99673660');
          ellipse(a, d - 0.47, r, r * 0.7, '#fff2bb97');
        }
      }
    }
  // A soft canopy shadow projected onto the ground.
  for (const o of props) {
    const u = (o.x + 0.5) * T,
      v = (o.y + 1) * T - 2,
      sz = o.w * T;
    if (typeof o.id !== 'number') continue;
    if (o.id >= 57 && o.id <= 60) {
      wash(u + 9, v - 1, sz * 0.8, sz * 0.38, '#104d4f69');
      wash(u, v, sz * 0.52, sz * 0.19, '#22463766');
      for (let i = 0; i < 33; i++)
        ellipse(
          u + 14 + (rand() - 0.5) * sz,
          v + sz * (rand() - 0.5) * 0.41,
          rand() * 4 + 1,
          rand() * 2 + 1,
          '#203c2c13',
        );
    } else wash(u + 5, v - 3, sz * 0.78, sz * 0.22, '#3b3d3870');
  }
  c.restore();

  // Plank decks span the stream in one piece. Keep the contact points on the same road tiles.
  let done = new Set();
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      let k = at(x, y);
      if ((k !== 'east' && k !== 'north') || done.has(x + y * W)) continue;
      let cells = [[x, y]];
      done.add(x + W * y);
      for (let i = 0; i < cells.length; i++) {
        let [cx, cy] = cells[i];
        for (let [a, b] of dirs) {
          let z = cx + a + (cy + b) * W;
          if (at(cx + a, cy + b) === k && !done.has(z)) {
            cells.push([cx + a, cy + b]);
            done.add(z);
          }
        }
      }
      const flip = k === 'north',
        xx = cells.map((pt) => pt[0]),
        yy = cells.map((pt) => pt[1]);
      const x0 = Math.min(...xx),
        x1 = Math.max(...xx),
        y0 = Math.min(...yy),
        y1 = Math.max(...yy);
      let width = (flip ? x1 - x0 : y1 - y0) * T + T - 1.6,
        span = (flip ? y1 - y0 : x1 - x0) * T + T + 14;
      c.save();
      c.translate(x0 * T + (flip ? 0.8 : -7), y0 * T + (flip ? -7 : 0.8));
      if (flip) c.transform(0, 1, 1, 0, 0, 0);
      const line = (d, color, r) => {
        c.strokeStyle = color;
        c.lineWidth = r;
        c.stroke(new Path2D(d));
      };
      const block = (x, y, w, h, r, fill, border = '', a = 0.5) => {
        c.beginPath();
        c.roundRect(x, y, w, h, r);
        c.fillStyle = fill;
        c.fill();
        if (border) {
          c.strokeStyle = border;
          c.lineWidth = a;
          c.stroke();
        }
      };
      const wood = (x, y, x1, y1, cs) => {
        let gr = c.createLinearGradient(x, y, x1, y1);
        cs.forEach((col, i) => gr.addColorStop(i / (cs.length - 1), col));
        return gr;
      };
      block(1, 1, span + 2, width + 2, 3, '#173b4959');
      block(0, 0, span, width, 3, '#794b31', '#634638', 1);
      let n = Math.round(span / 7.6),
        plank = span / n;
      for (let i = 0; i < n; i++) {
        let a = i * plank + 0.26,
          q = plank - 0.46,
          base = one(['#dd985b', '#df9b5f', '#e1a568', '#d8934d']);
        block(
          a,
          0.28,
          q,
          width - 0.56,
          0.9,
          wood(a, 1, a, width, ['#975b38', base, '#eabb7c', base, '#91492d']),
        );
        line(`M${a + 0.55} 1.5 V${width - 1.6}`, '#ffe79c9e', 0.53);
        for (let j = 0; j < 4; j++) {
          let x1 = a + 1 + rand() * (q - 2),
            y1 = rand() * width * 0.65,
            dy = rand() * 0.29 * width;
          line(
            `M${x1} ${y1}q${rand() * 2 - 1} ${dy / 2} 0 ${dy}`,
            one(['#97562b80', '#fff2ac75']),
            0.34,
          );
        }
        if (rand() < 0.25)
          ellipse(a + q * 0.44, rand() * width * 0.6 + width * 0.2, 0.77, 1.9, '#9c603162');
        for (let z of [4.4, width - 4.4]) {
          ellipse(a + q / 2, z, 0.68, 0.68, '#643c2a');
          ellipse(a + q / 2 - 0.15, z - 0.17, 0.35, 0.35, '#fdde95');
        }
      }
      const posts = Math.max(2, Math.ceil(span / 27));
      for (let off of [0, width]) {
        for (let i = 0; i < posts; i++) {
          let a = (i * span) / posts,
            dx = span / posts;
          let cord = `M${a} ${off}q${dx / 2} ${flip ? 3 : 5} ${dx} 0`;
          line(cord, '#663c26', 2.4);
          line(cord, '#d69748', 1.58);
          line(cord, '#ffeaba', 0.42);
        }
        for (let i = 0; i <= posts; i++) {
          let a = (i * span) / posts;
          ellipse(a + 1, off + 1.8, 4, 2.9, '#57372279');
          block(
            a - 3,
            off - 1,
            6,
            5,
            1,
            wood(a - 3, off, a + 3, off, ['#965327', '#e7a359', '#90512e']),
            '#72452a',
          );
          ellipse(a, off, 3.6, 3.2, '#734325');
          ellipse(a, off - 0.5, 3.2, 2.6, '#ffde89');
          ellipse(a, off - 0.45, 2.35, 1.9, '#c68b46');
          ellipse(a - 0.22, off - 0.7, 1.4, 1.1, '#e6ae6a');
          if (ready && (i === 0 || i === posts) && !flip) c.drawImage(decor[8], a - 7, off - 9, 14, 13);
        }
      }
      c.restore();
    }

  mini.width = W * 8;
  mini.height = H * 8;
  const mm = mini.getContext('2d');
  mm.imageSmoothingQuality = 'high';
  mm.drawImage(mapCanvas, 0, 0, W * 8, H * 8);
  for (let { x, y, id, w } of props)
    if (typeof id === 'number' && images[id].naturalWidth) {
      let a = w * 8;
      mm.drawImage(images[id], (x + 0.5) * 8 - a / 2, (y + 1) * 8 - a, a, a);
    }
}

function free(x, y) {
  return walkable.has(x + y * W) && x >= 0 && x < W && y >= 0 && y < H;
}
function placement(z) {
  let p;
  for (let n = 0; n < 120; n++) {
    p = pick(zones[z]);
    if (g.entities.every((o) => dist(...p, o.x, o.y) >= (n > 90 ? 1 : 2.8)) && dist(g.x, g.y, ...p) > 2)
      return p;
  }
  return zones[z].find(([x, y]) => !g.entities.some((o) => x === o.x && y === o.y)) || p;
}
function wildId(z) {
  let pool = groups[z].flatMap((i) => [3 * i, 3 * i + 1, 3 * i + 2]),
    missing = pool.filter(
      (id) => !g.dex.includes(id) && !g.entities.some((o) => o.kind === 'wild' && o.id === id),
    );
  if (missing.length && Math.random() < 0.74) return pick(missing);
  return pick(groups[z]) * 3 + pick([0, 0, 0, 1, 1, 2]);
}
function spawn(z, kind, id, at) {
  let [x, y] = at && free(...at) ? at : placement(z);
  g.entities.push({
    x,
    y,
    z,
    kind,
    id: id ?? (kind === 'chest' ? pick([0, 0, 0, 1, 1, 2]) : kind === 'foe' ? rnd(6) : wildId(z)),
  });
}
function generate() {
  buildLand();
  spawn(6, 'chest', 0, [49, 37]);
  spawn(1, 'wild', [0, 3, 6].filter((i) => i !== starter)[0], [49, 28]);
  spawn(4, 'wild', 3, [49, 44]);
  spawn(5, 'foe', 0, [59, 37]);
  spawn(3, 'wild', 21, [37, 36]);
  for (let z = 0; z < 6; z++) {
    for (let i = 0; i < 13; i++) spawn(z, 'wild');
    for (let i = 0; i < 6; i++) spawn(z, 'chest');
    for (let i = 0; i < 5; i++) spawn(z, 'foe');
  }
}
function replaceEntity(o) {
  g.entities.splice(g.entities.indexOf(o), 1);
  if (o.z < 6) spawn(o.z, o.kind);
}
function findPath(x, y, range = 0) {
  let start = g.x + W * g.y,
    list = [start],
    prev = new Map([[start, -1]]);
  for (let i = 0; i < list.length; i++) {
    let a = list[i],
      u = a % W,
      v = Math.floor(a / W);
    if (dist(u, v, x, y) <= range) {
      let out = [];
      while (a !== start) {
        out.push([a % W, Math.floor(a / W)]);
        a = prev.get(a);
      }
      return out.reverse();
    }
    for (let [dx, dy] of dirs) {
      let n = a + dx + dy * W;
      if (walkable.has(n) && !prev.has(n)) {
        list.push(n);
        prev.set(n, a);
      }
    }
  }
  return null;
}
