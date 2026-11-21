import {
  W, LEVEL_H, START_Y, BUSE_Y, ZONES, DIFFICULTY, ITEM_NAMES, CONSUMABLES,
  zoneIndexAt, altitudeOf, progressOf,
} from './config.js';
import { generateWorld, makePatch } from './world.js';
import { makeRng } from './rng.js';
import { clamp, dist, TAU, angleApproach, fmtInt, storage } from './util.js';
import { RADIO, DEATHS } from './story.js';

const AWAKE_BEAR = new Set(['wake', 'hunt', 'windup', 'charge', 'recover', 'stunned']);
const BASE_SPEED = 118;

export class Game {
  constructor({ hud, audio, input, renderer }) {
    this.hud = hud;
    this.audio = audio;
    this.input = input;
    this.renderer = renderer;
    this.mode = 'menu';
    this.world = null;
    this.tmpNear = [];
  }

  // ---------------------------------------------------------------- kurulum
  start(diffKey) {
    this.diffKey = DIFFICULTY[diffKey] ? diffKey : 'normal';
    this.D = DIFFICULTY[this.diffKey];
    const seed = (Math.random() * 1e9) | 0;
    this.world = generateWorld(seed);
    this.R = makeRng(seed ^ 0x51f15e);
    this.t = 0;
    this.P = this.makePlayer(W / 2, START_Y);
    this.buse = { hp: 100, said: new Set(), rescued: false, blanket: false };
    this.cam = { y: START_Y - this.renderer.viewH * 0.64 };
    this.checkpoint = { x: W / 2, y: START_Y, idx: -1 };
    this.particles = [];
    this.footprints = [];
    this.flares = [];
    this.baits = [];
    this.floaters = [];
    this.avalanche = null;
    this.storm = { intensity: 0, base: 0, gust: 0, dir: 1, gustOn: false, gt: 0, next: 4, str: 0, blew: false };
    this.stats = { lost: 0, stuck: 0, falls: 0, wolves: 0, bears: 0, avalanches: 0, buried: 0, deaths: 0, items: 0 };
    this.tips = new Set();
    this.zoneSeen = 0;
    this.shake = 0;
    this.flash = 0;
    this.warmGlow = 0;
    this.cut = null;
    this.mode = 'play';
    this.hud.reset();
    this.radio('Merkez', RADIO.start);
    this.radio('Akın', RADIO.startReply);
  }

  makePlayer(x, y) {
    return {
      kind: 'player', x, y, vx: 0, vy: 0, r: 11, face: -Math.PI / 2, walk: 0,
      hp: 100, temp: 37, food: 100,
      inv: { food: 2, tea: 2, flare: 2, med: 1 },
      gear: { krampon: true, kazma: true },
      sink: 0, sinkImmune: 0, stuck: null, invuln: 0, teaBuff: 0, warmUp: 0, fall: null,
      lastSafe: { x, y }, safeT: 0, speed: 0, inSnow: false, onIce: false,
      stepAcc: 0, foot: 1, stepSound: 0, lastHurt: 'cold',
    };
  }

  radio(who, text) {
    this.hud.queueRadio(who, text);
  }

  tip(key, who, text) {
    if (this.tips.has(key)) return;
    this.tips.add(key);
    this.radio(who, text);
  }

  // ---------------------------------------------------------------- ana döngü
  update(dt) {
    if (this.mode === 'cut') {
      this.updateCut(dt);
      this.updateCommon(dt);
      return;
    }
    if (this.mode !== 'play') return;
    this.t += dt;
    this.updateStorm(dt);
    this.updatePlayer(dt);
    this.updateSurvival(dt);
    this.updatePickups(dt);
    this.updatePlaces();
    this.updateWolves(dt);
    this.updateBears(dt);
    this.updateFlares(dt);
    this.updateAvalanche(dt);
    this.updateBuse(dt);
    this.updateTips();
    this.updateCommon(dt);
    const P = this.P;
    if (this.mode === 'play' && !P.fall && dist(P.x, P.y, this.world.buse.x, this.world.buse.y) < 40) this.startCut();
    if (this.mode === 'play' && P.hp <= 0) this.die();
  }

  // ---------------------------------------------------------------- oyuncu
  updatePlayer(dt) {
    const P = this.P;
    const D = this.D;
    const w = this.world;
    P.invuln = Math.max(0, P.invuln - dt);
    P.sinkImmune = Math.max(0, P.sinkImmune - dt);
    P.teaBuff = Math.max(0, P.teaBuff - dt);
    P.stepSound = Math.max(0, P.stepSound - dt);

    if (P.fall) {
      P.fall.t += dt;
      if (P.fall.t > 0.55 && !P.fall.hit) {
        P.fall.hit = true;
        this.hurt(16 * D.dmg, 'Yarığa düştün!', 'fall');
        P.temp -= 1;
        this.loseItems(1, 'gone', 'yarığın dibinde kaldı');
      }
      if (P.fall.t > 1.3) {
        P.fall = null;
        P.x = P.lastSafe.x;
        P.y = P.lastSafe.y;
        P.vx = P.vy = 0;
        P.invuln = 1.5;
        P.sink = 0;
        this.puff(P.x, P.y, 8);
      }
      this.input.consumeMash();
      return;
    }

    const inp = this.input.vector();
    if (P.stuck) {
      P.vx *= 0.8;
      P.vy *= 0.8;
      P.speed = 0;
      const taps = this.input.consumeMash();
      if (taps) {
        P.stuck.prog += taps;
        this.audio.play('dig');
        this.puff(P.x + (Math.random() - 0.5) * 16, P.y + (Math.random() - 0.5) * 10, 2);
        this.shake = Math.max(this.shake, 0.08);
      }
      P.stuck.prog = Math.max(0, P.stuck.prog - dt * 0.9);
      if (P.stuck.prog >= P.stuck.need) this.unstick(inp);
      return;
    }
    this.input.consumeMash();

    P.inSnow = this.inPatch(w.snow, P.x, P.y);
    P.onIce = !P.inSnow && this.inPatch(w.ice, P.x, P.y);

    let speed = BASE_SPEED;
    if (P.inSnow) speed *= 0.44;
    if (P.temp < 35) speed *= 0.87;
    if (P.temp < 32) speed *= 0.82;
    if (P.food <= 0) speed *= 0.8;
    if (P.hp < 25) speed *= 0.88;

    let jx = inp.x;
    let jy = inp.y;
    if (P.temp < 35 && (jx || jy)) {
      const s = (35 - P.temp) * 0.06 + 0.05;
      jx += (Math.random() - 0.5) * s;
      jy += (Math.random() - 0.5) * s;
    }
    let accel = 14;
    if (P.onIce) accel = P.gear.krampon ? 8 : 1.3;
    const k = 1 - Math.exp(-accel * dt);
    P.vx += (jx * speed - P.vx) * k;
    P.vy += (jy * speed - P.vy) * k;
    if (P.onIce && !P.gear.krampon) P.vy += 70 * dt; // eğimde aşağı kayma

    const wind = this.windPush();
    P.x += (P.vx + wind) * dt;
    P.y += P.vy * dt;
    this.collide(P, P.r);
    P.speed = Math.hypot(P.vx, P.vy);
    if (inp.mag > 0.1) P.face = angleApproach(P.face, Math.atan2(inp.y, inp.x), dt * 12);
    P.walk += P.speed * dt * 0.13;

    // ayak izleri ve ses
    P.stepAcc += P.speed * dt;
    if (P.stepAcc > 15) {
      P.stepAcc = 0;
      P.foot *= -1;
      const side = P.face + Math.PI / 2;
      this.footprints.push({
        x: P.x + Math.cos(side) * 4 * P.foot, y: P.y + Math.sin(side) * 4 * P.foot,
        a: P.face, t: 0, deep: P.inSnow,
      });
      if (this.footprints.length > 160) this.footprints.shift();
      if (P.inSnow) this.puff(P.x, P.y + 4, 1);
      if (P.stepSound <= 0) {
        P.stepSound = 0.26;
        this.audio.play(P.onIce ? 'stepIce' : P.inSnow ? 'stepDeep' : 'step');
      }
    }

    // derin karda saplanma
    if (P.inSnow && P.sinkImmune <= 0) {
      P.sink += dt * (P.speed > 30 ? 0.3 : 0.7);
      if (P.sink >= 1) this.getStuck('snow');
    } else {
      P.sink = Math.max(0, P.sink - dt * 1.3);
    }

    this.checkCrevasses();

    P.safeT += dt;
    if (P.safeT > 0.35) {
      P.safeT = 0;
      if (!P.inSnow && !P.onIce && !this.nearCrevasse(P.x, P.y, 50)) {
        P.lastSafe.x = P.x;
        P.lastSafe.y = P.y;
      }
    }
  }

