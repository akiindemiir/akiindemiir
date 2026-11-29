import * as THREE from '../vendor/three.module.min.js';
import { W, LEVEL_H, BUSE_Y, START_Y, progressOf, altitudeOf } from './config.js';
import { drawIcon } from './icons.js';
import { mulberry32 } from './rng.js';
import { clamp, lerp, TAU, fmtInt } from './util.js';

// Oyun mantığı 2D (x, y) düzleminde çalışır. 3D'de: X = x, Z = y, Y = arazi yüksekliği.
// y azaldıkça (zirveye doğru) arazi yükselir; kamera arkadan ve yukarıdan yamaca bakar.
export const SLOPE = 0.26;
const SLOPE_A = Math.atan(SLOPE);

export function groundH(x, y) {
  let h = (LEVEL_H - y) * SLOPE;
  h += Math.sin(x * 0.021 + y * 0.004) * 6 + Math.sin(y * 0.011 - x * 0.006) * 5 + Math.sin(x * 0.05 + y * 0.031) * 1.4;
  const e = x < 0 ? -x : x > W ? x - W : 0;
  if (e > 0) h += e * 0.5 + e * e * 0.0016 + Math.sin(y * 0.02 + e * 0.05) * e * 0.08;
  return h;
}

const GROUND_STOPS = [
  [0, '#eef3ea'],
  [0.22, '#f1f5f8'],
  [0.46, '#f5f8fc'],
  [0.72, '#e9f0f8'],
  [1, '#e2ebf5'],
];
const tmpA = new THREE.Color();
const tmpB = new THREE.Color();
function groundColor(p, out) {
  for (let i = 1; i < GROUND_STOPS.length; i++) {
    if (p <= GROUND_STOPS[i][0]) {
      const [p0, c0] = GROUND_STOPS[i - 1];
      const [p1, c1] = GROUND_STOPS[i];
      return out.set(c0).lerp(tmpB.set(c1), (p - p0) / (p1 - p0));
    }
  }
  return out.set(GROUND_STOPS[GROUND_STOPS.length - 1][1]);
}

const DUMMY = new THREE.Object3D();
const V3 = new THREE.Vector3();
const COL = new THREE.Color();

/** Dünya üzerindeki etiketler (hasar sayıları, "!" uyarıları, isimler) için DOM katmanı. */
class Labels {
  constructor(layer) {
    this.layer = layer;
    this.pool = [];
    this.n = 0;
  }

  begin() {
    this.n = 0;
  }

