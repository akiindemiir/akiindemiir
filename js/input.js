/** Dokunmatik yüzer joystick + klavye. Herhangi bir dokunuş, saplanınca "kazma" sayılır. */
export class Input {
  constructor(area, app, joy, knob) {
    this.area = area;
    this.app = app;
    this.joy = joy;
    this.knob = knob;
    this.R = 54;
    this.pid = null;
    this.bx = 0;
    this.by = 0;
    this.jx = 0;
    this.jy = 0;
    this.jmag = 0;
    this.keys = new Set();
    this.mashes = 0;
    this.onKeyItem = null;
    this.onPause = null;

    area.addEventListener('pointerdown', (e) => this.down(e));
    window.addEventListener('pointermove', (e) => this.move(e), { passive: false });
    window.addEventListener('pointerup', (e) => this.up(e));
    window.addEventListener('pointercancel', (e) => this.up(e));
    window.addEventListener('keydown', (e) => this.key(e, true));
    window.addEventListener('keyup', (e) => this.key(e, false));
    window.addEventListener('blur', () => {
      this.keys.clear();
      this.release();
    });
    area.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  down(e) {
    e.preventDefault();
    this.mashes++;
    if (this.pid !== null) return;
    this.pid = e.pointerId;
    this.bx = e.clientX;
    this.by = e.clientY;
    try {
      this.area.setPointerCapture(e.pointerId);
    } catch {
      /* bazı tarayıcılar desteklemez */
    }
    this.placeJoy();
    this.setKnob(0, 0);
    this.joy.classList.add('on');
  }

  move(e) {
    if (e.pointerId !== this.pid) return;
    e.preventDefault();
    let dx = e.clientX - this.bx;
    let dy = e.clientY - this.by;
    let len = Math.hypot(dx, dy);
    if (len > this.R) {
      const ex = len - this.R;
      this.bx += (dx / len) * ex;
      this.by += (dy / len) * ex;
      dx = e.clientX - this.bx;
      dy = e.clientY - this.by;
      len = this.R;
      this.placeJoy();
    }
    const m = Math.min(len, this.R) / this.R;
    if (m < 0.12) {
      this.jx = this.jy = this.jmag = 0;
    } else {
      this.jx = (dx / (len || 1)) * m;
      this.jy = (dy / (len || 1)) * m;
      this.jmag = m;
    }
    this.setKnob(dx, dy);
  }

  up(e) {
    if (e.pointerId !== this.pid) return;
    this.release();
  }

  release() {
    this.pid = null;
    this.jx = this.jy = this.jmag = 0;
    this.joy.classList.remove('on');
  }

  placeJoy() {
    const r = this.app.getBoundingClientRect();
    this.joy.style.transform = `translate(${this.bx - r.left}px, ${this.by - r.top}px)`;
  }

  setKnob(dx, dy) {
    this.knob.style.transform = `translate(${dx}px, ${dy}px)`;
  }

  vector() {
    const K = this.keys;
    let kx = 0;
    let ky = 0;
    if (K.has('ArrowLeft') || K.has('KeyA')) kx -= 1;
    if (K.has('ArrowRight') || K.has('KeyD')) kx += 1;
    if (K.has('ArrowUp') || K.has('KeyW')) ky -= 1;
    if (K.has('ArrowDown') || K.has('KeyS')) ky += 1;
    if (kx || ky) {
      const l = Math.hypot(kx, ky);
      const m = K.has('ShiftLeft') || K.has('ShiftRight') ? 0.45 : 1;
      return { x: (kx / l) * m, y: (ky / l) * m, mag: m };
    }
    return { x: this.jx, y: this.jy, mag: this.jmag };
  }

  mash() {
    this.mashes++;
  }

  consumeMash() {
    const m = this.mashes;
    this.mashes = 0;
    return m;
  }

  key(e, isDown) {
    if (!isDown) {
      this.keys.delete(e.code);
      return;
    }
    if (e.code === 'Space') {
      if (!e.repeat) this.mashes++;
      e.preventDefault();
    }
    if (/^Digit[1-4]$/.test(e.code) && !e.repeat && this.onKeyItem) this.onKeyItem(Number(e.code.slice(5)) - 1);
    if ((e.code === 'Escape' || e.code === 'KeyP') && !e.repeat && this.onPause) this.onPause();
    if (e.code.startsWith('Arrow')) e.preventDefault();
    this.keys.add(e.code);
  }
}