  collide(e, r) {
    let hit = null;
    for (const s of this.world.near(e.x, e.y, this.tmpNear)) {
      const sr = (s.kind === 'rock' ? s.r * 0.9 : s.r) + r;
      const dx = e.x - s.x;
      const dy = e.y - s.y;
      const d2 = dx * dx + dy * dy;
      if (d2 < sr * sr) {
        const d = Math.sqrt(d2) || 0.01;
        const nx = dx / d;
        const ny = dy / d;
        e.x = s.x + nx * sr;
        e.y = s.y + ny * sr;
        const vn = e.vx * nx + e.vy * ny;
        if (vn < 0) {
          e.vx -= vn * nx;
          e.vy -= vn * ny;
        }
        hit = s;
      }
    }
    if (e.x < r) {
      e.x = r;
      if (e.vx < 0) e.vx = 0;
      hit = hit || 'wall';
    } else if (e.x > W - r) {
      e.x = W - r;
      if (e.vx > 0) e.vx = 0;
      hit = hit || 'wall';
    }
    e.y = clamp(e.y, BUSE_Y - 230, LEVEL_H - r);
    return hit;
  }

  inPatch(arr, x, y) {
    for (const p of arr) {
      const m = Math.max(p.rx, p.ry);
      if (Math.abs(y - p.y) > m || Math.abs(x - p.x) > m) continue;
      const c = Math.cos(-p.rot);
      const s = Math.sin(-p.rot);
      const dx = x - p.x;
      const dy = y - p.y;
      const lx = dx * c - dy * s;
      const ly = dx * s + dy * c;
      if ((lx * lx) / (p.rx * p.rx) + (ly * ly) / (p.ry * p.ry) < 1) return true;
    }
    return false;
  }

  inCrevasse(c, x, y) {
    if (x < c.x1 || x > c.x2) return false;
    let hh = c.h / 2 - 2;
    if (c.x1 > 0) hh *= clamp((x - c.x1) / 22, 0, 1);
    if (c.x2 < W) hh *= clamp((c.x2 - x) / 22, 0, 1);
    if (Math.abs(y - c.y) > hh) return false;
    const b = c.bridge;
    if (b && b.state !== 'gone' && Math.abs(x - b.x) < b.w / 2) return false;
    return true;
  }

  nearCrevasse(x, y, m) {
    for (const c of this.world.crevasses) {
      if (Math.abs(c.y - y) < c.h / 2 + m && x > c.x1 - m && x < c.x2 + m) return true;
    }
    return false;
  }

  checkCrevasses() {
    const P = this.P;
    for (const c of this.world.crevasses) {
      if (Math.abs(P.y - c.y) > 40) continue;
      const b = c.bridge;
      if (b && b.state === 'ok' && Math.abs(P.x - b.x) < b.w / 2 && Math.abs(P.y - c.y) < c.h / 2 + 6) {
        b.state = 'crack';
        b.t = 0;
        this.audio.play('crack');
        this.hud.toast('Kar köprüsü çatırdıyor!', 'warn');
      }
      if (this.inCrevasse(c, P.x, P.y)) {
        this.startFall();
        return;
      }
    }
  }

  startFall() {
    const P = this.P;
    P.fall = { t: 0, hit: false };
    P.vx = P.vy = 0;
    P.stuck = null;
    this.stats.falls++;
    this.audio.play('fall');
  }

  getStuck(kind) {
    const P = this.P;
    const need = kind === 'snow' ? (P.gear.kazma ? 7 : 12) : P.gear.kazma ? 9 : 16;
    P.stuck = { kind, prog: 0, need };
    P.sink = 0;
    P.vx = P.vy = 0;
    this.audio.play('thud');
    if (kind === 'snow') {
      this.stats.stuck++;
      this.hud.toast('Saplandın! Hızlı hızlı dokun', 'warn');
      this.tip('stuck', 'Akın', P.gear.kazma ? RADIO.tipStuckKazma : RADIO.tipStuck);
    }
  }

  unstick(inp) {
    const P = this.P;
    const kind = P.stuck.kind;
    P.stuck = null;
    P.sinkImmune = 2.4;
    P.sink = 0;
    const a = inp.mag > 0.1 ? Math.atan2(inp.y, inp.x) : -Math.PI / 2;
    P.vx = Math.cos(a) * 150;
    P.vy = Math.sin(a) * 150;
    this.puff(P.x, P.y, 10);
    this.audio.play('free');
    this.hud.toast(kind === 'snow' ? 'Kurtuldun!' : 'Kardan çıktın!', 'good');
  }

  hurt(amount, label, cause) {
    const P = this.P;
    P.hp -= amount;
    P.lastHurt = cause;
    this.flash = 0.7;
    this.shake = Math.max(this.shake, 0.35);
    this.audio.play('hurt');
    this.floater(P.x, P.y - 20, '-' + Math.round(amount), '#ff8a8a');
    if (label) this.hud.toast(label, 'bad');
  }

