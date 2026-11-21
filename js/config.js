// Dünya ölçüleri (oyun birimi). Ekran genişliği her zaman W birime oturur.
export const W = 420;
export const LEVEL_H = 16000;
export const START_Y = LEVEL_H - 150;
export const BUSE_Y = 320;

// Erciyes: başlangıç ~2.200 m (Tekir), Buse 3.750 m'de, zirve 3.917 m.
export const ALT_START = 2200;
export const ALT_BUSE = 3750;
export const SUMMIT = 3917;

export const progressOf = (y) => (LEVEL_H - y) / LEVEL_H;
export const yOf = (p) => LEVEL_H * (1 - p);
export const altitudeOf = (y) => ALT_START + ((START_Y - y) / (START_Y - BUSE_Y)) * (ALT_BUSE - ALT_START);
export const yOfAltitude = (a) => START_Y - ((a - ALT_START) / (ALT_BUSE - ALT_START)) * (START_Y - BUSE_Y);

// cold: saniyede kaybedilen vücut ısısı (°C), rüzgâr ve diğer etkenler hariç
export const ZONES = [
  { name: 'Ardıç Eteği', from: 0, cold: 0.014 },
  { name: 'Kayalık Yamaç', from: 0.22, cold: 0.024 },
  { name: 'Çığ Koridoru', from: 0.46, cold: 0.036 },
  { name: 'Buzul Sırtı', from: 0.72, cold: 0.05 },
];

export function zoneIndexAt(y) {
  const p = progressOf(y);
  let i = 0;
  for (let k = 0; k < ZONES.length; k++) if (p >= ZONES[k].from) i = k;
  return i;
}

// buse: Buse'nin durumunun saniyede düşüşü (%), warn: çığ uyarı süresi (sn)
export const DIFFICULTY = {
  kolay: { label: 'Kolay', buse: 0.12, dmg: 0.65, cold: 0.7, hunger: 0.7, warn: 3.6 },
  normal: { label: 'Normal', buse: 0.17, dmg: 1, cold: 1, hunger: 1, warn: 3.0 },
  zor: { label: 'Zor', buse: 0.23, dmg: 1.35, cold: 1.3, hunger: 1.25, warn: 2.4 },
};

export const CONSUMABLES = ['food', 'tea', 'flare', 'med'];
export const GEAR = ['krampon', 'kazma'];

export const ITEM_NAMES = {
  food: 'Azık',
  tea: 'Termos',
  flare: 'Fişek',
  med: 'İlk yardım',
  krampon: 'Krampon',
  kazma: 'Kazma',
};
