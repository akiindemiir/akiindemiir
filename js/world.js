import { W, START_Y, BUSE_Y, yOf, progressOf, yOfAltitude, ALT_BUSE } from './config.js';
import { makeRng } from './rng.js';
import { dist, clamp } from './util.js';

const BUCKET = 200;

export function newWolf(x, y, pack) {
  return {
    kind: 'wolf', x, y, vx: 0, vy: 0, r: 9, home: { x, y }, pack,
    state: 'idle', t: Math.random() * 2, face: Math.random() * 6.28, anim: Math.random() * 6,
    cool: 1 + Math.random() * 2, fear: 0, tx: x, ty: y, orbit: Math.random() < 0.5 ? 1 : -1,
    ld: { x: 0, y: -1 }, fx: 0, fy: 0,
  };
}

export function newBear(x, y, face) {
  return {
    kind: 'bear', x, y, vx: 0, vy: 0, r: 17, home: { x, y }, face,
    state: 'sleep', t: 0, anim: 0, cool: 0, calm: 0, wakeR: 100,
    cd: { x: 1, y: 0 }, fx: 0, fy: 0, bait: null,
  };
}

/** Derin kar ya da buz alanı (döndürülmüş elips). */
export function makePatch(R, x, y, rx, ry, withLumps) {
  const p = { x, y, rx, ry, rot: R.range(-0.45, 0.45), lumps: [], cracks: [] };
  if (withLumps) {
    const n = 5 + Math.floor((rx * ry) / 900);
    for (let i = 0; i < n; i++) {
      const a = R.next() * Math.PI * 2;
      const d = Math.sqrt(R.next()) * 0.72;
      p.lumps.push({ x: Math.cos(a) * rx * d, y: Math.sin(a) * ry * d, r: R.range(4, 9) });
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const pts = [];
      let cx = R.range(-rx * 0.6, rx * 0.6);
      let cy = R.range(-ry * 0.5, ry * 0.5);
      for (let k = 0; k < 4; k++) {
        pts.push([cx, cy]);
        cx += R.range(-14, 14);
        cy += R.range(-7, 7);
      }
      p.cracks.push(pts);
    }
  }
  return p;
}