  // ---------------------------------------------------------------- hayatta kalma
  updateSurvival(dt) {
    const P = this.P;
    const D = this.D;
    const zone = ZONES[zoneIndexAt(P.y)];
    const moving = P.speed > 30 && !P.stuck;
    let cold = zone.cold * D.cold + this.storm.intensity * 0.035 * D.cold;
    if (P.stuck) cold += 0.05 * D.cold;
    if (!moving) cold += 0.008;
    if (P.food <= 0) cold += 0.012;
    if (P.teaBuff > 0) cold *= 0.45;
    const warm = this.warmthAt(P.x, P.y);
    this.warmGlow = warm;
    P.temp += (warm - cold) * dt;
    if (P.warmUp > 0) {
      const add = Math.min(P.warmUp, 1.4 * dt);
      P.warmUp -= add;
      P.temp += add;
    }
    P.temp = clamp(P.temp, 27, 37.2);

    const hungerRate = 0.36 * D.hunger * (P.temp < 35 ? 1.35 : 1) * (moving ? 1 : 0.7);
    P.food = Math.max(0, P.food - hungerRate * dt);

    if (P.temp < 32) {
      P.hp -= (P.temp < 30 ? 3.2 : 1.4) * D.dmg * dt;
      P.lastHurt = 'cold';
    }
    if (P.food <= 0) {
      P.hp -= 0.9 * D.dmg * dt;
      if (P.temp >= 32) P.lastHurt = 'hunger';
    }
    if (warm > 0.5 && P.temp > 35.5) P.hp = Math.min(100, P.hp + 2.5 * dt);
    else if (P.food > 50 && P.temp > 35) P.hp = Math.min(100, P.hp + 0.2 * dt);
  }

  warmthAt(x, y) {
    let warm = 0;
    for (const f of this.world.fires) {
      const d = dist(x, y, f.x, f.y);
      if (d < 85) warm += 0.35 + 1.0 * (1 - d / 85);
    }
    for (const c of this.world.camps) {
      const d = dist(x, y, c.x, c.y);
      if (d < 95) warm += 0.5 + 1.1 * (1 - d / 95);
    }
    for (const f of this.flares) if (dist(x, y, f.x, f.y) < 55) warm += 0.4;
    return warm;
  }

  inFireArea(x, y, extra) {
    for (const f of this.world.fires) if (dist(x, y, f.x, f.y) < 85 + extra) return true;
    for (const c of this.world.camps) if (dist(x, y, c.x, c.y) < 95 + extra) return true;
    return false;
  }

  // ---------------------------------------------------------------- malzeme
  useItem(type) {
    if (this.mode !== 'play') return;
    const P = this.P;
    if (P.fall) return;
    if (!P.inv[type]) {
      this.hud.toast(`${ITEM_NAMES[type]} kalmadı`, 'bad');
      this.audio.play('deny');
      return;
    }
    if (type === 'food') {
      const bear = this.threatBear();
      if (bear) {
        P.inv.food--;
        const a = Math.atan2(bear.y - P.y, bear.x - P.x);
        this.baits.push({ x: P.x + Math.cos(a) * 64, y: P.y + Math.sin(a) * 64, sx: P.x, sy: P.y, t: 0, life: 14, taken: false, gone: false });
        this.hud.toast('Azığı ayıya attın!', 'good');
        this.audio.play('throw');
        return;
      }
      if (P.food > 96) {
        this.hud.toast('Karnın tok', 'info');
        return;
      }
      P.inv.food--;
      P.food = Math.min(100, P.food + 40);
      P.hp = Math.min(100, P.hp + 4);
      this.audio.play('eat');
      this.floater(P.x, P.y - 22, '+40 tokluk', '#ffc38a');
    } else if (type === 'tea') {
      P.inv.tea--;
      P.warmUp += 3;
      P.teaBuff = 25;
      this.audio.play('drink');
      this.floater(P.x, P.y - 22, '+3 °C', '#ffd29a');
      for (let i = 0; i < 6; i++) this.spawn(P.x + (Math.random() - 0.5) * 10, P.y - 8, { vx: (Math.random() - 0.5) * 10, vy: -20 - Math.random() * 15, life: 1.2, size: 4, kind: 'steam' });
    } else if (type === 'flare') {
      P.inv.flare--;
      this.flares.push({ x: P.x, y: P.y + 6, t: 0, life: 9 });
      this.audio.play('flare');
      this.hud.toast('İşaret fişeği yandı', 'info');
    } else if (type === 'med') {
      if (P.hp >= 99) {
        this.hud.toast('Yaran yok', 'info');
        return;
      }
      P.inv.med--;
      P.hp = Math.min(100, P.hp + 45);
      this.audio.play('heal');
      this.floater(P.x, P.y - 22, '+45 can', '#9dffc0');
    }
  }

  threatBear() {
    if (!this.world) return null;
    const P = this.P;
    for (const b of this.world.bears) if (AWAKE_BEAR.has(b.state) && dist(P.x, P.y, b.x, b.y) < 300) return b;
    return null;
  }

  give(type) {
    const P = this.P;
    if (type === 'krampon' || type === 'kazma') P.gear[type] = true;
    else P.inv[type]++;
    this.stats.items++;
    this.audio.play('pickup');
    this.floater(P.x, P.y - 20, '+' + ITEM_NAMES[type], '#bff3ff');
  }

  loseItems(n, mode, reason) {
    const P = this.P;
    const lost = [];
    for (let i = 0; i < n; i++) {
      const pool = [];
      for (const k of CONSUMABLES) for (let c = 0; c < Math.min(P.inv[k], 2); c++) pool.push(k);
      if (mode !== 'wind') {
        if (P.gear.krampon) pool.push('krampon');
        if (P.gear.kazma) pool.push('kazma');
      }
      if (!pool.length) break;
      const type = pool[Math.floor(Math.random() * pool.length)];
      if (type === 'krampon' || type === 'kazma') P.gear[type] = false;
      else P.inv[type]--;
      lost.push(type);
      if (mode === 'scatter') {
        const a = Math.random() * TAU;
        const sp = 90 + Math.random() * 90;
        this.world.pickups.push({ x: P.x, y: P.y, type, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, noPick: 0.8, drop: true });
      } else if (mode === 'wind') {
        this.world.pickups.push({ x: P.x, y: P.y, type, vx: this.storm.dir * 170, vy: (Math.random() - 0.5) * 60, t: 0, noPick: 0.5, blown: true, drop: true });
      }
    }
    if (!lost.length) return;
    this.stats.lost += lost.length;
    const names = lost.map((t) => ITEM_NAMES[t]).join(', ');
    this.hud.toast(`Malzeme kaybı: ${names}${reason ? ' — ' + reason : ''}`, 'bad');
    this.audio.play('lose');
    if (mode === 'scatter') this.tip('scatter', 'Merkez', RADIO.tipScatter);
    if (lost.includes('krampon')) this.tip('lostKrampon', 'Akın', RADIO.lostKrampon);
    if (lost.includes('kazma')) this.tip('lostKazma', 'Akın', RADIO.lostKazma);
  }

