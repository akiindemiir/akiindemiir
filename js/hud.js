import { ZONES, START_Y, BUSE_Y, ALT_BUSE, zoneIndexAt, altitudeOf } from './config.js';
import { paintIcon } from './icons.js';
import { fmtInt, fmtTime, clamp } from './util.js';

const $ = (id) => document.getElementById(id);

export class Hud {
  constructor(audio) {
    this.audio = audio;
    this.el = {
      hud: $('hud'), alt: $('altVal'), zone: $('zoneName'), buseBar: $('buseBar'), buseVal: $('buseVal'),
      buseBox: $('buseBox'), time: $('timeVal'), hp: $('hpStat'), hpBar: $('hpBar'), temp: $('tempStat'),
      tempBar: $('tempBar'), tempVal: $('tempVal'), food: $('foodStat'), foodBar: $('foodBar'), chips: $('chips'),
      gearK: $('gearKrampon'), gearZ: $('gearKazma'), progress: $('progress'), radio: $('radio'),
      radioWho: $('radioWho'), radioText: $('radioText'), toasts: $('toasts'), banner: $('banner'),
      bannerTitle: $('bannerTitle'), bannerSub: $('bannerSub'), mash: $('mashBtn'), mashLabel: $('mashLabel'),
      buseMark: $('buseMark'), buseDist: $('buseDist'), foodLabel: $('foodLabel'), controls: $('controls'),
    };
    this.actions = [...document.querySelectorAll('.act')];
    this.actionCounts = new Map(this.actions.map((b) => [b.dataset.item, b.querySelector('.cnt')]));
    for (const b of this.actions) paintIcon(b.querySelector('canvas'), b.dataset.item, 34);
    paintIcon(this.el.gearK.querySelector('canvas'), 'krampon', 18);
    paintIcon(this.el.gearZ.querySelector('canvas'), 'kazma', 18);
    for (const c of document.querySelectorAll('canvas[data-icon]')) paintIcon(c, c.dataset.icon, Number(c.dataset.size || 28));
    this.cache = new Map();
    this.radioQ = [];
    this.radioCur = null;
    this.radioT = 0;
    this.radioGap = 0;
    this.bannerT = 0;
  }

  reset() {
    this.radioQ.length = 0;
    this.radioCur = null;
    this.radioGap = 0.8;
    this.el.radio.classList.remove('on');
    this.el.toasts.textContent = '';
    this.el.banner.classList.remove('on');
    this.bannerT = 0;
    this.cache.clear();
  }

  txt(key, el, value) {
    if (this.cache.get(key) === value) return;
    this.cache.set(key, value);
    el.textContent = value;
  }

  bar(key, el, frac) {
    const v = clamp(frac, 0, 1).toFixed(3);
    if (this.cache.get(key) === v) return;
    this.cache.set(key, v);
    el.style.transform = `scaleX(${v})`;
  }

  flag(key, el, cls, on) {
    const k = key + cls;
    if (this.cache.get(k) === on) return;
    this.cache.set(k, on);
    el.classList.toggle(cls, on);
  }

