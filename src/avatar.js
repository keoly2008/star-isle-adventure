// 角色的多视角分层渲染。换色时保留面部细节、轮廓和金属饰品。

const palettes = {
  hair: ['#543345', '#253758', '#b86132', '#f8b842', '#b5bacd', '#ec7ca0', '#734385'],
  skin: ['#ffe5c9', '#fbcca9', '#f0a475', '#cb8157', '#965039', '#613334'],
  cloth: ['#dc3d3d', '#2976d7', '#19ae94', '#ffb92e', '#8755bf', '#e26da0'],
};
const styles = {
  cut: ['风吹短发', '暖阳贝雷帽', '海风卷发', '元气双髻', '探险头巾', '绒耳帽'],
  wear: ['旅行夹克', '水手服', '探险斗篷', '背带裤', '林间短裙', '流金沙袍'],
};
let P = { name: '小星', gender: 0, cut: 0, wear: 0, hair: 0, skin: 1, cloth: 0 },
  starter = 0,
  lookDir = 2;
function logo() {
  $('title').src = A.logo;
}
const atelier = (() => {
  const layers = {},
    cache = new Map(),
    poseCache = new Map(),
    rad = 900;
  for (const [id, part] of Object.entries(A.hero)) {
    const img = (layers[id] = new Image());
    img.src = part.src;
  }
  const keyOf = (p) => [p.gender, p.cut, p.hair, p.skin, p.wear, p.cloth].join('');
  // Tonal ramps keep the hand-painted highlights and material shading when dyeing an outfit.
  const gradient = (spec) => {
    const colors = spec.split(' ').map((v) => v.match(/../g).map((c) => parseInt(c, 16)));
    return Array.from({ length: 256 }, (_, n) => {
      let f = (n / 255) * (colors.length - 1),
        j = Math.min(Math.floor(f), colors.length - 2);
      return colors[j].map((x, i) => x + (colors[j + 1][i] - x) * (f - j));
    });
  };
  const hairRamp = [
    '100b17 261623 492837 663943 865052 9e6763 d09682 f6c799 fff3cb',
    '050a1e 121733 192545 293c5c 3b577e 52709c 8aaaca d3dbef ffffe7',
    '290f1b 572325 90311d bd5321 e77a37 f49951 fbb667 ffdb99 fffbd9',
    '341617 75401f c47729 eca739 ffc362 ffd57a ffe195 ffefc2 fffff4',
    '151834 444667 8389a0 a7b0ca c1cae0 d6dded e5ecfb f6fbff ffffff',
    '3a142d 742240 a2375c cf5375 f1849f fda7b4 ffc0c7 ffead9 fffbed',
  ].map(gradient);
  const clothRamp = [
    null,
    '0a0827 131345 192969 1b468e 2469be 2987e6 59b3ff 9edaff f3fcff',
    '071525 082a38 0a464c 066862 0e9888 18b696 55dfb0 98f2d6 eefff2',
    '341321 6e2719 9c4115 b96a16 de8b11 ffac17 ffd659 fff194 fffbd8',
    '230b2a 311042 461c6b 603498 8650bf a05ddb bf84ee d6affb fff1ff',
    '260e23 4c1336 7e1947 a22961 d73e81 ec679e ff92bf ffb9de fff5ee',
  ].map((x) => x && gradient(x));
  const skinRamp = [
    '341521 6d3227 ce7854 ffc699 ffe6ca fffef0',
    '341521 6d3227 ce7854 f4a473 fbcca9 fffef0',
    '2d141b 62231b 9d4b27 c96f38 f2a678 ffecc3',
    '2a141b 4c1a1a 803923 aa582f cd7e53 ffd796',
    '1b0c19 3d1516 5d221f 763220 995238 eca968',
    '140b13 290e16 381520 4a2125 683635 bd7750',
  ].map(gradient);
  const sat = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
  const memo = (map, key, value, limit) => {
    if (map.size >= limit) map.delete(map.keys().next().value);
    map.set(key, value);
    return value;
  };
  function dye(p, name, index, body) {
    const k = name + '_' + index + '_' + (body ? '' : p.hair + '_' + p.skin + '_') + p.cloth;
    if (cache.has(k)) return cache.get(k);
    let [left, top, w, h] = A.hero[name].crops[index],
      layer = canvas(w, h);
    const c = layer.getContext('2d', { willReadFrequently: true });
    c.drawImage(layers[name], left, top, w, h, 0, 0, w, h);
    const pixels = c.getImageData(0, 0, w, h),
      d = pixels.data;
    const cloth = clothRamp[p.cloth],
      hair = hairRamp[p.hair],
      skin = skinRamp[p.skin];
    const back = name === 'boyback',
      side = name === 'boyside',
      girl = name === 'girl';

    // Align a protection mask to the ink around mouths, lashes, irises and pins.
    const mx =
      (side
        ? [369, 891, 1395, 373, 881, 1412]
        : girl
          ? [270, 773, 1294, 272, 772, 1294]
          : [276, 777, 1291, 273, 774, 1292])[index] - left;
    const my =
      (side
        ? [369, 369, 369, 883, 883, 883]
        : girl
          ? [371, 371, 371, 897, 897, 897]
          : [374, 374, 373, 891, 892, 892])[index] - top;
    let guard = null;
    if (!body && !back) {
      const a = canvas(w, h).getContext('2d', { willReadFrequently: true });
      a.translate(mx, my);
      a.fill(
        new Path2D(
          side
            ? 'M-26 6 Q-2 -1 26 2 Q12 46 0 45 Q-22 45 -26 6Z'
            : girl
              ? 'M-29 6 Q0 -4 29 6 C29 31 15 45 0 45 C-15 45 -29 31 -29 6Z'
              : 'M-35 6 Q0 -4 35 6 C31 26 19 43 0 43 C-19 43 -31 26 -35 6Z',
        ),
      );
      function eye(x, y, w, h) {
        a.beginPath();
        a.ellipse(x, y, w, h, 0, 0, Math.PI * 2);
        a.fill();
      }
      if (side) {
        eye(-50, -65, 31, 27);
        eye(29, -65, 8, 24);
      } else {
        for (let z of [-1, 1]) {
          if (girl) eye(z * 65, -56, 32, 28.5);
          else eye(z * 69, -63, 33.5, 28.5);
        }
      }
      if (girl) {
        let xx = [385, 889, 1406, 385, 891, 1409][index] - left - mx,
          yy = [225, 235, 228, 755, 741, 777][index] - top - my;
        if (index !== 4) eye(xx, yy, 36, 37);
      }
      guard = a.getImageData(0, 0, w, h).data;
    }
    const mask = new Uint8Array(w * h);
    for (let y = 0, i = 0; y < h; y++)
      for (let x = 0; x < w; x++, i += 4) {
        if (!d[i + 3]) continue;
        const r = d[i],
          g = d[i + 1],
          b = d[i + 2],
          red = r - b,
          warm = g - b;
        let mix = 0,
          color;
        let hat =
          !body &&
          ((index === 1 && y < h * 0.57) ||
            (index === 5 && y < h * 0.66) ||
            (index === 4 &&
              (y < h * 0.52 || x > mx + (side ? 50 : 155) || (y > my + 14 && x > mx + 119))) ||
            (index === 3 && y < h * 0.57));
        const clothZone = body
          ? y < h * [0.58, 0.66, 0.755, 0.68, 0.65, 0.74][index]
          : hat || (back && [1, 3, 4, 5].includes(index));
        const tone = red > 0 ? warm / red : 1;
        if (
          cloth &&
          clothZone &&
          red > 18 &&
          r > g &&
          tone < 0.23 &&
          !(guard && guard[i + 3] > 0) &&
          tone > -0.78
        ) {
          let strength =
            sat((0.209 - tone) * 12) *
            sat((red - (body ? 18 : 11)) / (body ? 34 : 25)) *
            sat((r - g - 10) / 31) *
            sat((tone + 0.78) / 0.31);
          if (body && tone > 0.09) strength *= sat((r - 77) / 47);
          mask[i >> 2] = 255 * strength;
          if (strength > 0.32) continue;
        }
        if (body) continue;
        const prev = guard && !(b > g + 6 && r > g + 4 && red < 90) ? guard[i + 3] / 255 : 0;
        if (prev >= 0.99) continue;
        const inFace =
          !back && y > my - 216 && x > mx - (side ? 206 : 161) && x < mx + (side ? 49 : 161);
        if (hair && b > g - 4 && r > g - 9 && red < 98 && !(hat && red > 63)) {
          mix = sat((b - g + 5) / 7) * sat((r - g + 9) / 14) * sat((98 - red) / 15);
          color = hair[Math.min(255, Math.round(0.34 * r + 0.32 * g + 0.34 * b))];
        } else if (inFace && p.skin !== 1 && red > 0 && warm >= -2) {
          const accessory =
            (index === 4 && (x > mx + (side ? 50 : 155) || y < my - 158)) ||
            (index === 3 && y < my - 95 && (x < w * 0.31 || x > w * 0.69)) ||
            (index === 5 && y < my - 170) ||
            (index === 1 && y < my - 185);
          if (!accessory) {
            mix = sat((red + 1) / 14) * sat((warm + 4) / 7) * sat((r - 37) / 28);
            if (red < 54 && warm / red > 0.61 && y < my - 30) mix *= 0.1;
            const l = Math.min(255, Math.round((r * 0.33 + g * 0.44 + b * 0.23) * 0.967));
            color = skin[l];
            if (g < 178 && r - g > 60) color = [color[0] + (r - g - 60) * 0.29, color[1], color[2] + 3];
          }
        }
        mix *= 1 - prev;
        if (color && mix > 0) {
          d[i] = r + (color[0] - r) * mix;
          d[i + 1] = g + (color[1] - g) * mix;
          d[i + 2] = b + (color[2] - b) * mix;
        }
      }
    if (cloth) {
      for (let y = 1, j = w + 1; y < h - 1; y++, j += 2)
        for (let x = 1; x < w - 1; x++, j++) {
          if (mask[j] < 4) continue;
          const sum = (mask[j] * 4 + mask[j - 1] + mask[j + 1] + mask[j - w] + mask[j + w]) / 8;
          const v = sat(sum / 180) * sat(mask[j] / 210);
          let i = j * 4,
            r = d[i],
            g = d[i + 1],
            b = d[i + 2];
          const color = cloth[Math.min(255, Math.round(0.55 * r + 0.26 * g + 0.19 * b))];
          d[i] = r + (color[0] - r) * v;
          d[i + 1] = g + (color[1] - g) * v;
          d[i + 2] = b + (color[2] - b) * v;
        }
    }

    c.putImageData(pixels, 0, 0);
    return memo(cache, k, layer, 18);
  }

  const anchors = {
    boy: [
      [275, 450],
      [777, 450],
      [1291, 449],
      [273, 969],
      [774, 969],
      [1292, 971],
    ],
    girl: [
      [270, 449],
      [772, 449],
      [1293, 449],
      [272, 976],
      [772, 976],
      [1295, 976],
    ],
    boyback: [
      [274, 452],
      [771, 452],
      [1267, 470],
      [265, 986],
      [768, 985],
      [1269, 986],
    ],
    boyside: [
      [279, 447],
      [799, 447],
      [1305, 448],
      [284, 962],
      [791, 962],
      [1310, 962],
    ],
    outfit: [300, 774, 1269, 288, 764, 1265],
    outfitback: [266, 769, 1258, 266, 763, 1261],
    outfitside: [277, 762, 1260, 265, 765, 1260],
  };
  // Animated legs are separate cutouts, pivoting at the top of the sock.
  function stepPose(ctx, body, kind, w, phase, mid) {
    const side = kind === 'outfitside',
      rear = kind === 'outfitback';
    const hip = [0.629, 0.616, 0.668, 0.639, 0.667, 0.699][w] * body.height;

    if (side) {
      // Pose each complete far/near boot under the hem for the two stride frames.
      const [x0, y0] = A.hero[kind].crops[w];
      const x = [253, 731, 1258, 246, 726, 1247][w] - x0,
        y = [324, 319, 346, 837, 844, 863][w] - y0;
      let end = body.height - y;
      const boot = new Path2D();
      boot.moveTo(-43, -5);
      boot.lineTo(42, -5);
      boot.lineTo(35, end * 0.28);
      boot.lineTo(39, end * 0.53);
      boot.quadraticCurveTo(92, end * 0.71, 87, end * 0.94);
      boot.lineTo(87, end + 1);
      boot.lineTo(-53, end + 1);
      boot.lineTo(-46, end * 0.32);
      boot.closePath();
      for (let sign of [1, -1]) {
        ctx.save();
        ctx.translate(x + (sign === 1 ? 29 : 0), y - 3);
        ctx.rotate(-sign * phase * 0.285);
        ctx.clip(boot);
        ctx.drawImage(body, -x, -y);
        ctx.restore();
      }
      ctx.drawImage(body, 0, 0, body.width, y + 4, 0, 0, body.width, y + 4);
      return;
    }

    const split = mid;
    function piece(id) {
      ctx.save();
      const sign = id === 1 ? -1 : 1,
        forward = phase * sign > 0;
      if ((!rear && forward) || (rear && !forward)) {
        const x = mid + sign * 53;
        ctx.translate(x, hip - 2);
        ctx.rotate(sign * 0.085);
        ctx.scale(1, 0.79);
        ctx.translate(-x, -hip);
      }
      ctx.beginPath();
      if (id === 1) ctx.rect(0, hip - 1, split + 0.6, body.height - hip + 2);
      else ctx.rect(split - 0.6, hip - 1, body.width - split + 1, body.height - hip + 2);
      ctx.clip();
      ctx.drawImage(body, 0, 0);
      ctx.restore();
    }
    piece(2);
    piece(1);
    ctx.drawImage(body, 0, 0, body.width, hip + 6, 0, 0, body.width, hip + 6);
  }
  function compose(p, dir, phase = 0, hd = true) {
    const side = dir === 1 || dir === 3,
      back = dir === 0;
    const head = side ? 'boyside' : back ? 'boyback' : p.gender ? 'girl' : 'boy',
      body = back ? 'outfitback' : side ? 'outfitside' : 'outfit';
    if (!layers[head].naturalWidth || !layers[body].naturalWidth) return;
    const key = keyOf(p) + '_' + dir + '_' + phase + '_' + hd;
    if (poseCache.has(key)) return poseCache.get(key);
    const { wear, cut } = p;
    const cloth = dye(p, body, wear, true),
      locks = dye(p, head, cut, false);
    const [ax, ay] = anchors[head][cut],
      [xl, yt] = A.hero[head].crops[cut],
      mid = anchors[body][wear] - A.hero[body].crops[wear][0];
    const lift = phase ? 12 : 0;
    const ui = canvas(hd ? 656 : 328, hd ? rad : rad / 2);
    const c = ui.getContext('2d');
    c.imageSmoothingEnabled = true;
    c.imageSmoothingQuality = 'high';
    if (!hd) c.scale(0.5, 0.5);
    if (dir === 1) {
      c.translate(656, 0);
      c.scale(-1, 1);
    }
    const size = 486 / cloth.height,
      shoulder = 888 - 486 - lift;
    c.save();
    c.translate(328, shoulder);
    c.scale(size, size);
    c.translate(-mid, 0);
    if (phase) stepPose(c, cloth, body, wear, phase, mid);
    else c.drawImage(cloth, 0, 0);
    c.globalCompositeOperation = 'source-atop';
    const shade = c.createRadialGradient(mid, -15, 30, mid, -15, 156);
    shade.addColorStop(0, '#4214288f');
    shade.addColorStop(1, '#42142800');
    c.fillStyle = shade;
    c.fillRect(0, 0, cloth.width, 180);
    c.restore();
    c.save();
    c.translate(
      328 + (side ? 3 : phase * 4),
      shoulder + (back ? 76 : side ? 60 : [56, 63, 60, 46, 45, 51][wear]),
    );
    if (phase) c.rotate(side ? 0.042 : 0.021 * phase);
    const scale = back ? 0.95 : side ? 0.981 : 1.015;
    c.scale(scale, scale);
    c.translate(xl - ax, yt - ay);
    c.drawImage(locks, 0, 0);
    if (side && p.gender && cut !== 4) {
      const [cx, cy] = [
        [218, 221],
        [739, 211],
        [1236, 227],
        [211, 734],
        [738, 739],
        [1257, 775],
      ][cut];
      c.save();
      c.translate(cx - xl, cy - yt);
      c.shadowColor = '#4b251e99';
      c.shadowBlur = 6;
      c.shadowOffsetY = 4;
      for (let i = 0; i < 5; i++) {
        c.rotate((2 * Math.PI) / 5);
        c.fillStyle = '#fff6e6';
        c.beginPath();
        c.ellipse(0, -19, 11, 16, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.fillStyle = '#f8ae2d';
      c.beginPath();
      c.arc(0, 0, 11, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
    c.restore();
    return memo(poseCache, key, ui, hd ? 8 : 14);
  }
  function portrait(p, dir, cv) {
    const h = Math.min(
      900,
      Math.ceil(
        (cv.id === 'faceMini' ? 78 : cv.clientHeight || 900) * Math.max(devicePixelRatio || 1, 1.15),
      ),
    );
    const key = keyOf(p) + dir + '_' + h;
    if (cv.dataset.pose === key) return;
    let tex = compose(p, dir);
    if (!tex) return;
    cv.dataset.pose = key;
    cv.width = Math.round((h * 656) / 900);
    cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(tex, 0, 0, cv.width, h);
  }
  window.addEventListener('resize', () => {
    if (screen === 'start') portrait(P, 2, $('portrait'));
    if ($('showHero')) portrait(screen === 'game' ? g.p : P, lookDir, $('showHero'));
  });
  const ready = Promise.all(Object.values(layers).map((a) => a.decode())).then(() => {
    heroFrames = {};
    if (screen === 'start') portrait(P, 2, $('portrait'));
    if ($('showHero')) portrait(g && screen === 'game' ? g.p : P, lookDir, $('showHero'));
  });
  return { portrait, compose, ready };
})();
function avatar(p, dir = 2, step = 0, blink = false, cv) {
  if (cv) {
    atelier.portrait(p, dir, cv);
    return cv;
  }
  return atelier.compose(p, dir, step === 2 ? -1 : step, false);
}
function showLook() {
  const onMap = screen === 'game',
    p = onMap ? g.p : P;
  lookDir = 2;
  panel(
    '角色预览',
    `<div class="turntable">
 <canvas id="showHero" width="656" height="900" aria-label="角色立绘"></canvas>
 <div class="pose-switch navy">${btn('spin(-1)', I('arrow'), 'spinL', '向左转')}<span id="angle">正面</span>${btn('spin(1)', I('arrow'), 'spinR', '向右转')}</div></div>`,
    'lookPanel',
    onMap ? 'menu()' : 'dismiss()',
    'star',
  );
  atelier.portrait(p, lookDir, $('showHero'));
}
function spin(n) {
  lookDir = (lookDir + 4 + n) % 4;
  $('angle').textContent = ['背面', '左侧', '正面', '右侧'][lookDir];
  atelier.portrait(screen === 'game' ? g.p : P, lookDir, $('showHero'));
}