  updatePickups(dt) {
    const P = this.P;
    const w = this.world;
    for (let i = w.pickups.length - 1; i >= 0; i--) {
      const it = w.pickups[i];
      it.t += dt;
      it.noPick = Math.max(0, it.noPick - dt);
      if (it.vx || it.vy) {
        if (it.blown) it.vx += this.storm.dir * this.storm.gust * 120 * dt;
        it.x += it.vx * dt;
        it.y += it.vy * dt;
        const f = Math.exp(-(it.blown && this.storm.gust > 0.2 ? 0.6 : 3.2) * dt);
        it.vx *= f;
        it.vy *= f;
        if (Math.hypot(it.vx, it.vy) < 6) {
          it.vx = it.vy = 0;
          it.blown = false;
        }
        if (it.x < -6 || it.x > W + 6) {
          w.pickups.splice(i, 1);
          this.hud.toast(`${ITEM_NAMES[it.type]} uçuruma savruldu!`, 'bad');
          continue;
        }
        if (!it.blown) it.x = clamp(it.x, 8, W - 8);
        let gone = false;
        for (const c of w.crevasses) {
          if (Math.abs(c.y - it.y) < 20 && this.inCrevasse(c, it.x, it.y)) {
            gone = true;
            break;
          }
        }
        if (gone) {
          w.pickups.splice(i, 1);
          this.hud.toast(`${ITEM_NAMES[it.type]} yarığa düştü!`, 'bad');
          continue;
        }
      }
      if (it.noPick <= 0 && !P.fall && dist(P.x, P.y, it.x, it.y) < P.r + 13) {
        w.pickups.splice(i, 1);
        this.give(it.type);
        this.hud.toast('+1 ' + ITEM_NAMES[it.type], 'good');
      }
    }
  }

  updatePlaces() {
    const P = this.P;
    for (const c of this.world.camps) {
      if (!c.reached && dist(P.x, P.y, c.x, c.y) < 80) {
        c.reached = true;
        this.checkpoint = { x: c.x, y: c.y + 46, idx: c.idx };
        this.hud.toast(`Kamp ${c.idx + 1} · Kontrol noktası`, 'good');
        this.audio.play('checkpoint');
        this.radio('Merkez', RADIO.camp[c.idx]);
      }
    }
    for (const cr of this.world.crates) if (!cr.opened && dist(P.x, P.y, cr.x, cr.y) < 26) this.openCrate(cr);
  }

  openCrate(cr) {
    cr.opened = true;
    const P = this.P;
    const got = [];
    if (cr.gear) {
      if (!P.gear.krampon) {
        P.gear.krampon = true;
        got.push('krampon');
      }
      if (!P.gear.kazma) {
        P.gear.kazma = true;
        got.push('kazma');
      }
    }
    const pool = progressOf(cr.y) < 0.4 ? ['food', 'food', 'tea', 'flare', 'med'] : ['food', 'tea', 'tea', 'flare', 'med'];
    const n = got.length ? 1 : 2;
    for (let i = 0; i < n; i++) {
      const t = pool[Math.floor(Math.random() * pool.length)];
      P.inv[t]++;
      got.push(t);
    }
    this.stats.items += got.length;
    this.hud.toast('İkmal sandığı: ' + got.map((g) => ITEM_NAMES[g]).join(', '), 'good');
    this.audio.play('crate');
    this.puff(cr.x, cr.y, 6);
  }

