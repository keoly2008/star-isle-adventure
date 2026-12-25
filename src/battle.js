// 回合制战斗、属性克制、捕捉、经验与进化、通关奖励。

const enemyLv = () => g.dex.length + 2,
  lvFor = (m) => Math.max(enemyLv() - 3, m.lv),
  need = (l) => 28 + Math.floor(l * 0.9);
const playerHP = (m) => 66 + lvFor(m) * 4 + dex[m.id].j * 9,
  maxSP = (m) => 23 + dex[m.id].j * 4 + Math.floor(lvFor(m) / 6);
const effect = (a, t) => (strong[a] === t ? 1.32 : strong[t] === a ? 0.82 : 1);
const monster = (o) => {
  let wild = o.kind === 'wild',
    d = wild
      ? dex[o.id]
      : {
          name: foenames[o.id],
          t: [1, 3, 2, 0, 4, 5][o.id],
          j: 1,
          skill: ['泥沼弹', '暗夜噪声', '燎原石', '荆棘之咬', '惊雷', '巨岩拳'][o.id],
        };
  return {
    ...d,
    wild,
    lv: enemyLv(),
    hp: 55 + enemyLv() * 4 + d.j * 8 + (wild ? 0 : 12),
    image: wild ? A.pic[o.id] : A.pic[63 + o.id],
  };
};
function skills(id) {
  let d = dex[id],
    j = d.j,
    low = ['轻撞', '跃击', '迅影突袭'][j],
    secondary = [
      ['嫩芽', '潮沫', '暖焰', '星光', '电弧', '琥珀', '轻羽'],
      ['青藤', '碧泉', '灼心', '月辉', '雷光', '晶石', '旋风'],
      ['森罗', '巨浪', '赤莲', '天穹', '金雷', '山岳', '风神'],
    ][j][d.t];
  return [
    { name: low, cost: 3, power: 78 + j * 6, desc: '威力 ' + (78 + j * 6) },
    {
      name: secondary + '汲取',
      cost: 7,
      power: 104 + j * 7,
      desc: '威力 ' + (104 + j * 7) + ' · 吸血',
    },
    { name: d.skill, cost: 12 + j, power: 166 + j * 13, desc: '威力 ' + (166 + j * 13) },
    { name: '守护蓄力', cost: 0, desc: '减伤 70% · 恢复 10 SP' },
  ];
}
let selectedTarget;
function chooseBattle(o) {
  if (!g.entities.includes(o)) return;
  selectedTarget = o;
  let e = monster(o),
    known = g.dex.includes(o.id);
  if (e.wild && !g.seen.includes(o.id)) {
    g.seen.push(o.id);
    save();
  }
  panel(
    e.wild ? '野生精灵出现了！' : '遭遇怪物',
    `<div class="flex enemyPreview"><img class="px" src="${e.image}"><div class="left"><h3>${e.name}　Lv.${e.lv}</h3><span class="tag" style="background:${colors[e.t]}">${types[e.t]}系</span> ${e.wild ? (known ? '已收集' : '尚未收集') : '不可捕捉 · 金币加成'}</div></div>
 <p>选择一只伙伴出战，战斗中无法更换。</p>
 <div class="flex" style="margin-top:18px">${btn('dismiss()', '离开') + btn('launch(g.active)', I('sword') + dex[g.active].name + ' 出战', 'gold')}</div><div style="height:16px"></div>${cards('launch', e)}`,
    'wide',
    'dismiss()',
    'sword',
  );
}
function launch(id) {
  let o = selectedTarget;
  if (!g.entities.includes(o) || screen !== 'game') return;
  g.active = id;
  let m = partyMon(),
    e = monster(o),
    d = dex[m.id],
    hp = playerHP(m),
    sp = maxSP(m);
  b = {
    o,
    m,
    e,
    d,
    hp,
    max: hp,
    sp,
    spmax: sp,
    enemy: e.hp,
    round: 1,
    locked: false,
    s: skills(id),
    eff: effect(d.t, e.t),
    guard: false,
    balls: false,
  };
  dismiss();
  scene('fight');
  $('toast').hidden = true;
  save();
  const health = (enemy) =>
    `<div class="stat navy ${enemy ? 'topStat' : 'bottomStat'}"><div class="flex between"><strong>${enemy ? e.name : d.name} <span class="tag" style="background:${colors[enemy ? e.t : d.t]}">${types[enemy ? e.t : d.t]}系</span></strong><small>Lv.${enemy ? e.lv : lvFor(m) + (lvFor(m) > m.lv ? ' ↑' : '')}</small></div>${meter(enemy ? 'enemy' : 'mine', 'HP') + (enemy ? '' : meter('mana', 'SP'))}</div>`;
  $('fight').innerHTML = `<div id="sceneBg"></div><div id="arenaFx"></div>
 <div id="rival" class="model"><img src="${e.image}" class="px"></div><div id="ally" class="model">${pic(id)}</div>
 ${health(true) + health(false)}
 <div id="cmd" class="panel"><div class="log"><span id="round"></span><div id="msg"></div></div><div id="inputs"></div></div>`;
  cmdObserver.disconnect();
  cmdObserver.observe($('cmd'));
  bars();
  commands();
  let notes =
    b.eff > 1
      ? '属性占优，攻击伤害提升。'
      : b.eff < 1
        ? '属性不利，注意回复体力。'
        : e.wild
          ? '先削弱对手，捕捉率会提高。'
          : '击败怪物，领取额外金币！';
  say((lvFor(m) > m.lv ? '等级已临时补正。' : '') + notes);
  sfx('star');
}
function meter(k, l) {
  return `<div class="meter"><b>${l}</b><div class="barbg"><div id="${k}Bar"></div></div><small id="${k}Val"></small></div>`;
}
function bars() {
  for (let [key, v, max] of [
    ['enemy', b.enemy, b.e.hp],
    ['mine', b.hp, b.max],
    ['mana', b.sp, b.spmax],
  ]) {
    let bar = $(key + 'Bar');
    bar.style.width = (v / max) * 100 + '%';
    bar.style.background =
      key === 'mana' ? '#59bcff' : v / max > 0.5 ? '#72df8d' : v / max > 0.25 ? '#ffd355' : '#ff765e';
    $(key + 'Val').textContent = v + ' / ' + max;
  }
}
function say(s) {
  $('round').textContent = '第 ' + b.round + ' 回合';
  $('msg').textContent = s;
}
function chance(i) {
  return i === 2
    ? 100
    : clamp(Math.floor(36 - b.e.j * 8 + 68 * (1 - b.enemy / b.e.hp) + i * 26), 10, i === 0 ? 93 : 99);
}
function commands(balls = false) {
  if (!b || b.locked) return;
  b.balls = balls;
  let attacks = b.s
    .map(
      (s, i) =>
        `<button class="skill sk${i}" onclick="attack(${i})" ${s.cost > b.sp ? 'disabled' : ''}><b>${s.name}</b><small>${s.desc}${s.cost ? '　' + s.cost + ' SP' : ''}</small></button>`,
    )
    .join('');
  let capture =
    ballNames
      .map(
        (name, i) =>
          `<button class="skill" onclick="throwBall(${i})" ${!g.balls[i] ? 'disabled' : ''}><b>${orb(i)} ${name} × ${g.balls[i]}</b><small>捕捉率 ${chance(i)}%</small></button>`,
      )
      .join('') + btn('commands()', '返回技能', 'skill');
  $('inputs').innerHTML =
    `<div class="moves">${balls ? capture : attacks}</div><div class="battleExtra">${b.e.wild ? btn(`commands(${!balls})`, balls ? '技能' : I('orb') + '捕捉', 'gold') : ''}${btn('flee()', '撤退')}</div>`;
  if (balls)
    say(
      g.balls.some((n) => n)
        ? '选择精灵球。捕捉失败后，对方会反击。'
        : '背包里没有精灵球了，回小镇可以购买。',
    );
  else if (b.round > 1) say('选择技能或守护蓄力。');
}
function lockControls() {
  b.locked = true;
  all('button', $('inputs')).forEach((x) => (x.disabled = true));
}
function floatNum(el, value, heal = false) {
  let d = document.createElement('div');
  d.className = 'floatNum';
  d.style.color = heal ? '#9dffcc' : '#fff4c6';
  d.textContent = value;
  $(el).append(d);
  setTimeout(() => d.remove(), 900);
}
function flash(el, color, count) {
  let root = $('arenaFx'),
    r = $(el).getBoundingClientRect(),
    cx = r.x + r.width * 0.5,
    cy = r.y + r.height * 0.5;
  for (let i = 0; i < count; i++) {
    let q = document.createElement('i'),
      a = (Math.PI * 2 * i) / count,
      sz = between(36, 125);
    q.style.cssText = `left:${cx}px;top:${cy}px;background:${i % 2 ? color : '#ffffde'};--x:${Math.sin(a) * sz}px;--y:${Math.cos(a) * sz}px`;
    root.append(q);
    setTimeout(() => q.remove(), 650);
  }
}
async function hit(enemy, amount, color) {
  let attacker = $(enemy ? 'rival' : 'ally'),
    id = enemy ? 'ally' : 'rival',
    receiver = $(id);
  attacker.classList.add('leap');
  project(enemy);
  await delay(245);
  attacker.classList.remove('leap');
  sfx('hit');
  receiver.classList.add('hit');
  flash(id, color, 16);
  floatNum(id, '−' + amount);
  bars();
  await delay(410);
  receiver.classList.remove('hit');
}
async function attack(i) {
  if (!b || b.locked || b.balls || b.s[i].cost > b.sp) return;
  lockControls();
  let s = b.s[i];
  b.guard = i === 3;
  if (b.guard) {
    b.sp = Math.min(b.spmax, b.sp + 10);
    say(b.d.name + ' 进入防御姿态，回复技能值。');
    sfx('shield');
    flash('ally', '#6adaff', 14);
    bars();
    await delay(510);
  } else {
    b.sp -= s.cost;
    let dmg = Math.max(
      1,
      Math.round(
        ((((14 + 0.86 * lvFor(b.m) + 2 * b.d.j) * s.power) / 100) * b.eff * between(94, 106)) / 100,
      ),
    );
    if (i === 1) {
      let heal = Math.min(b.max - b.hp, Math.round(dmg * 0.48));
      b.hp += heal;
      if (heal) floatNum('ally', '+' + heal, true);
    }
    b.enemy = Math.max(0, b.enemy - dmg);
    say(b.d.name + ' 使出' + s.name + '，造成 ' + dmg + ' 点伤害！');
    await hit(false, dmg, colors[b.d.t]);
    if (b.enemy <= 0) {
      await delay(200);
      finish('win');
      return;
    }
  }
  await counter();
}
async function counter() {
  let strong = b.round % 3 === 0;
  let d = Math.round(
    (((10 + 0.74 * b.e.lv + b.e.j * 2) *
      effect(b.e.t, b.d.t) *
      (strong ? 1.48 : 1) *
      between(90, 110)) /
      100) *
      (b.guard ? 0.3 : 1),
  );
  b.hp = Math.max(0, b.hp - d);
  say(b.e.name + ' 使用' + (strong ? b.e.skill : '撞击') + '，造成 ' + d + ' 点伤害。');
  await hit(true, d, colors[b.e.t]);
  if (b.hp === 0) {
    await delay(220);
    finish('lose');
    return;
  }
  b.round++;
  b.locked = false;
  b.guard = false;
  commands();
  say(
    '上回合受到 ' +
      d +
      ' 点伤害。' +
      (b.round % 3 === 0
        ? '对手即将用强力技能！'
        : b.sp < 3
          ? '技能值不足，使用守护蓄力。'
          : b.e.wild
            ? '当前普通球捕捉率 ' + chance(0) + '%。'
            : '轮到你了。'),
  );
}
async function throwBall(i) {
  if (!b || !b.balls || b.locked || !b.e.wild || !g.balls[i]) return;
  lockControls();
  g.balls[i]--;
  save();
  sfx('ball');
  let orbEl = document.createElement('div');
  orbEl.className = 'throw';
  orbEl.innerHTML = orb(i);
  $('fight').append(orbEl);
  say('你投出了' + ballNames[i] + '…');
  await delay(440);
  $('rival').classList.add('insideBall');
  flash('rival', '#f8ef54', 30);
  await delay(680);
  orbEl.remove();
  if (rnd(100) < chance(i)) {
    sfx('star');
    finish('caught');
    return;
  }
  $('rival').classList.remove('insideBall');
  say(b.e.name + ' 挣脱了精灵球！');
  sfx('miss');
  await delay(520);
  await counter();
}
function flee() {
  if (b && !b.locked) {
    b.locked = true;
    enterWorld();
    toast('已撤退，体力与技能值已回满');
  }
}
function unlockDex(id) {
  if (!g.dex.includes(id)) g.dex.push(id);
  if (!g.seen.includes(id)) g.seen.push(id);
}
function addPartner(id, lv, xp = 0) {
  let other = partyMon(id);
  if (!other) g.party.push({ id, lv, xp });
  else if (lv > other.lv || (lv === other.lv && xp > other.xp)) {
    other.lv = lv;
    other.xp = xp;
  }
  unlockDex(id);
}
function reward(won, caught) {
  let { o, e, m, d } = b,
    oldLevel = m.lv,
    oldCount = g.dex.length,
    amount = won ? between(18, 37) + Math.floor(e.lv * 0.7) + e.j * 5 + (e.wild ? 0 : 21) : 0;
  let xp = won ? between(28, 43) + (e.wild ? 0 : 12) + Math.max(0, e.lv - m.lv) * 3 : 0,
    evo = false,
    first = caught && !g.dex.includes(o.id);
  if (won) {
    g.victories++;
    g.coins += amount;
    m.xp += xp;
    while (m.lv < 100 && m.xp >= need(m.lv)) {
      m.xp -= need(m.lv);
      m.lv++;
    }
    if (m.lv === 100) m.xp = 0;
    if (caught) {
      addPartner(o.id, e.lv);
      if (!g.capture.includes(o.id)) g.capture.push(o.id);
    }
    if (d.j < 2 && m.lv >= [6, 12][d.j]) {
      evo = true;
      g.party.splice(g.party.indexOf(m), 1);
      addPartner(d.id + 1, m.lv, m.xp);
      g.active = d.id + 1;
    }
    replaceEntity(o);
  }
  let clear = !g.cleared && g.dex.length === 54;
  if (clear) g.cleared = true;
  save();
  return { amount, xp, evo, clear, oldLevel, first, oldCount };
}
function finish(result) {
  const won = result !== 'lose',
    caught = result === 'caught',
    d = b.d,
    e = b.e;
  let { amount, xp, evo, clear, oldLevel, first, oldCount } = reward(won, caught);
  b.hp = b.max;
  b.sp = b.spmax;
  bars();
  let m = partyMon(),
    title = caught ? '捕捉成功！' : won ? '战斗胜利！' : '挑战失利';
  let notice = evo
    ? `<div class="box flex">${pic(d.id, 'evo')} → ${pic(g.active, 'evo')}<b>${d.name} 进化成了${dex[g.active].name}！</b></div>`
    : '';
  let next = clear ? 'victory()' : 'enterWorld()';
  sfx(won ? 'money' : 'miss');
  panel(
    title,
    `${caught ? pic(e.id, 'splash') : pic(g.active, 'splash')}<h3>${caught ? (first ? '新伙伴 · ' : '已收服 · ') + e.name : won ? '击败了' + e.name : '试试属性克制的伙伴吧'}</h3>
 ${won ? `<p>${I('coin')} +${amount} 金币　 ·　+${xp} 经验　 ·　Lv.${oldLevel}${m.lv > oldLevel ? ' → ' + m.lv : ''}</p>` : ''}${notice}
 <p>体力和技能值已回满。${g.dex.length > oldCount ? `<br>图鉴 ${g.dex.length}/54　·　野外等级提升至 Lv.${enemyLv()}` : ''}</p>
 ${btn(next, clear ? '查看通关纪念' : '继续探索', 'gold')}`,
    '',
    next,
  );
}
function victory() {
  enterWorld();
  sfx('star');
  panel(
    '星屿大师',
    `<div class="grow">${[2, 5, 8].map((i) => pic(i, 'evo')).join('')}</div>
 <h2>全图鉴达成！</h2><p>${esc(g.p.name)}，你已集齐星屿上的 54 种精灵。<br>星湾灯塔为你点亮了一颗新的星。</p><div class="box flex">胜利 ${g.victories} 次　·　宝箱 ${g.opened} 个　·　足迹 ${g.steps} 步</div><p>进度已保存，岛屿仍向你开放。</p>${btn('dismiss()', '继续自由探索', 'gold')}`,
  );
}