export function generateWorld(seed) {
  const R = makeRng(seed);
  const w = {
    seed,
    rocks: [], trees: [], snow: [], ice: [], crevasses: [], fires: [], camps: [], crates: [],
    pickups: [], wolves: [], packs: [], bears: [], triggers: [], stakes: [], posts: [], props: [],
    solids: [], buckets: new Map(), keepouts: [], buse: null,
  };

  const bucketAdd = (o) => {
    const k = Math.floor(o.y / BUCKET);
    let b = w.buckets.get(k);
    if (!b) w.buckets.set(k, (b = []));
    b.push(o);
  };
  w.near = (x, y, out = []) => {
    out.length = 0;
    const k = Math.floor(y / BUCKET);
    for (let i = k - 1; i <= k + 1; i++) {
      const b = w.buckets.get(i);
      if (b) for (const o of b) out.push(o);
    }
    return out;
  };
  const addSolid = (o) => {
    w.solids.push(o);
    bucketAdd(o);
  };

  const tmp = [];
  // Yeni engel, mevcut engellerle arasında oyuncunun geçebileceği kadar boşluk bırakmalı.
  const freeAt = (x, y, r, gap) => {
    for (const s of w.near(x, y, tmp)) if (Math.hypot(s.x - x, s.y - y) < s.r + r + gap) return false;
    for (const k of w.keepouts) {
      if (k.type === 'c') {
        if (Math.hypot(k.x - x, k.y - y) < k.r + r) return false;
      } else {
        const dx = Math.max(k.x1 - x, 0, x - k.x2);
        const dy = Math.max(k.y1 - y, 0, y - k.y2);
        if (Math.hypot(dx, dy) < r + k.pad) return false;
      }
    }
    return true;
  };

  const rock = (x, y, r, opts = {}) => {
    const n = 9 + Math.floor(R.next() * 3);
    const pts = [];
    for (let i = 0; i < n; i++) pts.push(0.8 + R.next() * 0.28);
    const o = { kind: 'rock', x, y, r, pts, rot: R.next() * Math.PI * 2, serac: !!opts.serac, cave: opts.cave || 0, dark: !!opts.dark };
    w.rocks.push(o);
    addSolid(o);
    return o;
  };
  const tree = (x, y, vr) => {
    const o = { kind: 'tree', x, y, r: vr * 0.5, vr, rot: R.next() * 6.28, pts: 7 + R.int(0, 3) };
    w.trees.push(o);
    addSolid(o);
    return o;
  };

  // 1) Buse ve zirve sırtı
  const bx = W / 2 + R.range(-70, 70);
  w.buse = { kind: 'buse', x: bx, y: BUSE_Y };
  rock(bx + 48, BUSE_Y - 36, 30);
  w.keepouts.push({ type: 'c', x: bx, y: BUSE_Y, r: 120 });
  for (let i = 0; i < 9; i++) {
    const x = R.range(0, W);
    const y = R.range(-60, BUSE_Y - 150);
    const r = R.range(24, 46);
    if (freeAt(x, y, r, 20)) rock(x, y, r, { dark: true });
  }

  // 2) Başlangıç noktası: kurtarma aracı ve tabela
  w.keepouts.push({ type: 'c', x: W / 2, y: START_Y, r: 150 });
  w.props.push({ kind: 'prop', type: 'truck', x: W / 2 + 92, y: START_Y + 46 });
  addSolid({ kind: 'prop', x: W / 2 + 80, y: START_Y + 46, r: 14 });
  addSolid({ kind: 'prop', x: W / 2 + 104, y: START_Y + 46, r: 14 });
  w.posts.push({ kind: 'post', x: W / 2 - 64, y: START_Y + 10, alt: 2200, label: 'Tekir · 2.200 m' });

  // 3) Kamplar (kontrol noktaları)
  [0.205, 0.445, 0.705, 0.865].forEach((p, idx) => {
    const x = R.range(110, W - 110);
    const y = yOf(p);
    const tent = { kind: 'tent', x: x - 36, y: y - 16, r: 19 };
    addSolid(tent);
    w.camps.push({ kind: 'camp', idx, x, y, tent, reached: false, flagPhase: R.next() * 6 });
    w.keepouts.push({ type: 'c', x, y, r: 120 });
    w.crates.push({ x: x + 36, y: y + 16, opened: false, gear: idx >= 1, camp: true });
  });

  // 4) Tek başına kamp ateşleri
  [0.085, 0.15, 0.33, 0.565].forEach((p) => {
    for (let a = 0; a < 12; a++) {
      const x = R.range(70, W - 70);
      const y = yOf(p) + R.range(-60, 60);
      if (!freeAt(x, y, 30, 0)) continue;
      w.fires.push({ kind: 'fire', x, y });
      w.keepouts.push({ type: 'c', x, y, r: 70 });
      break;
    }
  });

  // 5) Buzul yarıkları
  const crevPs = [0.615, 0.66, 0.735, 0.765, 0.795, 0.825, 0.85, 0.89, 0.915, 0.94, 0.965];
  for (const p of crevPs) {
    const cy = yOf(p) + R.range(-40, 40);
    if (cy < BUSE_Y + 170) continue;
    if (w.camps.some((c) => Math.abs(c.y - cy) < 160)) continue;
    const h = R.range(15, 22);
    const side = R.pick(['L', 'R', 'M']);
    let x1;
    let x2;
    if (side === 'L') {
      x1 = -14;
      x2 = W * R.range(0.52, 0.74);
    } else if (side === 'R') {
      x1 = W * R.range(0.26, 0.48);
      x2 = W + 14;
    } else {
      const c = W * R.range(0.42, 0.58);
      const hw = W * R.range(0.18, 0.26);
      x1 = c - hw;
      x2 = c + hw;
    }
    const top = [];
    const bot = [];
    const steps = Math.max(4, Math.round((x2 - x1) / 12));
    for (let i = 0; i <= steps; i++) {
      const x = x1 + ((x2 - x1) * i) / steps;
      let k = 1;
      if (x1 > 0) k = Math.min(k, clamp((x - x1) / 22, 0, 1));
      if (x2 < W) k = Math.min(k, clamp((x2 - x) / 22, 0, 1));
      top.push([x, cy - (h / 2) * k + R.range(-2.5, 2.5) * k]);
      bot.push([x, cy + (h / 2) * k + R.range(-2.5, 2.5) * k]);
    }
    const c = { x1, x2, y: cy, h, top, bot, bridge: null };
    if (x2 - x1 > 170 && R.chance(0.5)) {
      const bw = 46;
      c.bridge = { x: R.range(Math.max(x1, 0) + 40, Math.min(x2, W) - 40), w: bw, state: 'ok', t: 0 };
    }
    w.crevasses.push(c);
    w.keepouts.push({ type: 'r', x1, x2, y1: cy - h / 2, y2: cy + h / 2, pad: 44 });
    if (R.chance(0.55)) {
      const ix = clamp(R.range(Math.max(x1, 0), Math.min(x2, W)), 60, W - 60);
      w.ice.push(makePatch(R, ix, cy + h / 2 + R.range(34, 52), R.range(55, 95), R.range(20, 30), false));
    }
  }

  // 6) Çığ tetikleyicileri ve sığınılacak büyük kayalar
  [0.49, 0.545, 0.6, 0.65, 0.79].forEach((p, i) => {
    const y = yOf(p);
    const ch = R.pick(['L', 'R', 'C']);
    const [x1, x2] = ch === 'L' ? [-20, W * 0.62] : ch === 'R' ? [W * 0.38, W + 20] : [W * 0.17, W * 0.83];
    w.triggers.push({ y, x1, x2, fired: false, small: i === 4 });
    let placed = 0;
    for (let a = 0; a < 60 && placed < 3; a++) {
      const rx = R.range(Math.max(x1, 0) + 40, Math.min(x2, W) - 40);
      const ry = y + R.range(-340, 60);
      const rr = R.range(28, 36);
      if (freeAt(rx, ry, rr, 60)) {
        rock(rx, ry, rr);
        placed++;
      }
    }
  });

  // 7) Ayı inleri
  const caveDefs = [
    [0.255, 'L', 0],
    [0.305, 'R', 1],
    [0.36, 'L', 1],
    [0.415, 'R', 0],
  ];
  for (const [p, side, central] of caveDefs) {
    for (let a = 0; a < 10; a++) {
      const y = yOf(p) + R.range(-90, 90);
      const dir = side === 'L' ? 1 : -1;
      const cx = side === 'L' ? (central ? 64 : 30) : central ? W - 64 : W - 30;
      const r = 44;
      const hx = cx + dir * (r + 24);
      const hy = y + 22;
      if (!freeAt(cx, y, r, 30) || !freeAt(hx, hy, 18, 10)) continue;
      rock(cx, y, r, { cave: dir });
      w.bears.push(newBear(hx, hy, dir > 0 ? 0 : Math.PI));
      w.keepouts.push({ type: 'c', x: hx, y: hy, r: 64 });
      break;
    }
  }

  // 8) Kurt sürüleri
  [0.06, 0.125, 0.18, 0.27, 0.34, 0.4, 0.51, 0.585].forEach((p, i) => {
    const y = yOf(p);
    const x = R.range(80, W - 80);
    const n = i === 0 ? 2 : R.int(2, 3);
    const pack = { id: i, x, y, howled: false, attacker: null };
    w.packs.push(pack);
    for (let k = 0; k < n; k++) w.wolves.push(newWolf(x + R.range(-40, 40), y + R.range(-30, 30), pack));
  });

  // 9) Genel engeller: ağaçlar, kayalar, buz kuleleri (serak)
  for (let y = START_Y - 170; y > BUSE_Y + 140; y -= R.range(50, 80)) {
    const p = progressOf(y);
    let nTree = 0;
    let nRock = 0;
    let serac = false;
    if (p < 0.22) {
      nTree = R.int(1, 3);
      nRock = R.int(0, 1);
    } else if (p < 0.46) {
      nTree = p < 0.3 ? R.int(0, 1) : 0;
      nRock = R.int(1, 2);
    } else if (p < 0.72) {
      nRock = R.chance(0.45) ? 1 : 0;
    } else {
      nRock = R.int(0, 2);
      serac = true;
    }
    for (let i = 0; i < nTree; i++) {
      for (let a = 0; a < 6; a++) {
        const vr = R.range(16, 26);
        const x = R.range(0, W);
        const yy = y + R.range(-25, 25);
        if (freeAt(x, yy, vr * 0.5, 48 + vr * 0.3)) {
          tree(x, yy, vr);
          break;
        }
      }
    }
    for (let i = 0; i < nRock; i++) {
      for (let a = 0; a < 6; a++) {
        const r = R.range(12, 30);
        const x = R.range(0, W);
        const yy = y + R.range(-25, 25);
        if (freeAt(x, yy, r, 48)) {
          rock(x, yy, r, { serac: serac && R.chance(0.6) });
          break;
        }
      }
    }
  }

  // 10) İkmal sandıkları (gear: eksik ekipmanı tamamlar)
  [
    [0.11, false], [0.29, false], [0.39, false], [0.53, true], [0.63, false],
    [0.68, true], [0.78, true], [0.84, false], [0.93, true],
  ].forEach(([p, gear]) => {
    for (let a = 0; a < 30; a++) {
      const x = R.range(40, W - 40);
      const y = yOf(p) + R.range(-90, 90);
      if (freeAt(x, y, 14, 10)) {
        w.crates.push({ x, y, opened: false, gear });
        break;
      }
    }
  });

  // 11) Derin kar ve buz alanları
  const patch = (arr, p0, p1, n, rx0, rx1, ry0, ry1, lumps) => {
    for (let i = 0; i < n; i++) {
      for (let a = 0; a < 10; a++) {
        const y = yOf(R.range(p0, p1));
        const x = R.range(30, W - 30);
        const rx = R.range(rx0, rx1);
        const ry = R.range(ry0, ry1);
        if (y > START_Y - 230 || y < BUSE_Y + 110) continue;
        if (w.camps.some((c) => dist(c.x, c.y, x, y) < 110 + rx)) continue;
        if (w.fires.some((f) => dist(f.x, f.y, x, y) < 70 + rx)) continue;
        arr.push(makePatch(R, x, y, rx, ry, lumps));
        break;
      }
    }
  };
  patch(w.snow, 0.03, 0.22, 5, 40, 70, 24, 40, true);
  patch(w.snow, 0.22, 0.46, 8, 45, 85, 26, 46, true);
  patch(w.snow, 0.46, 0.72, 18, 50, 105, 28, 56, true);
  patch(w.snow, 0.72, 0.98, 9, 45, 85, 26, 44, true);
  patch(w.ice, 0.5, 0.72, 6, 45, 95, 22, 40, false);
  patch(w.ice, 0.72, 0.98, 12, 45, 110, 22, 42, false);

  // 12) Yerdeki malzemeler
  const typesAt = (p) =>
    p < 0.3 ? ['food', 'food', 'tea', 'flare', 'med'] : p < 0.6 ? ['food', 'tea', 'tea', 'flare', 'med'] : ['food', 'tea', 'tea', 'tea', 'med', 'flare'];
  for (let i = 0; i < 26; i++) {
    for (let a = 0; a < 12; a++) {
      const p = R.range(0.04, 0.97);
      const x = R.range(30, W - 30);
      const y = yOf(p);
      if (y > START_Y - 160) continue;
      if (freeAt(x, y, 10, 8)) {
        w.pickups.push({ x, y, type: R.pick(typesAt(p)), vx: 0, vy: 0, t: R.next() * 5, noPick: 0 });
        break;
      }
    }
  }

  // 13) Rota kazıkları ve irtifa direkleri
  for (let y = START_Y - 320; y > BUSE_Y + 200; y -= 340) {
    const x = W / 2 + Math.sin(y / 700) * 130;
    if (freeAt(x, y, 4, 6)) w.stakes.push({ kind: 'stake', x, y });
  }
  let side = 0;
  for (let a = 2400; a < ALT_BUSE; a += 200) {
    const y = yOfAltitude(a);
    const x = side++ % 2 ? W - 30 : 30;
    w.posts.push({ kind: 'post', x, y, alt: a, label: null });
  }

  return w;
}