  // ---------------------------------------------------------------- kurtlar
  updateWolves(dt) {
    const P = this.P;
    const D = this.D;
    const playerSafe = this.inFireArea(P.x, P.y, 20);
    for (const wf of this.world.wolves) {
      if (Math.abs(wf.y - P.y) > 800 && wf.state !== 'flee') continue;
      wf.t += dt;
      wf.fear = Math.max(0, wf.fear - dt);
      wf.cool -= dt;
      if (wf.pack.attacker === wf && wf.state !== 'windup' && wf.state !== 'lunge' && wf.state !== 'recover') wf.pack.attacker = null;
      const dx = P.x - wf.x;
      const dy = P.y - wf.y;
      const d = Math.hypot(dx, dy) || 1;
      if (wf.state !== 'flee') {
        for (const f of this.flares) {
          if (dist(f.x, f.y, wf.x, wf.y) < 200) {
            wf.state = 'flee';
            wf.t = 0;
            wf.fx = f.x;
            wf.fy = f.y;
            this.stats.wolves++;
            this.audio.play('yelp');
            break;
          }
        }
      }
      let tvx = 0;
      let tvy = 0;
      switch (wf.state) {
        case 'idle': {
          if (Math.hypot(wf.tx - wf.x, wf.ty - wf.y) < 8 || wf.t > 3) {
            wf.t = 0;
            wf.tx = clamp(wf.home.x + (Math.random() - 0.5) * 120, 20, W - 20);
            wf.ty = wf.home.y + (Math.random() - 0.5) * 80;
          }
          const ax = wf.tx - wf.x;
          const ay = wf.ty - wf.y;
          const al = Math.hypot(ax, ay) || 1;
          tvx = (ax / al) * 30;
          tvy = (ay / al) * 30;
          if (d < 240 && wf.fear <= 0 && !playerSafe && !P.fall) {
            wf.state = 'stalk';
            wf.t = 0;
            wf.stalkT = 0;
            wf.cool = 0.8 + Math.random() * 1.5;
            if (!wf.pack.howled) {
              wf.pack.howled = true;
              this.audio.play('howl');
              this.hud.toast('Kurtlar! Etrafını sarıyorlar', 'warn');
              this.tip('wolf', 'Merkez', RADIO.tipWolf);
            }
          }
          break;
        }
        case 'stalk': {
          wf.stalkT = (wf.stalkT || 0) + dt;
          if (d > 460 || wf.fear > 0 || P.fall) {
            wf.state = 'idle';
            break;
          }
          if (wf.stalkT > 14) {
            // sürü bir süre sonra ilgisini kaybeder
            wf.state = 'idle';
            wf.fear = 9;
            break;
          }
          if (playerSafe) {
            if (d < 200) {
              tvx = (-dx / d) * 90;
              tvy = (-dy / d) * 90;
            }
            break;
          }
          const radial = clamp((d - 95) / 40, -1, 1.3);
          const txn = (-dy / d) * wf.orbit;
          const tyn = (dx / d) * wf.orbit;
          const vx = (dx / d) * radial + txn * 0.9;
          const vy = (dy / d) * radial + tyn * 0.9;
          const vl = Math.hypot(vx, vy) || 1;
          const spd = d > 200 ? 125 : 100;
          tvx = (vx / vl) * spd;
          tvy = (vy / vl) * spd;
          for (const o of this.world.wolves) {
            if (o === wf || o.pack !== wf.pack) continue;
            const sx = wf.x - o.x;
            const sy = wf.y - o.y;
            const sd = Math.hypot(sx, sy);
            if (sd < 40 && sd > 0) {
              tvx += (sx / sd) * 60;
              tvy += (sy / sd) * 60;
            }
          }
          if (wf.cool <= 0 && d < 140 && !wf.pack.attacker) {
            wf.pack.attacker = wf;
            wf.state = 'windup';
            wf.t = 0;
            this.audio.play('snarl');
          }
          if (Math.random() < dt * 0.3) wf.orbit *= -1;
          break;
        }
        case 'windup':
          wf.ld.x = dx / d;
          wf.ld.y = dy / d;
          if (wf.t > 0.55) {
            wf.state = 'lunge';
            wf.t = 0;
            wf.vx = wf.ld.x * 430;
            wf.vy = wf.ld.y * 430;
          }
          break;
        case 'lunge':
          tvx = wf.ld.x * 430;
          tvy = wf.ld.y * 430;
          if (d < wf.r + P.r + 2 && P.invuln <= 0 && !P.fall) {
            this.hurt(10 * D.dmg, 'Kurt ısırdı!', 'wolf');
            P.vx += wf.ld.x * 220;
            P.vy += wf.ld.y * 220;
            P.invuln = 0.9;
            if (Math.random() < 0.25) this.loseItems(1, 'scatter', 'kurt çantanı çekiştirdi');
            wf.state = 'recover';
            wf.t = 0;
          } else if (wf.t > 0.32) {
            wf.state = 'recover';
            wf.t = 0;
          }
          break;
        case 'recover':
          tvx = (-dx / d) * 50;
          tvy = (-dy / d) * 50;
          if (wf.t > 0.8) {
            wf.state = 'stalk';
            wf.pack.attacker = null;
            wf.cool = 1.8 + Math.random() * 1.6;
          }
          break;
        case 'flee': {
          const ax = wf.x - wf.fx;
          const ay = wf.y - wf.fy;
          const al = Math.hypot(ax, ay) || 1;
          tvx = (ax / al) * 170;
          tvy = (ay / al) * 170;
          if (wf.t > 3.5) {
            wf.state = 'idle';
            wf.fear = 10;
            wf.home.x = clamp(wf.x, 40, W - 40);
            wf.home.y = wf.y;
            wf.t = 0;
          }
          break;
        }
        default:
          break;
      }
      const acc = wf.state === 'lunge' ? 30 : 7;
      const kk = 1 - Math.exp(-acc * dt);
      wf.vx += (tvx - wf.vx) * kk;
      wf.vy += (tvy - wf.vy) * kk;
      wf.x += wf.vx * dt;
      wf.y += wf.vy * dt;
      this.collide(wf, wf.r);
      const sp = Math.hypot(wf.vx, wf.vy);
      wf.anim += dt * (2 + sp * 0.09);
      if (wf.state === 'windup') wf.face = angleApproach(wf.face, Math.atan2(dy, dx), dt * 14);
      else if (sp > 8) wf.face = angleApproach(wf.face, Math.atan2(wf.vy, wf.vx), dt * 10);
    }
  }

  // ---------------------------------------------------------------- ayılar
  updateBears(dt) {
    const P = this.P;
    const D = this.D;
    for (const b of this.world.bears) {
      if (Math.abs(b.y - P.y) > 800) continue;
      b.t += dt;
      b.calm = Math.max(0, b.calm - dt);
      b.cool -= dt;
      const dx = P.x - b.x;
      const dy = P.y - b.y;
      const d = Math.hypot(dx, dy) || 1;
      const homeD = dist(P.x, P.y, b.home.x, b.home.y);
      const awake = b.state !== 'sleep';

      if (awake && b.state !== 'flee') {
        for (const f of this.flares) {
          if (dist(f.x, f.y, b.x, b.y) < 220) {
            b.state = 'flee';
            b.t = 0;
            b.fx = f.x;
            b.fy = f.y;
            this.stats.bears++;
            this.audio.play('growl');
            break;
          }
        }
      }
      if (awake && b.state !== 'flee' && b.state !== 'eat' && b.state !== 'charge') {
        const bait = this.baits.find((bt) => !bt.taken && dist(bt.x, bt.y, b.x, b.y) < 360);
        if (bait) {
          b.state = 'eat';
          b.bait = bait;
          bait.taken = true;
          b.t = 0;
        }
      }
      if (b.bait && b.state !== 'eat') {
        b.bait.gone = true;
        b.bait = null;
      }

      let tvx = 0;
      let tvy = 0;
      switch (b.state) {
        case 'sleep':
          b.wakeR = 70 + 70 * clamp(P.speed / BASE_SPEED, 0, 1);
          if (b.calm <= 0 && d < b.wakeR && !P.fall) {
            b.state = 'wake';
            b.t = 0;
            this.audio.play('growl');
            this.hud.toast('Ayı uyandı!', 'warn');
            this.tip('bearAwake', 'Merkez', RADIO.tipBearAwake);
            this.shake = Math.max(this.shake, 0.2);
          }
          break;
        case 'wake':
          b.face = angleApproach(b.face, Math.atan2(dy, dx), dt * 4);
          if (b.t > 1.0) {
            b.state = 'hunt';
            b.t = 0;
            b.cool = 0.4;
          }
          break;
        case 'hunt':
          if (homeD > 430 || P.fall) {
            b.state = 'return';
            b.t = 0;
            break;
          }
          tvx = (dx / d) * 72;
          tvy = (dy / d) * 72;
          if (b.cool <= 0 && d < 240) {
            b.state = 'windup';
            b.t = 0;
            this.audio.play('roar');
          }
          break;
        case 'windup':
          if (b.t < 0.6) {
            b.cd.x = dx / d;
            b.cd.y = dy / d;
          }
          b.face = angleApproach(b.face, Math.atan2(b.cd.y, b.cd.x), dt * 10);
          if (b.t > 0.9) {
            b.state = 'charge';
            b.t = 0;
            b.vx = b.cd.x * 360;
            b.vy = b.cd.y * 360;
          }
          break;
        case 'charge':
          tvx = b.cd.x * 360;
          tvy = b.cd.y * 360;
          if (d < b.r + P.r + 2 && P.invuln <= 0 && !P.fall) {
            this.hurt(26 * D.dmg, 'Ayı saldırdı!', 'bear');
            P.vx += b.cd.x * 320;
            P.vy += b.cd.y * 320;
            P.invuln = 1.3;
            this.loseItems(1 + (Math.random() < 0.5 ? 1 : 0), 'scatter', 'ayı çantanı yırttı');
            b.state = 'recover';
            b.t = 0;
            b.vx *= 0.2;
            b.vy *= 0.2;
          } else if (b.t > 0.95) {
            b.state = 'recover';
            b.t = 0;
          }
          break;
        case 'stunned':
          if (b.t > 1.8) {
            b.state = 'hunt';
            b.t = 0;
            b.cool = 1.0;
          }
          break;
        case 'recover':
          tvx = (dx / d) * 20;
          tvy = (dy / d) * 20;
          if (b.t > 1.0) {
            b.state = 'hunt';
            b.t = 0;
            b.cool = 1.2 + Math.random();
          }
          break;
        case 'eat': {
          const bt = b.bait;
          if (!bt) {
            b.state = 'return';
            break;
          }
          const ex = bt.x - b.x;
          const ey = bt.y - b.y;
          const el = Math.hypot(ex, ey);
          if (el > 14) {
            tvx = (ex / el) * 90;
            tvy = (ey / el) * 90;
            b.t = 0;
          } else {
            bt.eating = true;
            if (b.t > 6) {
              bt.gone = true;
              b.bait = null;
              b.state = 'return';
              b.t = 0;
              b.calm = 30;
              this.stats.bears++;
            }
          }
          break;
        }
        case 'flee': {
          const ax = b.x - b.fx;
          const ay = b.y - b.fy;
          const al = Math.hypot(ax, ay) || 1;
          tvx = (ax / al) * 130;
          tvy = (ay / al) * 130;
          if (b.t > 2.5) {
            b.state = 'return';
            b.t = 0;
            b.calm = 30;
          }
          break;
        }
        case 'return': {
          const hx = b.home.x - b.x;
          const hy = b.home.y - b.y;
          const hl = Math.hypot(hx, hy);
          if (hl < 10) {
            b.state = 'sleep';
            b.t = 0;
            b.calm = Math.max(b.calm, 6);
          } else {
            tvx = (hx / hl) * 70;
            tvy = (hy / hl) * 70;
          }
          if (b.calm <= 0 && d < 150 && b.t > 2) {
            b.state = 'hunt';
            b.t = 0;
          }
          break;
        }
        default:
          break;
      }
      const acc = b.state === 'charge' ? 20 : 5;
      const kk = 1 - Math.exp(-acc * dt);
      b.vx += (tvx - b.vx) * kk;
      b.vy += (tvy - b.vy) * kk;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      const hit = this.collide(b, b.r);
      if (b.state === 'charge' && hit && b.t > 0.08) {
        if (hit === 'wall') {
          b.state = 'recover';
          b.t = 0;
        } else {
          b.state = 'stunned';
          b.t = 0;
          b.vx = b.vy = 0;
          this.audio.play('bonk');
          this.shake = Math.max(this.shake, 0.3);
          this.stats.bears++;
          this.hud.toast('Ayı kayaya çarptı, sersemledi!', 'good');
          for (let i = 0; i < 8; i++) this.spawn(b.x + b.cd.x * 20, b.y + b.cd.y * 20, { vx: (Math.random() - 0.5) * 120, vy: (Math.random() - 0.5) * 120, life: 0.6, size: 2.5, kind: 'chunk', color: '#9aa3ae' });
        }
      }
      const sp = Math.hypot(b.vx, b.vy);
      b.anim += dt * (1 + sp * 0.06);
      if (sp > 10 && b.state !== 'windup') b.face = angleApproach(b.face, Math.atan2(b.vy, b.vx), dt * 6);
    }
  }