const cmdObserver = new ResizeObserver(() => {
  if ($('cmd')) $('fight').style.setProperty('--console', $('cmd').offsetHeight + 'px');
});
function project(enemy) {
  let t = enemy ? b.e.t : b.d.t;
  let source = $(enemy ? 'rival' : 'ally').getBoundingClientRect(),
    goal = $(enemy ? 'ally' : 'rival').getBoundingClientRect();
  let x = source.x + source.width * 0.5,
    y = source.y + source.height * 0.58,
    dx = goal.x + goal.width * 0.5 - x,
    dy = goal.y + goal.height * 0.55 - y;
  const tones = ['#9bff47', '#59e6ff', '#ff9124', '#deabff', '#fff450', '#ffbd60', '#96ffdd'];
  for (let i = 0; i < 8; i++) {
    const part = document.createElement('span');
    part.style.cssText = `position:absolute;left:${x}px;top:${y}px;color:${tones[t]};width:20px;height:20px;background:currentColor;box-shadow:0 0 15px currentColor;border:2px solid #fff;opacity:0;border-radius:${['80% 0', '60%', '50% 10%', '0', '3%', '20%', '75% 0'][t]}`;
    $('arenaFx').append(part);
    let fx = part.animate(
      [
        { opacity: 0.9, transform: 'scale(.25)' },
        {
          opacity: 1,
          transform: `translate(${dx * 0.52}px,${dy * 0.52 - 45 + rnd(90)}px) rotate(120deg)`,
        },
        { opacity: 0, transform: `translate(${dx}px,${dy}px) rotate(225deg) scale(1.2)` },
      ],
      { duration: 240, delay: i * 14, easing: 'ease-out' },
    );
    fx.onfinish = () => part.remove();
  }
}