  update(g, dt) {
    const P = g.P;
    const alt = altitudeOf(P.y);
    this.txt('alt', this.el.alt, fmtInt(clamp(alt, 2200, 3790)));
    this.txt('zone', this.el.zone, ZONES[zoneIndexAt(P.y)].name);
    this.bar('buse', this.el.buseBar, g.buse.hp / 100);
    this.txt('buseVal', this.el.buseVal, `%${Math.ceil(g.buse.hp)}`);
    this.flag('buse', this.el.buseBox, 'low', g.buse.hp < 30);
    this.txt('time', this.el.time, fmtTime(g.t));
    this.bar('hp', this.el.hpBar, P.hp / 100);
    this.flag('hp', this.el.hp, 'low', P.hp < 30);
    this.bar('temp', this.el.tempBar, (P.temp - 28) / 9);
    this.txt('tempVal', this.el.tempVal, `${P.temp.toFixed(1).replace('.', ',')} °C`);
    this.flag('temp', this.el.temp, 'low', P.temp < 35);
    this.flag('temp', this.el.temp, 'crit', P.temp < 32);
    this.bar('food', this.el.foodBar, P.food / 100);
    this.flag('food', this.el.food, 'low', P.food < 25);

    const chips = [];
    if (P.temp < 32) chips.push(['Donma', 'bad']);
    else if (P.temp < 35) chips.push(['Üşüme', 'warn']);
    if (P.food <= 0) chips.push(['Açlık', 'bad']);
    else if (P.food < 25) chips.push(['Acıktın', 'warn']);
    if (P.onIce && !P.gear.krampon) chips.push(['Kaygan', 'warn']);
    if (P.inSnow) chips.push(['Derin kar', 'info']);
    if (P.teaBuff > 0) chips.push(['Sıcak çay', 'good']);
    if (g.warmGlow > 0.4) chips.push(['Isınıyorsun', 'good']);
    if (g.storm.base > 0) chips.push([g.storm.gust > 0.25 ? (g.storm.dir > 0 ? 'Tipi →' : '← Tipi') : 'Tipi', 'info']);
    const ck = chips.map((c) => c.join(':')).join('|');
    if (this.cache.get('chips') !== ck) {
      this.cache.set('chips', ck);
      this.el.chips.replaceChildren(
        ...chips.map(([t, k]) => {
          const s = document.createElement('span');
          s.className = `chip ${k}`;
          s.textContent = t;
          return s;
        }),
      );
    }
    this.flag('gk', this.el.gearK, 'lost', !P.gear.krampon);
    this.flag('gz', this.el.gearZ, 'lost', !P.gear.kazma);

    for (const b of this.actions) {
      const t = b.dataset.item;
      const n = P.inv[t];
      this.txt('cnt' + t, this.actionCounts.get(t), String(n));
      this.flag('act' + t, b, 'empty', n <= 0);
    }
    const throwing = !!g.threatBear();
    this.txt('foodLabel', this.el.foodLabel, throwing ? 'Ayıya at' : 'Azık');
    this.flag('actfood', this.actions[0], 'throw', throwing);

    const prog = clamp((START_Y - P.y) / (START_Y - BUSE_Y), 0, 1).toFixed(3);
    if (this.cache.get('prog') !== prog) {
      this.cache.set('prog', prog);
      this.el.progress.style.setProperty('--p', prog);
    }

    const B = g.world.buse;
    const off = B.y < g.cam.y + 24;
    this.flag('bm', this.el.buseMark, 'on', off && g.mode === 'play');
    if (off) {
      const bx = g.renderer.screenX ? g.renderer.screenX(B.x, B.y) : B.x * g.renderer.s;
      const left = clamp(bx, 40, g.renderer.cssW - 40).toFixed(0);
      if (this.cache.get('bmx') !== left) {
        this.cache.set('bmx', left);
        this.el.buseMark.style.left = `${left}px`;
      }
      this.txt('bmd', this.el.buseDist, `${fmtInt(Math.max(0, ALT_BUSE - alt))} m`);
    }

    const stuck = P.stuck && g.mode === 'play';
    this.flag('mash', this.el.mash, 'on', !!stuck);
    if (stuck) {
      this.el.mash.style.setProperty('--prog', (P.stuck.prog / P.stuck.need).toFixed(3));
      this.txt('mashLabel', this.el.mashLabel, P.stuck.kind === 'snow' ? 'Saplandın' : 'Kar altındasın');
    }

    this.updateRadio(dt);
    if (this.bannerT > 0) {
      this.bannerT -= dt;
      if (this.bannerT <= 0) this.el.banner.classList.remove('on');
    }
  }

  // --------------------------------------------------------- telsiz
  queueRadio(who, text) {
    this.radioQ.push({ who, text });
    if (this.radioQ.length > 4) this.radioQ.splice(0, this.radioQ.length - 4);
  }