  updateFlares(dt) {
    for (let i = this.flares.length - 1; i >= 0; i--) {
      const f = this.flares[i];
      f.t += dt;
      if (Math.random() < dt * 40) {
        this.spawn(f.x, f.y - 4, { vx: (Math.random() - 0.5) * 50, vy: -30 - Math.random() * 50, life: 0.6, size: 1.8, kind: 'spark', color: Math.random() < 0.5 ? '#ff5533' : '#ffc06a' });
      }
      if (f.t > f.life) this.flares.splice(i, 1);
    }
    for (let i = this.baits.length - 1; i >= 0; i--) {
      const b = this.baits[i];
      b.t += dt;
      if (b.gone || (!b.taken && b.t > b.life)) this.baits.splice(i, 1);
    }
  }

  // ---------------------------------------------------------------- çığ
  updateAvalanche(dt) {
    const P = this.P;
    if (!this.avalanche) {
      for (const tr of this.world.triggers) {
        if (tr.fired) continue;
        if (P.y < tr.y - 600) {
          tr.fired = true;
          continue;
        }
        if (P.y < tr.y) {
          tr.fired = true;
          this.startAvalanche(tr);
          break;
        }
      }
      return;
    }
    const A = this.avalanche;
    A.t += dt;
    if (A.phase === 'warn') {
      this.shake = Math.max(this.shake, 0.05 + (0.12 * A.t) / A.warn);
      if (A.t >= A.warn) {
        A.phase = 'run';
        A.t = 0;
        A.wallY = this.cam.y - 220;
        this.audio.play('avalancheHit');
      }
      return;
    }
    A.wallY += A.speed * dt;
    this.shake = Math.max(this.shake, 0.22);
    const x1 = Math.max(0, A.x1);
    const x2 = Math.min(W, A.x2);
    for (let i = 0; i < 4; i++) {
      this.spawn(x1 + Math.random() * (x2 - x1), A.wallY + 6, { vx: (Math.random() - 0.5) * 120, vy: A.speed * (0.4 + Math.random() * 0.5), life: 0.7, size: 2 + Math.random() * 3, kind: 'chunk', color: '#f4f9fd', drag: 2 });
    }
    if (!A.resolved && A.wallY >= P.y - 4) {
      A.resolved = true;
      const inCh = P.x > A.x1 - 4 && P.x < A.x2 + 4;
      if (inCh && !P.fall && !this.isSheltered(P)) this.buryPlayer(A);
      else {
        this.stats.avalanches++;
        this.hud.toast(inCh ? 'Kaya seni korudu!' : 'Çığı atlattın!', 'good');
      }
    }
    if (A.wallY > this.cam.y + this.renderer.viewH + 340) this.endAvalanche(A);
  }

  startAvalanche(tr) {
    const warn = this.D.warn * (tr.small ? 1.1 : 1);
    this.avalanche = { x1: tr.x1, x2: tr.x2, phase: 'warn', t: 0, warn, speed: tr.small ? 380 : 460, wallY: 0, resolved: false, small: tr.small };
    this.audio.play('rumble');
    this.hud.banner('ÇIĞ GELİYOR!', 'Kırmızı alandan çık ya da yeşil işaretli kayanın arkasına sığın', warn + 0.4, 'danger');
    this.tip('avalanche', 'Merkez', RADIO.tipAvalanche);
  }

