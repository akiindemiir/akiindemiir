import { W, BUSE_Y, progressOf, altitudeOf } from './config.js';
import { drawIcon } from './icons.js';
import { chunkRng } from './rng.js';
import { clamp, lerp, TAU, mixHex, fmtInt, roundRect, circle, ellipse, dist } from './util.js';

const GROUND_STOPS = [
  [0, '#e5ece4'],
  [0.22, '#e7eef2'],
  [0.46, '#eef3f8'],
  [0.72, '#e3ebf4'],
  [1, '#d9e4ef'],
];

function groundAt(p) {
  for (let i = 1; i < GROUND_STOPS.length; i++) {
    if (p <= GROUND_STOPS[i][0]) {
      const [p0, c0] = GROUND_STOPS[i - 1];
      const [p1, c1] = GROUND_STOPS[i];
      return mixHex(c0, c1, (p - p0) / (p1 - p0));
    }
  }
  return GROUND_STOPS[GROUND_STOPS.length - 1][1];
}

const SHADOW = 'rgba(40,70,110,0.2)';
const HUD_FONT = '"Barlow Condensed", "Arial Narrow", sans-serif';
const DISPLAY_FONT = '"Big Shoulders Display", Impact, "Arial Narrow", sans-serif';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d', { alpha: false });
    this.flakes = [];
    for (let i = 0; i < 140; i++) this.flakes.push({ x: Math.random(), y: Math.random(), z: 0.3 + Math.random() * 0.7, ph: Math.random() * 6 });
    this.stars = [];
    for (let i = 0; i < 70; i++) this.stars.push({ x: Math.random(), y: Math.random() * 0.5, r: Math.random() * 1.2 + 0.3, ph: Math.random() * 6 });
    this.list = [];
    this.time = 0;
    this.prevCam = null;
    this.resize();
  }

  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    this.dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(this.cssW * this.dpr);
    this.canvas.height = Math.round(this.cssH * this.dpr);
    this.s = this.cssW / W;
    this.viewH = this.cssH / this.s;
    this.frost = this.makeFrost();
  }

  makeFrost() {
    const c = document.createElement('canvas');
    const w = Math.round(this.cssW);
    const h = Math.round(this.cssH);
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.3, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, 'rgba(220,236,255,0)');
    g.addColorStop(1, 'rgba(225,240,255,0.75)');
    x.fillStyle = g;
    x.fillRect(0, 0, w, h);
    x.strokeStyle = 'rgba(245,250,255,0.55)';
    x.lineWidth = 1;
    for (let i = 0; i < 170; i++) {
      const edge = Math.floor(Math.random() * 4);
      const d = Math.random() ** 2 * 70;
      let px = Math.random() * w;
      let py = Math.random() * h;
      if (edge === 0) py = d;
      else if (edge === 1) py = h - d;
      else if (edge === 2) px = d;
      else px = w - d;
      const len = 4 + Math.random() * 10;
      const rot = Math.random() * TAU;
      for (let k = 0; k < 6; k++) {
        const a = rot + (k * TAU) / 6;
        const ex = px + Math.cos(a) * len;
        const ey = py + Math.sin(a) * len;
        x.beginPath();
        x.moveTo(px, py);
        x.lineTo(ex, ey);
        const mx = px + Math.cos(a) * len * 0.55;
        const my = py + Math.sin(a) * len * 0.55;
        x.moveTo(mx, my);
        x.lineTo(mx + Math.cos(a + 0.6) * len * 0.3, my + Math.sin(a + 0.6) * len * 0.3);
        x.moveTo(mx, my);
        x.lineTo(mx + Math.cos(a - 0.6) * len * 0.3, my + Math.sin(a - 0.6) * len * 0.3);
        x.stroke();
      }
    }
    return c;
  }

  // ------------------------------------------------------------ çizim girişi
  draw(g, dt) {
    this.time += dt;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    if (!g.world) {
      this.drawMenuScene(dt);
      return;
    }
    const s = this.s;
    const dpr = this.dpr;
    const shx = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 16 : 0;
    const shy = g.shake > 0 ? (Math.random() - 0.5) * g.shake * 16 : 0;
    const camY = g.cam.y;
    ctx.setTransform(s * dpr, 0, 0, s * dpr, shx * dpr, (shy - camY * s) * dpr);
    const y0 = camY - 80;
    const y1 = camY + this.viewH + 80;
    const vis = (o, pad = 60) => o.y > y0 - pad && o.y < y1 + pad;
    const w = g.world;

    this.drawGround(ctx, y0, y1);
    this.drawSummit(ctx, y0);
    for (const p of w.ice) if (vis(p, p.rx)) this.drawIce(ctx, p);
    for (const p of w.snow) if (vis(p, p.rx)) this.drawDeepSnow(ctx, p);
    for (const c of w.crevasses) if (vis(c)) this.drawCrevasse(ctx, c);
    this.drawFootprints(ctx, g.footprints);
    for (const f of w.fires) if (vis(f, 100)) this.drawGlow(ctx, f.x, f.y, 90, '255,170,80', 0.42);
    for (const c of w.camps) if (vis(c, 120)) this.drawGlow(ctx, c.x, c.y, 105, '255,170,80', 0.45);
    for (const f of g.flares) if (vis(f, 200)) this.drawGlow(ctx, f.x, f.y, 150 * (0.92 + 0.08 * Math.sin(this.time * 20)), '255,60,50', 0.5 * clamp((f.life - f.t) / 1.5, 0, 1));
    if (g.avalanche && g.avalanche.phase === 'warn') this.drawAvalancheWarn(ctx, g, y0, y1);
    for (const cr of w.crates) if (vis(cr)) this.drawCrate(ctx, cr);
    for (const it of w.pickups) if (vis(it)) this.drawPickup(ctx, it);
    for (const b of g.baits) this.drawBait(ctx, b);
    for (const f of g.flares) if (vis(f)) this.drawFlareStick(ctx, f);

    const list = this.list;
    list.length = 0;
    for (const r of w.rocks) if (vis(r)) list.push(r);
    for (const t of w.trees) if (vis(t)) list.push(t);
    for (const c of w.camps) if (vis(c, 100)) list.push(c);
    for (const f of w.fires) if (vis(f)) list.push(f);
    for (const o of w.wolves) if (vis(o)) list.push(o);
    for (const o of w.bears) if (vis(o)) list.push(o);
    for (const o of w.posts) if (vis(o)) list.push(o);
    for (const o of w.stakes) if (vis(o)) list.push(o);
    for (const o of w.props) if (vis(o)) list.push(o);
    if (vis(w.buse, 120)) list.push(w.buse);
    list.push(g.P);
    list.sort((a, b) => a.y - b.y);
    for (const o of list) this.drawObj(ctx, o, g);

    this.drawParticles(ctx, g.particles);
    this.drawIndicators(ctx, g);
    if (g.avalanche && g.avalanche.phase === 'run') this.drawAvalancheWall(ctx, g.avalanche);
    if (g.cut && g.cut.stage >= 2) this.drawHeli(ctx, g.cut.heli, g);
    this.drawFloaters(ctx, g.floaters);

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.drawScreenFx(ctx, g, dt);
  }

  // ------------------------------------------------------------ zemin
  drawGround(ctx, y0, y1) {
    const CH = 120;
    const k0 = Math.floor(y0 / CH);
    const k1 = Math.floor(y1 / CH);
    for (let k = k0; k <= k1; k++) {
      ctx.fillStyle = groundAt(clamp(progressOf(k * CH + CH / 2), 0, 1));
      ctx.fillRect(-20, k * CH - 0.5, W + 40, CH + 1);
    }
    for (let k = k0; k <= k1; k++) {
      const y = k * CH;
      const p = progressOf(y);
      const rnd = chunkRng(k);
      ctx.strokeStyle = 'rgba(140,168,198,0.3)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 3; i++) {
        const x = rnd() * W;
        const yy = y + rnd() * CH;
        const l = 30 + rnd() * 60;
        ctx.moveTo(x - l / 2, yy);
        ctx.quadraticCurveTo(x, yy - 5 - rnd() * 6, x + l / 2, yy);
      }
      ctx.stroke();
      ctx.fillStyle = 'rgba(120,150,185,0.22)';
      for (let i = 0; i < 8; i++) ctx.fillRect(rnd() * W, y + rnd() * CH, 1.6, 1.6);
      if (p < 0.17) {
        const a = 1 - p / 0.17;
        ctx.fillStyle = `rgba(128,112,82,${0.2 * a})`;
        ellipse(ctx, rnd() * W, y + rnd() * CH, 18 + rnd() * 24, 8 + rnd() * 10, rnd());
        ctx.fill();
        ctx.strokeStyle = `rgba(86,108,66,${0.55 * a})`;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        for (let i = 0; i < 4; i++) {
          const x = rnd() * W;
          const yy = y + rnd() * CH;
          ctx.moveTo(x - 3, yy - 4);
          ctx.lineTo(x, yy);
          ctx.lineTo(x + 3, yy - 5);
          ctx.moveTo(x, yy);
          ctx.lineTo(x, yy - 6);
        }
        ctx.stroke();
      }
      if (p > 0.72) {
        ctx.strokeStyle = 'rgba(150,178,206,0.4)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          const x = rnd() * W;
          const yy = y + rnd() * CH;
          ctx.moveTo(x, yy);
          ctx.lineTo(x + 16 + rnd() * 22, yy + 1.5);
        }
        ctx.stroke();
      }
    }
  }

  drawSummit(ctx, y0) {
    const top = BUSE_Y - 150;
    if (y0 > top) return;
    const g = ctx.createLinearGradient(0, top, 0, top - 160);
    g.addColorStop(0, 'rgba(92,104,120,0)');
    g.addColorStop(1, 'rgba(92,104,120,0.75)');
    ctx.fillStyle = g;
    ctx.fillRect(-20, top - 160, W + 40, 160);
    ctx.fillStyle = 'rgba(92,104,120,0.75)';
    ctx.fillRect(-20, -600, W + 40, top - 160 + 600);
    // zirve tabelası
    const sx = W / 2;
    const sy = 40;
    ctx.fillStyle = '#6b4f35';
    ctx.fillRect(sx - 1.5, sy - 4, 3, 22);
    ctx.fillStyle = '#f2e6c9';
    roundRect(ctx, sx - 52, sy - 22, 104, 20, 3);
    ctx.fill();
    ctx.strokeStyle = '#6b4f35';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.fillStyle = '#3a2c1d';
    ctx.font = `700 11px ${HUD_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ZİRVE ↑ 3.917 m', sx, sy - 11.5);
  }

  drawIce(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    const g = ctx.createLinearGradient(-p.rx, -p.ry, p.rx, p.ry);
    g.addColorStop(0, '#e6f7fd');
    g.addColorStop(1, '#a3d9f0');
    ctx.fillStyle = g;
    ellipse(ctx, 0, 0, p.rx, p.ry);
    ctx.fill();
    ctx.strokeStyle = 'rgba(110,172,210,0.75)';
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(80,140,185,0.45)';
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const pts of p.cracks) {
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-p.rx * 0.55, -p.ry * 0.1);
    ctx.lineTo(-p.rx * 0.2, -p.ry * 0.5);
    ctx.moveTo(p.rx * 0.1, p.ry * 0.2);
    ctx.lineTo(p.rx * 0.42, -p.ry * 0.12);
    ctx.stroke();
    ctx.restore();
  }

  drawDeepSnow(ctx, p) {
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.rot);
    ctx.fillStyle = 'rgba(140,172,212,0.32)';
    ellipse(ctx, 2, 4, p.rx + 3, p.ry + 3);
    ctx.fill();
    const g = ctx.createRadialGradient(-p.rx * 0.25, -p.ry * 0.3, 2, 0, 0, Math.max(p.rx, p.ry));
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#d6e5f3');
    ctx.fillStyle = g;
    ellipse(ctx, 0, 0, p.rx, p.ry);
    ctx.fill();
    ctx.setLineDash([4, 5]);
    ctx.strokeStyle = 'rgba(120,160,205,0.55)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.setLineDash([]);
    for (const l of p.lumps) {
      ctx.fillStyle = 'rgba(160,190,225,0.5)';
      circle(ctx, l.x + 1.5, l.y + 2.2, l.r);
      ctx.fill();
      ctx.fillStyle = '#fdfeff';
      circle(ctx, l.x, l.y, l.r);
      ctx.fill();
    }
    ctx.restore();
  }

  drawCrevasse(ctx, c) {
    ctx.beginPath();
    ctx.moveTo(c.top[0][0], c.top[0][1]);
    for (let i = 1; i < c.top.length; i++) ctx.lineTo(c.top[i][0], c.top[i][1]);
    for (let i = c.bot.length - 1; i >= 0; i--) ctx.lineTo(c.bot[i][0], c.bot[i][1]);
    ctx.closePath();
    ctx.lineWidth = 4;
    ctx.strokeStyle = '#a8d3ee';
    ctx.stroke();
    const g = ctx.createLinearGradient(0, c.y - c.h / 2, 0, c.y + c.h / 2);
    g.addColorStop(0, '#4b93bf');
    g.addColorStop(0.35, '#0d2f4b');
    g.addColorStop(0.7, '#051522');
    g.addColorStop(1, '#2a6f9a');
    ctx.fillStyle = g;
    ctx.fill();
    const b = c.bridge;
    if (b && b.state !== 'gone') {
      const j = b.state === 'crack' ? (Math.random() - 0.5) * 1.6 : 0;
      const bx = b.x - b.w / 2 + j;
      ctx.fillStyle = 'rgba(120,160,200,0.45)';
      roundRect(ctx, bx + 2, c.y - c.h / 2 - 3, b.w, c.h + 8, 6);
      ctx.fill();
      ctx.fillStyle = '#f2f7fb';
      roundRect(ctx, bx, c.y - c.h / 2 - 5, b.w, c.h + 8, 6);
      ctx.fill();
      ctx.strokeStyle = b.state === 'crack' ? 'rgba(40,80,120,0.8)' : 'rgba(140,175,210,0.7)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      if (b.state === 'crack') {
        ctx.moveTo(bx + 6, c.y - 4);
        ctx.lineTo(bx + b.w * 0.4, c.y + 2);
        ctx.lineTo(bx + b.w * 0.62, c.y - 3);
        ctx.lineTo(bx + b.w - 5, c.y + 3);
      } else {
        ctx.moveTo(bx + 6, c.y - c.h / 2);
        ctx.lineTo(bx + b.w - 6, c.y - c.h / 2);
        ctx.moveTo(bx + 6, c.y + c.h / 2 + 1);
        ctx.lineTo(bx + b.w - 6, c.y + c.h / 2 + 1);
      }
      ctx.stroke();
    }
  }

  drawFootprints(ctx, fps) {
    ctx.fillStyle = 'rgb(88,120,162)';
    for (const f of fps) {
      ctx.globalAlpha = (1 - f.t / 14) * (f.deep ? 0.42 : 0.22);
      ellipse(ctx, f.x, f.y, 3.3, 1.9, f.a);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  drawGlow(ctx, x, y, r, rgb, a) {
    if (a <= 0) return;
    const rr = r * (0.96 + 0.04 * Math.sin(this.time * 9 + x));
    const g = ctx.createRadialGradient(x, y, 4, x, y, rr);
    g.addColorStop(0, `rgba(${rgb},${a})`);
    g.addColorStop(1, `rgba(${rgb},0)`);
    ctx.fillStyle = g;
    ctx.fillRect(x - rr, y - rr, rr * 2, rr * 2);
  }

  drawAvalancheWarn(ctx, g, y0, y1) {
    const A = g.avalanche;
    const x1 = Math.max(0, A.x1);
    const x2 = Math.min(W, A.x2);
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 10);
    ctx.save();
    ctx.beginPath();
    ctx.rect(x1, y0, x2 - x1, y1 - y0);
    ctx.clip();
    ctx.fillStyle = `rgba(255,60,60,${0.1 + 0.08 * pulse})`;
    ctx.fillRect(x1, y0, x2 - x1, y1 - y0);
    ctx.strokeStyle = `rgba(230,40,40,${0.18 + 0.1 * pulse})`;
    ctx.lineWidth = 7;
    ctx.beginPath();
    const h = y1 - y0;
    const off = (this.time * 40) % 30;
    for (let x = x1 - h + off; x < x2; x += 30) {
      ctx.moveTo(x, y1);
      ctx.lineTo(x + h, y0);
    }
    ctx.stroke();
    ctx.restore();
    ctx.strokeStyle = 'rgba(220,30,30,0.85)';
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);
    ctx.beginPath();
    if (A.x1 > 0) {
      ctx.moveTo(x1, y0);
      ctx.lineTo(x1, y1);
    }
    if (A.x2 < W) {
      ctx.moveTo(x2, y0);
      ctx.lineTo(x2, y1);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    // kaya gölgeleri: güvenli bölge
    for (const r of g.world.rocks) {
      if (r.r < 22 || r.y < y0 - 60 || r.y > y1) continue;
      if (r.x < A.x1 - r.r || r.x > A.x2 + r.r) continue;
      const a = 0.35 + 0.25 * pulse;
      const gr = ctx.createLinearGradient(0, r.y, 0, r.y + r.r + 48);
      gr.addColorStop(0, `rgba(60,210,130,${a})`);
      gr.addColorStop(1, 'rgba(60,210,130,0)');
      ctx.fillStyle = gr;
      ctx.fillRect(r.x - r.r * 0.95, r.y, r.r * 1.9, r.r + 48);
      ctx.strokeStyle = `rgba(40,190,110,${0.6 + 0.4 * pulse})`;
      ctx.lineWidth = 2.5;
      circle(ctx, r.x, r.y, r.r + 4);
      ctx.stroke();
    }
  }

  drawCrate(ctx, cr) {
    const x = cr.x;
    const y = cr.y;
    if (!cr.opened) {
      ctx.fillStyle = 'rgba(255,140,60,0.5)';
      ellipse(ctx, x - 12, y - 14, 15, 7, -0.5);
      ctx.fill();
      ctx.strokeStyle = 'rgba(160,80,30,0.5)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 4, y - 7);
      ctx.lineTo(x - 18, y - 20);
      ctx.moveTo(x + 2, y - 8);
      ctx.lineTo(x - 8, y - 22);
      ctx.stroke();
      const k = (this.time % 1.4) / 1.4;
      ctx.strokeStyle = `rgba(255,255,255,${0.8 * (1 - k)})`;
      ctx.lineWidth = 2;
      circle(ctx, x, y, 14 + k * 16);
      ctx.stroke();
    }
    ctx.fillStyle = SHADOW;
    roundRect(ctx, x - 8, y - 5, 20, 17, 2);
    ctx.fill();
    ctx.fillStyle = cr.opened ? '#8f9aa6' : '#d63a2f';
    roundRect(ctx, x - 10, y - 9, 20, 17, 2);
    ctx.fill();
    if (cr.opened) {
      ctx.fillStyle = '#4a535e';
      ctx.fillRect(x - 7, y - 6, 14, 11);
    } else {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(x - 2, y - 9, 4, 17);
      ctx.fillRect(x - 10, y - 2.5, 20, 4);
    }
    ctx.strokeStyle = 'rgba(30,20,20,0.45)';
    ctx.lineWidth = 1;
    roundRect(ctx, x - 10, y - 9, 20, 17, 2);
    ctx.stroke();
  }

  drawPickup(ctx, it) {
    const bob = Math.sin(this.time * 3 + it.t) * 1.5;
    const gear = it.type === 'krampon' || it.type === 'kazma';
    ctx.fillStyle = SHADOW;
    ellipse(ctx, it.x + 2, it.y + 7, 9, 4);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.82)';
    circle(ctx, it.x, it.y - 2 + bob, 12.5);
    ctx.fill();
    ctx.strokeStyle = gear ? 'rgba(40,160,220,0.9)' : 'rgba(255,120,40,0.85)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (it.drop) {
      const k = (this.time % 1) / 1;
      ctx.strokeStyle = `rgba(255,80,60,${0.8 * (1 - k)})`;
      ctx.lineWidth = 1.8;
      circle(ctx, it.x, it.y - 2 + bob, 13 + k * 10);
      ctx.stroke();
    }
    drawIcon(ctx, it.type, it.x, it.y - 2 + bob, 19);
  }

  drawBait(ctx, b) {
    let x = b.x;
    let y = b.y;
    const fly = clamp(b.t / 0.35, 0, 1);
    if (fly < 1) {
      x = lerp(b.sx, b.x, fly);
      y = lerp(b.sy, b.y, fly) - Math.sin(fly * Math.PI) * 26;
    }
    ctx.fillStyle = SHADOW;
    ellipse(ctx, b.x + 1, b.y + 4, 7, 3);
    ctx.fill();
    drawIcon(ctx, 'food', x, y, 16);
  }

  drawFlareStick(ctx, f) {
    ctx.fillStyle = '#e0322a';
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.rotate(0.5);
    ctx.fillRect(-1.6, -6, 3.2, 10);
    ctx.restore();
    ctx.globalCompositeOperation = 'lighter';
    const fl = 4 + Math.random() * 2.5;
    ctx.fillStyle = 'rgba(255,90,60,0.9)';
    circle(ctx, f.x + 2.5, f.y - 5, fl);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,0.95)';
    circle(ctx, f.x + 2.5, f.y - 5, fl * 0.45);
    ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
  }

  // ------------------------------------------------------------ nesneler
  drawObj(ctx, o, g) {
    switch (o.kind) {
      case 'rock': this.drawRock(ctx, o); break;
      case 'tree': this.drawTree(ctx, o); break;
      case 'camp': this.drawCamp(ctx, o); break;
      case 'fire': this.drawFire(ctx, o.x, o.y); break;
      case 'wolf': this.drawWolf(ctx, o); break;
      case 'bear': this.drawBear(ctx, o); break;
      case 'post': this.drawPost(ctx, o); break;
      case 'stake': this.drawStake(ctx, o); break;
      case 'prop': this.drawTruck(ctx, o); break;
      case 'buse': this.drawBuse(ctx, o, g); break;
      case 'player': this.drawPlayer(ctx, o, g); break;
      default: break;
    }
  }

  rockPath(ctx, r, ox, oy, sc) {
    const n = r.pts.length;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const a = r.rot + (i / n) * TAU;
      const rr = r.r * r.pts[i] * sc;
      const px = r.x + ox + Math.cos(a) * rr;
      const py = r.y + oy + Math.sin(a) * rr;
      if (i) ctx.lineTo(px, py);
      else ctx.moveTo(px, py);
    }
    ctx.closePath();
  }

  drawRock(ctx, r) {
    ctx.fillStyle = SHADOW;
    this.rockPath(ctx, r, 5, 7, 1.04);
    ctx.fill();
    const gr = ctx.createLinearGradient(r.x - r.r, r.y - r.r, r.x + r.r, r.y + r.r);
    if (r.serac) {
      gr.addColorStop(0, '#e8f8ff');
      gr.addColorStop(1, '#79b9dc');
    } else if (r.dark) {
      gr.addColorStop(0, '#7d8693');
      gr.addColorStop(1, '#3a414c');
    } else {
      gr.addColorStop(0, '#9ca5b0');
      gr.addColorStop(1, '#4f5864');
    }
    ctx.fillStyle = gr;
    this.rockPath(ctx, r, 0, 0, 1);
    ctx.fill();
    ctx.strokeStyle = r.serac ? 'rgba(60,120,165,0.55)' : 'rgba(28,36,48,0.45)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath();
    ctx.moveTo(r.x - r.r * 0.1, r.y + r.r * 0.05);
    ctx.lineTo(r.x + Math.cos(r.rot) * r.r * 0.8, r.y + Math.sin(r.rot) * r.r * 0.8);
    ctx.stroke();
    ctx.fillStyle = r.serac ? 'rgba(255,255,255,0.85)' : '#f3f7fb';
    this.rockPath(ctx, r, -r.r * 0.16, -r.r * 0.2, 0.6);
    ctx.fill();
    if (r.cave) {
      ctx.fillStyle = '#1b1712';
      ellipse(ctx, r.x + r.cave * r.r * 0.6, r.y + r.r * 0.3, r.r * 0.32, r.r * 0.24);
      ctx.fill();
      ctx.fillStyle = 'rgba(120,90,60,0.35)';
      ellipse(ctx, r.x + r.cave * (r.r + 14), r.y + r.r * 0.5, 16, 8);
      ctx.fill();
    }
  }

  drawTree(ctx, t) {
    const R = t.vr;
    ctx.fillStyle = 'rgba(40,70,110,0.22)';
    ellipse(ctx, t.x + 6, t.y + 8, R, R * 0.8);
    ctx.fill();
    const layers = [
      ['#2b5646', 1],
      ['#376a56', 0.74],
      ['#4a8467', 0.48],
    ];
    for (const [col, sc] of layers) {
      ctx.fillStyle = col;
      const rr = R * sc;
      const cy = t.y - (1 - sc) * 4;
      ctx.beginPath();
      const n = t.pts * 2;
      for (let i = 0; i < n; i++) {
        const a = t.rot + (i / n) * TAU;
        const d = i % 2 ? rr * 0.78 : rr;
        const px = t.x + Math.cos(a) * d;
        const py = cy + Math.sin(a) * d;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(248,251,255,0.92)';
    circle(ctx, t.x - R * 0.3, t.y - R * 0.35, R * 0.22);
    ctx.fill();
    circle(ctx, t.x + R * 0.28, t.y - R * 0.12, R * 0.15);
    ctx.fill();
    circle(ctx, t.x - R * 0.05, t.y + R * 0.3, R * 0.13);
    ctx.fill();
  }

  drawFire(ctx, x, y) {
    ctx.fillStyle = '#7b8490';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      circle(ctx, x + Math.cos(a) * 11, y + Math.sin(a) * 8, 3.2);
      ctx.fill();
    }
    ctx.strokeStyle = '#5a3b22';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.moveTo(x - 8, y + 4);
    ctx.lineTo(x + 8, y - 2);
    ctx.moveTo(x - 7, y - 3);
    ctx.lineTo(x + 7, y + 4);
    ctx.stroke();
    const t = this.time;
    const flames = [
      ['#ff6a1a', 9],
      ['#ffb02e', 6.2],
      ['#ffe9a3', 3.4],
    ];
    for (const [col, r] of flames) {
      const fl = 1 + 0.18 * Math.sin(t * 13 + r * 3) + 0.08 * Math.sin(t * 29 + x);
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(x, y - r * 1.9 * fl);
      ctx.quadraticCurveTo(x + r, y - r * 0.4, x, y + r * 0.5);
      ctx.quadraticCurveTo(x - r, y - r * 0.4, x, y - r * 1.9 * fl);
      ctx.fill();
    }
  }

  drawCamp(ctx, c) {
    const t = c.tent;
    ctx.fillStyle = SHADOW;
    ellipse(ctx, t.x + 5, t.y + 7, 23, 17);
    ctx.fill();
    const g = ctx.createRadialGradient(t.x - 7, t.y - 7, 2, t.x, t.y, 22);
    g.addColorStop(0, '#ffa565');
    g.addColorStop(1, '#df4f17');
    ctx.fillStyle = g;
    ellipse(ctx, t.x, t.y, 21, 18);
    ctx.fill();
    ctx.strokeStyle = 'rgba(110,35,8,0.45)';
    ctx.lineWidth = 1;
    ellipse(ctx, t.x, t.y, 21, 6);
    ctx.stroke();
    ellipse(ctx, t.x, t.y, 6, 18);
    ctx.stroke();
    ctx.fillStyle = '#5a2a12';
    ellipse(ctx, t.x, t.y + 13, 7, 4.5);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ellipse(ctx, t.x - 6, t.y - 9, 8, 4, -0.3);
    ctx.fill();
    // bayrak direği
    const fx = c.x + 24;
    const fy = c.y - 22;
    ctx.strokeStyle = '#5a4a3a';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(fx, fy + 22);
    ctx.lineTo(fx, fy - 8);
    ctx.stroke();
    const wv = Math.sin(this.time * 6 + c.flagPhase) * 2;
    ctx.fillStyle = c.reached ? '#2fb36f' : '#ff3b30';
    ctx.beginPath();
    ctx.moveTo(fx, fy - 8);
    ctx.quadraticCurveTo(fx + 8, fy - 8 + wv, fx + 15, fy - 5);
    ctx.quadraticCurveTo(fx + 8, fy - 2 - wv, fx, fy - 1);
    ctx.fill();
    this.drawFire(ctx, c.x, c.y);
    ctx.font = `700 9px ${HUD_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = `KAMP ${c.idx + 1} · ${fmtInt(altitudeOf(c.y))} m`;
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = 'rgba(13,26,42,0.72)';
    roundRect(ctx, c.x - tw / 2, c.y + 18, tw, 13, 6.5);
    ctx.fill();
    ctx.fillStyle = '#ffd7b0';
    ctx.fillText(label, c.x, c.y + 24.8);
  }

  drawPost(ctx, p) {
    ctx.fillStyle = SHADOW;
    ctx.fillRect(p.x + 1, p.y - 2, 10, 3);
    ctx.fillStyle = '#6b4f35';
    ctx.fillRect(p.x - 1.5, p.y - 18, 3, 18);
    const label = p.label || `${fmtInt(p.alt)} m`;
    ctx.font = `700 8.5px ${HUD_FONT}`;
    const tw = ctx.measureText(label).width + 10;
    ctx.fillStyle = '#f2e6c9';
    roundRect(ctx, p.x - tw / 2, p.y - 31, tw, 13, 2);
    ctx.fill();
    ctx.strokeStyle = '#6b4f35';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#3a2c1d';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, p.x, p.y - 24.3);
  }

  drawStake(ctx, s) {
    ctx.strokeStyle = SHADOW;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + 9, s.y + 5);
    ctx.stroke();
    ctx.strokeStyle = '#ff7a1f';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x, s.y - 14);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(s.x - 1.4, s.y - 14, 2.8, 3);
  }

  drawTruck(ctx, o) {
    const x = o.x;
    const y = o.y;
    ctx.fillStyle = SHADOW;
    roundRect(ctx, x - 22, y - 9, 50, 26, 5);
    ctx.fill();
    ctx.fillStyle = '#eef2f5';
    roundRect(ctx, x - 26, y - 12, 50, 24, 5);
    ctx.fill();
    ctx.fillStyle = '#d8262c';
    ctx.fillRect(x - 26, y - 2, 50, 4);
    ctx.fillStyle = '#2d3a4a';
    roundRect(ctx, x + 10, y - 10, 9, 20, 2);
    ctx.fill();
    const on = Math.floor(this.time * 4) % 2;
    ctx.fillStyle = on ? '#ff3b30' : '#7a1a16';
    ctx.fillRect(x + 4, y - 9, 4, 8);
    ctx.fillStyle = on ? '#2a6bff' : '#18306e';
    ctx.fillRect(x + 4, y + 1, 4, 8);
    ctx.fillStyle = '#1d2530';
    ctx.font = `800 6px ${HUD_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('KURTARMA', x - 9, y - 6.5);
    ctx.fillText('KURTARMA', x - 9, y + 7);
  }

  drawWolf(ctx, wf) {
    ctx.fillStyle = SHADOW;
    ellipse(ctx, wf.x + 3, wf.y + 5, 14, 8);
    ctx.fill();
    ctx.save();
    ctx.translate(wf.x, wf.y);
    ctx.rotate(wf.face);
    if (wf.state === 'windup') ctx.scale(0.84 + 0.04 * Math.sin(this.time * 40), 1.06);
    const st = Math.sin(wf.anim * 2.2);
    ctx.strokeStyle = '#78808a';
    ctx.lineWidth = 4;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-11, 0);
    const tw = Math.sin(this.time * 6 + wf.home.x) * 4;
    ctx.quadraticCurveTo(-18, tw * 0.6, -23, tw);
    ctx.stroke();
    ctx.fillStyle = '#5d646d';
    ellipse(ctx, 7 + st * 3, 5.2, 3, 1.7);
    ctx.fill();
    ellipse(ctx, 7 - st * 3, -5.2, 3, 1.7);
    ctx.fill();
    ellipse(ctx, -7 - st * 3, 5.2, 3, 1.7);
    ctx.fill();
    ellipse(ctx, -7 + st * 3, -5.2, 3, 1.7);
    ctx.fill();
    ctx.fillStyle = '#8c949d';
    ellipse(ctx, 0, 0, 13, 6.6);
    ctx.fill();
    ctx.fillStyle = '#6c747d';
    ellipse(ctx, -1, 0, 9, 2.6);
    ctx.fill();
    ctx.fillStyle = '#8c949d';
    circle(ctx, 11.5, 0, 5.2);
    ctx.fill();
    ctx.fillStyle = '#aab1b8';
    ellipse(ctx, 16.4, 0, 3.6, 2.4);
    ctx.fill();
    ctx.fillStyle = '#1e2126';
    circle(ctx, 19.6, 0, 1.1);
    ctx.fill();
    ctx.fillStyle = '#656d76';
    ctx.beginPath();
    ctx.moveTo(9, -3.4);
    ctx.lineTo(6.6, -7);
    ctx.lineTo(12, -4.6);
    ctx.moveTo(9, 3.4);
    ctx.lineTo(6.6, 7);
    ctx.lineTo(12, 4.6);
    ctx.fill();
    ctx.fillStyle = '#ffd34d';
    circle(ctx, 14, -2, 0.95);
    ctx.fill();
    circle(ctx, 14, 2, 0.95);
    ctx.fill();
    ctx.restore();
  }

  drawBear(ctx, b) {
    ctx.fillStyle = SHADOW;
    ellipse(ctx, b.x + 4, b.y + 7, 24, 16);
    ctx.fill();
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(b.face);
    if (b.state === 'sleep') {
      const br = 1 + 0.03 * Math.sin(this.time * 2);
      ctx.scale(br, br);
      ctx.fillStyle = '#6a4a2e';
      circle(ctx, 0, 0, 17);
      ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      circle(ctx, -4, -4, 10);
      ctx.fill();
      ctx.fillStyle = '#5c3f27';
      circle(ctx, 9, 7, 8);
      ctx.fill();
      ctx.fillStyle = '#4b331f';
      circle(ctx, 4, 12.5, 3);
      ctx.fill();
      circle(ctx, 13.5, 11, 3);
      ctx.fill();
      ctx.fillStyle = '#9c7652';
      ellipse(ctx, 14, 4, 4, 3);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = 'rgba(30,50,80,0.75)';
      ctx.font = `800 11px ${HUD_FONT}`;
      ctx.textAlign = 'center';
      for (let i = 0; i < 3; i++) {
        const k = ((this.time * 0.6 + i / 3) % 1);
        ctx.globalAlpha = Math.sin(k * Math.PI);
        ctx.fillText('z', b.x + 12 + k * 10, b.y - 18 - k * 18);
      }
      ctx.globalAlpha = 1;
      return;
    }
    const st = Math.sin(b.anim * 1.6);
    ctx.fillStyle = '#4c331f';
    ellipse(ctx, 10 + st * 4, 11, 5, 3.4);
    ctx.fill();
    ellipse(ctx, 10 - st * 4, -11, 5, 3.4);
    ctx.fill();
    ellipse(ctx, -10 - st * 4, 11, 5, 3.4);
    ctx.fill();
    ellipse(ctx, -10 + st * 4, -11, 5, 3.4);
    ctx.fill();
    const gr = ctx.createRadialGradient(-4, -4, 2, 0, 0, 20);
    gr.addColorStop(0, '#80593a');
    gr.addColorStop(1, '#583b22');
    ctx.fillStyle = gr;
    ellipse(ctx, 0, 0, 19, 14);
    ctx.fill();
    const hb = b.state === 'eat' ? Math.sin(this.time * 10) * 1.5 : 0;
    ctx.fillStyle = '#62432a';
    circle(ctx, 18 + hb, 0, 8.6);
    ctx.fill();
    ctx.fillStyle = '#4c331f';
    circle(ctx, 15 + hb, -7.5, 3.4);
    ctx.fill();
    circle(ctx, 15 + hb, 7.5, 3.4);
    ctx.fill();
    ctx.fillStyle = '#a17a53';
    ellipse(ctx, 24.5 + hb, 0, 4.6, 3.6);
    ctx.fill();
    ctx.fillStyle = '#1a120c';
    circle(ctx, 28.4 + hb, 0, 1.6);
    ctx.fill();
    circle(ctx, 21 + hb, -3.2, 1);
    ctx.fill();
    circle(ctx, 21 + hb, 3.2, 1);
    ctx.fill();
    ctx.restore();
    if (b.state === 'stunned') {
      ctx.fillStyle = '#ffd34d';
      for (let i = 0; i < 3; i++) {
        const a = this.time * 6 + i * 2.1;
        this.star(ctx, b.x + Math.cos(a) * 14, b.y - 20 + Math.sin(a) * 5, 3.2);
      }
    }
  }

  star(ctx, x, y, r) {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const d = i % 2 ? r * 0.45 : r;
      if (i) ctx.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
      else ctx.moveTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
    }
    ctx.closePath();
    ctx.fill();
  }

  drawBuse(ctx, B, g) {
    const t = this.time;
    const x = B.x;
    const y = B.y;
    ctx.save();
    ctx.translate(x - 8, y + 56);
    ctx.rotate(-0.08);
    ctx.font = `900 30px ${DISPLAY_FONT}`;
    ctx.fillStyle = 'rgba(215,38,61,0.55)';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('SOS', 0, 0);
    ctx.restore();
    if (!g.buse.rescued) {
      const k = (t % 1.6) / 1.6;
      ctx.strokeStyle = `rgba(178,107,255,${0.8 * (1 - k)})`;
      ctx.lineWidth = 2.2;
      circle(ctx, x, y, 18 + k * 56);
      ctx.stroke();
    }
    // yırtık çadır
    ctx.fillStyle = '#3f8f5a';
    ctx.beginPath();
    ctx.moveTo(x + 18, y + 10);
    ctx.lineTo(x + 40, y + 6);
    ctx.lineTo(x + 46, y + 22);
    ctx.lineTo(x + 34, y + 30);
    ctx.lineTo(x + 28, y + 22);
    ctx.lineTo(x + 20, y + 26);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,60,35,0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = '#2e5e8a';
    roundRect(ctx, x - 40, y + 6, 12, 15, 3);
    ctx.fill();
    ctx.fillStyle = SHADOW;
    ellipse(ctx, x + 3, y + 5, 24, 10);
    ctx.fill();
    // bacaklar
    ctx.fillStyle = '#2f3242';
    roundRect(ctx, x + 4, y - 5.5, 18, 4.6, 2);
    ctx.fill();
    roundRect(ctx, x + 4, y + 1, 18, 4.6, 2);
    ctx.fill();
    ctx.fillStyle = '#5a3a22';
    roundRect(ctx, x + 20, y - 6, 5, 5.6, 1.5);
    ctx.fill();
    roundRect(ctx, x + 20, y + 0.6, 5, 5.6, 1.5);
    ctx.fill();
    // gövde
    ctx.fillStyle = '#8e44d8';
    ellipse(ctx, x - 4, y, 10, 7.6);
    ctx.fill();
    // el sallama
    const wave = g.buse.rescued ? 0.7 : Math.sin(t * 5) * 0.6;
    ctx.save();
    ctx.translate(x - 6, y - 6);
    ctx.rotate(-1.9 + wave);
    ctx.fillStyle = '#7c36c4';
    roundRect(ctx, 0, -2.2, 13, 4.4, 2);
    ctx.fill();
    ctx.fillStyle = '#f5c518';
    circle(ctx, 13, 0, 2.2);
    ctx.fill();
    ctx.restore();
    // baş ve bere
    ctx.fillStyle = '#f5c518';
    circle(ctx, x - 17.5, y, 5.2);
    ctx.fill();
    ctx.fillStyle = '#f1c9a5';
    circle(ctx, x - 15, y, 3.7);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    circle(ctx, x - 23, y, 1.9);
    ctx.fill();
    if (g.buse.blanket) {
      const gr = ctx.createLinearGradient(x - 12, y - 9, x + 22, y + 9);
      gr.addColorStop(0, '#f8de86');
      gr.addColorStop(0.5, '#e2b445');
      gr.addColorStop(1, '#f6d77a');
      ctx.fillStyle = gr;
      roundRect(ctx, x - 12, y - 9.5, 36, 19, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.6)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(x - 6, y - 7);
      ctx.lineTo(x + 2, y + 5);
      ctx.moveTo(x + 8, y - 8);
      ctx.lineTo(x + 14, y + 6);
      ctx.stroke();
    }
    ctx.font = `800 9px ${HUD_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = 'rgba(80,30,130,0.85)';
    roundRect(ctx, x - 17, y - 30, 34, 13, 6.5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText('BUSE', x, y - 23.3);
  }

  drawPlayer(ctx, P, g) {
    let x = P.x;
    const y = P.y;
    if (P.temp < 35 && !P.stuck && g.mode === 'play') x += (Math.random() - 0.5) * (35 - P.temp) * 0.3;
    if (P.fall) {
      const k = clamp(1 - P.fall.t / 0.9, 0, 1);
      if (k <= 0) return;
      ctx.save();
      ctx.globalAlpha = k;
      ctx.translate(x, y);
      ctx.scale(k * 1.2, k * 1.2);
      ctx.rotate(P.face + P.fall.t * 5);
      this.akinSprite(ctx, 0, P, false);
      ctx.restore();
      ctx.globalAlpha = 1;
      return;
    }
    const blink = P.invuln > 0 && Math.floor(P.invuln * 12) % 2 === 0;
    if (blink) ctx.globalAlpha = 0.45;
    ctx.fillStyle = 'rgba(40,70,110,0.25)';
    ellipse(ctx, x + 3, y + 6, 13, 9.5);
    ctx.fill();
    if (P.stuck && P.stuck.kind === 'avalanche') {
      ctx.fillStyle = 'rgba(150,180,215,0.6)';
      ellipse(ctx, x + 2, y + 4, 21, 15);
      ctx.fill();
      ctx.fillStyle = '#fbfdff';
      ellipse(ctx, x, y, 20, 14);
      ctx.fill();
      ctx.fillStyle = '#e8392b';
      circle(ctx, x - 1, y - 2, 5);
      ctx.fill();
      const a = -1.2 + Math.sin(this.time * 14) * 0.5;
      ctx.strokeStyle = '#ff6a1a';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(x + 4, y - 1);
      ctx.lineTo(x + 4 + Math.cos(a) * 10, y - 1 + Math.sin(a) * 10);
      ctx.stroke();
      ctx.fillStyle = '#20252e';
      circle(ctx, x + 4 + Math.cos(a) * 11, y - 1 + Math.sin(a) * 11, 2);
      ctx.fill();
      ctx.globalAlpha = 1;
      return;
    }
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1.2, 1.2);
    ctx.rotate(P.face);
    const stride = P.stuck ? Math.sin(this.time * 18) * 0.8 : Math.sin(P.walk) * Math.min(1, P.speed / 60);
    this.akinSprite(ctx, stride, P, !!P.stuck);
    ctx.restore();
    if (P.stuck) {
      ctx.strokeStyle = '#fbfdff';
      ctx.lineWidth = 6;
      ellipse(ctx, x, y + 1, 12, 9.5);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(150,180,215,0.7)';
      ctx.lineWidth = 1.2;
      ellipse(ctx, x, y + 1, 15, 12.5);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /** Akın: kurtarma ekibinin turuncu montu, kırmızı kask, sırt çantası. +x yönüne bakar. */
  akinSprite(ctx, st, P, hideLegs) {
    if (!hideLegs) {
      ctx.fillStyle = '#26344d';
      ellipse(ctx, st * 5, 4.2, 4.2, 2.6);
      ctx.fill();
      ellipse(ctx, -st * 5, -4.2, 4.2, 2.6);
      ctx.fill();
    }
    ctx.fillStyle = '#394456';
    roundRect(ctx, -12.5, -6.5, 8, 13, 2.5);
    ctx.fill();
    ctx.strokeStyle = '#e7b14b';
    ctx.lineWidth = 1.6;
    circle(ctx, -9, 0, 3.1);
    ctx.stroke();
    if (P.gear.kazma) {
      ctx.strokeStyle = '#2b3442';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-14, -7);
      ctx.lineTo(-6, 7);
      ctx.stroke();
      ctx.strokeStyle = '#b9c4ce';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-17, -6);
      ctx.lineTo(-11, -8.5);
      ctx.stroke();
    }
    ctx.fillStyle = '#ff6a1a';
    ellipse(ctx, 0, 0, 6.8, 8.6);
    ctx.fill();
    ctx.strokeStyle = 'rgba(110,35,0,0.5)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.strokeStyle = '#e8edf2';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-4, -5.6);
    ctx.lineTo(3.5, -5.6);
    ctx.moveTo(-4, 5.6);
    ctx.lineTo(3.5, 5.6);
    ctx.stroke();
    ctx.fillStyle = '#f25c10';
    ellipse(ctx, -st * 4 + 1, -8.6, 3.6, 2.4);
    ctx.fill();
    ellipse(ctx, st * 4 + 1, 8.6, 3.6, 2.4);
    ctx.fill();
    ctx.fillStyle = '#20252e';
    circle(ctx, -st * 4 + 4.4, -8.6, 1.7);
    ctx.fill();
    circle(ctx, st * 4 + 4.4, 8.6, 1.7);
    ctx.fill();
    ctx.fillStyle = '#e8392b';
    circle(ctx, 1.6, 0, 5.3);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    circle(ctx, 0.2, -1.8, 2);
    ctx.fill();
    ctx.fillStyle = '#ffe27a';
    circle(ctx, 6.6, 0, 1.4);
    ctx.fill();
  }

  drawHeli(ctx, H, g) {
    const x = H.x;
    const y = H.y;
    const B = g.world.buse;
    const alt = clamp((B.y - y) / 400, 0, 1);
    ctx.fillStyle = 'rgba(30,50,80,0.22)';
    ellipse(ctx, x + 24 + alt * 40, B.y + 30 + alt * 20, 34, 14);
    ctx.fill();
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(Math.PI / 2);
    ctx.fillStyle = '#c81e1e';
    roundRect(ctx, -64, -3, 44, 6, 3);
    ctx.fill();
    ctx.fillStyle = '#a51818';
    roundRect(ctx, -70, -9, 8, 18, 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(40,40,40,0.6)';
    ctx.lineWidth = 1.6;
    const tr = H.rot * 1.7;
    ctx.beginPath();
    ctx.moveTo(-66 + Math.cos(tr) * 8, 11 + Math.sin(tr) * 2);
    ctx.lineTo(-66 - Math.cos(tr) * 8, 11 - Math.sin(tr) * 2);
    ctx.stroke();
    ctx.strokeStyle = '#3a3f46';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-14, -14);
    ctx.lineTo(18, -14);
    ctx.moveTo(-14, 14);
    ctx.lineTo(18, 14);
    ctx.stroke();
    ctx.fillStyle = '#e02626';
    ellipse(ctx, 0, 0, 26, 12);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    roundRect(ctx, -18, -2, 34, 4, 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(150,210,245,0.92)';
    ellipse(ctx, 15, 0, 9, 8.5);
    ctx.fill();
    ctx.rotate(H.rot);
    ctx.fillStyle = 'rgba(40,45,55,0.16)';
    circle(ctx, 0, 0, 60);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30,34,40,0.75)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2;
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 60, Math.sin(a) * 60);
    }
    ctx.stroke();
    ctx.fillStyle = '#2a2e35';
    circle(ctx, 0, 0, 4);
    ctx.fill();
    ctx.restore();
    if (g.cut.t > 6.5) {
      ctx.strokeStyle = 'rgba(40,40,40,0.8)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(x, y + 10);
      ctx.lineTo(B.x, B.y);
      ctx.stroke();
    }
  }

  // ------------------------------------------------------------ efektler
  drawParticles(ctx, ps) {
    for (const q of ps) {
      const k = q.t / q.life;
      ctx.globalAlpha = 1 - k;
      if (q.kind === 'puff') {
        ctx.fillStyle = '#ffffff';
        circle(ctx, q.x, q.y, q.size * (0.6 + k * 0.9));
        ctx.fill();
      } else if (q.kind === 'spark') {
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = q.color;
        circle(ctx, q.x, q.y, q.size);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } else if (q.kind === 'chunk') {
        ctx.fillStyle = q.color || '#eef6fb';
        const sz = q.shrink ? q.size * (1 - k) : q.size;
        ctx.fillRect(q.x - sz / 2, q.y - sz / 2, sz, sz);
      } else if (q.kind === 'steam') {
        ctx.globalAlpha = (1 - k) * 0.7;
        ctx.fillStyle = '#ffffff';
        circle(ctx, q.x, q.y, q.size * (0.5 + k));
        ctx.fill();
      }
    }
    ctx.globalAlpha = 1;
  }

  drawIndicators(ctx, g) {
    const P = g.P;
    if (P.sink > 0.12 && !P.stuck) {
      ctx.lineWidth = 3;
      ctx.strokeStyle = 'rgba(40,110,200,0.22)';
      circle(ctx, P.x, P.y, 18);
      ctx.stroke();
      ctx.strokeStyle = P.sink > 0.7 ? 'rgba(230,60,60,0.95)' : 'rgba(40,110,200,0.95)';
      ctx.beginPath();
      ctx.arc(P.x, P.y, 18, -Math.PI / 2, -Math.PI / 2 + P.sink * TAU);
      ctx.stroke();
    }
    ctx.font = `900 16px ${DISPLAY_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const wf of g.world.wolves) {
      if (wf.state !== 'windup') continue;
      ctx.strokeStyle = 'rgba(230,40,40,0.75)';
      ctx.lineWidth = 2;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(wf.x, wf.y);
      ctx.lineTo(wf.x + wf.ld.x * 80, wf.y + wf.ld.y * 80);
      ctx.stroke();
      ctx.setLineDash([]);
      this.bang(ctx, wf.x, wf.y - 18, '!');
    }
    for (const b of g.world.bears) {
      if (b.state === 'sleep' && b.calm <= 0) {
        const d = dist(P.x, P.y, b.x, b.y);
        const a = clamp(1 - (d - b.wakeR) / 110, 0, 1) * 0.85;
        if (a > 0.02) {
          ctx.strokeStyle = `rgba(255,150,40,${a})`;
          ctx.lineWidth = 2;
          ctx.setLineDash([6, 5]);
          circle(ctx, b.x, b.y, b.wakeR);
          ctx.stroke();
          ctx.setLineDash([]);
        }
      } else if (b.state === 'windup') {
        const pulse = 0.55 + 0.45 * Math.sin(this.time * 20);
        ctx.strokeStyle = `rgba(230,30,30,${0.5 + 0.4 * pulse})`;
        ctx.lineWidth = 5;
        ctx.setLineDash([10, 7]);
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.cd.x * 330, b.y + b.cd.y * 330);
        ctx.stroke();
        ctx.setLineDash([]);
        this.bang(ctx, b.x, b.y - 28, '!!');
      } else if (b.state === 'wake') {
        this.bang(ctx, b.x, b.y - 28, '!');
      }
    }
  }

  bang(ctx, x, y, text) {
    ctx.fillStyle = '#e8262c';
    circle(ctx, x, y, 8.5);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.fillText(text, x, y + 0.5);
  }

  drawAvalancheWall(ctx, A) {
    const x1 = Math.max(-10, A.x1);
    const x2 = Math.min(W + 10, A.x2);
    const y = A.wallY;
    const g = ctx.createLinearGradient(0, y - 340, 0, y);
    g.addColorStop(0, 'rgba(245,250,255,0)');
    g.addColorStop(0.5, 'rgba(240,247,253,0.78)');
    g.addColorStop(1, 'rgba(250,253,255,0.98)');
    ctx.fillStyle = g;
    ctx.fillRect(x1, y - 340, x2 - x1, 340);
    for (let x = x1; x <= x2; x += 15) {
      const n = Math.sin(x * 0.07 + this.time * 7) + Math.sin(x * 0.13 - this.time * 5);
      const r = 17 + n * 5;
      ctx.fillStyle = 'rgba(180,202,228,0.9)';
      circle(ctx, x + 3, y + 5 + n * 3, r);
      ctx.fill();
      ctx.fillStyle = '#fbfdff';
      circle(ctx, x, y + n * 3, r);
      ctx.fill();
    }
    for (const ex of [A.x1, A.x2]) {
      if (ex <= 0 || ex >= W) continue;
      for (let yy = y - 300; yy < y; yy += 22) {
        const n = Math.sin(yy * 0.09 + this.time * 6);
        ctx.fillStyle = 'rgba(250,253,255,0.85)';
        circle(ctx, ex + n * 5, yy, 13 + n * 3);
        ctx.fill();
      }
    }
  }

  drawFloaters(ctx, fl) {
    ctx.font = `700 13px ${HUD_FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 3;
    for (const f of fl) {
      const k = f.t / 1.3;
      ctx.globalAlpha = 1 - k * k;
      ctx.strokeStyle = 'rgba(10,20,35,0.85)';
      ctx.strokeText(f.text, f.x, f.y - k * 26);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y - k * 26);
    }
    ctx.globalAlpha = 1;
  }

  vignette(ctx, rgb, a) {
    const w = this.cssW;
    const h = this.cssH;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  drawScreenFx(ctx, g, dt) {
    const w = this.cssW;
    const h = this.cssH;
    const P = g.P;
    const s = this.s;
    const px = P.x * s;
    const py = (P.y - g.cam.y) * s;
    const dusk = (1 - g.buse.hp / 100) * 0.28;
    if (dusk > 0.01) {
      ctx.fillStyle = `rgba(28,30,80,${dusk})`;
      ctx.fillRect(0, 0, w, h);
    }
    const I = g.storm.intensity;
    if (I > 0.02) {
      const gr = ctx.createRadialGradient(px, py, 60, px, py, Math.max(w, h) * 0.75);
      gr.addColorStop(0, 'rgba(225,234,244,0)');
      gr.addColorStop(0.42, `rgba(225,234,244,${0.32 * I})`);
      gr.addColorStop(1, `rgba(218,228,240,${0.9 * I})`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }
    this.drawSnowfall(ctx, g, dt);
    const cold = clamp((35.6 - P.temp) / 4.5, 0, 1);
    if (cold > 0) {
      ctx.globalAlpha = cold;
      ctx.drawImage(this.frost, 0, 0, w, h);
      ctx.globalAlpha = 1;
      ctx.fillStyle = `rgba(120,170,230,${0.12 * cold})`;
      ctx.fillRect(0, 0, w, h);
    }
    if (g.flash > 0) this.vignette(ctx, '255,40,40', g.flash * 0.6);
    if (P.hp < 30 && g.mode === 'play') {
      const a = (0.5 + 0.5 * Math.sin(this.time * 6)) * (1 - P.hp / 30) * 0.45;
      this.vignette(ctx, '200,20,20', a);
    }
    if (g.avalanche && g.avalanche.phase === 'warn') {
      const A = g.avalanche;
      const x1 = Math.max(0, A.x1) * s;
      const x2 = Math.min(W, A.x2) * s;
      const n = Math.max(1, Math.floor((x2 - x1) / 60));
      ctx.fillStyle = `rgba(230,30,30,${0.6 + 0.4 * Math.sin(this.time * 12)})`;
      for (let i = 0; i < n; i++) {
        const cx = x1 + ((i + 0.5) * (x2 - x1)) / n;
        const cy = h * 0.2 + ((this.time * 120) % 40);
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy);
        ctx.lineTo(cx, cy + 12);
        ctx.lineTo(cx + 12, cy);
        ctx.lineTo(cx + 12, cy + 6);
        ctx.lineTo(cx, cy + 18);
        ctx.lineTo(cx - 12, cy + 6);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (g.cut && g.cut.t > 7.6) {
      ctx.fillStyle = `rgba(255,255,255,${clamp(g.cut.t - 7.6, 0, 1)})`;
      ctx.fillRect(0, 0, w, h);
    }
  }

  drawSnowfall(ctx, g, dt) {
    const w = this.cssW;
    const h = this.cssH;
    const camDy = this.prevCam === null ? 0 : g.cam.y - this.prevCam;
    this.prevCam = g.cam.y;
    const I = g.storm.intensity;
    const windX = (g.storm.dir * g.storm.gust * 260 + 14) * (0.35 + I);
    const p = progressOf(g.P.y);
    const count = Math.min(this.flakes.length, Math.floor(36 + 70 * I + (p > 0.46 ? 18 : 0)));
    ctx.fillStyle = 'rgba(255,255,255,0.92)';
    ctx.strokeStyle = 'rgba(255,255,255,0.8)';
    ctx.lineWidth = 1.2;
    for (let i = 0; i < count; i++) {
      const f = this.flakes[i];
      f.y += ((30 + 55 * f.z) * dt - camDy * this.s * f.z * 0.8) / h;
      f.x += ((windX * f.z + Math.sin(this.time + f.ph) * 10) * dt) / w;
      f.y = ((f.y % 1) + 1) % 1;
      f.x = ((f.x % 1) + 1) % 1;
      const x = f.x * w;
      const y = f.y * h;
      const r = 0.8 + f.z * 1.7;
      if (I > 0.35) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x - windX * 0.035 * f.z, y - 2.5);
        ctx.stroke();
      } else {
        ctx.fillRect(x - r / 2, y - r / 2, r, r);
      }
    }
  }

  // ------------------------------------------------------------ menü sahnesi
  drawMenuScene(dt) {
    const ctx = this.ctx;
    const w = this.cssW;
    const h = this.cssH;
    ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const sky = ctx.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, '#0a1424');
    sky.addColorStop(0.45, '#1f3354');
    sky.addColorStop(0.72, '#7a5a78');
    sky.addColorStop(0.9, '#e0956a');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, w, h);
    for (const st of this.stars) {
      ctx.globalAlpha = 0.4 + 0.6 * Math.abs(Math.sin(this.time * 0.8 + st.ph));
      ctx.fillStyle = '#ffffff';
      circle(ctx, st.x * w, st.y * h, st.r);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    // Erciyes silueti: geniş volkan konisi, sivri ana zirve
    const base = h * 0.8;
    const peakX = w * 0.56;
    const peakY = h * 0.36;
    const pts = [
      [-20, base], [w * 0.08, h * 0.66], [w * 0.22, h * 0.56], [w * 0.31, h * 0.5], [w * 0.36, h * 0.45],
      [w * 0.41, h * 0.47], [w * 0.47, h * 0.41], [w * 0.52, h * 0.385], [peakX, peakY], [w * 0.6, h * 0.39],
      [w * 0.64, h * 0.38], [w * 0.7, h * 0.44], [w * 0.8, h * 0.52], [w * 0.92, h * 0.6], [w + 20, h * 0.66], [w + 20, base],
    ];
    const mg = ctx.createLinearGradient(0, peakY, 0, base);
    mg.addColorStop(0, '#5a7096');
    mg.addColorStop(0.6, '#34476a');
    mg.addColorStop(1, '#1c2a40');
    ctx.fillStyle = mg;
    ctx.beginPath();
    pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.closePath();
    ctx.fill();
    // kar örtüsü
    ctx.fillStyle = '#e9f0f7';
    ctx.beginPath();
    ctx.moveTo(w * 0.31, h * 0.5);
    ctx.lineTo(w * 0.36, h * 0.45);
    ctx.lineTo(w * 0.41, h * 0.47);
    ctx.lineTo(w * 0.47, h * 0.41);
    ctx.lineTo(w * 0.52, h * 0.385);
    ctx.lineTo(peakX, peakY);
    ctx.lineTo(w * 0.6, h * 0.39);
    ctx.lineTo(w * 0.64, h * 0.38);
    ctx.lineTo(w * 0.7, h * 0.44);
    ctx.lineTo(w * 0.76, h * 0.49);
    ctx.lineTo(w * 0.7, h * 0.5);
    ctx.lineTo(w * 0.66, h * 0.47);
    ctx.lineTo(w * 0.62, h * 0.52);
    ctx.lineTo(w * 0.58, h * 0.46);
    ctx.lineTo(w * 0.54, h * 0.53);
    ctx.lineTo(w * 0.5, h * 0.47);
    ctx.lineTo(w * 0.45, h * 0.52);
    ctx.lineTo(w * 0.41, h * 0.5);
    ctx.lineTo(w * 0.37, h * 0.54);
    ctx.closePath();
    ctx.fill();
    // gölge yüzü
    ctx.fillStyle = 'rgba(20,32,52,0.35)';
    ctx.beginPath();
    ctx.moveTo(peakX, peakY);
    ctx.lineTo(w * 0.6, h * 0.39);
    ctx.lineTo(w * 0.64, h * 0.38);
    ctx.lineTo(w * 0.7, h * 0.44);
    ctx.lineTo(w * 0.8, h * 0.52);
    ctx.lineTo(w * 0.92, h * 0.6);
    ctx.lineTo(w + 20, h * 0.66);
    ctx.lineTo(w + 20, base);
    ctx.lineTo(w * 0.6, base);
    ctx.closePath();
    ctx.fill();
    // Buse'nin fener ışığı
    const bx = w * 0.585;
    const by = h * 0.405;
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 3);
    const gl = ctx.createRadialGradient(bx, by, 0, bx, by, 22);
    gl.addColorStop(0, `rgba(210,150,255,${0.8 * pulse})`);
    gl.addColorStop(1, 'rgba(210,150,255,0)');
    ctx.fillStyle = gl;
    ctx.fillRect(bx - 22, by - 22, 44, 44);
    ctx.fillStyle = '#ffffff';
    circle(ctx, bx, by, 1.6);
    ctx.fill();
    // ön plan sırtları
    ctx.fillStyle = '#0f1a2b';
    ctx.beginPath();
    ctx.moveTo(-10, h);
    ctx.lineTo(-10, h * 0.78);
    ctx.quadraticCurveTo(w * 0.25, h * 0.72, w * 0.5, h * 0.79);
    ctx.quadraticCurveTo(w * 0.75, h * 0.85, w + 10, h * 0.76);
    ctx.lineTo(w + 10, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0a1320';
    ctx.beginPath();
    ctx.moveTo(-10, h);
    ctx.lineTo(-10, h * 0.88);
    ctx.quadraticCurveTo(w * 0.4, h * 0.82, w + 10, h * 0.9);
    ctx.lineTo(w + 10, h);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 70; i++) {
      const f = this.flakes[i];
      f.y = (f.y + ((20 + 30 * f.z) * dt) / h) % 1;
      f.x = (f.x + ((8 * f.z + Math.sin(this.time + f.ph) * 6) * dt) / w + 1) % 1;
      const r = 0.6 + f.z * 1.4;
      ctx.fillRect(f.x * w, f.y * h, r, r);
    }
  }
}