  add(sx, sy, text, cls, opacity = 1) {
    let el = this.pool[this.n];
    if (!el) {
      el = document.createElement('div');
      el._t = null;
      el._c = null;
      this.layer.appendChild(el);
      this.pool.push(el);
    }
    if (el._t !== text) {
      el.textContent = text;
      el._t = text;
    }
    if (el._c !== cls) {
      el.className = `lbl ${cls}`;
      el._c = cls;
    }
    el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -100%)`;
    el.style.opacity = String(opacity);
    el.hidden = false;
    this.n++;
  }

  end() {
    for (let i = this.n; i < this.pool.length; i++) if (!this.pool[i].hidden) this.pool[i].hidden = true;
  }
}

export class Renderer3D {
  constructor(canvas, fxCanvas, labelLayer) {
    this.canvas = canvas;
    this.fx = fxCanvas;
    this.fxCtx = fxCanvas.getContext('2d');
    this.labels = new Labels(labelLayer);
    this.gl = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFShadowMap;
    this.is3D = true;
    this.viewH = 760;
    this.time = 0;
    this.trash = [];
    this.matCache = new Map();
    this.capsCache = new Map();
    this.iconTex = new Map();
    this.world = null;
    this.camX = W / 2;
    this.camY = null;
    this.focusY = 0;

    this.scene = new THREE.Scene();
    this.sky = new THREE.Color('#b9d3ea');
    this.scene.background = this.sky.clone();
    this.scene.fog = new THREE.Fog(this.sky.clone(), 800, 2000);
    this.camera = new THREE.PerspectiveCamera(46, 1, 2, 4200);

    this.hemi = new THREE.HemisphereLight(0xeaf3ff, 0x7c8fae, 1.8);
    this.sun = new THREE.DirectionalLight(0xfff0dc, 2.0);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera;
    sc.left = -300;
    sc.right = 300;
    sc.top = 300;
    sc.bottom = -300;
    sc.near = 10;
    sc.far = 1400;
    this.sun.shadow.bias = -0.0008;
    this.sun.shadow.normalBias = 0.6;
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.lights = [0, 1, 2].map(() => {
      const l = new THREE.PointLight(0xff9a40, 0, 190, 0);
      this.scene.add(l);
      return l;
    });

    const G = (this.geo = {
      box: new THREE.BoxGeometry(1, 1, 1),
      sph: new THREE.SphereGeometry(1, 14, 10),
      sphLo: new THREE.SphereGeometry(1, 8, 6),
      hemi: new THREE.SphereGeometry(1, 16, 8, 0, TAU, 0, Math.PI / 2),
      cyl: new THREE.CylinderGeometry(1, 1, 1, 10),
      cylLo: new THREE.CylinderGeometry(1, 1, 1, 6),
      cone: new THREE.ConeGeometry(1, 1, 8),
      dodec: new THREE.DodecahedronGeometry(1, 0),
      octa: new THREE.OctahedronGeometry(1, 0),
      torus: new THREE.TorusGeometry(1, 0.1, 6, 28),
      ring: new THREE.RingGeometry(0.84, 1, 36),
      plane: new THREE.PlaneGeometry(1, 1),
      disc: new THREE.CircleGeometry(1, 10),
    });
    G.disc.rotateX(-Math.PI / 2);

    this.glowTex = this.makeGlowTexture();
    this.dotTex = this.makeDotTexture();
    this.stripeTex = this.makeStripeTexture();
    this.resize();
  }

  // ------------------------------------------------------------------ yardımcılar
  m(hex, opts = {}) {
    const key = `L${hex}${JSON.stringify(opts)}`;
    let mat = this.matCache.get(key);
    if (!mat) {
      mat = new THREE.MeshLambertMaterial({ color: hex, ...opts });
      this.matCache.set(key, mat);
    }
    return mat;
  }

  mb(hex, opts = {}) {
    const key = `B${hex}${JSON.stringify(opts)}`;
    let mat = this.matCache.get(key);
    if (!mat) {
      mat = new THREE.MeshBasicMaterial({ color: hex, ...opts });
      this.matCache.set(key, mat);
    }
    return mat;
  }

  caps(r, len) {
    const key = `${r}_${len}`;
    let g = this.capsCache.get(key);
    if (!g) {
      g = new THREE.CapsuleGeometry(r, len, 4, 10);
      this.capsCache.set(key, g);
    }
    return g;
  }

  part(parent, geo, mat, x, y, z, sx = 1, sy = sx, sz = sx, shadow = true) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    mesh.castShadow = shadow;
    parent.add(mesh);
    return mesh;
  }

  pivot(parent, x, y, z) {
    const g = new THREE.Group();
    g.position.set(x, y, z);
    parent.add(g);
    return g;
  }

  keep(obj) {
    this.trash.push(obj);
    return obj;
  }

  makeGlowTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.45)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  makeDotTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 32;
    const x = c.getContext('2d');
    const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.85)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g;
    x.fillRect(0, 0, 32, 32);
    return new THREE.CanvasTexture(c);
  }

  makeStripeTexture() {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,60,60,0.35)';
    x.fillRect(0, 0, 64, 64);
    x.strokeStyle = 'rgba(220,20,20,0.9)';
    x.lineWidth = 14;
    for (let i = -64; i <= 128; i += 32) {
      x.beginPath();
      x.moveTo(i, 64);
      x.lineTo(i + 64, 0);
      x.stroke();
    }
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }

  iconTexture(type, ring) {
    const key = type + ring;
    let t = this.iconTex.get(key);
    if (t) return t;
    const c = document.createElement('canvas');
    c.width = c.height = 96;
    const x = c.getContext('2d');
    x.fillStyle = 'rgba(255,255,255,0.94)';
    x.beginPath();
    x.arc(48, 48, 40, 0, TAU);
    x.fill();
    x.lineWidth = 6;
    x.strokeStyle = ring;
    x.stroke();
    drawIcon(x, type, 48, 48, 58);
    t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    this.iconTex.set(key, t);
    return t;
  }

  textTexture(text, w, h, bg, fg, font) {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const x = c.getContext('2d');
    if (bg) {
      x.fillStyle = bg;
      x.fillRect(0, 0, w, h);
    }
    x.fillStyle = fg;
    x.font = font;
    const mw = x.measureText(text).width;
    if (mw > w * 0.92) x.font = font.replace(/(\d+)px/, (_, n) => `${Math.floor((n * w * 0.92) / mw)}px`);
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    x.fillText(text, w / 2, h / 2 + 2);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return this.keep(t);
  }

  /** Araziye oturan elips: derin kar tümseği, buz, güvenli bölge vb. */
  conformDisc(cx, cy, rx, ry, rot, rings, segs, lift, heightFn, colorFn) {
    const n = 1 + rings * segs;
    const pos = new Float32Array(n * 3);
    const col = colorFn ? new Float32Array(n * 3) : null;
    const cr = Math.cos(rot);
    const sr = Math.sin(rot);
    const put = (i, wx, wy, rr, a) => {
      pos[i * 3] = wx;
      pos[i * 3 + 1] = groundH(wx, wy) + lift + (heightFn ? heightFn(rr, a) : 0);
      pos[i * 3 + 2] = wy;
      if (col) {
        colorFn(rr, a, COL);
        col[i * 3] = COL.r;
        col[i * 3 + 1] = COL.g;
        col[i * 3 + 2] = COL.b;
      }
    };
    put(0, cx, cy, 0, 0);
    for (let r = 1; r <= rings; r++) {
      const rr = r / rings;
      for (let s = 0; s < segs; s++) {
        const a = (s / segs) * TAU;
        const lx = Math.cos(a) * rx * rr;
        const ly = Math.sin(a) * ry * rr;
        put(1 + (r - 1) * segs + s, cx + lx * cr - ly * sr, cy + lx * sr + ly * cr, rr, a);
      }
    }
    const idx = [];
    for (let s = 0; s < segs; s++) idx.push(0, 1 + ((s + 1) % segs), 1 + s);
    for (let r = 1; r < rings; r++) {
      const a0 = 1 + (r - 1) * segs;
      const b0 = 1 + r * segs;
      for (let s = 0; s < segs; s++) {
        const s1 = (s + 1) % segs;
        idx.push(a0 + s, a0 + s1, b0 + s, a0 + s1, b0 + s1, b0 + s);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    if (col) g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return this.keep(g);
  }

  conformGrid(x0, x1, y0, y1, nx, ny, lift, uvx, uvy) {
    const pos = new Float32Array((nx + 1) * (ny + 1) * 3);
    const uv = new Float32Array((nx + 1) * (ny + 1) * 2);
    let k = 0;
    for (let j = 0; j <= ny; j++) {
      for (let i = 0; i <= nx; i++) {
        const x = x0 + ((x1 - x0) * i) / nx;
        const y = y0 + ((y1 - y0) * j) / ny;
        pos[k * 3] = x;
        pos[k * 3 + 1] = groundH(x, y) + lift;
        pos[k * 3 + 2] = y;
        uv[k * 2] = (x / uvx) % 1e4;
        uv[k * 2 + 1] = (y / uvy) % 1e4;
        k++;
      }
    }
    const idx = [];
    for (let j = 0; j < ny; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * (nx + 1) + i;
        const b = a + nx + 1;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(idx);
    return this.keep(g);
  }

  // ------------------------------------------------------------------ boyut ve kamera
  resize() {
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.75);
    this.gl.setPixelRatio(this.dpr);
    this.gl.setSize(this.cssW, this.cssH, false);
    this.camera.aspect = this.cssW / this.cssH;
    this.camera.updateProjectionMatrix();
    const fdpr = Math.min(window.devicePixelRatio || 1, 2);
    this.fx.width = Math.round(this.cssW * fdpr);
    this.fx.height = Math.round(this.cssH * fdpr);
    this.fxDpr = fdpr;
    this.s = this.cssW / W;
    // Dik ekranda yamacın yeterince genişini göstermek için kamera uzaklığı en-boy oranına göre ayarlanır.
    const tanH = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2)) * this.camera.aspect;
    this.camDist = clamp(225 / (2 * tanH), 320, 530);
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
    const R = mulberry32(7);
    for (let i = 0; i < 170; i++) {
      const edge = Math.floor(R() * 4);
      const d = R() ** 2 * 70;
      let px = R() * w;
      let py = R() * h;
      if (edge === 0) py = d;
      else if (edge === 1) py = h - d;
      else if (edge === 2) px = d;
      else px = w - d;
      const len = 4 + R() * 10;
      const rot = R() * TAU;
      x.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = rot + (k * TAU) / 6;
        x.moveTo(px, py);
        x.lineTo(px + Math.cos(a) * len, py + Math.sin(a) * len);
        const mx = px + Math.cos(a) * len * 0.55;
        const my = py + Math.sin(a) * len * 0.55;
        x.moveTo(mx, my);
        x.lineTo(mx + Math.cos(a + 0.6) * len * 0.3, my + Math.sin(a + 0.6) * len * 0.3);
        x.moveTo(mx, my);
        x.lineTo(mx + Math.cos(a - 0.6) * len * 0.3, my + Math.sin(a - 0.6) * len * 0.3);
      }
      x.stroke();
    }
    return c;
  }

  project(x, h, y) {
    V3.set(x, h, y).project(this.camera);
    return { sx: ((V3.x + 1) / 2) * this.cssW, sy: ((1 - V3.y) / 2) * this.cssH, ok: V3.z < 1 && V3.z > -1 };
  }

  /** HUD'daki "Buse" işaretinin ekrandaki yatay konumu. */
  screenX(x, y) {
    const p = this.project(x, groundH(x, y) + 20, y);
    return p.sx;
  }

  // ------------------------------------------------------------------ çizim
  draw(g, dt) {
    this.time += dt;
    if (g.world && this.camY === null) this.camY = g.P.y;
    if (!g.world) {
      if (this.world) this.disposeWorld();
      this.labels.begin();
      this.labels.end();
      this.drawMenu(dt);
      this.fxCtx.setTransform(1, 0, 0, 1, 0, 0);
      this.fxCtx.clearRect(0, 0, this.fx.width, this.fx.height);
      return;
    }
    if (this.world !== g.world) this.buildWorld(g.world);
    this.updateCamera(g, dt);
    this.syncWorld(g, dt);
    this.updateAtmosphere(g);
    this.gl.render(this.scene, this.camera);
    this.drawLabels(g);
    this.drawFx(g, dt);
  }

  updateCamera(g, dt) {
    const P = g.P;
    const ty = g.cut ? g.world.buse.y + 40 : P.y;
    const tx = g.cut ? g.world.buse.x : lerp(W / 2, P.x, 0.62);
    const k = Math.min(1, dt * 5);
    if (Math.abs(ty - this.camY) > 700) this.camY = ty;
    this.camY += (ty - this.camY) * k;
    this.camX += (tx - this.camX) * k;
    const fy = this.camY;
    const fx = this.camX;
    this.focusY = fy;
    const pitch = THREE.MathUtils.degToRad(47);
    const d = this.camDist;
    const gh = groundH(fx, fy);
    let sx = 0;
    let sy = 0;
    if (g.shake > 0) {
      sx = (Math.random() - 0.5) * g.shake * 22;
      sy = (Math.random() - 0.5) * g.shake * 22;
    }
    this.camera.position.set(fx + sx, gh + d * Math.sin(pitch) + sy, fy + d * Math.cos(pitch));
    const ahead = 80;
    this.camera.lookAt(fx + sx * 0.5, groundH(fx, fy - ahead) + 6, fy - ahead);
    this.sun.position.set(fx - 260, gh + 620, fy + 260);
    this.sun.target.position.set(fx, gh, fy - 60);
  }

  updateAtmosphere(g) {
    const dusk = clamp(1 - g.buse.hp / 100, 0, 1);
    const I = g.storm.intensity;
    this.sky.set('#b9d3ea').lerp(tmpA.set('#7c74a3'), dusk * 0.85).lerp(tmpB.set('#dde5ee'), I * 0.85);
    this.scene.background.copy(this.sky);
    this.scene.fog.color.copy(this.sky);
    this.scene.fog.near = lerp(820, 240, I);
    this.scene.fog.far = lerp(2100, 760, I);
    this.hemi.intensity = lerp(1.8, 1.3, dusk);
    this.hemi.color.set('#eaf3ff').lerp(tmpA.set('#d9c7ec'), dusk);
    this.sun.intensity = lerp(2.0, 0.9, Math.max(dusk * 0.9, I * 0.75));
    this.sun.color.set('#fff0dc').lerp(tmpA.set('#ffb07a'), dusk);
  }

  // ------------------------------------------------------------------ dünyayı kur
  disposeWorld() {
    if (this.root) this.scene.remove(this.root);
    for (const t of this.trash) t.dispose();
    this.trash = [];
    this.root = null;
    this.world = null;
    for (const l of this.lights) l.intensity = 0;
  }

  buildWorld(w) {
    this.disposeWorld();
    this.world = w;
    const root = (this.root = new THREE.Group());
    this.scene.add(root);
    this.buildTerrain(root);
    this.buildRocks(root, w);
    this.buildTrees(root, w);
    this.buildStakes(root, w);
    for (const p of w.posts) root.add(this.buildPost(p));
    this.campObjs = w.camps.map((c) => this.buildCamp(root, c));
    this.fireObjs = w.fires.map((f) => this.buildFire(root, f.x, f.y));
    this.crateObjs = new Map(w.crates.map((c) => [c, this.buildCrate(root, c)]));
    this.snowObjs = new Map();
    this.iceMat = new THREE.MeshPhongMaterial({ color: 0xc4ebfa, specular: 0xffffff, shininess: 110, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    this.keep(this.iceMat);
    for (const p of w.ice) root.add(this.buildIce(p));
    this.crevObjs = w.crevasses.map((c) => this.buildCrevasse(root, c));
    for (const o of w.props) root.add(this.buildTruck(o));
    this.buseObj = this.buildBuse(root, w.buse);
    this.akin = this.buildAkin();
    root.add(this.akin.group);
    this.wolfObjs = w.wolves.map((wf) => {
      const o = this.buildWolf();
      root.add(o.group);
      return o;
    });
    this.bearObjs = w.bears.map((b) => {
      const o = this.buildBear();
      root.add(o.group);
      return o;
    });
    this.heli = this.buildHeli();
    this.heli.group.visible = false;
    root.add(this.heli.group);
    this.pickObjs = new Map();
    this.flareObjs = new Map();
    this.baitObjs = new Map();
    this.buildFootprints(root);
    this.buildParticles(root);
    this.buildSnowfall(root);
    this.buildAvalancheObjs(root);
    this.buildIndicators(root);
    this.avalRef = null;
    this.camX = W / 2;
    this.camY = null;
  }

  buildTerrain(root) {
    const mat = this.keep(new THREE.MeshLambertMaterial({ vertexColors: true }));
    const X0 = -440;
    const X1 = W + 440;
    const DX = 20;
    const nx = Math.round((X1 - X0) / DX);
    const CH = 400;
    const DY = 20;
    const ny = CH / DY;
    const rock = new THREE.Color('#6f7886');
    const rockDark = new THREE.Color('#4d5562');
    const earth = new THREE.Color('#9a8f72');
    const snowShade = new THREE.Color('#d9e5f1');
    const snowShade2 = new THREE.Color('#c9d9ea');
    const c = new THREE.Color();
    for (let y0 = -1200; y0 < LEVEL_H + 600; y0 += CH) {
      const n = (nx + 1) * (ny + 1);
      const pos = new Float32Array(n * 3);
      const col = new Float32Array(n * 3);
      let k = 0;
      for (let j = 0; j <= ny; j++) {
        for (let i = 0; i <= nx; i++) {
          const x = X0 + i * DX;
          const y = y0 + j * DY;
          pos[k * 3] = x;
          pos[k * 3 + 1] = groundH(x, y);
          pos[k * 3 + 2] = y;
          const p = clamp(progressOf(y), 0, 1);
          groundColor(p, c);
          const e = x < 0 ? -x : x > W ? x - W : 0;
          const nz = Math.sin(x * 0.09 + y * 0.05) + Math.sin(x * 0.033 - y * 0.071);
          const drift = Math.sin(x * 0.045 + y * 0.013) * Math.sin(y * 0.027 - x * 0.011);
          if (drift > 0.25) c.lerp(drift > 0.6 ? snowShade2 : snowShade, (drift - 0.25) * 0.9);
          if (e > 30) {
            const rk = clamp((e - 30) / 90, 0, 1) * (nz > 0.2 ? 1 : 0.35);
            c.lerp(e > 220 ? rockDark : rock, rk);
          }
          if (p < 0.16 && e < 30) c.lerp(earth, clamp((0.16 - p) / 0.16, 0, 1) * (nz > 0.9 ? 0.45 : 0.06));
          if (y < BUSE_Y - 160 && e < 30) c.lerp(rock, clamp((BUSE_Y - 160 - y) / 300, 0, 0.7) * (nz > 0 ? 1 : 0.4));
          col[k * 3] = c.r;
          col[k * 3 + 1] = c.g;
          col[k * 3 + 2] = c.b;
          k++;
        }
      }
      const idx = [];
      for (let j = 0; j < ny; j++) {
        for (let i = 0; i < nx; i++) {
          const a = j * (nx + 1) + i;
          const b = a + nx + 1;
          idx.push(a, b, a + 1, a + 1, b, b + 1);
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      g.setIndex(idx);
      g.computeVertexNormals();
      this.keep(g);
      const mesh = new THREE.Mesh(g, mat);
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }

  rockGeometry(seed) {
    const R = mulberry32(seed);
    const g = new THREE.IcosahedronGeometry(1, 1);
    const p = g.attributes.position;
    const offs = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
      if (!offs.has(key)) offs.set(key, 0.78 + R() * 0.38);
      const f = offs.get(key);
      p.setXYZ(i, p.getX(i) * f, p.getY(i) * f * 0.78, p.getZ(i) * f);
    }
    g.computeVertexNormals();
    const nrm = g.attributes.normal;
    const col = new Float32Array(p.count * 3);
    const snow = new THREE.Color('#f4f8fc');
    const grey = new THREE.Color();
    for (let i = 0; i < p.count; i += 3) {
      const ny = nrm.getY(i);
      if (ny > 0.62) grey.copy(snow);
      else grey.set(R() < 0.5 ? '#8f99a6' : '#77818f');
      for (let k = 0; k < 3; k++) {
        col[(i + k) * 3] = grey.r;
        col[(i + k) * 3 + 1] = grey.g;
        col[(i + k) * 3 + 2] = grey.b;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    return this.keep(g);
  }

  buildRocks(root, w) {
    const VAR = 6;
    const geos = Array.from({ length: VAR }, (_, i) => this.rockGeometry(1000 + i * 77));
    const mat = this.m(0xffffff, { vertexColors: true, flatShading: true });
    const R = mulberry32(w.seed ^ 0x9e37);
    const extra = [];
    // Koridorun iki yanındaki sırtlarda dekor kayalar (çarpışmasız)
    for (let y = -900; y < LEVEL_H + 300; y += 70) {
      for (const side of [-1, 1]) {
        if (R() < 0.45) continue;
        const e = 30 + R() * 200;
        const x = side < 0 ? -e : W + e;
        extra.push({ x, y: y + R() * 60, r: 18 + R() * 34, rot: R() * TAU, dark: e > 140, serac: false, cave: 0 });
      }
    }
    const all = [...w.rocks, ...extra];
    const groups = Array.from({ length: VAR }, () => []);
    all.forEach((r, i) => groups[i % VAR].push(r));
    groups.forEach((list, vi) => {
      const im = new THREE.InstancedMesh(geos[vi], mat, list.length);
      im.castShadow = true;
      im.receiveShadow = true;
      list.forEach((r, i) => {
        DUMMY.position.set(r.x, groundH(r.x, r.y) - r.r * 0.18, r.y);
        DUMMY.rotation.set(0, r.rot, 0);
        DUMMY.scale.set(r.r, r.r * (0.9 + (i % 3) * 0.12), r.r);
        DUMMY.updateMatrix();
        im.setMatrixAt(i, DUMMY.matrix);
        COL.set(r.serac ? '#bfe6fb' : r.dark ? '#a3abb6' : '#ffffff');
        im.setColorAt(i, COL);
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false;
      root.add(im);
    });
    // ayı inlerinin ağzı
    for (const r of w.rocks) {
      if (!r.cave) continue;
      const mouth = this.part(root, this.geo.sph, this.mb(0x120e0b), r.x + r.cave * r.r * 0.78, groundH(r.x, r.y) + 6, r.y + r.r * 0.25, 4, 11, 12, false);
      mouth.rotation.y = 0;
      const dirt = this.part(root, this.geo.disc, this.m(0x8a7358), r.x + r.cave * (r.r + 16), groundH(r.x + r.cave * (r.r + 16), r.y + 22) + 0.6, r.y + 22, 18, 1, 9, false);
      dirt.rotation.x = SLOPE_A;
      dirt.receiveShadow = true;
    }
  }

  buildTrees(root, w) {
    const R = mulberry32(w.seed ^ 0x7ee5);
    const mkCone = (r, h, y, seed) => {
      const g = new THREE.ConeGeometry(r, h, 7, 1).toNonIndexed();
      g.translate(0, y, 0);
      g.computeVertexNormals();
      const RR = mulberry32(seed);
      const p = g.attributes.position;
      const col = new Float32Array(p.count * 3);
      const base = new THREE.Color();
      for (let i = 0; i < p.count; i += 3) {
        if (RR() < 0.32) base.set('#f2f7fb');
        else base.set(RR() < 0.5 ? '#2f5f4c' : '#3a6d57');
        for (let k = 0; k < 3; k++) base.toArray(col, (i + k) * 3);
      }
      g.setAttribute('color', new THREE.BufferAttribute(col, 3));
      return this.keep(g);
    };
    const parts = [
      [this.keep(new THREE.CylinderGeometry(0.12, 0.16, 0.5, 6).translate(0, 0.25, 0)), this.m(0x5a3b22)],
      [mkCone(0.95, 1.1, 0.85, 1), this.m(0xffffff, { vertexColors: true, flatShading: true })],
      [mkCone(0.72, 0.95, 1.4, 2), this.m(0xffffff, { vertexColors: true, flatShading: true })],
      [mkCone(0.48, 0.8, 1.9, 3), this.m(0xffffff, { vertexColors: true, flatShading: true })],
    ];
    const trees = [...w.trees];
    // yan sırtlarda seyrek ardıçlar (alt bölgede)
    for (let y = LEVEL_H * 0.72; y < LEVEL_H + 300; y += 55) {
      for (const side of [-1, 1]) {
        if (R() < 0.35) continue;
        const e = 20 + R() * 160;
        trees.push({ x: side < 0 ? -e : W + e, y: y + R() * 40, vr: 16 + R() * 14, rot: R() * TAU });
      }
    }
    for (const [geo, mat] of parts) {
      const im = new THREE.InstancedMesh(geo, mat, trees.length);
      im.castShadow = true;
      trees.forEach((t, i) => {
        DUMMY.position.set(t.x, groundH(t.x, t.y) - 1, t.y);
        DUMMY.rotation.set(0, t.rot, 0);
        DUMMY.scale.set(t.vr * 1.05, t.vr * 1.35, t.vr * 1.05);
        DUMMY.updateMatrix();
        im.setMatrixAt(i, DUMMY.matrix);
      });
      im.instanceMatrix.needsUpdate = true;
      im.frustumCulled = false;
      root.add(im);
    }
  }

  buildStakes(root, w) {
    const n = w.stakes.length;
    if (!n) return;
    const pole = new THREE.InstancedMesh(this.geo.cylLo, this.m(0xff7a1f), n);
    const cap = new THREE.InstancedMesh(this.geo.cylLo, this.m(0xffffff), n);
    pole.castShadow = true;
    w.stakes.forEach((s, i) => {
      const h = groundH(s.x, s.y);
      DUMMY.rotation.set(0, 0, 0);
      DUMMY.position.set(s.x, h + 9, s.y);
      DUMMY.scale.set(1.1, 18, 1.1);
      DUMMY.updateMatrix();
      pole.setMatrixAt(i, DUMMY.matrix);
      DUMMY.position.set(s.x, h + 18.5, s.y);
      DUMMY.scale.set(1.2, 3, 1.2);
      DUMMY.updateMatrix();
      cap.setMatrixAt(i, DUMMY.matrix);
    });
    pole.frustumCulled = cap.frustumCulled = false;
    root.add(pole, cap);
  }

  buildPost(p) {
    const g = new THREE.Group();
    const h = groundH(p.x, p.y);
    g.position.set(p.x, h, p.y);
    this.part(g, this.geo.cylLo, this.m(0x6b4f35), 0, 12, 0, 1.5, 24, 1.5);
    const label = p.label || `${fmtInt(p.alt)} m`;
    const tex = this.textTexture(label, 256, 80, '#f2e6c9', '#3a2c1d', '700 44px "Barlow Condensed", "Arial Narrow", sans-serif');
    const wood = this.m(0x6b4f35);
    const face = this.keep(new THREE.MeshLambertMaterial({ map: tex }));
    const sign = new THREE.Mesh(this.geo.box, [wood, wood, wood, wood, face, wood]);
    sign.position.set(0, 27, 0);
    sign.scale.set(p.label ? 44 : 32, 11, 2);
    sign.castShadow = true;
    g.add(sign);
    return g;
  }

  buildFire(root, x, y) {
    const g = new THREE.Group();
    g.position.set(x, groundH(x, y), y);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const s = this.part(g, this.geo.dodec, this.m(0x7b8490, { flatShading: true }), Math.cos(a) * 11, 1.5, Math.sin(a) * 9, 3.2);
      s.rotation.set(a, a * 2, 0);
    }
    const log1 = this.part(g, this.geo.cylLo, this.m(0x5a3b22), 0, 2.5, 0, 1.8, 20, 1.8);
    log1.rotation.set(Math.PI / 2, 0, 0.6);
    const log2 = this.part(g, this.geo.cylLo, this.m(0x4a2f1a), 0, 3, 0, 1.8, 20, 1.8);
    log2.rotation.set(Math.PI / 2, 0, -0.6);
    const flames = [
      this.part(g, this.geo.cone, this.mb(0xff6a1a), 0, 9, 0, 7.5, 16, 7.5, false),
      this.part(g, this.geo.cone, this.mb(0xffb02e), 0, 8, 0, 5, 12, 5, false),
      this.part(g, this.geo.cone, this.mb(0xfff0b0), 0, 6, 0, 2.6, 7, 2.6, false),
    ];
    root.add(g);
    return { g, flames, x, y };
  }

  buildCamp(root, c) {
    const g = new THREE.Group();
    root.add(g);
    const t = c.tent;
    const tent = new THREE.Group();
    tent.position.set(t.x, groundH(t.x, t.y) - 1, t.y);
    g.add(tent);
    this.part(tent, this.geo.hemi, this.m(0xec5f1d), 0, 0, 0, 21, 17, 18);
    this.part(tent, this.geo.box, this.m(0x5a2a12), 0, 5, 15, 9, 10, 6, false);
    this.part(tent, this.geo.hemi, this.m(0xf7fbff), -3, 12, -3, 10, 5, 9, false);
    const seam = this.part(tent, this.geo.torus, this.m(0xb2420f), 0, 0.5, 0, 20.5, 20.5, 16, false);
    seam.rotation.x = Math.PI / 2;
    const fx = c.x + 26;
    const fy = c.y - 22;
    const pole = this.pivot(g, fx, groundH(fx, fy), fy);
    this.part(pole, this.geo.cylLo, this.m(0x5a4a3a), 0, 17, 0, 0.8, 34, 0.8);
    const flag = this.part(pole, this.geo.plane, this.m(0xff3b30, { side: THREE.DoubleSide }), 8, 30, 0, 15, 9, 1);
    const fire = this.buildFire(root, c.x, c.y);
    // kamp sandığı yanında küçük kütükler
    this.part(g, this.geo.cylLo, this.m(0x6b4f35), c.x - 14, groundH(c.x - 14, c.y + 18) + 3, c.y + 18, 3, 12, 3).rotation.z = Math.PI / 2;
    return { g, flag, pole, fire, c, mat: null };
  }

  buildCrate(root, cr) {
    const g = new THREE.Group();
    g.position.set(cr.x, groundH(cr.x, cr.y), cr.y);
    g.rotation.y = (cr.x * 0.37) % 1;
    const body = this.part(g, this.geo.box, this.m(0xd63a2f), 0, 7, 0, 20, 14, 17);
    const b1 = this.part(g, this.geo.box, this.m(0xffffff), 0, 7, 0, 20.4, 3.4, 17.4, false);
    const b2 = this.part(g, this.geo.box, this.m(0xffffff), 0, 7, 0, 3.4, 14.4, 17.4, false);
    const chute = this.part(g, this.geo.hemi, this.m(0xff8c3c), -14, 0, -12, 13, 3.5, 9, false);
    chute.rotation.y = 0.6;
    const ring = this.part(root, this.geo.ring, this.mb(0xffffff, { transparent: true, opacity: 0.8, depthWrite: false }), cr.x, groundH(cr.x, cr.y) + 0.8, cr.y, 18, 18, 18, false);
    ring.rotation.x = -Math.PI / 2 + SLOPE_A;
    root.add(g);
    return { g, body, b1, b2, chute, ring, opened: false };
  }

  buildIce(p) {
    const geo = this.conformDisc(p.x, p.y, p.rx, p.ry, p.rot, 4, 26, 0.7, (rr) => (1 - rr * rr) * 0.6, null);
    const mesh = new THREE.Mesh(geo, this.iceMat);
    mesh.receiveShadow = true;
    return mesh;
  }

  buildSnowMound(p) {
    const lumps = p.lumps;
    const edge = new THREE.Color('#c9dced');
    const top = new THREE.Color('#ffffff');
    const geo = this.conformDisc(
      p.x, p.y, p.rx, p.ry, p.rot, 6, 28, -0.5,
      (rr, a) => Math.pow(Math.max(0, 1 - rr * rr), 0.7) * 8 + Math.sin(a * 5 + p.rx) * rr * (1 - rr) * 6 + (lumps.length ? Math.sin(a * 3 + lumps.length) * (1 - rr) * 1.5 : 0),
      (rr, a, out) => out.copy(top).lerp(edge, Math.pow(rr, 2.2)),
    );
    const mesh = new THREE.Mesh(geo, this.m(0xffffff, { vertexColors: true }));
    mesh.receiveShadow = true;
    return mesh;
  }

  buildCrevasse(root, c) {
    const n = c.top.length;
    const rows = [
      [-4, 1.4, '#eef7fc'],
      [0, 0.6, '#86bfe0'],
      [0.28, 0.5, '#1c5577'],
      [0.5, 0.5, '#030c16'],
      [0.72, 0.5, '#123e5c'],
      [1, 0.6, '#7fb8dc'],
      [4, 1.4, '#eef7fc'],
    ];
    const pos = new Float32Array(n * rows.length * 3);
    const col = new Float32Array(n * rows.length * 3);
    const cc = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const [x, yt] = c.top[i];
      const yb = c.bot[i][1];
      rows.forEach(([f, lift, hex], r) => {
        const y = f < 0 ? yt + f : f > 1 ? yb + (f - 1) : lerp(yt, yb, f);
        const k = (r * n + i) * 3;
        pos[k] = x;
        pos[k + 1] = groundH(x, y) + lift;
        pos[k + 2] = y;
        cc.set(hex).toArray(col, k);
      });
    }
    const idx = [];
    for (let r = 0; r < rows.length - 1; r++) {
      for (let i = 0; i < n - 1; i++) {
        const a = r * n + i;
        const b = (r + 1) * n + i;
        idx.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    const g = this.keep(new THREE.BufferGeometry());
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    g.setIndex(idx);
    const mesh = new THREE.Mesh(g, this.mb(0xffffff, { vertexColors: true, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    root.add(mesh);
    let bridge = null;
    if (c.bridge) {
      const b = c.bridge;
      bridge = this.part(root, this.geo.box, this.m(0xf4f9fd), b.x, groundH(b.x, c.y) + 1.5, c.y, b.w, 4, c.h + 12);
      bridge.receiveShadow = true;
    }
    return { c, bridge };
  }

  buildTruck(o) {
    const g = new THREE.Group();
    g.position.set(o.x, groundH(o.x, o.y), o.y);
    this.part(g, this.geo.box, this.m(0xeef2f5), -4, 10, 0, 46, 13, 24);
    this.part(g, this.geo.box, this.m(0xd8262c), -4, 10, 0, 46.4, 3, 24.4, false);
    this.part(g, this.geo.box, this.m(0x2d3a4a), 14, 20, 0, 14, 8, 22);
    for (const [x, z] of [[-18, 12], [-18, -12], [10, 12], [10, -12]]) {
      const wh = this.part(g, this.geo.cyl, this.m(0x1b1f25), x, 4.5, z, 4.6, 3.4, 4.6);
      wh.rotation.x = Math.PI / 2;
    }
    this.truckLights = [
      this.part(g, this.geo.box, this.mb(0xff3b30), 6, 25.5, -5, 4, 2.5, 6, false),
      this.part(g, this.geo.box, this.mb(0x2a6bff), 6, 25.5, 5, 4, 2.5, 6, false),
    ];
    g.rotation.y = 0.15;
    return g;
  }

  buildAkin() {
    const G = this.geo;
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);
    const orange = this.m(0xff6a1a);
    const navy = this.m(0x26344d);
    const dark = this.m(0x1d222b);
    const legs = [];
    for (const z of [-3.1, 3.1]) {
      const hip = this.pivot(body, 0, 11, z);
      this.part(hip, this.caps(1.9, 6.5), navy, 0, -5, 0);
      this.part(hip, G.box, dark, 1.3, -10.3, 0, 5.4, 2.4, 3.6);
      legs.push(hip);
    }
    this.part(body, this.caps(5.2, 5.5), orange, 0, 17.6, 0, 0.82, 1, 1);
    this.part(body, G.cyl, this.m(0xe8edf2), 0, 15.2, 0, 4.45, 1.2, 5.45, false);
    this.part(body, G.cyl, this.m(0xe8edf2), 0, 19.6, 0, 4.45, 1.2, 5.45, false);
    this.part(body, G.box, this.m(0x394456), -5.8, 18.4, 0, 4.4, 11.5, 8.8);
    const coil = this.part(body, G.torus, this.m(0xe7b14b), -8.2, 20.5, 0, 2.6, 2.6, 2.6 * 3, false);
    coil.rotation.y = Math.PI / 2;
    const kazma = this.pivot(body, -8.6, 18, 3.5);
    this.part(kazma, G.cylLo, this.m(0x2b3442), 0, 0, 0, 0.5, 16, 0.5, false);
    this.part(kazma, G.box, this.m(0xb9c4ce), 0, 8, 0, 1, 1.2, 7, false);
    kazma.rotation.x = 0.35;
    const arms = [];
    for (const z of [-6.3, 6.3]) {
      const sh = this.pivot(body, 0.4, 21.6, z);
      this.part(sh, this.caps(1.7, 5.5), orange, 0, -4.4, 0);
      this.part(sh, G.sphLo, dark, 0, -8.8, 0, 1.9);
      arms.push(sh);
    }
    this.part(body, G.sph, this.m(0xf1c9a5), 0.8, 27.4, 0, 3.9);
    this.part(body, G.hemi, this.m(0xe8392b), 0.4, 28, 0, 4.5, 4.3, 4.5);
    this.part(body, G.box, this.mb(0xffe27a), 4.6, 29.2, 0, 1.2, 1.6, 2.2, false);
    const mound = this.part(group, G.hemi, this.m(0xfbfdff), 0, -1.5, 0, 15, 9, 15, false);
    mound.visible = false;
    return { group, body, legs, arms, kazma, mound };
  }

  buildWolf() {
    const G = this.geo;
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);
    const grey = this.m(0x8c949d);
    const dgrey = this.m(0x5d646d);
    const legs = [];
    for (const [lx, lz] of [[5.2, 2.6], [5.2, -2.6], [-5.2, 2.6], [-5.2, -2.6]]) {
      const hp = this.pivot(body, lx, 8.5, lz);
      this.part(hp, G.cylLo, dgrey, 0, -4.2, 0, 1.1, 8.4, 1.1);
      legs.push(hp);
    }
    const torso = this.part(body, this.caps(4, 10), grey, 0, 10.5, 0);
    torso.rotation.z = Math.PI / 2;
    const back = this.part(body, this.caps(2, 9), dgrey, -0.5, 13.4, 0, 1, 1, 1, false);
    back.rotation.z = Math.PI / 2;
    this.part(body, G.sph, grey, 10, 12.6, 0, 3.9, 3.6, 3.5);
    this.part(body, G.box, this.m(0xb1b8bf), 14.2, 11.6, 0, 4.4, 2.6, 2.8);
    this.part(body, G.sphLo, this.mb(0x16181c), 16.5, 12.2, 0, 0.9, 0.9, 0.9, false);
    for (const z of [-1.9, 1.9]) {
      this.part(body, G.cone, dgrey, 9, 16.6, z, 1.2, 2.8, 1.2, false);
      this.part(body, G.sphLo, this.mb(0xffd34d), 12.9, 13.6, z * 0.8, 0.6, 0.6, 0.6, false);
    }
    const tail = this.pivot(body, -10, 11.5, 0);
    this.part(tail, G.cylLo, grey, 0, -4.5, 0, 1.3, 9, 1.3);
    tail.rotation.z = -0.9;
    return { group, body, legs, tail };
  }

  buildBear() {
    const G = this.geo;
    const group = new THREE.Group();
    const body = new THREE.Group();
    group.add(body);
    const brown = this.m(0x6a4a2e);
    const dbrown = this.m(0x4c331f);
    const legs = [];
    for (const [lx, lz] of [[9, 7], [9, -7], [-9, 7], [-9, -7]]) {
      const hp = this.pivot(body, lx, 11, lz);
      this.part(hp, G.cylLo, dbrown, 0, -5.5, 0, 3.3, 11, 3.3);
      legs.push(hp);
    }
    this.part(body, G.sph, brown, 0, 16, 0, 17, 12.5, 12.5);
    this.part(body, G.sph, this.m(0x7a5636), 3, 22, 0, 8, 6, 9, false);
    const head = this.pivot(body, 17, 19.5, 0);
    this.part(head, G.sph, this.m(0x5f412a), 0, 0, 0, 7.4);
    for (const z of [-5, 5]) this.part(head, G.sphLo, dbrown, -2, 6.4, z, 2.6, 2.6, 2.6, false);
    this.part(head, G.box, this.m(0xa17a53), 6.8, -1.4, 0, 6, 5, 6);
    this.part(head, G.sphLo, this.mb(0x1a120c), 10, -0.6, 0, 1.4, 1.4, 1.4, false);
    for (const z of [-3, 3]) this.part(head, G.sphLo, this.mb(0x120c08), 4.8, 2.2, z, 0.9, 0.9, 0.9, false);
    const stars = new THREE.Group();
    stars.position.set(16, 32, 0);
    for (let i = 0; i < 3; i++) this.part(stars, G.octa, this.mb(0xffd34d), Math.cos((i * TAU) / 3) * 9, 0, Math.sin((i * TAU) / 3) * 9, 2.2, 2.2, 2.2, false);
    body.add(stars);
    stars.visible = false;
    return { group, body, legs, head, stars };
  }

  buildBuse(root, B) {
    const G = this.geo;
    const g = new THREE.Group();
    g.position.set(B.x, groundH(B.x, B.y), B.y);
    g.rotation.x = SLOPE_A;
    root.add(g);
    const purple = this.m(0x8e44d8);
    const torso = this.part(g, this.caps(5, 9), purple, -3, 5, 0, 1, 1, 1.15);
    torso.rotation.z = Math.PI / 2;
    for (const z of [-2.7, 2.7]) {
      const leg = this.part(g, this.caps(2, 11), this.m(0x2f3242), 10, 3, z);
      leg.rotation.z = Math.PI / 2;
      this.part(g, G.box, this.m(0x5a3a22), 18.6, 3.4, z, 3, 5, 3.6);
    }
    this.part(g, G.sph, this.m(0xf1c9a5), -13, 5, 0, 3.9);
    const beanie = this.part(g, G.hemi, this.m(0xf5c518), -14, 5.2, 0, 4.4);
    beanie.rotation.z = Math.PI / 2;
    this.part(g, G.sphLo, this.m(0xffffff), -18.8, 5.2, 0, 1.6);
    const arm = this.pivot(g, -6, 6.5, -6.2);
    this.part(arm, this.caps(1.6, 7), this.m(0x7c36c4), 0, 4.8, 0);
    this.part(arm, G.sphLo, this.m(0xf5c518), 0, 9.6, 0, 1.9);
    const rest = this.part(g, this.caps(1.6, 7), this.m(0x7c36c4), -1, 4, 6.4);
    rest.rotation.z = Math.PI / 2;
    const foil = new THREE.MeshPhongMaterial({ color: 0xe9c46a, specular: 0xffffff, shininess: 120 });
    this.keep(foil);
    const blanket = this.part(g, G.box, foil, 1, 7.5, 0, 27, 3, 16);
    blanket.visible = false;
    this.part(g, G.box, this.m(0x2e5e8a), -26, 5, 11, 9, 10, 7);
    const wreck = this.part(g, G.box, this.m(0x3f8f5a, { side: THREE.DoubleSide }), 28, 4, 16, 22, 1.2, 15);
    wreck.rotation.set(0.25, 0.5, 0.18);
    const poleA = this.part(g, G.cylLo, this.m(0x9aa3ae), 22, 6, 10, 0.5, 18, 0.5, false);
    poleA.rotation.z = 1.1;
    // kırmızı SOS yazısı
    const sosTex = this.textTexture('SOS', 320, 112, null, 'rgba(215,38,61,0.85)', '900 104px "Big Shoulders Display", Impact, sans-serif');
    const sx0 = B.x - 44;
    const sx1 = B.x + 28;
    const sy0 = B.y + 45;
    const sy1 = B.y + 70;
    const sosGeo = this.conformGrid(sx0, sx1, sy0, sy1, 12, 4, 1.2, 1, 1);
    const uv = sosGeo.attributes.uv;
    const sp = sosGeo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (sp.getX(i) - sx0) / (sx1 - sx0), 1 - (sp.getZ(i) - sy0) / (sy1 - sy0));
    const sos = new THREE.Mesh(sosGeo, this.keep(new THREE.MeshBasicMaterial({ map: sosTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })));
    root.add(sos);
    const beacon = new THREE.Mesh(G.ring, this.keep(new THREE.MeshBasicMaterial({ color: 0xb26bff, transparent: true, depthWrite: false })));
    beacon.position.set(B.x, groundH(B.x, B.y) + 1, B.y);
    beacon.rotation.x = -Math.PI / 2 + SLOPE_A;
    root.add(beacon);
    const light = new THREE.PointLight(0xc58cff, 0, 120, 0);
    light.position.set(B.x, groundH(B.x, B.y) + 30, B.y);
    root.add(light);
    return { g, arm, blanket, beacon, light };
  }

  buildHeli() {
    const G = this.geo;
    const group = new THREE.Group();
    const red = this.m(0xd62424);
    const body = this.part(group, this.caps(10, 24), red, 0, 0, 0, 1, 1, 0.9);
    body.rotation.z = Math.PI / 2;
    this.part(group, G.box, this.m(0xffffff), -2, -1, 0, 34, 3, 18.6, false);
    const glass = new THREE.MeshPhongMaterial({ color: 0x9ad1f5, specular: 0xffffff, shininess: 80, transparent: true, opacity: 0.9 });
    this.keep(glass);
    this.part(group, G.sph, glass, 15, 2, 0, 9, 8, 8.4);
    const boom = this.part(group, G.cylLo, red, -34, 3, 0, 2.6, 40, 2.6);
    boom.rotation.z = Math.PI / 2;
    this.part(group, G.box, this.m(0xa51818), -54, 9, 0, 7, 14, 1.6);
    for (const z of [-11, 11]) {
      const sk = this.part(group, G.cylLo, this.m(0x3a3f46), 2, -14, z, 0.9, 36, 0.9, false);
      sk.rotation.z = Math.PI / 2;
      this.part(group, G.cylLo, this.m(0x3a3f46), 6, -10, z * 0.8, 0.7, 8, 0.7, false);
      this.part(group, G.cylLo, this.m(0x3a3f46), -6, -10, z * 0.8, 0.7, 8, 0.7, false);
    }
    const rotor = this.pivot(group, 0, 12, 0);
    this.part(rotor, G.cylLo, this.m(0x2a2e35), 0, -1, 0, 2, 4, 2, false);
    this.part(rotor, G.box, this.m(0x23262c), 0, 1, 0, 124, 0.8, 5);
    this.part(rotor, G.box, this.m(0x23262c), 0, 1, 0, 5, 0.8, 124);
    const disc = this.part(rotor, G.disc, this.mb(0x30343c, { transparent: true, opacity: 0.18, depthWrite: false }), 0, 1.2, 0, 62, 1, 62, false);
    disc.castShadow = false;
    const tail = this.pivot(group, -54, 9, 2);
    this.part(tail, G.box, this.m(0x23262c), 0, 0, 0, 1, 18, 1.6, false);
    const rope = new THREE.Line(this.keep(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()])), new THREE.LineBasicMaterial({ color: 0x2a2a2a }));
    rope.visible = false;
    return { group, rotor, tail, rope };
  }

  buildFootprints(root) {
    const im = new THREE.InstancedMesh(this.geo.disc, this.m(0xffffff), 160);
    im.count = 0;
    im.frustumCulled = false;
    im.receiveShadow = true;
    COL.set('#ffffff');
    for (let i = 0; i < 160; i++) im.setColorAt(i, COL);
    root.add(im);
    this.footIM = im;
  }

  buildParticles(root) {
    const mk = (max, additive, size) => {
      const geo = this.keep(new THREE.BufferGeometry());
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(max * 3), 3));
      geo.setAttribute('color', new THREE.BufferAttribute(new Float32Array(max * 3), 3));
      geo.setDrawRange(0, 0);
      const mat = this.keep(new THREE.PointsMaterial({
        size, map: this.dotTex, vertexColors: true, transparent: true, depthWrite: false,
        blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, sizeAttenuation: true,
      }));
      const pts = new THREE.Points(geo, mat);
      pts.frustumCulled = false;
      root.add(pts);
      return pts;
    };
    this.ptsSoft = mk(460, false, 7);
    this.ptsHot = mk(460, true, 4);
  }

  buildSnowfall(root) {
    const N = 1400;
    const geo = this.keep(new THREE.BufferGeometry());
    const pos = new Float32Array(N * 3);
    const off = new Float32Array(N * 4);
    const R = mulberry32(99);
    for (let i = 0; i < N; i++) {
      off[i * 4] = (R() - 0.5) * 900;
      off[i * 4 + 1] = R() * 420;
      off[i * 4 + 2] = -1000 + R() * 1350;
      off[i * 4 + 3] = 0.5 + R() * 0.5;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const mat = this.keep(new THREE.PointsMaterial({ size: 2.6, map: this.dotTex, color: 0xffffff, transparent: true, depthWrite: false, opacity: 0.95 }));
    const pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    root.add(pts);
    this.snowfall = { pts, off, N };
  }

  buildAvalancheObjs(root) {
    const wall = new THREE.InstancedMesh(this.geo.sphLo, this.m(0xfbfdff, { flatShading: true }), 120);
    wall.frustumCulled = false;
    wall.castShadow = true;
    wall.visible = false;
    const mist = new THREE.InstancedMesh(this.geo.sphLo, this.mb(0xf4f8fc, { transparent: true, opacity: 0.55, depthWrite: false }), 70);
    mist.frustumCulled = false;
    mist.visible = false;
    root.add(wall, mist);
    this.aval = { wall, mist, warn: null, safe: [] };
  }

  buildIndicators(root) {
    const ringMat = this.mb(0x2a6ec8, { transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
    this.sinkRing = new THREE.Mesh(this.keep(new THREE.RingGeometry(17, 20.5, 40, 1, 0, 0.01)), ringMat);
    this.sinkRing.visible = false;
    this.sinkVal = -1;
    root.add(this.sinkRing);
    const pts = [];
    for (let i = 0; i <= 64; i++) pts.push(new THREE.Vector3(Math.cos((i / 64) * TAU), 0, Math.sin((i / 64) * TAU)));
    const circGeo = this.keep(new THREE.BufferGeometry().setFromPoints(pts));
    this.bearRings = this.world.bears.map(() => {
      const l = new THREE.Line(circGeo, this.keep(new THREE.LineDashedMaterial({ color: 0xff9628, dashSize: 0.08, gapSize: 0.06, transparent: true })));
      l.computeLineDistances();
      l.visible = false;
      root.add(l);
      return l;
    });
    const lineMat = this.mb(0xe82828, { transparent: true, opacity: 0.7, depthWrite: false });
    this.aimLines = Array.from({ length: 8 }, () => {
      const m = new THREE.Mesh(this.geo.box, lineMat);
      m.visible = false;
      root.add(m);
      return m;
    });
  }

  // ------------------------------------------------------------------ her kare
  syncWorld(g, dt) {
    const w = g.world;
    const fy = this.focusY;
    const near = (y, ahead = 1900, behind = 700) => y > fy - ahead && y < fy + behind;
    this.syncAkin(g);

    w.wolves.forEach((wf, i) => {
      const o = this.wolfObjs[i];
      o.group.visible = near(wf.y);
      if (!o.group.visible) return;
      o.group.position.set(wf.x, groundH(wf.x, wf.y), wf.y);
      o.group.rotation.y = -wf.face;
      const st = Math.sin(wf.anim * 2.2) * 0.7 * Math.min(1, Math.hypot(wf.vx, wf.vy) / 40);
      o.legs[0].rotation.z = st;
      o.legs[3].rotation.z = st;
      o.legs[1].rotation.z = -st;
      o.legs[2].rotation.z = -st;
      o.tail.rotation.z = -0.9 + Math.sin(this.time * 6 + i) * 0.25;
      const crouch = wf.state === 'windup';
      o.body.scale.y = crouch ? 0.78 : 1;
      o.body.rotation.z = crouch ? -0.12 : wf.state === 'lunge' ? 0.08 : 0;
    });

    w.bears.forEach((b, i) => {
      const o = this.bearObjs[i];
      o.group.visible = near(b.y);
      if (!o.group.visible) return;
      o.group.position.set(b.x, groundH(b.x, b.y), b.y);
      o.group.rotation.y = -b.face;
      const sleep = b.state === 'sleep';
      const breath = 1 + Math.sin(this.time * 2) * 0.03;
      o.body.scale.set(sleep ? 1.05 : 1, sleep ? 0.58 * breath : 1, sleep ? 1.15 : 1);
      o.head.rotation.z = sleep ? -0.5 : b.state === 'eat' ? -0.4 + Math.sin(this.time * 10) * 0.15 : b.state === 'windup' ? 0.15 : 0;
      const st = sleep ? 0 : Math.sin(b.anim * 1.6) * 0.6 * Math.min(1, Math.hypot(b.vx, b.vy) / 40);
      o.legs[0].rotation.z = st;
      o.legs[3].rotation.z = st;
      o.legs[1].rotation.z = -st;
      o.legs[2].rotation.z = -st;
      o.body.rotation.z = b.state === 'windup' ? -0.1 : 0;
      o.stars.visible = b.state === 'stunned';
      if (o.stars.visible) o.stars.rotation.y = this.time * 5;
    });

    // derin kar tümsekleri (çığ sonrası eklenenler dahil)
    for (const p of w.snow) {
      if (!this.snowObjs.has(p)) {
        const mesh = this.buildSnowMound(p);
        this.root.add(mesh);
        this.snowObjs.set(p, mesh);
      }
    }

    for (const o of this.campObjs) {
      o.flag.material = this.m(o.c.reached ? 0x2fb36f : 0xff3b30, { side: THREE.DoubleSide });
      o.flag.rotation.y = Math.sin(this.time * 4 + o.c.flagPhase) * 0.35;
    }
    for (const f of [...this.fireObjs, ...this.campObjs.map((c) => c.fire)]) {
      if (!near(f.y, 1400, 500)) continue;
      f.flames.forEach((m, k) => {
        const fl = 1 + 0.2 * Math.sin(this.time * 13 + k * 2 + f.x) + 0.08 * Math.sin(this.time * 29 + k);
        m.scale.y = [16, 12, 7][k] * fl;
        m.position.y = [9, 8, 6][k] * fl;
      });
    }
    for (const [cr, o] of this.crateObjs) {
      if (cr.opened && !o.opened) {
        o.opened = true;
        o.body.material = this.m(0x8f9aa6);
        o.b1.visible = false;
        o.b2.visible = false;
        o.chute.visible = false;
        o.ring.visible = false;
      }
      if (!o.opened) {
        const k = (this.time % 1.4) / 1.4;
        o.ring.scale.setScalar(16 + k * 14);
        o.ring.material.opacity = 0.85 * (1 - k);
      }
    }
    for (const o of this.crevObjs) {
      if (!o.bridge) continue;
      const b = o.c.bridge;
      o.bridge.visible = b.state !== 'gone';
      o.bridge.position.x = b.x + (b.state === 'crack' ? (Math.random() - 0.5) * 1.6 : 0);
      o.bridge.material = this.m(b.state === 'crack' ? 0xd5e3ee : 0xf4f9fd);
    }
    if (this.truckLights) {
      const on = Math.floor(this.time * 4) % 2 === 0;
      this.truckLights[0].visible = on;
      this.truckLights[1].visible = !on;
    }

    this.syncPickups(g);
    this.syncFlares(g);
    this.syncBuse(g);
    this.syncFootprints(g);
    this.syncParticles(g);
    this.syncSnowfall(g, dt);
    this.syncAvalanche(g);
    this.syncIndicators(g);
    this.syncHeli(g);
    this.syncLights(g);
  }

  syncAkin(g) {
    const P = g.P;
    const A = this.akin;
    let x = P.x;
    if (P.temp < 35 && !P.stuck && g.mode === 'play') x += (Math.random() - 0.5) * (35 - P.temp) * 0.3;
    A.group.position.set(x, groundH(x, P.y), P.y);
    A.group.rotation.y = -P.face;
    A.group.scale.setScalar(1);
    A.kazma.visible = P.gear.kazma;
    A.mound.visible = false;
    A.body.position.y = 0;
    A.body.rotation.set(0, 0, 0);
    const blink = P.invuln > 0 && !P.fall && Math.floor(P.invuln * 12) % 2 === 0;
    A.group.visible = !blink;
    if (P.fall) {
      const k = clamp(1 - P.fall.t / 0.9, 0, 1);
      A.group.visible = k > 0;
      A.group.scale.setScalar(Math.max(0.01, k));
      A.body.position.y = -(1 - k) * 26;
      A.group.rotation.y = -P.face + P.fall.t * 6;
      return;
    }
    if (P.stuck) {
      const buried = P.stuck.kind === 'avalanche';
      A.mound.visible = true;
      A.mound.scale.set(buried ? 18 : 13, buried ? 13 : 7, buried ? 18 : 13);
      A.body.position.y = buried ? -22 : -11;
      const fl = Math.sin(this.time * 18);
      A.legs.forEach((l) => (l.rotation.z = 0));
      A.arms[0].rotation.z = 2.5 + fl * 0.5;
      A.arms[1].rotation.z = buried ? 0 : 2.5 - fl * 0.5;
      return;
    }
    const stride = Math.sin(P.walk) * Math.min(1, P.speed / 60);
    A.legs[0].rotation.z = stride * 0.6;
    A.legs[1].rotation.z = -stride * 0.6;
    A.arms[0].rotation.z = -stride * 0.55;
    A.arms[1].rotation.z = stride * 0.55;
    A.body.position.y = Math.abs(stride) * 0.9;
    if (P.onIce && !P.gear.krampon && P.speed > 20) A.body.rotation.z = Math.sin(this.time * 9) * 0.12;
  }

  syncPickups(g) {
    const seen = new Set();
    const items = g.world.pickups;
    for (const it of items) {
      seen.add(it);
      let o = this.pickObjs.get(it);
      if (!o) {
        const gear = it.type === 'krampon' || it.type === 'kazma';
        const sprite = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map: this.iconTexture(it.type, gear ? '#28a0dc' : '#ff7828'), depthWrite: false })));
        sprite.scale.set(22, 22, 1);
        const ring = new THREE.Mesh(this.geo.ring, this.mb(it.drop ? 0xff5040 : gear ? 0x28a0dc : 0xff7828, { transparent: true, opacity: 0.85, depthWrite: false }));
        ring.rotation.x = -Math.PI / 2 + SLOPE_A;
        this.root.add(sprite, ring);
        o = { sprite, ring };
        this.pickObjs.set(it, o);
      }
      const h = groundH(it.x, it.y);
      o.sprite.position.set(it.x, h + 17 + Math.sin(this.time * 3 + it.t) * 2, it.y);
      o.ring.position.set(it.x, h + 0.8, it.y);
      const k = it.drop ? (this.time % 1) : 0;
      o.ring.scale.setScalar(11 + k * 10);
      o.ring.material.opacity = it.drop ? 0.9 * (1 - k) : 0.75;
    }
    for (const [it, o] of this.pickObjs) {
      if (seen.has(it)) continue;
      this.root.remove(o.sprite, o.ring);
      o.sprite.material.dispose();
      this.pickObjs.delete(it);
    }
    // ayıya atılan azık
    const seenB = new Set();
    for (const b of g.baits) {
      seenB.add(b);
      let s = this.baitObjs.get(b);
      if (!s) {
        s = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map: this.iconTexture('food', '#ffb347') })));
        s.scale.set(15, 15, 1);
        this.root.add(s);
        this.baitObjs.set(b, s);
      }
      const fly = clamp(b.t / 0.35, 0, 1);
      const x = lerp(b.sx, b.x, fly);
      const y = lerp(b.sy, b.y, fly);
      s.position.set(x, groundH(x, y) + 8 + Math.sin(fly * Math.PI) * 26, y);
    }
    for (const [b, s] of this.baitObjs) {
      if (seenB.has(b)) continue;
      this.root.remove(s);
      this.baitObjs.delete(b);
    }
  }

  syncFlares(g) {
    const seen = new Set();
    for (const f of g.flares) {
      seen.add(f);
      let o = this.flareObjs.get(f);
      if (!o) {
        const grp = new THREE.Group();
        const stick = this.part(grp, this.geo.cylLo, this.m(0xe0322a), 0, 3, 0, 1.4, 9, 1.4);
        stick.rotation.z = 0.5;
        const glow = new THREE.Sprite(this.keep(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xff4a30, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true })));
        glow.position.set(2.5, 8, 0);
        grp.add(glow);
        this.root.add(grp);
        o = { grp, glow };
        this.flareObjs.set(f, o);
      }
      o.grp.position.set(f.x, groundH(f.x, f.y), f.y);
      const fade = clamp((f.life - f.t) / 1.5, 0, 1);
      o.glow.scale.setScalar((26 + Math.random() * 8) * fade + 0.01);
    }
    for (const [f, o] of this.flareObjs) {
      if (seen.has(f)) continue;
      this.root.remove(o.grp);
      this.flareObjs.delete(f);
    }
  }

  syncBuse(g) {
    const o = this.buseObj;
    const t = this.time;
    o.arm.rotation.x = g.buse.rescued ? 0.9 : Math.sin(t * 5) * 0.7;
    o.blanket.visible = !!g.buse.blanket;
    const k = (t % 1.6) / 1.6;
    o.beacon.visible = !g.buse.rescued;
    o.beacon.scale.setScalar(18 + k * 62);
    o.beacon.material.opacity = 0.85 * (1 - k);
    o.light.intensity = g.buse.rescued ? 0 : 1.2 + Math.sin(t * 3) * 0.6;
  }

  syncFootprints(g) {
    const im = this.footIM;
    const fps = g.footprints;
    const n = Math.min(fps.length, 160);
    const snow = tmpA.set('#f2f6fa');
    const dark = tmpB.set('#5f7fa8');
    for (let i = 0; i < n; i++) {
      const f = fps[fps.length - n + i];
      DUMMY.position.set(f.x, groundH(f.x, f.y) + 0.45, f.y);
      DUMMY.rotation.set(SLOPE_A, -f.a, 0, 'XYZ');
      DUMMY.scale.set(3.4, 1, 2);
      DUMMY.updateMatrix();
      im.setMatrixAt(i, DUMMY.matrix);
      COL.copy(dark).lerp(snow, clamp(f.t / 14, 0, 1) * (f.deep ? 0.7 : 1) + (f.deep ? 0 : 0.35));
      im.setColorAt(i, COL);
    }
    im.count = n;
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }

  syncParticles(g) {
    const soft = this.ptsSoft.geometry;
    const hot = this.ptsHot.geometry;
    const sp = soft.attributes.position.array;
    const sc = soft.attributes.color.array;
    const hp = hot.attributes.position.array;
    const hc = hot.attributes.color.array;
    let ns = 0;
    let nh = 0;
    for (const q of g.particles) {
      const k = q.t / q.life;
      const base = groundH(q.x, q.y);
      if (q.kind === 'spark') {
        if (nh >= 460) continue;
        hp[nh * 3] = q.x;
        hp[nh * 3 + 1] = base + 8 + q.t * 42;
        hp[nh * 3 + 2] = q.y;
        COL.set(q.color || '#ffb347').multiplyScalar(1 - k);
        COL.toArray(hc, nh * 3);
        nh++;
      } else {
        if (ns >= 460) continue;
        let h = base + 4;
        if (q.kind === 'puff') h += q.t * 10;
        else if (q.kind === 'steam') h = base + 26 + q.t * 22;
        else if (q.kind === 'chunk') h += Math.sin(Math.min(1, k) * Math.PI) * 14;
        sp[ns * 3] = q.x;
        sp[ns * 3 + 1] = h;
        sp[ns * 3 + 2] = q.y;
        COL.set(q.color || '#ffffff');
        COL.toArray(sc, ns * 3);
        ns++;
      }
    }
    soft.setDrawRange(0, ns);
    hot.setDrawRange(0, nh);
    soft.attributes.position.needsUpdate = true;
    soft.attributes.color.needsUpdate = true;
    hot.attributes.position.needsUpdate = true;
    hot.attributes.color.needsUpdate = true;
  }

  syncSnowfall(g, dt) {
    const S = this.snowfall;
    const I = g.storm.intensity;
    const wind = (g.storm.dir * g.storm.gust * 240 + 12) * (0.3 + I);
    const p = progressOf(g.P.y);
    const count = Math.floor(S.N * clamp(0.32 + 0.55 * I + (p > 0.46 ? 0.12 : 0), 0, 1));
    const pos = S.pts.geometry.attributes.position.array;
    const off = S.off;
    const fx = this.camX;
    const fy = this.focusY;
    for (let i = 0; i < count; i++) {
      const z = off[i * 4 + 3];
      off[i * 4] += (wind * z + Math.sin(this.time + i) * 8) * dt;
      off[i * 4 + 1] -= (34 + 40 * z) * dt * (1 + I);
      if (off[i * 4 + 1] < 0) off[i * 4 + 1] += 420;
      if (off[i * 4] > 450) off[i * 4] -= 900;
      if (off[i * 4] < -450) off[i * 4] += 900;
      const x = fx + off[i * 4];
      const y = fy + off[i * 4 + 2];
      pos[i * 3] = x;
      pos[i * 3 + 1] = (LEVEL_H - y) * SLOPE + off[i * 4 + 1];
      pos[i * 3 + 2] = y;
    }
    S.pts.geometry.setDrawRange(0, count);
    S.pts.geometry.attributes.position.needsUpdate = true;
    S.pts.material.size = 2.4 + I * 1.4;
  }

  syncAvalanche(g) {
    const A = g.avalanche;
    const av = this.aval;
    if (A !== this.avalRef) {
      this.clearAvalWarn();
      this.avalRef = A;
      if (A) this.buildAvalWarn(g, A);
    }
    if (!A) {
      av.wall.visible = false;
      av.mist.visible = false;
      return;
    }
    const pulse = 0.5 + 0.5 * Math.sin(this.time * 10);
    if (A.phase === 'warn') {
      if (av.warn) {
        av.warn.material.opacity = 0.45 + 0.3 * pulse;
        this.stripeTex.offset.x = -this.time * 0.8;
      }
      for (const s of av.safe) {
        s.zone.material.opacity = 0.3 + 0.25 * pulse;
        s.ring.material.opacity = 0.6 + 0.4 * pulse;
      }
      av.wall.visible = false;
      av.mist.visible = false;
      return;
    }
    this.clearAvalWarn();
    av.wall.visible = true;
    av.mist.visible = true;
    const x1 = Math.max(-10, A.x1);
    const x2 = Math.min(W + 10, A.x2);
    const nW = 120;
    for (let i = 0; i < nW; i++) {
      const row = i % 3;
      const t = Math.floor(i / 3) / (nW / 3 - 1);
      const x = lerp(x1, x2, t) + Math.sin(i * 7.3) * 6;
      const y = A.wallY - row * 38 + Math.sin(this.time * 6 + i) * 6;
      const s = 16 + row * 5 + Math.sin(this.time * 7 + i * 1.7) * 5;
      DUMMY.position.set(x, groundH(x, y) + s * 0.55 + row * 6, y);
      DUMMY.rotation.set(this.time * 3 + i, i, 0);
      DUMMY.scale.setScalar(s);
      DUMMY.updateMatrix();
      av.wall.setMatrixAt(i, DUMMY.matrix);
    }
    av.wall.instanceMatrix.needsUpdate = true;
    for (let i = 0; i < 70; i++) {
      const t = (i % 14) / 13;
      const row = Math.floor(i / 14);
      const x = lerp(x1, x2, t) + Math.sin(i * 3.1) * 10;
      const y = A.wallY - 90 - row * 55;
      const s = 34 + Math.sin(this.time * 2 + i) * 6;
      DUMMY.position.set(x, groundH(x, y) + s * 0.8, y);
      DUMMY.rotation.set(0, 0, 0);
      DUMMY.scale.setScalar(s);
      DUMMY.updateMatrix();
      av.mist.setMatrixAt(i, DUMMY.matrix);
    }
    av.mist.instanceMatrix.needsUpdate = true;
  }

  buildAvalWarn(g, A) {
    const av = this.aval;
    const x1 = Math.max(0, A.x1);
    const x2 = Math.min(W, A.x2);
    const y0 = this.focusY - 1100;
    const y1 = this.focusY + 420;
    const geo = this.conformGrid(x1, x2, y0, y1, 10, 60, 2.2, 60, 60);
    const mat = new THREE.MeshBasicMaterial({ map: this.stripeTex, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    av.warn = new THREE.Mesh(geo, mat);
    av.warnMat = mat;
    this.root.add(av.warn);
    for (const r of g.world.rocks) {
      if (r.r < 22 || r.y < y0 || r.y > y1) continue;
      if (r.x < A.x1 - r.r || r.x > A.x2 + r.r) continue;
      const zg = this.conformGrid(r.x - r.r * 0.95, r.x + r.r * 0.95, r.y, r.y + r.r + 48, 4, 6, 2.6, 1, 1);
      const zone = new THREE.Mesh(zg, new THREE.MeshBasicMaterial({ color: 0x3cd282, transparent: true, opacity: 0.45, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 }));
      const ring = new THREE.Mesh(this.geo.torus, new THREE.MeshBasicMaterial({ color: 0x28be6e, transparent: true, opacity: 0.9 }));
      ring.position.set(r.x, groundH(r.x, r.y) + 4, r.y);
      ring.rotation.x = Math.PI / 2;
      ring.scale.set(r.r + 6, r.r + 6, 28);
      this.root.add(zone, ring);
      av.safe.push({ zone, ring });
    }
  }

  clearAvalWarn() {
    const av = this.aval;
    if (av.warn) {
      this.root.remove(av.warn);
      av.warnMat.dispose();
      av.warn = null;
    }
    for (const s of av.safe) {
      this.root.remove(s.zone, s.ring);
      s.zone.material.dispose();
      s.ring.material.dispose();
    }
    av.safe = [];
  }

  syncIndicators(g) {
    const P = g.P;
    const showSink = P.sink > 0.12 && !P.stuck && !P.fall;
    this.sinkRing.visible = showSink;
    if (showSink) {
      const v = Math.round(P.sink * 40) / 40;
      if (v !== this.sinkVal) {
        this.sinkVal = v;
        this.sinkRing.geometry.dispose();
        this.sinkRing.geometry = new THREE.RingGeometry(17, 20.5, 40, 1, Math.PI / 2, -v * TAU);
        this.keep(this.sinkRing.geometry);
      }
      this.sinkRing.material.color.set(P.sink > 0.7 ? 0xe63c3c : 0x2a6ec8);
      this.sinkRing.position.set(P.x, groundH(P.x, P.y) + 3, P.y);
      this.sinkRing.rotation.x = -Math.PI / 2 + SLOPE_A;
    }
    g.world.bears.forEach((b, i) => {
      const l = this.bearRings[i];
      if (b.state === 'sleep' && b.calm <= 0) {
        const d = Math.hypot(P.x - b.x, P.y - b.y);
        const a = clamp(1 - (d - b.wakeR) / 110, 0, 1) * 0.9;
        l.visible = a > 0.02;
        if (l.visible) {
          l.material.opacity = a;
          l.position.set(b.x, groundH(b.x, b.y) + 2.5, b.y);
          l.rotation.x = SLOPE_A;
          l.scale.setScalar(b.wakeR);
        }
      } else l.visible = false;
    });
    let k = 0;
    const aim = (x, y, dx, dy, len, width) => {
      if (k >= this.aimLines.length) return;
      const m = this.aimLines[k++];
      const mx = x + (dx * len) / 2;
      const my = y + (dy * len) / 2;
      m.visible = true;
      m.position.set(mx, groundH(mx, my) + 2, my);
      m.rotation.set(0, -Math.atan2(dy, dx), 0);
      m.scale.set(len, 1, width);
    };
    for (const wf of g.world.wolves) if (wf.state === 'windup') aim(wf.x, wf.y, wf.ld.x, wf.ld.y, 80, 2.4);
    for (const b of g.world.bears) if (b.state === 'windup') aim(b.x, b.y, b.cd.x, b.cd.y, 330, 7 + Math.sin(this.time * 20) * 2);
    for (; k < this.aimLines.length; k++) this.aimLines[k].visible = false;
  }

  syncHeli(g) {
    const H = this.heli;
    const C = g.cut;
    H.group.visible = !!(C && C.stage >= 2);
    if (!H.group.visible) {
      H.rope.visible = false;
      return;
    }
    const B = g.world.buse;
    const hx = C.heli.x;
    const hy = C.heli.y;
    const alt = Math.max(0, B.y - 8 - hy) * 0.45;
    H.group.position.set(hx, groundH(hx, hy) + 48 + alt, hy);
    H.group.rotation.set(0, -Math.PI / 2 + 0.25, -0.06);
    H.rotor.rotation.y = C.heli.rot;
    H.tail.rotation.z = C.heli.rot * 2;
    if (!H.rope.parent) this.root.add(H.rope);
    H.rope.visible = C.t > 6.5;
    if (H.rope.visible) {
      const a = H.rope.geometry.attributes.position;
      a.setXYZ(0, hx, H.group.position.y - 12, hy);
      a.setXYZ(1, B.x, groundH(B.x, B.y) + 8, B.y);
      a.needsUpdate = true;
    }
  }

  syncLights(g) {
    const fy = this.focusY;
    const cand = [];
    for (const f of g.world.fires) cand.push([f.x, f.y, 1, 0xff9a40]);
    for (const c of g.world.camps) cand.push([c.x, c.y, 1.15, 0xff9a40]);
    for (const f of g.flares) cand.push([f.x, f.y, 2.2 * clamp((f.life - f.t) / 1.5, 0, 1), 0xff3a28]);
    cand.sort((a, b) => Math.abs(a[1] - fy) - Math.abs(b[1] - fy));
    this.lights.forEach((l, i) => {
      const c = cand[i];
      if (!c || Math.abs(c[1] - fy) > 1200) {
        l.intensity = 0;
        return;
      }
      l.position.set(c[0], groundH(c[0], c[1]) + 18, c[1]);
      l.color.setHex(c[3]);
      l.intensity = c[2] * (2.6 + Math.sin(this.time * 11 + i) * 0.35 + Math.sin(this.time * 23) * 0.15);
    });
  }

  // ------------------------------------------------------------------ etiketler
  drawLabels(g) {
    const L = this.labels;
    L.begin();
    const fy = this.focusY;
    const put = (x, y, h, text, cls, op = 1) => {
      const p = this.project(x, groundH(x, y) + h, y);
      if (!p.ok || p.sx < -60 || p.sx > this.cssW + 60 || p.sy < -40 || p.sy > this.cssH + 40) return;
      L.add(p.sx, p.sy, text, cls, op);
    };
    const B = g.world.buse;
    if (Math.abs(B.y - fy) < 1500) put(B.x, B.y, 24, 'BUSE', 'buse');
    for (const c of g.world.camps) if (Math.abs(c.y - fy) < 900) put(c.x, c.y + 24, 6, `KAMP ${c.idx + 1} · ${fmtInt(altitudeOf(c.y))} m`, 'camp');
    for (const wf of g.world.wolves) if (wf.state === 'windup') put(wf.x, wf.y, 26, '!', 'bang');
    for (const b of g.world.bears) {
      if (Math.abs(b.y - fy) > 1200) continue;
      if (b.state === 'windup') put(b.x, b.y, 40, '!!', 'bang');
      else if (b.state === 'wake') put(b.x, b.y, 40, '!', 'bang');
      else if (b.state === 'sleep') put(b.x, b.y, 24 + ((this.time * 8) % 10), 'z z', 'zzz', 0.85);
    }
    for (const f of g.floaters) {
      const k = f.t / 1.3;
      put(f.x, f.y + 20, 34 + k * 26, f.text, 'float', 1 - k * k);
      const el = L.pool[L.n - 1];
      if (el && el._color !== f.color) {
        el.style.color = f.color;
        el._color = f.color;
      }
    }
    L.end();
  }

  // ------------------------------------------------------------------ ekran efektleri
  vignette(ctx, rgb, a) {
    const w = this.cssW;
    const h = this.cssH;
    const g = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.32, w / 2, h / 2, Math.max(w, h) * 0.72);
    g.addColorStop(0, `rgba(${rgb},0)`);
    g.addColorStop(1, `rgba(${rgb},${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
  }

  drawFx(g) {
    const ctx = this.fxCtx;
    const w = this.cssW;
    const h = this.cssH;
    const P = g.P;
    ctx.setTransform(this.fxDpr, 0, 0, this.fxDpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    const pp = this.project(P.x, groundH(P.x, P.y) + 15, P.y);
    const I = g.storm.intensity;
    if (I > 0.02) {
      const gr = ctx.createRadialGradient(pp.sx, pp.sy, 70, pp.sx, pp.sy, Math.max(w, h) * 0.8);
      gr.addColorStop(0, 'rgba(228,236,245,0)');
      gr.addColorStop(0.5, `rgba(228,236,245,${0.22 * I})`);
      gr.addColorStop(1, `rgba(222,231,242,${0.7 * I})`);
      ctx.fillStyle = gr;
      ctx.fillRect(0, 0, w, h);
    }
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
      const yy = this.focusY - 300;
      const a = this.project(Math.max(0, A.x1), groundH(Math.max(0, A.x1), yy), yy).sx;
      const b = this.project(Math.min(W, A.x2), groundH(Math.min(W, A.x2), yy), yy).sx;
      const x1 = clamp(Math.min(a, b), 0, w);
      const x2 = clamp(Math.max(a, b), 0, w);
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

  // ------------------------------------------------------------------ menü: Erciyes
  buildMenu() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#16243a');
    scene.fog = new THREE.Fog('#2a3552', 6000, 12000);
    const R = mulberry32(3917);
    const rings = 46;
    const segs = 96;
    const pos = [];
    const col = [];
    const height = (r, a) => {
      let h = 1150 * Math.pow(Math.max(0, 1 - r), 1.75);
      h += Math.sin(a * 7 + r * 9) * 40 * r * (1 - r) * 4 + Math.sin(a * 17 - r * 23) * 18 * (1 - r);
      if (r < 0.09) h -= (0.09 - r) * 900 * (0.6 + 0.4 * Math.sin(a * 5));
      const sub = Math.exp(-((a - 2.2) ** 2) * 6) * Math.exp(-((r - 0.42) ** 2) * 40) * 260;
      return h + sub;
    };
    const snow = new THREE.Color('#eef4fa');
    const rock = new THREE.Color('#4f5f7a');
    const low = new THREE.Color('#25334c');
    const c = new THREE.Color();
    for (let i = 0; i < rings; i++) {
      for (let s = 0; s < segs; s++) {
        const r = (i / (rings - 1)) ** 1.15;
        const a = (s / segs) * TAU;
        const rr = r * 2400;
        const h = height(r, a);
        pos.push(Math.cos(a) * rr, h, Math.sin(a) * rr);
        const sn = h > 560 + Math.sin(a * 9) * 70 + R() * 50;
        c.copy(sn ? snow : h > 260 ? rock : low);
        col.push(c.r, c.g, c.b);
      }
    }
    const idx = [];
    for (let i = 0; i < rings - 1; i++) {
      for (let s = 0; s < segs; s++) {
        const a = i * segs + s;
        const b = i * segs + ((s + 1) % segs);
        const c2 = (i + 1) * segs + s;
        const d = (i + 1) * segs + ((s + 1) % segs);
        idx.push(a, c2, b, b, c2, d);
      }
    }
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    geo.setIndex(idx);
    geo = geo.toNonIndexed();
    geo.computeVertexNormals();
    const mountain = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }));
    scene.add(mountain);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(9000, 24), new THREE.MeshLambertMaterial({ color: '#1b2638' }));
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -2;
    scene.add(ground);
    const starGeo = new THREE.BufferGeometry();
    const sp = [];
    for (let i = 0; i < 500; i++) {
      const a = R() * TAU;
      const e = 0.12 + R() * 1.3;
      sp.push(Math.cos(a) * Math.cos(e) * 6000, Math.sin(e) * 6000, Math.sin(a) * Math.cos(e) * 6000);
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    const stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 2.2, sizeAttenuation: false, fog: false }));
    scene.add(stars);
    scene.add(new THREE.HemisphereLight(0x9fb4e0, 0x1a2234, 1.6));
    const sun = new THREE.DirectionalLight(0xffb27a, 2.4);
    sun.position.set(-2000, 900, 1200);
    scene.add(sun);
    const bx = Math.cos(1.0) * 2400 * 0.13;
    const bz = Math.sin(1.0) * 2400 * 0.13;
    const bh = height(0.13 ** (1 / 1.15), 1.0) + 20;
    const beacon = new THREE.Sprite(new THREE.SpriteMaterial({ map: this.glowTex, color: 0xd29cff, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    beacon.position.set(bx, bh, bz);
    beacon.scale.set(160, 160, 1);
    scene.add(beacon);
    const cam = new THREE.PerspectiveCamera(42, 1, 10, 20000);
    this.menu = { scene, cam, beacon, peak: new THREE.Vector3(0, 620, 0), bpos: new THREE.Vector3(bx, bh, bz) };
  }

  drawMenu(dt) {
    if (!this.menu) this.buildMenu();
    const M = this.menu;
    M.cam.aspect = this.cssW / this.cssH;
    const a = 0.9 + this.time * 0.04;
    const r = M.cam.aspect < 0.8 ? 5200 : 4300;
    M.cam.position.set(Math.cos(a) * r, 900, Math.sin(a) * r);
    M.cam.lookAt(M.peak.x, M.peak.y - (M.cam.aspect < 0.8 ? 60 : 120), M.peak.z);
    M.cam.updateProjectionMatrix();
    const pulse = 0.6 + 0.4 * Math.sin(this.time * 3);
    M.beacon.scale.setScalar(140 + pulse * 80);
    this.gl.render(M.scene, M.cam);
  }
}