  isSheltered(P) {
    for (const s of this.world.near(P.x, P.y, this.tmpNear)) {
      if (s.kind === 'rock' && s.r >= 22) {
        const dy = P.y - s.y;
        if (dy > 0 && dy < s.r + 48 && Math.abs(P.x - s.x) < s.r * 0.95) return true;
      }
    }
    for (const c of this.world.camps) if (dist(P.x, P.y, c.x, c.y) < 90) return true;
    return false;
  }

  buryPlayer(A) {
    const P = this.P;
    this.stats.buried++;
    this.hurt((A.small ? 12 : 18) * this.D.dmg, 'Çığ altında kaldın!', 'avalanche');
    P.temp -= 1.5;
    const ny = P.y + 70;
    if (!this.world.crevasses.some((c) => this.inCrevasse(c, P.x, ny))) {
      P.y = ny;
      this.collide(P, P.r);
    }
    this.loseItems(1 + (Math.random() < 0.4 ? 1 : 0), 'gone', 'kar altında kayboldu');
    this.getStuck('avalanche');
  }

  endAvalanche(A) {
    const P = this.P;
    const x1 = Math.max(40, A.x1 + 40);
    const x2 = Math.min(W - 40, A.x2 - 40);
    let made = 0;
    for (let a = 0; a < 16 && made < 3; a++) {
      const x = x1 + Math.random() * (x2 - x1);
      const y = this.cam.y + Math.random() * this.renderer.viewH * 0.5;
      if (dist(x, y, P.x, P.y) < 110) continue;
      if (this.nearCrevasse(x, y, 60) || this.inFireArea(x, y, 40)) continue;
      this.world.snow.push(makePatch(this.R, x, y, 45 + Math.random() * 30, 24 + Math.random() * 14, true));
      made++;
    }
    this.avalanche = null;
  }

  // ---------------------------------------------------------------- tipi
  updateStorm(dt) {
    const S = this.storm;
    const P = this.P;
    S.base = clamp((progressOf(P.y) - 0.715) / 0.06, 0, 1);
    S.intensity = S.base * (0.78 + 0.22 * Math.sin(this.t * 0.35));
    if (S.base <= 0) {
      S.gust = Math.max(0, S.gust - dt);
      S.gustOn = false;
      return;
    }
    this.tip('storm', 'Merkez', RADIO.tipStorm);
    if (!S.gustOn) {
      S.next -= dt;
      if (S.next <= 0) {
        S.gustOn = true;
        S.gt = 0;
        S.dir = Math.random() < 0.5 ? -1 : 1;
        S.str = 0.6 + Math.random() * 0.4;
        S.blew = false;
        this.audio.play('gust');
      }
      return;
    }
    S.gt += dt;
    S.gust = Math.max(0, Math.sin((Math.PI * S.gt) / 3.6)) * S.str;
    if (!S.blew && S.gt > 1.8) {
      S.blew = true;
      const has = CONSUMABLES.some((k) => P.inv[k] > 0);
      if (has && !P.stuck && !this.inFireArea(P.x, P.y, 0) && Math.random() < 0.28 * S.base) {
        this.loseItems(1, 'wind', 'rüzgâr çantadan kaptı; peşinden koş!');
      }
    }
    if (S.gt >= 3.6) {
      S.gustOn = false;
      S.gust = 0;
      S.next = 4.5 + Math.random() * 5;
    }
  }

  windPush() {
    const S = this.storm;
    return S.dir * S.gust * 75 * S.base * (this.P.gear.krampon ? 0.65 : 1);
  }

  // ---------------------------------------------------------------- Buse ve ipuçları
  updateBuse(dt) {
    const B = this.buse;
    B.hp = Math.max(0, B.hp - this.D.buse * dt);
    for (const m of RADIO.buse) {
      if (B.hp <= m.at && !B.said.has(m.at)) {
        B.said.add(m.at);
        this.radio('Buse', m.text);
      }
    }
    if (B.hp <= 0) this.failBuse();
  }

  updateTips() {
    const P = this.P;
    const zi = zoneIndexAt(P.y);
    if (zi > this.zoneSeen) {
      this.zoneSeen = zi;
      this.hud.banner(ZONES[zi].name, `${fmtInt(altitudeOf(P.y))} m`, 2.6, 'zone');
      this.radio('Merkez', RADIO.zone[zi]);
    }
    if (P.inSnow) this.tip('snow', 'Merkez', RADIO.tipSnow);
    if (P.onIce && !P.gear.krampon) this.tip('iceNoK', 'Akın', RADIO.tipIceNoKrampon);
    if (P.food < 30) this.tip('hungry', 'Akın', RADIO.tipHungry);
    if (P.temp < 35) this.tip('cold', 'Akın', RADIO.tipCold);
    if (P.temp < 32) this.tip('freeze', 'Akın', RADIO.tipFreeze);
    if (P.hp < 35) this.tip('lowhp', 'Akın', RADIO.tipLowHp);
    if (!this.tips.has('bear')) {
      for (const b of this.world.bears) {
        if (b.state === 'sleep' && dist(P.x, P.y, b.x, b.y) < 330) {
          this.tip('bear', 'Merkez', RADIO.tipBear);
          break;
        }
      }
    }
  }

  // ---------------------------------------------------------------- ortak
  updateCommon(dt) {
    const P = this.P;
    for (const c of this.world.crevasses) {
      const b = c.bridge;
      if (b && b.state === 'crack') {
        b.t += dt;
        if (b.t > 0.9) {
          b.state = 'gone';
          this.audio.play('collapse');
          for (let i = 0; i < 14; i++) {
            this.spawn(b.x + (Math.random() - 0.5) * b.w, c.y + (Math.random() - 0.5) * c.h, { vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 20, life: 0.9, size: 3 + Math.random() * 3, kind: 'chunk', color: '#eef6fb', shrink: true });
          }
        }
      }
    }
    const viewH = this.renderer.viewH;
    let target = P.y - viewH * 0.64;
    if (this.cut) target = this.world.buse.y - viewH * 0.55;
    target = clamp(target, -140, LEVEL_H - viewH);
    this.cam.y += (target - this.cam.y) * Math.min(1, dt * 5);

    for (const f of this.footprints) f.t += dt;
    while (this.footprints.length && this.footprints[0].t > 14) this.footprints.shift();

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const q = this.particles[i];
      q.t += dt;
      if (q.t >= q.life) {
        this.particles.splice(i, 1);
        continue;
      }
      q.x += q.vx * dt;
      q.y += q.vy * dt;
      const f = Math.exp(-(q.drag ?? 1.5) * dt);
      q.vx *= f;
      q.vy = q.vy * f + (q.g || 0) * dt;
    }
    for (let i = this.floaters.length - 1; i >= 0; i--) {
      const f = this.floaters[i];
      f.t += dt;
      if (f.t > 1.3) this.floaters.splice(i, 1);
    }
    // ateşlerden kıvılcım
    const top = this.cam.y - 60;
    const bottom = this.cam.y + viewH + 60;
    for (const f of this.world.fires) if (f.y > top && f.y < bottom && Math.random() < dt * 6) this.fireSpark(f.x, f.y);
    for (const c of this.world.camps) if (c.y > top && c.y < bottom && Math.random() < dt * 6) this.fireSpark(c.x, c.y);

