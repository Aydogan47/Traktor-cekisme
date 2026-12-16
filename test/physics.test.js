// node --test ile çalışır: npm test
const test = require('node:test');
const assert = require('node:assert');
const P = require('../www/physics.js');

const lvAll = (n) => ({ motor: n, lastik: n, agirlik: n, sogutma: n });
// "Gazı kısa kısa bırakma" yapan iyi bir oyuncunun en iyi sonucu
function bestPlayer(lv, load, tr) {
  let best = null;
  for (let h = 20; h <= 99; h += 5) for (let p = 0.3; p <= 0.8; p += 0.05) {
    const b = P.botRun(lv, load, { h, p, r: h - 0.5 }, tr);
    if (!best || P.beats(b, best)) best = b;
  }
  return best;
}

test('sürekli gaz motoru patlatır', () => {
  const st = P.stats(lvAll(1)), r = P.newRun();
  while (r.state === 'run') P.step(r, true, 1 / 120, st, P.LOADS[0]);
  assert.strictEqual(r.state, 'blow');
});

test('gaz yoksa traktör kıpırdamaz ve durur', () => {
  const st = P.stats(lvAll(1)), r = P.newRun();
  while (r.state === 'run') P.step(r, false, 1 / 120, st, P.LOADS[0]);
  assert.strictEqual(r.state, 'stop');
  assert.strictEqual(r.x, 0);
});

test('yükseltmeler daha uzağa götürür', () => {
  const ai = { h: 70, p: 0.6, r: 69.5 };
  const a = P.botRun(lvAll(1), P.LOADS[1], ai), b = P.botRun(lvAll(4), P.LOADS[1], ai);
  assert.ok(P.beats(b, a), `${a.x} -> ${b.x}`);
});

test('rakip sonucu deterministik ve hayalet biçiminde', () => {
  const rv = P.RIVALS[0];
  const a = P.rivalRun(rv);
  const b = P.rivalRun(rv);
  assert.deepStrictEqual(a.rec, b.rec);
  assert.ok(Math.abs(a.rec.length - a.t * 10) < 3);
  assert.ok(a.rec.every((p) => p.length === 2 && p[0] >= 0));
});

test('beats: tam çekişte süre, yoksa mesafe', () => {
  assert.ok(P.beats({ state: 'full', x: 100, t: 20 }, { state: 'full', x: 100, t: 21 }));
  assert.ok(P.beats({ state: 'full', x: 100, t: 30 }, { state: 'stop', x: 99, t: 10 }));
  assert.ok(!P.beats({ state: 'stop', x: 50, t: 9 }, { state: 'flip', x: 60, t: 9 }));
});

test('her lig rakibi, onunla aynı traktörü kullanan iyi bir oyuncuya yenilebilir', () => {
  for (const rv of P.RIVALS) {
    const theirs = P.rivalRun(rv);
    assert.ok(theirs.state !== 'flip' && theirs.state !== 'blow', rv.name + ' kaza yapmamalı');
    const mine = bestPlayer(P.rivalLv(rv), P.LOADS[rv.load], rv.tr);
    assert.ok(P.beats(mine, theirs), `${rv.name}: ${theirs.x.toFixed(1)} m yenilemiyor`);
  }
});

test('lig giderek zorlaşır (ilk rakip ilk traktörle yenilir, şampiyon yenilmez)', () => {
  const first = P.RIVALS[0], champ = P.RIVALS[P.RIVALS.length - 1];
  assert.ok(P.beats(bestPlayer(lvAll(1), P.LOADS[first.load], 0), P.rivalRun(first)));
  const c = P.rivalRun(champ);
  assert.ok(!P.beats(bestPlayer(lvAll(5), P.LOADS[champ.load], 6), c), 'şampiyon orta sınıf traktörle yenilmemeli');
});

test('10 traktör: her biri bir öncekinden pahalı ve güçlü', () => {
  assert.strictEqual(P.TRACTORS.length, 10);
  assert.strictEqual(P.TRACTORS[0].cost, 0);
  for (let i = 1; i < 10; i++) {
    assert.ok(P.TRACTORS[i].cost > P.TRACTORS[i - 1].cost);
    const a = P.stats(lvAll(1), i - 1), b = P.stats(lvAll(1), i);
    assert.ok(b.power > a.power && b.grip > a.grip && b.cool > a.cool);
    const ai = { h: 70, p: 0.6, r: 69.5 };
    assert.ok(!P.beats(P.botRun(lvAll(1), P.LOADS[4], ai, i - 1), P.botRun(lvAll(1), P.LOADS[4], ai, i)), 'traktör ' + i);
  }
});
