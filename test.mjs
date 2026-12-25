import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { runInNewContext } from 'node:vm';
import { build, root } from './build.mjs';

const read = (name) => readFileSync(join(root, name), 'utf8');
const assets = JSON.parse(read('src/assets.json'));

test('所有素材都被引用，角色的六个造型都已配置', () => {
  const names = [...assets.pic, ...assets.decor, ...Object.values(assets.hero).map((x) => x.src)];
  for (const key of ['sky', 'arena', 'floor', 'logo', 'impact', 'battle', 'field']) {
    names.push(assets[key]);
  }
  assert.equal(assets.pic.length, 72);
  assert.equal(assets.decor.length, 9);
  assert.equal(Object.keys(assets.hero).length, 7);
  for (const item of Object.values(assets.hero)) assert.equal(item.crops.length, 6);
  const files = readdirSync(join(root, 'assets')).filter((x) => /\.(webp|wav)$/i.test(x));
  assert.deepEqual(names.sort(), files.sort());
});

test('源码可重建已提交的离线网页', () => {
  const bundled = build();
  assert.ok(bundled === read('index.html'), '运行 node build.mjs 更新 index.html');
  assert.ok(!/https?:\/\/|file:\/\/|\/Users\//i.test(bundled), '发现外部地址或用户目录');
  assert.equal(bundled.match(/data:image\/webp;base64,/g).length, 92);
  assert.equal(bundled.match(/data:audio\/wav;base64,/g).length, 3);
});

// 在独立上下文中运行真实战斗逻辑，不使用玩家的浏览器和存档。
function rules(check) {
  const context = {
    assert,
    A: assets,
    Image: class {},
    Audio: class {},
    ResizeObserver: class {},
    document: { documentElement: { style: { setProperty() {} } } },
    localStorage: {
      getItem() {
        return null;
      },
      setItem() {},
    },
    replaceEntity() {},
  };
  const source = [
    read('src/core.js'),
    read('src/battle.js'),
    'const partyMon = (id=g.active) => g.party.find(m=>m.id===id);',
    '(' + check.toString() + ')()',
  ].join('\n');
  runInNewContext(source, context);
}

test('18 条进化路线、技能变化、金币和野外等级', () =>
  rules(() => {
    assert.equal(dex.length, 54);
    assert.equal(new Set(dex.map((d) => d.name)).size, 54);
    for (let line = 0; line < 18; line++) {
      const id = line * 3;
      g = { dex: [id], seen: [id], active: id, party: [{ id }], coins: 0, victories: 0 };
      for (const level of [5, 11]) {
        const m = partyMon();
        m.lv = level;
        m.xp = need(level) - 1;
        b = { m, d: dex[m.id], o: {}, e: { lv: level, wild: false, j: 1 } };
        const before = enemyLv();
        const result = reward(true, false);
        assert.ok(result.amount > 0 && result.evo);
        assert.equal(g.active, m.id + 1);
        assert.notEqual(skills(m.id)[2].name, skills(g.active)[2].name);
        assert.equal(enemyLv(), before + 1);
      }
      assert.equal(g.dex.length, 3);
    }
  }));

test('削弱对手提高捕获率，收集全部形态时只通关一次', () =>
  rules(() => {
    const m = { id: 2, lv: 100, xp: 0 };
    g = {
      dex: dex.slice(0, -1).map((d) => d.id),
      seen: [],
      capture: [],
      active: 2,
      party: [m],
      coins: 0,
      victories: 0,
    };
    b = { m, d: dex[2], o: { id: 53 }, e: { hp: 80, lv: 55, wild: true, j: 2 }, enemy: 80 };
    const full = chance(0);
    b.enemy = 10;
    assert.ok(chance(0) > full);
    assert.equal(chance(2), 100);
    assert.ok(reward(true, true).clear);
    assert.equal(g.dex.length, 54);
    assert.equal(reward(true, true).clear, false);
    assert.equal(g.dex.length, 54);
  }));