    this.shake = Math.max(0, this.shake - dt * 1.2);
    this.flash = Math.max(0, this.flash - dt * 1.5);
    this.audio.update(this, dt);
  }

  fireSpark(x, y) {
    this.spawn(x + (Math.random() - 0.5) * 8, y - 8, { vx: (Math.random() - 0.5) * 20, vy: -25 - Math.random() * 30, life: 0.9, size: 1.4, kind: 'spark', color: '#ffb347' });
  }

  spawn(x, y, o) {
    if (this.particles.length > 420) return;
    this.particles.push({ x, y, vx: 0, vy: 0, t: 0, life: 1, size: 3, kind: 'puff', ...o });
  }

  puff(x, y, n) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * TAU;
      const s = 20 + Math.random() * 40;
      this.spawn(x, y, { vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5 + Math.random() * 0.4, size: 3 + Math.random() * 3, kind: 'puff', drag: 4 });
    }
  }

  floater(x, y, text, color) {
    this.floaters.push({ x, y, text, color, t: 0 });
  }

  // ---------------------------------------------------------------- sonuçlar
  die() {
    const P = this.P;
    this.mode = 'over';
    this.stats.deaths++;
    const [title, text] = DEATHS[P.lastHurt] || DEATHS.cold;
    this.audio.play('fail');
    this.hud.showOver({ title, text, canContinue: this.buse.hp > 12, eyebrow: 'Akın bayıldı' });
  }

  failBuse() {
    this.mode = 'over';
    this.audio.play('fail');
    this.hud.showOver({
      title: 'Buse’ye ulaşılamadı',
      text: `Telsiz sustu. Akın ${fmtInt(altitudeOf(this.P.y))} metredeydi. Kamplarda daha az oyalan, derin kardan ve ayılardan uzak dur.`,
      canContinue: false,
      eyebrow: 'Görev başarısız',
    });
  }

  continueFromCheckpoint() {
    const P = this.P;
    const c = this.checkpoint;
    this.buse.hp = Math.max(1, this.buse.hp - 12);
    Object.assign(P, {
      x: c.x, y: c.y, vx: 0, vy: 0, hp: 70, temp: Math.max(P.temp, 36.5), food: Math.max(P.food, 60),
      stuck: null, fall: null, sink: 0, invuln: 2.5, warmUp: 0,
    });
    P.lastSafe = { x: c.x, y: c.y };
    if (CONSUMABLES.every((k) => P.inv[k] === 0)) {
      P.inv.food = 1;
      P.inv.tea = 1;
      this.hud.toast('Merkez ikmal bıraktı: Azık, Termos', 'good');
    }
    this.avalanche = null;
    for (const pk of this.world.packs) pk.attacker = null;
    for (const wf of this.world.wolves) {
      if (wf.state !== 'idle') {
        wf.state = 'idle';
        wf.fear = 6;
        wf.x = wf.home.x;
        wf.y = wf.home.y;
        wf.vx = wf.vy = 0;
      }
    }
    for (const b of this.world.bears) {
      if (b.state !== 'sleep') {
        b.state = 'sleep';
        b.x = b.home.x;
        b.y = b.home.y;
        b.calm = 8;
        b.vx = b.vy = 0;
        b.bait = null;
      }
    }
    this.baits.length = 0;
    this.flares.length = 0;
    this.cam.y = P.y - this.renderer.viewH * 0.64;
    this.mode = 'play';
    this.radio('Merkez', RADIO.continue);
  }

  startCut() {
    const P = this.P;
    this.mode = 'cut';
    P.vx = P.vy = 0;
    P.stuck = null;
    P.speed = 0;
    this.avalanche = null;
    const B = this.world.buse;
    this.cut = { t: 0, stage: 0, heli: { x: B.x - 8, y: this.cam.y - 260, rot: 0 }, flare: P.inv.flare > 0 };
    if (this.cut.flare) P.inv.flare--;
    this.buse.rescued = true;
    this.radio('Buse', RADIO.win.buse);
    this.audio.play('reach');
  }

  updateCut(dt) {
    const C = this.cut;
    const B = this.world.buse;
    const P = this.P;
    C.t += dt;
    P.face = angleApproach(P.face, Math.atan2(B.y - P.y, B.x - P.x), dt * 6);
    const tx = B.x - 4;
    const ty = B.y + 24;
    const k = Math.min(1, dt * 3);
    P.x += (tx - P.x) * k;
    P.y += (ty - P.y) * k;
    P.walk += dt * 4 * (Math.abs(tx - P.x) > 2 ? 1 : 0);
    if (C.stage === 0 && C.t > 1.6) {
      C.stage = 1;
      this.buse.blanket = true;
      this.radio('Akın', RADIO.win.akin);
      this.audio.play('blanket');
    }
    if (C.stage === 1 && C.t > 3.4) {
      C.stage = 2;
      if (C.flare) {
        this.flares.push({ x: B.x + 46, y: B.y + 34, t: 0, life: 12 });
        this.audio.play('flare');
      }
      this.radio('Merkez', C.flare ? RADIO.win.merkezFlare : RADIO.win.merkezRadio);
      this.audio.startHeli();
    }
    if (C.stage >= 2) {
      const hy = B.y - 8;
      C.heli.y += (hy - C.heli.y) * Math.min(1, dt * 0.9);
      C.heli.rot += dt * 38;
      if (Math.random() < dt * 30) {
        const a = Math.random() * TAU;
        this.spawn(B.x + Math.cos(a) * 40, B.y + Math.sin(a) * 30, { vx: Math.cos(a) * 160, vy: Math.sin(a) * 120, life: 0.8, size: 4, kind: 'puff', drag: 2 });
      }
    }
    this.updateFlares(dt);
    if (C.stage === 2 && C.t > 8.6) {
      C.stage = 3;
      this.finishWin();
    }
  }

  finishWin() {
    this.mode = 'win';
    this.audio.stopHeli();
    this.audio.play('win');
    const s = this.stats;
    const bh = this.buse.hp;
    let stars = 1;
    if (bh > 25 || s.deaths === 0) stars = 2;
    if (bh > 45 && s.deaths === 0) stars = 3;
    const key = `ebk-best-${this.diffKey}`;
    let best = null;
    try {
      best = JSON.parse(storage.get(key, 'null'));
    } catch {
      best = null;
    }
    const isBest = !best || this.t < best.time;
    if (isBest) storage.set(key, JSON.stringify({ time: this.t, stars }));
    this.hud.showWin({ time: this.t, stars, buse: bh, hp: this.P.hp, stats: s, isBest, diff: this.D.label });
  }
}
