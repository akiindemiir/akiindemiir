import { roundRect } from './util.js';

/** Malzeme simgeleri: hem dünyada hem arayüz düğmelerinde aynı çizim kullanılır. 32 birimlik kutuya göre çizilir. */
export function drawIcon(ctx, type, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  const k = size / 32;
  ctx.scale(k, k);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  switch (type) {
    case 'food': {
      // Kayseri pastırması: çemenli dış kabuk, mermer desenli et
      ctx.rotate(-0.35);
      ctx.fillStyle = '#7a2a1a';
      roundRect(ctx, -12.5, -4.5, 25, 13, 4);
      ctx.fill();
      ctx.fillStyle = '#b8472c';
      roundRect(ctx, -12, -8, 24, 14, 4);
      ctx.fill();
      ctx.fillStyle = '#8c1f1c';
      roundRect(ctx, -9.2, -5.3, 18.4, 8.6, 3);
      ctx.fill();
      ctx.strokeStyle = '#f5dccc';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-6.5, -1.5);
      ctx.quadraticCurveTo(-1, 2, 6.5, -2.2);
      ctx.moveTo(-3, -3.6);
      ctx.lineTo(1.5, -3);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(40,10,5,0.45)';
      ctx.lineWidth = 1.2;
      roundRect(ctx, -12, -8, 24, 14, 4);
      ctx.stroke();
      break;
    }
    case 'tea': {
      // Termos ve buhar
      ctx.strokeStyle = 'rgba(255,255,255,0.9)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(-2.5, -11);
      ctx.quadraticCurveTo(-5, -13.5, -2.5, -15.5);
      ctx.moveTo(2.5, -11);
      ctx.quadraticCurveTo(0, -13.5, 2.5, -15.5);
      ctx.stroke();
      const g = ctx.createLinearGradient(-7, 0, 7, 0);
      g.addColorStop(0, '#dfe6ec');
      g.addColorStop(0.5, '#a9b6c2');
      g.addColorStop(1, '#6c7987');
      ctx.fillStyle = g;
      roundRect(ctx, -7, -6, 14, 21, 4);
      ctx.fill();
      ctx.fillStyle = '#d93a2b';
      roundRect(ctx, -7.5, -10, 15, 6, 2);
      ctx.fill();
      ctx.fillStyle = '#2f3b48';
      ctx.fillRect(-7, 3, 14, 3);
      ctx.strokeStyle = 'rgba(20,30,40,0.5)';
      ctx.lineWidth = 1.1;
      roundRect(ctx, -7, -6, 14, 21, 4);
      ctx.stroke();
      break;
    }
    case 'flare': {
      ctx.rotate(0.65);
      ctx.fillStyle = '#ffd36b';
      ctx.beginPath();
      ctx.moveTo(0, -22);
      ctx.quadraticCurveTo(6, -14, 0, -10);
      ctx.quadraticCurveTo(-6, -14, 0, -22);
      ctx.fill();
      ctx.fillStyle = '#ff7a2e';
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.quadraticCurveTo(3.4, -13, 0, -11);
      ctx.quadraticCurveTo(-3.4, -13, 0, -18);
      ctx.fill();
      ctx.fillStyle = '#e0322a';
      roundRect(ctx, -3.6, -11, 7.2, 22, 2);
      ctx.fill();
      ctx.fillStyle = '#2b2f36';
      ctx.fillRect(-3.6, 5, 7.2, 6);
      ctx.fillStyle = 'rgba(255,255,255,0.5)';
      ctx.fillRect(-2.4, -9, 1.4, 12);
      break;
    }
    case 'med': {
      ctx.strokeStyle = '#c9d1d9';
      ctx.lineWidth = 2;
      roundRect(ctx, -4.5, -13, 9, 5, 1.5);
      ctx.stroke();
      ctx.fillStyle = '#f6f8fa';
      roundRect(ctx, -12, -9, 24, 19, 4);
      ctx.fill();
      ctx.strokeStyle = 'rgba(30,40,50,0.35)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.fillStyle = '#e23b3b';
      ctx.fillRect(-2.6, -6, 5.2, 13);
      ctx.fillRect(-6.5, -2.1, 13, 5.2);
      break;
    }
    case 'krampon': {
      ctx.strokeStyle = '#e8762c';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(-11, -2);
      ctx.lineTo(11, -2);
      ctx.stroke();
      ctx.strokeStyle = '#a9b4bf';
      ctx.lineWidth = 3;
      roundRect(ctx, -8, -12, 16, 24, 6);
      ctx.stroke();
      ctx.fillStyle = '#d7dee5';
      for (const yy of [-8, -1.5, 5, 10]) {
        ctx.beginPath();
        ctx.moveTo(-8, yy - 2.2);
        ctx.lineTo(-14, yy);
        ctx.lineTo(-8, yy + 2.2);
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(8, yy - 2.2);
        ctx.lineTo(14, yy);
        ctx.lineTo(8, yy + 2.2);
        ctx.fill();
      }
      ctx.beginPath();
      ctx.moveTo(-4, -12);
      ctx.lineTo(0, -16);
      ctx.lineTo(4, -12);
      ctx.fill();
      break;
    }
    case 'kazma': {
      ctx.strokeStyle = '#334052';
      ctx.lineWidth = 3.4;
      ctx.beginPath();
      ctx.moveTo(-9, 13);
      ctx.lineTo(5, -9);
      ctx.stroke();
      ctx.strokeStyle = '#e8762c';
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-9, 13);
      ctx.lineTo(-5, 6.5);
      ctx.stroke();
      ctx.strokeStyle = '#b9c4ce';
      ctx.lineWidth = 3.2;
      ctx.beginPath();
      ctx.moveTo(-3, -13);
      ctx.lineTo(5, -9);
      ctx.quadraticCurveTo(11, -6, 14, 0);
      ctx.stroke();
      ctx.lineWidth = 3.8;
      ctx.beginPath();
      ctx.moveTo(-3, -13);
      ctx.lineTo(-7, -15);
      ctx.stroke();
      break;
    }
    default:
      break;
  }
  ctx.restore();
}

/** Arayüz düğmelerindeki küçük tuvallere simge boyar. */
export function paintIcon(canvas, type, cssSize) {
  const dpr = Math.min(3, window.devicePixelRatio || 1);
  canvas.width = Math.round(cssSize * dpr);
  canvas.height = Math.round(cssSize * dpr);
  canvas.style.width = `${cssSize}px`;
  canvas.style.height = `${cssSize}px`;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, cssSize, cssSize);
  drawIcon(ctx, type, cssSize / 2, cssSize / 2, cssSize * 0.92);
}