  updateRadio(dt) {
    if (this.radioCur) {
      this.radioT += dt;
      const c = this.radioCur;
      const shown = Math.min(c.text.length, Math.floor(this.radioT * 48));
      if (shown !== c.shown) {
        c.shown = shown;
        this.el.radioText.textContent = c.text.slice(0, shown);
      }
      if (this.radioT > c.dur) {
        this.radioCur = null;
        this.el.radio.classList.remove('on');
        this.radioGap = 0.45;
      }
      return;
    }
    if (!this.radioQ.length) return;
    this.radioGap -= dt;
    if (this.radioGap > 0) return;
    const c = this.radioQ.shift();
    c.dur = Math.max(3.4, c.text.length * 0.052 + 1.6);
    c.shown = 0;
    this.radioCur = c;
    this.radioT = 0;
    this.el.radioWho.textContent = c.who;
    this.el.radio.dataset.who = c.who;
    this.el.radioText.textContent = '';
    this.el.radio.classList.add('on');
    this.audio.play('radio');
  }

  // --------------------------------------------------------- bildirimler
  toast(text, kind = 'info') {
    const box = this.el.toasts;
    while (box.children.length >= 3) box.firstChild.remove();
    const d = document.createElement('div');
    d.className = `toast ${kind}`;
    d.textContent = text;
    box.appendChild(d);
    setTimeout(() => d.classList.add('out'), 2300);
    setTimeout(() => d.remove(), 2700);
  }

  banner(title, sub, dur, kind) {
    this.el.bannerTitle.textContent = title;
    this.el.bannerSub.textContent = sub;
    this.el.banner.dataset.kind = kind;
    this.el.banner.classList.remove('on');
    void this.el.banner.offsetWidth;
    this.el.banner.classList.add('on');
    this.bannerT = dur;
  }

  // --------------------------------------------------------- ekranlar
  showScreen(id) {
    for (const s of document.querySelectorAll('.screen')) s.hidden = s.id !== id;
  }

  showHud(on) {
    this.el.hud.hidden = !on;
  }

  showControls(on) {
    this.el.controls.hidden = !on;
  }

  showOver({ title, text, canContinue, eyebrow }) {
    $('overEyebrow').textContent = eyebrow;
    $('overTitle').textContent = title;
    $('overText').textContent = text;
    $('contBtn').hidden = !canContinue;
    this.el.mash.classList.remove('on');
    this.cache.delete('mashon');
    setTimeout(() => this.showScreen('overScreen'), 700);
  }

  showWin({ time, stars, buse, hp, stats, isBest, diff }) {
    $('winStars').dataset.stars = String(stars);
    $('winStars').setAttribute('aria-label', `${stars} yıldız`);
    const rating = ['', 'Zor bir kurtarma', 'Başarılı kurtarma', 'Kusursuz kurtarma'][stars];
    $('winRating').textContent = `${rating} · ${diff}`;
    const rows = [
      ['Süre', fmtTime(time) + (isBest ? ' · rekor' : '')],
      ['Buse’nin durumu', `%${Math.ceil(buse)}`],
      ['Akın’ın canı', `%${Math.max(0, Math.round(hp))}`],
      ['Kaybedilen malzeme', stats.lost],
      ['Saplanma', stats.stuck],
      ['Yarığa düşme', stats.falls],
      ['Atlatılan çığ', stats.avalanches],
      ['Kovulan kurt', stats.wolves],
      ['Atlatılan ayı', stats.bears],
      ['Bayılma', stats.deaths],
    ];
    $('winStats').replaceChildren(
      ...rows.map(([k, v]) => {
        const dt = document.createElement('dt');
        dt.textContent = k;
        const dd = document.createElement('dd');
        dd.textContent = String(v);
        const wrap = document.createElement('div');
        wrap.append(dt, dd);
        return wrap;
      }),
    );
    this.showHud(false);
    this.showScreen('winScreen');
  }
}

