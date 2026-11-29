/* Sayım Vakti — simülasyon motoru */
(function () {
'use strict';
var SV = window.SV;
var S = null;

/* ---------- yardımcılar ---------- */
function R(a, b) { return a + Math.random() * (b - a); }
function RI(a, b) { return Math.floor(a + Math.random() * (b - a + 1)); }
function sec(a) { return a[Math.floor(Math.random() * a.length)]; }
function kis(v, a, b) { if (a === undefined) a = 0; if (b === undefined) b = 100; return Math.max(a, Math.min(b, v)); }
function karistir(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
function agirlikliSec(liste, fn) {
  var t = 0, ws = liste.map(function (x) { var v = Math.max(0, fn(x) || 0); t += v; return v; });
  if (t <= 0) return null;
  var r = Math.random() * t;
  for (var i = 0; i < liste.length; i++) { r -= ws[i]; if (r <= 0) return liste[i]; }
  return liste[liste.length - 1];
}
function pad(n) { return (n < 10 ? '0' : '') + n; }
function duz(html) { return String(html || '').replace(/<[^>]+>/g, ''); }
function kacis(s) { return String(s || '').replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
SV.u = { R: R, RI: RI, sec: sec, kis: kis, karistir: karistir, pad: pad, duz: duz, kacis: kacis };

/* Türkçe ad ekleri: ünlü uyumu, kaynaştırma ve sertleşme */
var UNLU = 'aeıioöuüâîû';
function adEk(kelime, tur) {
  var w = String(kelime).trim();
  var son = w.split(/\s+/).pop().toLocaleLowerCase('tr');
  var v = 'e';
  for (var i = son.length - 1; i >= 0; i--) if (UNLU.indexOf(son.charAt(i)) >= 0) { v = son.charAt(i); break; }
  var sh = son.charAt(son.length - 1);
  var unluBiter = UNLU.indexOf(sh) >= 0;
  var kalin = 'aıouâû'.indexOf(v) >= 0, yuv = 'oöuüû'.indexOf(v) >= 0;
  var I = kalin ? (yuv ? 'u' : 'ı') : (yuv ? 'ü' : 'i');
  var A = kalin ? 'a' : 'e';
  var sert = 'fstkçşhp'.indexOf(sh) >= 0;
  var iyelik = /(koğuşu|oğlu)$/.test(son);
  var x;
  switch (tur) {
    case 'gen': x = (unluBiter ? 'n' : '') + I + 'n'; break;
    case 'acc': x = (iyelik ? 'n' : unluBiter ? 'y' : '') + I; break;
    case 'dat': x = (iyelik ? 'n' : unluBiter ? 'y' : '') + A; break;
    case 'loc': x = (iyelik ? 'nd' : sert ? 't' : 'd') + A; break;
    case 'abl': x = (iyelik ? 'nd' : sert ? 't' : 'd') + A + 'n'; break;
    case 'ins': x = (unluBiter ? 'y' : '') + 'l' + A; break;
    default: return w;
  }
  return w + '’' + x;
}
SV.ek = adEk;
var EK_TUR = { 'nın': 'gen', 'nin': 'gen', 'nun': 'gen', 'nün': 'gen', 'ın': 'gen', 'in': 'gen', 'un': 'gen', 'ün': 'gen',
  'yı': 'acc', 'yi': 'acc', 'yu': 'acc', 'yü': 'acc', 'ı': 'acc', 'i': 'acc', 'u': 'acc', 'ü': 'acc',
  'ya': 'dat', 'ye': 'dat', 'a': 'dat', 'e': 'dat', 'nda': 'loc', 'nde': 'loc', 'da': 'loc', 'de': 'loc', 'ta': 'loc', 'te': 'loc',
  'ndan': 'abl', 'nden': 'abl', 'dan': 'abl', 'den': 'abl', 'tan': 'abl', 'ten': 'abl', 'yla': 'ins', 'yle': 'ins', 'la': 'ins', 'le': 'ins' };

SV.para = function (n) {
  var s = Math.round(Math.abs(n)).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return (n < 0 ? '−' : '') + s + ' ₺';
};

/* ---------- takvim ---------- */
SV.GUNLER = ['Pazar', 'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi'];
SV.AYLAR = ['Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran', 'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık'];
SV.tarih = function (g) { var d = new Date(2026, 10, 23); d.setDate(d.getDate() + g - 1); return d; };
SV.tarihYazi = function (g, kisa) { var d = SV.tarih(g); return d.getDate() + ' ' + SV.AYLAR[d.getMonth()] + (kisa ? '' : ' ' + d.getFullYear()) + ' ' + SV.GUNLER[d.getDay()]; };
SV.haftaGunu = function (g) { return SV.tarih(g).getDay(); };
SV.saat = function () {
  if (!S) return '07:30';
  var dk = 8 * 60 + 30 + S.epKul * 100;
  if (dk > 19 * 60) dk = 19 * 60;
  return pad(Math.floor(dk / 60)) + ':' + pad(dk % 60);
};
SV.gorusBugun = function (g) {
  if (!S) return [];
  var w = SV.haftaGunu(g || S.gun);
  if (w === 6) return SV.BLOK_ID.slice();
  return SV.BLOK_ID.filter(function (id) { return S.bloklar[id].gorus === w; });
};

/* ---------- erişim ---------- */
SV.durum = function () { return S; };
function rutbe() { return SV.ROLLER[S.oyuncu.rol].rutbe; }
SV.rutbe = rutbe;
function mahkum(id) { for (var i = 0; i < S.mahkumlar.length; i++) if (S.mahkumlar[i].id === id) return S.mahkumlar[i]; return null; }
function personel(id) { for (var i = 0; i < S.personel.length; i++) if (S.personel[i].id === id) return S.personel[i]; return null; }
SV.mahkum = mahkum; SV.personelBul = personel;
SV.KANCA = SV.KANCA || { yeniOyun: [], gunBasi: [], gunSonu: [] };
function kanca(ad) { var a = [].slice.call(arguments, 1); (SV.KANCA[ad] || []).forEach(function (f) { f.apply(null, a); }); }
function kapsamBloklari() { return S.oyuncu.rol === 'memur' ? [S.oyuncu.blok] : SV.BLOK_ID.slice(); }
SV.kapsamBloklari = kapsamBloklari;
function kapsamda(id) { return kapsamBloklari().indexOf(id) >= 0; }
SV.kapsamda = kapsamda;
function blokMahkumlari(id) { return S.mahkumlar.filter(function (m) { return m.aktif && m.blok === id; }); }
SV.blokMahkumlari = blokMahkumlari;
function ortGer() { var t = 0; SV.BLOK_ID.forEach(function (id) { t += S.bloklar[id].ger; }); return t / SV.BLOK_ID.length; }
SV.ortGer = ortGer;
function toplamMevcut() { var t = 0; SV.BLOK_ID.forEach(function (id) { t += S.bloklar[id].mevcut; }); return t; }
SV.toplamMevcut = toplamMevcut;
function amir() { var r = SV.ROLLER[S.oyuncu.rol].amir; return r ? Object.assign({ rol: r }, SV.AMIRLER[r]) : null; }
SV.amir = amir;
function yozlasmis() { return S.personel.filter(function (p) { return !p.ayrildi && p.durustluk < 35; })[0] || null; }
SV.yozlasmis = yozlasmis;
function blokKomplolari(id) { return Object.keys(S.komplo).map(function (k) { return S.komplo[k]; }).filter(function (p) { return p.aktif && p.blok === id; }); }
SV.blokKomplolari = blokKomplolari;
function programAktif(pid, blok) { return S.programlar.some(function (p) { return p.id === pid && (!blok || p.blok === blok); }); }

function log(kaynak, metin, tur) {
  S.log.unshift({ g: S.gun, s: SV.saat(), k: kaynak, m: duz(metin), t: tur || '' });
  if (S.log.length > 200) S.log.length = 200;
}
SV.log = function (k, m, t) { log(k, m, t); };

/* ---------- oluşturma ---------- */
var HIKAYE = {
  adli: ['İnşaat işçisiydi. Bir alacak kavgası hayatını değiştirdi.', 'Üniversiteyi bıraktı; kumar borcu onu suça itti.', 'Üç çocuk babası. Ailesi her hafta görüşe gelir.', 'Sokakta büyüdü. Koğuş ona tanıdık bir yer.', 'Kamyon şoförü. Tahliyesine sayılı aylar kaldı ve bunu herkese söylüyor.', 'Mahalle kahvesinde çıkan bir kavganın sonu. Pişman olduğunu söylüyor.'],
  tutuklu: ['İlk kez içeride. Avukatının ne zaman geleceğini her sabah soruyor.', 'İşyerine yapılan baskında gözaltına alındı. Masum olduğunu söylüyor.', 'Duruşması iki kez ertelendi. Sabrı tükeniyor.', 'Ailesinin tek geçim kaynağıydı. Evden haber alamıyor.'],
  organize: ['{cete} için tahsilat yapıyordu.', '{cete} adına uyuşturucu sevkiyatı yaparken yakalandı.', '{cete} içinde “sessiz adam” olarak bilinir.', 'Liderine sadakatiyle tanınır; {cete} için hapis yatmayı onur sayıyor.'],
  teror: ['{cete} adına faaliyetten yargılandı; ifade vermeyi reddediyor.', '{cete} içindeki rütbesi bilinmiyor; koğuşta herkes ona danışıyor.', 'Üniversitede {cete} çevresine katıldı. Ailesi onu geri kazanmak için uğraşıyor.', '{cete} adına yaptığı eylemden pişman olmadığını açıkça söylüyor.'],
  tehlikeli: ['Duruşmada hakime saldırdığı için yüksek güvenlik bloğunda.', 'Önceki kurumunda bir mahkumu ağır yaraladı.', 'Hiç ziyaretçisi yok. Günlerini şınav çekerek geçiriyor.'],
  koruma: ['Davasında tanıklık yaptı; eski arkadaşları onu arıyor.', 'Hükümlü olduğu suç nedeniyle diğer koğuşlarda can güvenliği yok.', 'Eski bir zabıta memuru. Rüşvetten hüküm giydi, eski “müşterileri” içeride.']
};

function yeniMahkum(t) {
  var m = {
    id: 'M' + (S.seq++), no: '2026/' + RI(1000, 9999), aktif: true, ad: '', lakap: '', yas: 30, grup: 'adli', cete: null, blok: 'A', statu: 'Hükümlü',
    suc: '', tck: '', ceza: '', kalan: '', ozellik: [], risk: 50, iyiHal: 55, guven: 0, saygi: 30, saglik: RI(62, 95), ruh: RI(40, 70),
    hikaye: '', bilgi: [], gecmis: [], hucre: 0, cikis: null
  };
  Object.keys(t).forEach(function (k) { m[k] = t[k]; });
  m.ozellik = (m.ozellik || []).slice();
  m.lider = m.ozellik.indexOf('Lider') >= 0;
  return m;
}
function rastgeleMahkum(grup, blok) {
  var ad;
  do { ad = sec(SV.ADLAR) + ' ' + sec(SV.SOYADLAR); } while (S.mahkumlar.some(function (x) { return x.ad === ad; }));
  var s = sec(SV.SUC_SABLON[grup]);
  var ceza, kalan, statu = grup === 'tutuklu' ? 'Tutuklu' : 'Hükümlü';
  if (grup === 'tutuklu') { ceza = 'Yargılaması sürüyor'; kalan = 'Duruşma: ' + RI(1, 10) + ' hafta sonra'; }
  else if (s[2][0] === 'AM') { ceza = 'Ağırlaştırılmış müebbet'; kalan = 'Ömür boyu'; }
  else { var y = RI(s[2][0], s[2][1]); ceza = y + ' yıl' + (Math.random() < 0.4 ? ' ' + RI(1, 11) + ' ay' : ''); kalan = Math.max(1, Math.round(y * R(0.25, 0.8))) + ' yıl'; }
  var cete = grup === 'organize' ? sec(['kuzgun', 'akrep', 'liman']) : grup === 'teror' ? sec(['kizil', 'sancak', 'golge']) : null;
  var riskBaz = { adli: 40, tutuklu: 36, organize: 60, teror: 62, tehlikeli: 80, koruma: 25 }[grup];
  var hk = sec(HIKAYE[grup]).replace('{cete}', cete ? SV.CETELER[cete].ad : '');
  return yeniMahkum({ ad: ad, yas: RI(20, 62), grup: grup, blok: blok, statu: statu, suc: s[0], tck: s[1], ceza: ceza, kalan: kalan,
    ozellik: karistir(SV.OZELLIK_HAVUZ[grup]).slice(0, RI(1, 2)), cete: cete, risk: kis(riskBaz + RI(-10, 12)), iyiHal: RI(35, 75),
    guven: RI(-10, 10), saygi: RI(15, 40), hikaye: hk });
}
function yeniDonem() { return { bas: S ? S.gun : 1, yakalama: 0, firar: 0, saldiri: 0, olum: 0, isyan: 0, disiplinUsul: 0, programTamam: 0 }; }

SV.yeniOyun = function (ad, rolId, blokId) {
  S = {
    v: 1, seq: 1,
    oyuncu: { ad: kacis(ad || 'Deniz Yılmaz').slice(0, 40), rol: rolId, blok: rolId === 'memur' ? (blokId || 'B') : null, donemGun: 1, donemNo: 1, uzatma: false, ilkRol: rolId },
    gun: 1, ep: 0, epKul: 0, faz: 'sabah',
    k: { guv: 54, duz: 56, pm: 58, hukuk: 60, islah: 36, sicil: 50, butce: 900000 },
    bloklar: {}, mahkumlar: [], personel: [],
    pol: { arama: 'rutin', sohbet: '5', etkinlik: 'normal', kantin: 'standart', havalandirma: 'ortak', telefon: 'standart' },
    polGun: {}, don: {}, programlar: [], komplo: {}, dilekceler: [], disiplin: [], telefonlar: [], talepler: [], planli: [],
    kriz: null, kuyruk: [], bugun: { olay: 0, bayrak: {} }, bayrak: {}, log: [],
    ist: { yakalama: 0, firar: 0, olum: 0, saldiri: 0, isyan: 0, disiplinUsul: 0, programTamam: 0, adliBilisim: 0, olay: 0, dilekce: 0, gun: 0 },
    donem: null, cd: {}, tatbikat: 0, denetimler: [], nobetElle: false, bitti: null, rozetler: []
  };
  S.donem = yeniDonem();
  SV.BLOKLAR.forEach(function (b) {
    S.bloklar[b.id] = { id: b.id, ad: b.ad, alt: b.alt, grup: b.grup, kap: b.kap, mevcut: b.mevcut, ger: b.ger, kac: b.kac, ist: b.ist, gorus: b.gorus, oda: b.oda, yuksek: 0 };
  });
  SV.KILIT_MAHKUMLAR.forEach(function (t) { S.mahkumlar.push(yeniMahkum(JSON.parse(JSON.stringify(t)))); });
  var dag = { A: ['adli', 4], B: ['tutuklu', 3], C: ['organize', 2], D: ['teror', 2], E: ['tehlikeli', 2], K: ['koruma', 3] };
  Object.keys(dag).forEach(function (id) { for (var i = 0; i < dag[id][1]; i++) S.mahkumlar.push(rastgeleMahkum(dag[id][0], id)); });

  S.personel = SV.PERSONEL.map(function (p) {
    return { id: 'P' + (S.seq++), ad: p.ad, deneyim: p.deneyim, ozellik: p.ozellik, kadin: !!p.kadin, gorev: p.gorev, izinli: false,
      yor: RI(10, 45), moral: RI(52, 76), durustluk: RI(55, 95), guven: RI(10, 30), izinGun: 0, egitim: 0, supheli: false, ayrildi: false };
  });
  var yoz = sec(S.personel.filter(function (p) { return !p.kadin && p.deneyim > 3; }));
  yoz.durustluk = RI(12, 24);

  var idBul = function (ad) { var m = S.mahkumlar.filter(function (x) { return x.ad === ad; })[0]; return m ? m.id : null; };
  var K = function (id, ad, blok, lider, il) { return { id: id, ad: ad, blok: blok, lider: idBul(lider), ilerleme: il, aktif: true, bilgi: 0, bekle: 0 }; };
  S.komplo = {
    firar: K('firar', 'Firar Hazırlığı', 'E', 'Bayram Ateş', 14),
    cete: K('cete', 'Çeteler Arası Hesaplaşma', 'C', 'Tayfun Demirel', 18),
    aclik: K('aclik', 'Açlık Grevi Hazırlığı', 'D', 'Deniz Erkol', 10),
    rusvet: K('rusvet', 'İçerideki Bağlantı: Rüşvet Ağı', 'C', 'Cemil Kuzgunoğlu', 12),
    radikal: K('radikal', 'Radikalleştirme Faaliyeti', 'D', 'Hamza Çetiner', 10),
    kodlu: K('kodlu', 'Kodlu Haberleşme Hattı', 'D', 'Necati Ulu', 6)
  };
  for (var i = 0; i < 3; i++) dilekceUret();
  kanca('yeniOyun', S);
  log('Kontrol Merkezi', 'Vardiya devir teslimi yapıldı. Kurum mevcudu ' + toplamMevcut() + ', kapasite ' + kapasite() + '.');
  return S;
};
function kapasite() { var t = 0; SV.BLOK_ID.forEach(function (id) { t += S.bloklar[id].kap; }); return t; }
SV.kapasite = kapasite;

/* ---------- personel ve nöbet ---------- */
var VARDIYA = { '24': { kap: 1, yor: 1, moral: 0, gider: 0 }, '12': { kap: 0.93, yor: 0.8, moral: 0.3, gider: 1500 }, '8': { kap: 0.86, yor: 0.6, moral: 0.6, gider: 3000 } };
SV.VARDIYA = VARDIYA;
function vd() { return VARDIYA[(S && S.pol.vardiya) || '24'] || VARDIYA['24']; }
function etkinlik(p) {
  return vd().kap * (0.75 + Math.min(p.deneyim, 15) / 60) * (1 - Math.max(0, p.yor - 60) / 80) * (p.moral < 30 ? 0.8 : 1);
}
SV.etkinlik = etkinlik;
function kapsama(id) {
  var yer = SV.NOBET.filter(function (n) { return n.id === id; })[0];
  var gerek = yer ? yer.gerek : 1, t = 0;
  S.personel.forEach(function (p) { if (!p.ayrildi && !p.izinli && p.gorev === id && !(p.egitim > S.gun)) t += etkinlik(p); });
  if (S.oyuncu.rol === 'memur' && S.oyuncu.blok === id) t += 1;
  return t / gerek;
}
SV.kapsama = kapsama;
function calisabilir(p) { return !p.ayrildi && !(p.egitim > S.gun); }

function otoNobet() {
  var slotlar = ['E', 'E', 'A', 'A', 'C', 'D', 'giris', 'kontrol', 'B', 'gorus', 'K', 'revir'];
  if (S.oyuncu.rol === 'memur') { var i = slotlar.indexOf(S.oyuncu.blok); if (i >= 0) slotlar.splice(i, 1); }
  var hazir = S.personel.filter(calisabilir);
  hazir.forEach(function (p) { p.gorev = null; p.izinli = false; });
  var sirali = hazir.slice().sort(function (a, b) { return b.yor - a.yor; });
  var fazla = hazir.length - slotlar.length;
  var calisan = [];
  sirali.forEach(function (p) {
    if (p.izinGun === S.gun || p.yor >= 82 || (fazla > 0 && p.yor >= 35)) { p.izinli = true; if (fazla > 0) fazla--; }
    else calisan.push(p);
  });
  calisan.sort(function (a, b) { return a.yor - b.yor; });
  slotlar.forEach(function (yer) {
    if (!calisan.length) return;
    var idx = 0;
    if (yer === 'giris' || yer === 'gorus') { var k = calisan.findIndex(function (p) { return p.kadin; }); if (k >= 0) idx = k; }
    else if (yer === 'E') { var e = calisan.findIndex(function (p) { return p.deneyim >= 8; }); if (e >= 0) idx = e; }
    else { var n = calisan.findIndex(function (p) { return !p.kadin; }); if (n >= 0) idx = n; }
    calisan[idx].gorev = yer;
    calisan.splice(idx, 1);
  });
  calisan.forEach(function (p) { p.izinli = true; });
}
SV.otoNobet = function () { otoNobet(); S.nobetElle = false; };
SV.nobetAta = function (pid, yer) {
  var p = personel(pid); if (!p || !calisabilir(p)) return;
  if (yer === 'izin') { p.gorev = null; p.izinli = true; }
  else { p.gorev = yer; p.izinli = false; }
  S.nobetElle = true;
};

/* ---------- şablon ---------- */
function sablon(str, c) {
  if (!str) return '';
  c = c || {};
  return String(str).replace(/\{(\w+)(?:\.(\w+))?\}(?:’(ndan|nden|nın|nin|nun|nün|yla|yle|dan|den|tan|ten|nda|nde|ın|in|un|ün|yı|yi|yu|yü|ya|ye|da|de|ta|te|la|le|ı|i|u|ü|a|e)(?![a-zçğıöşü]))?/g, function (t, a, b, e) {
    var r = sablonParca(t, a, b, c);
    if (!e || r === t) return r;
    var kalin = /^<b>(.*)<\/b>$/.exec(r);
    if (kalin) return '<b>' + adEk(kalin[1], EK_TUR[e]) + '</b>';
    return adEk(r, EK_TUR[e]);
  });
}
function sablonParca(t, a, b, c) {
  {
    if (a === 'm' || a === 'm2') {
      var m = c[a]; if (!m) return 'mahkum';
      if (!b) return '<b>' + m.ad + '</b>';
      if (b === 'ad') return m.ad;
      if (b === 'kisa') return m.ad.split(' ')[0];
      if (b === 'lakap') return m.lakap || m.ad.split(' ')[0];
      if (b === 'cete') return m.cete ? SV.CETELER[m.cete].ad : 'çevresi';
      if (b === 'suc') return m.suc.toLowerCase();
      if (b === 'blok') return S.bloklar[m.blok].ad;
      return t;
    }
    if (a === 'p') return c.p ? '<b>' + c.p.ad + '</b>' : 'nöbetçi memur';
    if (a === 'blok') return c.b ? c.b.ad : 'kurum';
    if (a === 'saat') return SV.saat();
    if (a === 'amir') { var am = amir(); return am ? am.unvan + ' ' + am.ad : 'Cumhuriyet Başsavcısı'; }
    if (a === 'mudur') return S.oyuncu.rol === 'mudur' ? 'siz' : 'Müdür ' + SV.AMIRLER.mudur.ad;
    if (a === 'oyuncu') return S.oyuncu.ad;
    if (a === 'rol') return SV.ROLLER[S.oyuncu.rol].ad;
    if (a === 'kurum') return SV.KURUM.ad;
    if (a === 'aclik' && S.kriz) return String(S.kriz.gun);
    return t;
  }
}
SV.sablon = sablon;

/* ---------- etkiler ---------- */
var ETIKET = { guv: 'Güvenlik', duz: 'Düzen', pm: 'Personel Morali', hukuk: 'Hukuka Uygunluk', islah: 'Islah', sicil: 'Sicil' };
SV.ETIKET = ETIKET;
function etkiUygula(ef, c) {
  var d = [];
  c = c || {};
  if (!ef) return d;
  ['guv', 'duz', 'pm', 'hukuk', 'islah', 'sicil'].forEach(function (k) {
    if (ef[k]) { var o = S.k[k]; S.k[k] = kis(S.k[k] + ef[k]); var v = S.k[k] - o; if (Math.abs(v) >= 0.5) d.push({ e: ETIKET[k], v: v }); }
  });
  if (ef.butce) { S.k.butce += ef.butce; d.push({ e: 'Bütçe', v: ef.butce, para: true }); }
  var b = c.b || (c.blok ? S.bloklar[c.blok] : null);
  if (b) {
    if (ef.ger) { var og = b.ger; b.ger = kis(b.ger + ef.ger); d.push({ e: b.ad + ' gerilimi', v: b.ger - og, ters: true }); }
    if (ef.kac) { b.kac = kis(b.kac + ef.kac); d.push({ e: b.ad + ' kaçak eşya', v: ef.kac, ters: true, nitel: true }); }
    if (ef.ist) { var oi = b.ist; b.ist = kis(b.ist + ef.ist); d.push({ e: b.ad + ' istihbaratı', v: b.ist - oi }); }
  }
  if (ef.gerB) Object.keys(ef.gerB).forEach(function (id) { var bb = S.bloklar[id]; var o = bb.ger; bb.ger = kis(bb.ger + ef.gerB[id]); d.push({ e: bb.ad + ' gerilimi', v: bb.ger - o, ters: true }); });
  if (ef.istB) Object.keys(ef.istB).forEach(function (id) { var bb = S.bloklar[id]; var o = bb.ist; bb.ist = kis(bb.ist + ef.istB[id]); d.push({ e: bb.ad + ' istihbaratı', v: bb.ist - o }); });
  if (ef.gerHepsi) { SV.BLOK_ID.forEach(function (id) { S.bloklar[id].ger = kis(S.bloklar[id].ger + ef.gerHepsi); }); d.push({ e: 'Tüm bloklarda gerilim', v: ef.gerHepsi, ters: true }); }
  if (ef.istHepsi) { SV.BLOK_ID.forEach(function (id) { S.bloklar[id].ist = kis(S.bloklar[id].ist + ef.istHepsi); }); d.push({ e: 'Tüm bloklarda istihbarat', v: ef.istHepsi }); }
  if (ef.kacB) Object.keys(ef.kacB).forEach(function (id) { var bb = S.bloklar[id]; bb.kac = kis(bb.kac + ef.kacB[id]); d.push({ e: bb.ad + ' kaçak eşya', v: ef.kacB[id], ters: true, nitel: true }); });
  if (ef.kacHepsi) { SV.BLOK_ID.forEach(function (id) { S.bloklar[id].kac = kis(S.bloklar[id].kac + ef.kacHepsi); }); d.push({ e: 'Kurumda kaçak eşya', v: ef.kacHepsi, ters: true, nitel: true }); }
  if (ef.rel) Object.keys(ef.rel).forEach(function (key) {
    var m = c[key]; if (!m || !ef.rel[key]) return;
    var g = ef.rel[key][0] || 0, s = ef.rel[key][1] || 0;
    if (g > 0 && S.oyuncu.rol === 'memur' && m.blok === S.oyuncu.blok) g = g * 1.5;
    var og2 = m.guven; m.guven = kis(m.guven + g, -100, 100);
    var os = m.saygi; m.saygi = kis(m.saygi + s);
    if (Math.round(m.guven - og2)) d.push({ e: m.ad + ' · güven', v: m.guven - og2 });
    if (Math.round(m.saygi - os)) d.push({ e: m.ad + ' · saygı', v: m.saygi - os });
  });
  if (ef.relGrup) Object.keys(ef.relGrup).forEach(function (g) {
    S.mahkumlar.forEach(function (m) { if (m.aktif && m.grup === g) m.guven = kis(m.guven + ef.relGrup[g], -100, 100); });
    d.push({ e: SV.GRUPLAR[g].uzun + ' · güven', v: ef.relGrup[g] });
  });
  ['saglik', 'ruh', 'iyiHal'].forEach(function (alan) {
    if (ef[alan]) Object.keys(ef[alan]).forEach(function (key) {
      var m = c[key]; if (!m) return; var o = m[alan]; m[alan] = kis(m[alan] + ef[alan][key]);
      var et = { saglik: 'sağlık', ruh: 'ruh hali', iyiHal: 'iyi hal' }[alan];
      if (Math.round(m[alan] - o)) d.push({ e: m.ad + ' · ' + et, v: m[alan] - o });
    });
  });
  if (ef.ozSil) Object.keys(ef.ozSil).forEach(function (key) { var m = c[key]; if (m) { var i = m.ozellik.indexOf(ef.ozSil[key]); if (i >= 0) { m.ozellik.splice(i, 1); d.push({ e: m.ad + ' · “' + ef.ozSil[key] + '” kalktı', v: 0, bilgi: true }); } } });
  if (ef.ozEkle) Object.keys(ef.ozEkle).forEach(function (key) { var m = c[key]; if (m && m.ozellik.indexOf(ef.ozEkle[key]) < 0) { m.ozellik.push(ef.ozEkle[key]); d.push({ e: m.ad + ' · “' + ef.ozEkle[key] + '”', v: 0, bilgi: true }); } });
  if (ef.disiplin) Object.keys(ef.disiplin).forEach(function (key) { var m = c[key]; if (m && dosyaAc(m, ef.disiplin[key])) d.push({ e: 'Disiplin dosyası: ' + m.ad, v: 0, bilgi: true }); });
  if (ef.hucre) Object.keys(ef.hucre).forEach(function (key) { var m = c[key]; if (m) m.hucre = S.gun + ef.hucre[key]; });
  if (ef.tasi) Object.keys(ef.tasi).forEach(function (key) { var m = c[key]; if (m && S.bloklar[ef.tasi[key]]) { S.bloklar[m.blok].mevcut--; m.blok = ef.tasi[key]; S.bloklar[m.blok].mevcut++; d.push({ e: m.ad + ' → ' + S.bloklar[m.blok].ad, v: 0, bilgi: true }); } });
  if (ef.cikar) Object.keys(ef.cikar).forEach(function (key) { var m = c[key]; if (m) { mahkumCikar(m, ef.cikar[key]); d.push({ e: m.ad + ' · ' + ef.cikar[key], v: 0, bilgi: true }); } });
  if (ef.telefon) { for (var t = 0; t < ef.telefon; t++) S.telefonlar.push({ id: 'T' + (S.seq++), blok: b ? b.id : 'C', gun: S.gun, mId: c.m ? c.m.id : null }); d.push({ e: 'Adli bilişim incelemesi bekleyen cihaz', v: ef.telefon, adet: true }); }
  if (ef.yakalama) { S.donem.yakalama += ef.yakalama; S.ist.yakalama += ef.yakalama; }
  if (ef.plot) Object.keys(ef.plot).forEach(function (k) {
    var p = S.komplo[k]; if (!p || !p.aktif) return;
    p.ilerleme = kis(p.ilerleme + ef.plot[k]);
    if (p.bilgi >= 1) d.push({ e: p.ad, v: ef.plot[k], ters: true, plot: true });
  });
  if (ef.bilgi) Object.keys(ef.bilgi).forEach(function (k) {
    var p = S.komplo[k]; if (!p || !p.aktif || p.bilgi >= ef.bilgi[k]) return;
    p.bilgi = ef.bilgi[k];
    d.push({ e: 'Tehdit panosu: ' + p.ad, v: 0, bilgi: true });
    log('İstihbarat', p.ad + (p.bilgi >= 2 ? ' doğrulandı; ilerlemesi izleniyor.' : ' şüphesi kayda geçti.'), 'istihbarat');
  });
  if (c.p) {
    if (ef.pMoral) { c.p.moral = kis(c.p.moral + ef.pMoral); d.push({ e: c.p.ad + ' · moral', v: ef.pMoral }); }
    if (ef.pYor) c.p.yor = kis(c.p.yor + ef.pYor);
    if (ef.pSupheli) { c.p.supheli = true; d.push({ e: c.p.ad + ' şüpheli olarak işaretlendi', v: 0, bilgi: true }); }
    if (ef.pAyril) { c.p.ayrildi = true; c.p.gorev = null; d.push({ e: c.p.ad + ' görevden uzaklaştırıldı', v: 0, bilgi: true }); }
  }
  if (ef.personelMoral) { S.personel.forEach(function (p) { if (!p.ayrildi) p.moral = kis(p.moral + ef.personelMoral); }); }
  if (ef.personelYor) { S.personel.forEach(function (p) { if (!p.ayrildi) p.yor = kis(p.yor + ef.personelYor); }); }
  ['firar', 'olum', 'saldiri', 'isyan'].forEach(function (k) { if (ef[k]) { S.donem[k] = (S.donem[k] || 0) + ef[k]; S.ist[k] += ef[k]; } });
  if (ef.kriz) S.kuyruk.unshift({ kriz: ef.kriz, c: { blok: b ? b.id : null, m: c.m ? c.m.id : null } });
  if (ef.sonraki) { var sn = ef.sonraki; S.planli.push({ id: sn.id, gun: S.gun + (sn.gun || 1), c: sn.ayni ? { blok: b ? b.id : null, m: c.m ? c.m.id : null, m2: c.m2 ? c.m2.id : null, p: c.p ? c.p.id : null } : null, blok: b ? b.id : null }); }
  if (ef.simdi) S.kuyruk.push({ id: ef.simdi, c: ef.simdiAyni ? { blok: b ? b.id : null, m: c.m ? c.m.id : null, p: c.p ? c.p.id : null } : null, blok: b ? b.id : null });
  if (ef.bayrak) Object.keys(ef.bayrak).forEach(function (k) { S.bayrak[k] = ef.bayrak[k]; });
  if (ef.bugun) Object.keys(ef.bugun).forEach(function (k) { S.bugun.bayrak[k] = ef.bugun[k]; });
  if (ef.pol) Object.keys(ef.pol).forEach(function (k) { S.pol[k] = ef.pol[k]; d.push({ e: SV.POLITIKALAR[k].ad + ': ' + polAd(k, ef.pol[k]), v: 0, bilgi: true }); });
  if (ef.mevcut && b) b.mevcut = Math.max(0, b.mevcut + ef.mevcut);
  if (ef.ep) { S.ep = Math.max(0, S.ep - ef.ep); S.epKul += ef.ep; d.push({ e: 'Eylem puanı', v: -ef.ep }); }
  if (ef.tatbikat) S.tatbikat += ef.tatbikat;
  if (ef.altyapi) { var oa = S.altyapi; S.altyapi = kis((S.altyapi || 50) + ef.altyapi); d.push({ e: 'Bina ve tesis durumu', v: S.altyapi - oa }); }
  if (ef.mevcutB) Object.keys(ef.mevcutB).forEach(function (id) { S.bloklar[id].mevcut += ef.mevcutB[id]; });
  if (ef.kabulEkle && SV.kabulEkle) { SV.kabulEkle(ef.kabulEkle); d.push({ e: 'Kabul bekleyen yeni dosya', v: ef.kabulEkle, adet: true }); }
  if (ef.personelEkle) { for (var pe = 0; pe < ef.personelEkle; pe++) S.personel.push({ id: 'P' + (S.seq++), ad: sec(SV.ADLAR) + ' ' + sec(SV.SOYADLAR), deneyim: 0, ozellik: 'Aday memur', kadin: false, gorev: null, izinli: false, yor: 5, moral: 78, durustluk: RI(60, 95), guven: 25, izinGun: 0, egitim: 0, supheli: false, ayrildi: false }); d.push({ e: 'Yeni aday memur', v: ef.personelEkle, adet: true }); }
  if (ef.pTayin && c.p) { c.p.ayrildi = true; c.p.gorev = null; d.push({ e: c.p.ad + ' tayin oldu', v: 0, bilgi: true }); }
  sonKontrol();
  return d;
}
SV.etkiUygula = etkiUygula;
function polAd(k, v) { var s = SV.POLITIKALAR[k].sec.filter(function (x) { return x.id === v; })[0]; return s ? s.ad : v; }
SV.polAd = polAd;

function sonKontrol() {
  if (!S.bitti && S.k.sicil <= 5) {
    S.bitti = { tur: 'gorevden', baslik: 'Görevden Uzaklaştırıldınız', metin: 'Sicilinizdeki ağır olumsuz kayıtlar nedeniyle hakkınızda disiplin soruşturması başlatıldı ve görevden uzaklaştırıldınız. Kurumun anahtarları artık başkasında.' };
  }
}

function mahkumCikar(m, sebep) {
  if (!m.aktif) return;
  m.aktif = false; m.cikis = sebep;
  S.bloklar[m.blok].mevcut = Math.max(0, S.bloklar[m.blok].mevcut - 1);
  Object.keys(S.komplo).forEach(function (k) {
    var p = S.komplo[k];
    if (p.lider === m.id) {
      var yeni = blokMahkumlari(p.blok).filter(function (x) { return x.grup === m.grup && x.id !== m.id; }).sort(function (a, b) { return b.risk - a.risk; })[0];
      if (yeni && p.id !== 'firar') { p.lider = yeni.id; p.ilerleme = Math.max(0, p.ilerleme - 50); log('İstihbarat', p.ad + ': liderlik ' + adEk(yeni.ad, 'dat') + ' geçti, faaliyet ciddi biçimde sekteye uğradı.', 'istihbarat'); }
      else { p.aktif = false; p.lider = null; p.bekle = 0; log('İstihbarat', p.ad + ' liderini kaybetti ve dağıldı.', 'istihbarat'); }
    }
  });
}

/* ---------- disiplin ---------- */
function dosyaAc(m, eylem) {
  if (!m || !m.aktif) return false;
  if (S.disiplin.some(function (f) { return f.mId === m.id && f.eylem === eylem; })) return false;
  var k = ['Olay tutanağı (iki personel imzalı)'];
  if (S.don.cctv) k.push('Kamera kaydı');
  if (Math.random() < 0.5) k.push('Tanık beyanı');
  if (eylem === 'yasak') k.push('Ele geçirme ve muhafaza tutanağı');
  if (eylem === 'kavga' || eylem === 'saldiri') k.push('Kurum tabibi raporu');
  S.disiplin.push({ id: 'D' + (S.seq++), mId: m.id, eylem: eylem, gun: S.gun, kanit: k, savunma: null });
  return true;
}
SV.dosyaAc = dosyaAc;
var SAVUNMA = {
  saygisizlik: ['“Sinirliydim, ağzımdan çıktı. Ama memur da bana bağırdı.”', '“Saygısızlık yapmadım, hakkımı istedim sadece.”'],
  sayim: ['“Hastaydım, kalkamadım. Revire de çıkarmadılar.”', '“Sayıma çıkmamak bizim ortak kararımızdı; bireysel savunma vermeyeceğim.”'],
  kumar: ['“Para için değil, çay için oynuyorduk.”', '“Okey oynamak da mı yasak artık?”'],
  gorus: ['“Paketi annem getirdi, içinde ne olduğunu bilmiyordum.”', '“Bana bir şey verilmedi, kamera kaydına bakın.”'],
  haberlesme: ['“Mektuptaki dualar kodlu değil, inancımın gereği.”', '“Ailemle haberleşmem engelleniyor.”'],
  kavga: ['“Ben başlatmadım, kendimi savundum. Borç meselesi onların derdi.”', '“Bana küfür etti, karşılık verdim. Pişmanım.”'],
  yasak: ['“O dolap benim değil, koğuşta herkes kullanıyor.”', '“Telefonu ailemi aramak için tuttum, başka amacım yoktu.”'],
  firar: ['“Kaçmak gibi bir niyetim yoktu, ızgara zaten gevşekti.”', '“Söyleyecek bir şeyim yok.”'],
  saldiri: ['“İlacımı vermediler, ne yaptığımı hatırlamıyorum.”', '“Memur beni itti, ben de karşılık verdim.”'],
  isyan: ['“Biz sadece haklarımızı istedik.”', '“Elebaşı ben değilim, isim vermem.”']
};
SV.savunmaAl = function (fid) {
  var f = S.disiplin.filter(function (x) { return x.id === fid; })[0]; if (!f) return '';
  if (!f.savunma) f.savunma = sec(SAVUNMA[f.eylem] || ['“Söyleyecek bir şeyim yok.”']);
  return f.savunma;
};
SV.disiplinKarar = function (fid, karar) {
  var f = S.disiplin.filter(function (x) { return x.id === fid; })[0]; if (!f) return null;
  var m = mahkum(f.mId), ey = SV.DISIPLIN_EYLEM[f.eylem];
  var cz = SV.DISIPLIN_CEZA.filter(function (x) { return x.id === karar.ceza; })[0];
  var notlar = [], puan = 100;
  if (!f.savunma) { puan -= 55; notlar.push(['hata', 'Savunma alınmadan disiplin cezası verilemez. Karar infaz hakimliğince kaldırılır.']); }
  else notlar.push(['ok', 'Savunma hakkı kullandırıldı.']);
  var sid = cz.siddet;
  if (cz.sure) { var sure = kis(karar.sure, cz.sure[0], cz.sure[1]); sid += (sure - cz.sure[0]) / (cz.sure[1] - cz.sure[0]) - 0.4; }
  var fark = sid - ey.agirlik;
  if (fark > 1.2) { puan -= 30; notlar.push(['hata', 'Ceza eylemin ağırlığına göre fazla ağır; ölçülülük ilkesine aykırı.']); }
  else if (fark < -1.3) { puan -= 25; notlar.push(['uyari', 'Ceza eylemin ağırlığına göre hafif kaldı; caydırıcılık zayıf.']); }
  else notlar.push(['ok', 'Ceza eylemle orantılı.']);
  if (ey.tema && ey.tema === cz.id) { puan += 8; notlar.push(['ok', 'Ceza türü eylemin niteliğiyle doğrudan bağlantılı.']); }
  if (!karar.teblig) { puan -= 15; notlar.push(['uyari', 'Karar tebliğinde infaz hakimliğine başvuru yolu gösterilmedi.']); }
  else notlar.push(['ok', 'Karar gerekçeli tebliğ edildi, başvuru yolu gösterildi.']);
  if (f.kanit.length < 2) { puan -= 10; notlar.push(['uyari', 'Tek tutanağa dayanan karar itirazda zayıf kalır.']); }
  puan = kis(puan);
  var c = baglamCoz({ m: f.mId, blok: m ? m.blok : null });
  var ef;
  if (puan >= 70) { S.donem.disiplinUsul++; S.ist.disiplinUsul++; ef = { hukuk: 2, duz: 2, sicil: 1, ger: -1 }; }
  else if (puan >= 40) ef = { hukuk: -1, duz: 1 };
  else ef = { hukuk: -4, sicil: -1, ger: 2 };
  ef.rel = { m: cz.id === 'hucre' ? [-8, 5] : [-3, 3] };
  if (cz.id === 'hucre' && m) { m.hucre = S.gun + Math.min(karar.sure || 1, 20); }
  if (cz.id === 'ziyaret' && m) { m.ziyaretYasak = S.gun + (karar.sure || 1) * 30; }
  if (m) { m.iyiHal = kis(m.iyiHal - sid * 4); m.gecmis.push(SV.tarihYazi(S.gun, true) + ': ' + ey.ad + ' → ' + cz.ad + (cz.sure ? ' (' + karar.sure + ' ' + cz.birim + ')' : '')); }
  var d = etkiUygula(ef, c);
  S.disiplin = S.disiplin.filter(function (x) { return x.id !== fid; });
  log('Disiplin Kurulu', (m ? m.ad : 'Mahkum') + ': ' + ey.ad + ' → ' + cz.ad, 'idari');
  return { puan: puan, notlar: notlar, d: d };
};

/* ---------- dilekçe ---------- */
function dilekceUret() {
  var adaylar = S.mahkumlar.filter(function (x) { return x.aktif; });
  var m = sec(adaylar);
  var tipler = SV.DILEKCE.filter(function (d) { return !d.grup || d.grup === m.grup; });
  var t = sec(tipler);
  S.dilekceler.push({ id: 'L' + (S.seq++), mId: m.id, tur: t.tur, gun: S.gun });
}
SV.dilekceKarar = function (id, karar) {
  var dl = S.dilekceler.filter(function (x) { return x.id === id; })[0]; if (!dl) return null;
  var t = SV.DILEKCE.filter(function (x) { return x.tur === dl.tur; })[0];
  var m = mahkum(dl.mId);
  var dogru = karar === t.dogru, ef;
  if (dogru) ef = { hukuk: S.oyuncu.rol === 'idare' ? 2 : 1.5, rel: { m: [4, 2] } };
  else if (t.dogru === 'kabul' && karar === 'ret') ef = { hukuk: -3, rel: { m: [-8, 0] } };
  else if (t.dogru === 'ret' && karar === 'kabul') ef = { hukuk: -2.5, guv: -1, rel: { m: [3, -4] } };
  else ef = { hukuk: -1, rel: { m: [-2, 0] } };
  S.dilekceler = S.dilekceler.filter(function (x) { return x.id !== id; });
  S.ist.dilekce++;
  if (!dogru && t.dogru === 'kabul' && karar === 'ret' && Math.random() < 0.4) S.planli.push({ id: 'infaz_sikayet', gun: S.gun + RI(1, 3), c: { m: dl.mId, blok: m ? m.blok : null } });
  var d = etkiUygula(ef, baglamCoz({ m: dl.mId, blok: m ? m.blok : null }));
  return { dogru: dogru, not: t.not, d: d, dogruCevap: t.dogru };
};

/* ---------- adli bilişim ---------- */
SV.adliDegerlendir = function (telId, sira) {
  var tel = S.telefonlar.filter(function (x) { return x.id === telId; })[0]; if (!tel) return null;
  var adim = function (id) { return SV.ADLI_ADIMLAR.filter(function (a) { return a.id === id; })[0]; };
  var puan = 100, notlar = [];
  sira.forEach(function (id) { var a = adim(id); if (a.sira === 0) { puan -= 18; notlar.push(['hata', a.ad + ': ' + a.hata]); } });
  var dogrular = sira.filter(function (id) { return adim(id).sira > 0; });
  SV.ADLI_ADIMLAR.forEach(function (a) {
    if (a.sira > 0 && dogrular.indexOf(a.id) < 0) { puan -= a.id === 'basavci' ? 30 : a.id === 'hash' ? 20 : 10; notlar.push(['hata', 'Eksik adım: ' + a.ad + '.']); }
  });
  var sr = dogrular.map(function (id) { return adim(id).sira; }), ters = 0;
  for (var i = 0; i < sr.length; i++) for (var j = i + 1; j < sr.length; j++) if (sr[i] > sr[j]) ters++;
  if (ters) { puan -= ters * 5; notlar.push(['uyari', ters + ' adım çifti yanlış sırada uygulandı.']); }
  var iB = dogrular.indexOf('basavci'), iI = dogrular.indexOf('imaj');
  if (iI >= 0 && (iB < 0 || iB > iI)) { puan = Math.min(puan, 35); notlar.push(['hata', 'Başsavcılık kararı olmadan imaj alındı: CMK 134’e aykırı. AY 38/6 ve CMK 217/2 gereği hukuka aykırı delil kullanılamaz.']); }
  var iH = dogrular.indexOf('hash'), iN = dogrular.indexOf('inceleme');
  if (iN >= 0 && iH >= 0 && iN < iH) notlar.push(['uyari', 'İnceleme hash doğrulamasından önce başlamış; bütünlük ispatı zayıf.']);
  puan = kis(puan);
  var seviye = puan >= 80 ? 'gecerli' : puan >= 50 ? 'tartismali' : 'gecersiz';
  if (puan >= 80) notlar.unshift(['ok', 'Delil zinciri kesintisiz; bütünlük hash ile kanıtlanabilir.']);
  var b = S.bloklar[tel.blok];
  var bulgular = [], ef = {};
  if (seviye !== 'gecersiz') {
    var n = RI(180, 460), kisi = RI(22, 61);
    bulgular.push(n + ' arama kaydı ve ' + kisi + ' farklı numara tespit edildi. Silinmiş mesajların büyük bölümü imaj üzerinden kurtarıldı.');
    var yoz = yozlasmis();
    var rs = S.komplo.rusvet;
    if (yoz && (tel.blok === 'C' || tel.blok === 'A' || rs.aktif) && Math.random() < (seviye === 'gecerli' ? 0.85 : 0.45)) {
      yoz.supheli = true;
      bulgular.push('Rehberde “Abi Kantin” olarak kayıtlı numara, İKM ' + yoz.ad + ' adına kayıtlı hatla eşleşiyor. Son ayda ' + RI(9, 24) + ' görüşme var.');
      ef.bilgi = { rusvet: 2 }; ef.plot = { rusvet: -35 };
    }
    blokKomplolari(tel.blok).forEach(function (p) {
      ef.bilgi = ef.bilgi || {}; ef.plot = ef.plot || {};
      ef.bilgi[p.id] = 2; ef.plot[p.id] = (ef.plot[p.id] || 0) - (seviye === 'gecerli' ? 25 : 12);
      bulgular.push(IPUCU_ADLI[p.id] || 'Mesajlarda bloktaki örgütlü faaliyete dair yazışmalar var.');
    });
    if (bulgular.length < 3) bulgular.push('Dış hatlarla ' + RI(2, 6) + ' kez para transferi konuşulmuş; IBAN bilgileri Başsavcılığa iletildi.');
    if (seviye === 'gecerli') { ef.hukuk = 4; ef.sicil = 3; ef.ist = 25; }
    else { ef.hukuk = 1; ef.ist = 12; }
  } else { ef = { hukuk: -4, sicil: -2 }; bulgular.push('Delil zinciri kırıldığı için inceleme raporu mahkemede kullanılamayacak. Elde edilen bilgi resmi işlemlere dayanak yapılamaz.'); }
  S.ist.adliBilisim++;
  S.telefonlar = S.telefonlar.filter(function (x) { return x.id !== telId; });
  var d = etkiUygula(ef, baglamCoz({ blok: tel.blok }));
  log('Adli Bilişim', b.ad + ' kaynaklı cihaz incelendi: ' + { gecerli: 'delil geçerli', tartismali: 'delil tartışmalı', gecersiz: 'delil geçersiz' }[seviye] + '.', 'istihbarat');
  return { puan: puan, notlar: notlar, seviye: seviye, bulgular: bulgular, d: d };
};
var IPUCU_ADLI = {
  firar: 'Yazışmalarda “perşembe hastane, kırmızı araç, köprü altı” ifadeleri geçiyor. Firar sevk sırasında planlanıyor olabilir.',
  cete: 'Akrep Çetesi ile Kuzgunoğulları arasında “havalandırmada hesap” mesajları; tarih verilmiş.',
  aclik: 'Dışarıdaki dernek temsilcileriyle açlık grevi duyurusu için basın metni hazırlanmış.',
  rusvet: 'Görüş günlerine göre ayarlanmış “paket” trafiği; içeriden bir personelle koordinasyon yapılmış.',
  radikal: 'Adli koğuşlardaki bazı mahkumların ailelerine para gönderildiği görülüyor: devşirme faaliyeti.',
  kodlu: 'Mektuplardaki dua kalıplarıyla birebir aynı “kod sözlüğü” notlarda bulundu.'
};

/* ---------- olay sistemi ---------- */
function mahkumUygun(m, f, bloklar) {
  if (!m.aktif) return false;
  if (bloklar && bloklar.indexOf(m.blok) < 0) return false;
  if (f.grup && f.grup.indexOf(m.grup) < 0) return false;
  if (f.oz && m.ozellik.indexOf(f.oz) < 0) return false;
  if (f.lider && !m.lider) return false;
  if (f.cete && m.cete !== f.cete) return false;
  if (f.ad && m.ad !== f.ad) return false;
  if (f.guvenMin !== undefined && m.guven < f.guvenMin) return false;
  if (f.hucreDegil && m.hucre > S.gun) return false;
  if (f.kosul && !f.kosul(m, S)) return false;
  return true;
}
function baglamKur(ev, ipucu) {
  var kb = kapsamBloklari();
  if (ev.blk) kb = kb.filter(function (x) { return ev.blk.indexOf(x) >= 0; });
  if (ipucu && kb.indexOf(ipucu) >= 0) kb = [ipucu];
  if (!kb.length) return null;
  var c = {};
  if (ev.kim && ev.kim.m) {
    var f = ev.kim.m;
    var ad = S.mahkumlar.filter(function (m) { return mahkumUygun(m, f, kb); });
    if (!ad.length) return null;
    var m = agirlikliSec(ad, function (x) { return (f.tercih && x.ozellik.indexOf(f.tercih) >= 0 ? 5 : 1) * (S.bloklar[x.blok].ger + 20); });
    c.m = m.id; c.blok = m.blok;
    if (ev.kim.m2) {
      var f2 = ev.kim.m2;
      var bl2 = f2.ayniBlok ? [m.blok] : kapsamBloklari();
      var ad2 = S.mahkumlar.filter(function (x) {
        if (x.id === m.id || !mahkumUygun(x, f2, bl2)) return false;
        if (f2.rakip) return !!(m.cete && x.cete && SV.CETELER[m.cete].rakip === x.cete);
        return true;
      });
      if (!ad2.length) return null;
      c.m2 = sec(ad2).id;
    }
  } else {
    c.blok = agirlikliSec(kb, function (id) { return S.bloklar[id].ger + 15; });
  }
  if (ev.kim && ev.kim.p) {
    var ps = S.personel.filter(function (p) { return !p.ayrildi && !(p.egitim > S.gun) && (!ev.kim.p.yoz || p.durustluk < 35) && (!ev.kim.p.erkek || !p.kadin) && (!ev.kim.p.kosul || ev.kim.p.kosul(p)); });
    if (!ps.length) return null;
    c.p = sec(ps).id;
  }
  return c;
}
function baglamCoz(c) {
  c = c || {};
  var r = { m: c.m ? mahkum(c.m) : null, m2: c.m2 ? mahkum(c.m2) : null, p: c.p ? personel(c.p) : null, blok: c.blok || null, b: c.blok ? S.bloklar[c.blok] : null };
  r.kap = c.blok ? kapsama(c.blok) : 1;
  r.ham = c;
  return r;
}
SV.baglamCoz = baglamCoz;
function olayUygun(ev) {
  if (ev.ozel) return false;
  var cd = ev.cd === undefined ? 5 : ev.cd;
  if (S.cd[ev.id] !== undefined && S.gun - S.cd[ev.id] < cd) return false;
  if (ev.tek && S.cd[ev.id] !== undefined) return false;
  var r = rutbe();
  if (ev.rmin && r < ev.rmin) return false;
  if (ev.rmax && r > ev.rmax) return false;
  if (ev.gunMin && S.gun < ev.gunMin) return false;
  if (ev.kosul && !ev.kosul(S)) return false;
  return true;
}
function olaySec(ipucu) {
  var adaylar = SV.OLAYLAR.filter(olayUygun);
  for (var i = 0; i < 12 && adaylar.length; i++) {
    var ev = agirlikliSec(adaylar, function (e) { return typeof e.w === 'function' ? e.w(S) : (e.w || 2); });
    if (!ev) return null;
    var c = baglamKur(ev, ipucu);
    if (c) { S.cd[ev.id] = S.gun; return { id: ev.id, c: c }; }
    adaylar.splice(adaylar.indexOf(ev), 1);
  }
  return null;
}
SV.olaySec = olaySec;

SV.olayHazirla = function (k) {
  if (k.kriz) return krizHazirla(k);
  var ev = SV.OLAY_MAP[k.id];
  if (!ev) return null;
  if (!k.c) k.c = baglamKur(ev, k.blok) || baglamKur(ev) || { blok: k.blok || kapsamBloklari()[0] };
  var c = baglamCoz(k.c);
  if (ev.kim && ev.kim.m && (!c.m || !c.m.aktif)) return null;
  var r = rutbe();
  var secenekler = ev.sec.map(function (o, i) {
    if (o.gizle && o.gizle(S, c)) return null;
    return { i: i, t: sablon(o.t, c), min: o.min || 1, kilit: (o.min || 1) > r, epYok: (o.ep || 0) > S.ep, ep: o.ep || 0, bedel: o.bedel || 0, paraYok: o.bedel ? S.k.butce < o.bedel : false, tip: o.tip, mev: o.mev, risk: o.p !== undefined };
  }).filter(Boolean);
  return {
    id: ev.id, bas: sablon(ev.bas, c), kat: ev.kat, ikon: ev.ikon || 'alarm',
    metin: sablon(typeof ev.metin === 'function' ? ev.metin(S, c) : ev.metin, c),
    sec: secenekler, amire: r < 5 && secenekler.some(function (s) { return s.kilit; }),
    c: c, yer: c.b ? c.b.ad : SV.KURUM.kisa, kisiler: [c.m, c.m2].filter(Boolean), p: c.p, gundem: ev.gundem || null
  };
};

function sonucUygula(ev, o, c, onEk) {
  var sonuc, basari = null;
  if (o.p !== undefined) {
    var p = typeof o.p === 'function' ? o.p(S, c) : o.p;
    basari = Math.random() < kis(p, 0.05, 0.95);
    sonuc = basari ? o.ok : o.no;
  } else sonuc = { txt: o.txt, ef: o.ef };
  var txtHam = typeof sonuc.txt === 'function' ? sonuc.txt(S, c) : sonuc.txt;
  var ef = typeof sonuc.ef === 'function' ? sonuc.ef(S, c) : (sonuc.ef || {});
  var d = etkiUygula(ef, c);
  if (o.fn) o.fn(S, c, basari);
  if (sonuc.fn) sonuc.fn(S, c);
  S.ist.olay++;
  log(c.b ? c.b.ad : 'Kurum', duz(sablon(ev.bas, c)) + ' → ' + duz(sablon(o.t, c)), 'olay');
  return { txt: (onEk || '') + sablon(txtHam, c), d: d, mev: o.mev, basari: basari };
}
SV.secimYap = function (k, i) {
  var ev = SV.OLAY_MAP[k.id]; var c = baglamCoz(k.c); var o = ev.sec[i];
  if (!o || (o.min || 1) > rutbe()) return null;
  if (o.ep) { if (S.ep < o.ep) return null; S.ep -= o.ep; S.epKul += o.ep; }
  if (o.bedel) { if (S.k.butce < o.bedel) return null; S.k.butce -= o.bedel; }
  var r = sonucUygula(ev, o, c);
  if (o.bedel) r.d.unshift({ e: 'Bütçe', v: -o.bedel, para: true });
  return r;
};
SV.amireBildir = function (k) {
  var ev = SV.OLAY_MAP[k.id]; var c = baglamCoz(k.c);
  var am = amir(); var amR = SV.ROLLER[am.rol].rutbe;
  var uygun = ev.sec.filter(function (o) { return !(o.gizle && o.gizle(S, c)); });
  var yetkili = uygun.filter(function (o) { return (o.min || 1) <= Math.max(amR, 5); });
  var secilen = yetkili.filter(function (o) { return o.tip === am.tip && (o.min || 1) > rutbe(); })[0]
    || yetkili.filter(function (o) { return o.tip === am.tip; })[0]
    || yetkili.filter(function (o) { return (o.min || 1) > rutbe(); })[0] || yetkili[0];
  var ust = (secilen.min || 1) > amR;
  var ek = '<p class="amir-not">Telsiz: “' + am.unvan + ' ' + am.ad + ', bilgi veriyorum.” ' + (ust ? 'Konu Müdürlüğe iletildi. ' : '') +
    'Karar: <i>' + sablon(secilen.t, c) + '</i></p>';
  if (secilen.bedel) S.k.butce -= secilen.bedel;
  var r = sonucUygula(ev, secilen, c, ek);
  r.d = r.d.concat(etkiUygula({ sicil: 1, rel: c.m ? { m: [-2, 0] } : null }, c));
  if (secilen.bedel) r.d.unshift({ e: 'Bütçe', v: -secilen.bedel, para: true });
  return r;
};

/* ---------- krizler ---------- */
function krizHazirla(k) {
  var def = SV.KRIZLER[k.kriz];
  if (!k.c || !k.c.blok) k.c = Object.assign({ blok: def.blok || 'A' }, k.c || {});
  if (!k.c.m && def.kim) { var ad = blokMahkumlari(k.c.blok).filter(function (m) { return def.kim(m); }); if (ad.length) k.c.m = sec(ad).id; }
  if (k.asama === undefined) { k.asama = 0; k.puan = { kontrol: 0, can: 0, hukuk: 0 }; k.gecmis = []; }
  var c = baglamCoz(k.c);
  var as = def.asamalar[k.asama];
  var r = rutbe();
  var secenekler = as.sec.map(function (o, i) { return { i: i, t: sablon(o.t, c), min: o.min || 1, kilit: (o.min || 1) > r, tip: o.tip }; });
  return {
    kriz: true, id: k.kriz, bas: sablon(def.bas, c), kat: 'Kriz', ikon: 'alarm',
    metin: (k.asama === 0 ? sablon(def.giris, c) : '') + '<h4 class="asama-bas">' + (k.asama + 1) + '/' + def.asamalar.length + ' · ' + as.bas + '</h4>' + (as.metin ? sablon(as.metin, c) : ''),
    sec: secenekler, amire: secenekler.every(function (s) { return s.kilit; }) || false,
    krizDevir: secenekler.every(function (s) { return s.kilit; }),
    c: c, yer: c.b ? c.b.ad : SV.KURUM.kisa, kisiler: [c.m].filter(Boolean), asama: k.asama, toplam: def.asamalar.length
  };
}
SV.krizSec = function (k, i) {
  var def = SV.KRIZLER[k.kriz], c = baglamCoz(k.c), as = def.asamalar[k.asama];
  var o, ek = '';
  if (i === -1) {
    var karar = rutbe() >= 4 ? SV.AMIRLER.mudur : (amir() || SV.AMIRLER.mudur);
    var dec = karar === SV.AMIRLER.mudur || rutbe() < 4 ? SV.AMIRLER.mudur : karar;
    o = as.sec.filter(function (x) { return x.tip === dec.tip; })[0] || as.sec[0];
    ek = '<p class="amir-not">Kriz masasını ' + dec.unvan + ' ' + dec.ad + ' yönetiyor. Karar: <i>' + sablon(o.t, c) + '</i></p>';
  } else {
    o = as.sec[i];
    if (!o || (o.min || 1) > rutbe()) return null;
  }
  Object.keys(o.puan || {}).forEach(function (x) { k.puan[x] += o.puan[x]; });
  k.gecmis.push(duz(sablon(o.t, c)));
  k.asama++;
  var sonuc = { txt: ek + sablon(o.txt || '', c), d: [], bitti: false };
  if (k.asama >= def.asamalar.length) {
    var s = krizSonuc(k, c);
    sonuc.txt += '<div class="kriz-sonuc ' + s.seviye + '"><h4>' + s.baslik + '</h4>' + s.txt + '</div>';
    sonuc.d = s.d; sonuc.bitti = true;
  }
  return sonuc;
};
function krizSonuc(k, c) {
  var def = SV.KRIZLER[k.kriz], p = k.puan;
  var mod = (S.k.guv - 50) / 14 + Math.min(S.tatbikat, 4) * 0.8 + (c.b ? (c.b.ist - 40) / 30 : 0) + (S.bayrak.basavciGun && S.gun - S.bayrak.basavciGun <= 3 ? 1 : 0) + R(-1.5, 1.5);
  if (def.mod) mod += def.mod(S, c);
  var skor = p.kontrol + p.can * 1.2 + p.hukuk * 0.6 + mod;
  var seviye = skor >= def.esik[0] ? 'iyi' : skor >= def.esik[1] ? 'orta' : 'kotu';
  var s = def.sonuc[seviye];
  var ef = Object.assign({}, typeof s.ef === 'function' ? s.ef(S, c) : s.ef);
  ef.hukuk = (ef.hukuk || 0) + Math.max(-8, Math.min(4, p.hukuk * 1.5));
  var d = etkiUygula(ef, c);
  if (s.fn) s.fn(S, c);
  S.tatbikat = Math.max(0, S.tatbikat - 1);
  log('Kriz Masası', duz(sablon(def.bas, c)) + ': ' + s.baslik, 'kriz');
  return { seviye: seviye, baslik: s.baslik, txt: sablon(s.txt, c), d: d };
}
function krizOtomatik(k) {
  var def = SV.KRIZLER[k.kriz];
  var c = baglamCoz(k.c && k.c.blok ? k.c : { blok: def.blok || 'A' });
  var s = def.sonuc.orta;
  var ef = Object.assign({}, typeof s.ef === 'function' ? s.ef(S, c) : s.ef);
  delete ef.sicil; delete ef.firar; delete ef.olum; delete ef.saldiri;
  etkiUygula(ef, c);
  if (s.fn) s.fn(S, c);
  log('Telsiz', duz(sablon(def.bas, c)) + ': amirler duruma el koydu. ' + duz(s.baslik), 'kriz');
}

/* ---------- açlık grevi ---------- */
function aclikBaslat(c) {
  var lider = S.komplo.aclik.lider || (c.m ? c.m.id : null);
  S.kriz = { tur: 'aclik', gun: 0, katilim: RI(9, 17), saglik: 100, tibbi: false, muz: 0, blok: 'D', lider: lider, npc: !kapsamda('D') };
  log('D Blok', 'Açlık grevi başladı: ' + S.kriz.katilim + ' hükümlü katılıyor.', 'kriz');
}
SV.aclikBaslat = function (c) { aclikBaslat(c); };
SV.aclikBitir = function (sebep) { if (S.kriz && S.kriz.tur === 'aclik') { log('D Blok', 'Açlık grevi sona erdi: ' + sebep, 'kriz'); S.kriz = null; S.komplo.aclik.aktif = false; S.komplo.aclik.bekle = S.gun + RI(10, 16); S.komplo.aclik.ilerleme = 0; S.komplo.aclik.bilgi = 0; } };

/* ---------- komplolar ---------- */
function komploIlerlet() {
  var olaylar = [];
  Object.keys(S.komplo).forEach(function (k) {
    var p = S.komplo[k];
    if (!p.aktif) {
      if (p.bekle && S.gun >= p.bekle) {
        var l = p.lider && mahkum(p.lider);
        if (!l || !l.aktif) { var y = blokMahkumlari(p.blok).filter(function (m) { return m.lider || m.risk >= 70; })[0]; l = y || null; if (l) p.lider = l.id; }
        if (k === 'rusvet' && !yozlasmis()) l = null;
        if (k === 'aclik' && S.kriz) l = null;
        if (l) { p.aktif = true; p.ilerleme = RI(0, 12); p.bilgi = 0; p.bekle = 0; }
      }
      return;
    }
    var b = S.bloklar[p.blok], cov = kapsama(p.blok), inc = 0;
    switch (k) {
      case 'firar': inc = 3 + Math.max(0, 60 - S.k.guv) / 8 + b.kac / 25 - (cov - 1) * 4 - (S.don.cctv ? 1 : 0) + R(0, 2.5); break;
      case 'cete': inc = b.ger / 16 + (S.pol.havalandirma === 'ortak' ? 1.5 : -2.5) - (cov - 1) * 2 + R(0, 2); break;
      case 'aclik': inc = ({ kapali: 4.5, '5': 1.6, '10': -1.5 })[S.pol.sohbet] + S.dilekceler.filter(function (d) { var m = mahkum(d.mId); return m && m.grup === 'teror'; }).length * 0.6 + (b.ger - 40) / 14 + R(0, 1.5); break;
      case 'rusvet': var yz = yozlasmis(); inc = yz ? 3.5 + (['C', 'giris', 'gorus'].indexOf(yz.gorev) >= 0 ? 2 : 0) - (S.don.jammer ? 2.5 : 0) + R(0, 2) : -12; break;
      case 'radikal': inc = ({ kapali: 0.5, '5': 1.8, '10': 3 })[S.pol.sohbet] + R(0, 1.5) - (programAktif('manevi') ? 4.5 : 0); break;
      case 'kodlu': inc = 2.4 + R(0, 1.5) - (S.don.jammer ? 1 : 0) - (S.bugun.bayrak.mektup ? 6 : 0); break;
    }
    if (!kapsamda(p.blok)) inc *= 0.55;
    p.ilerleme = kis(p.ilerleme + inc);
    var once = p.bilgi;
    if (b.ist >= 70) p.bilgi = 2; else if (b.ist >= 40 && p.bilgi < 1) p.bilgi = 1;
    if (p.bilgi > once) log('İstihbarat', b.ad + ': ' + (p.bilgi >= 2 ? p.ad + ' doğrulandı.' : 'olağandışı hareketlilik. Bir şeyler hazırlanıyor.'), 'istihbarat');
    if (p.ilerleme >= 100) olaylar.push(komploTamamla(p));
  });
  return olaylar.filter(Boolean);
}
function komploTamamla(p) {
  var c = { blok: p.blok, m: p.lider };
  p.aktif = false; p.bekle = S.gun + RI(9, 15); p.ilerleme = 0; p.bilgi = 0;
  var kapsam = kapsamda(p.blok);
  var yaz = '';
  switch (p.id) {
    case 'firar': if (kapsam) S.planli.push({ kriz: 'firar', gun: S.gun + 1, c: c }); else krizOtomatik({ kriz: 'firar', c: c }); yaz = 'E Blok’ta firar girişimi'; break;
    case 'cete': if (kapsam) S.planli.push({ kriz: 'cete', gun: S.gun + 1, c: c }); else krizOtomatik({ kriz: 'cete', c: c }); yaz = 'C Blok’ta çeteler arası kanlı hesaplaşma'; break;
    case 'aclik': if (kapsam) S.planli.push({ id: 'aclik_basla', gun: S.gun + 1, c: c }); else aclikBaslat(baglamCoz(c)); yaz = 'D Blok’ta açlık grevi ilanı'; break;
    case 'rusvet': var yz = yozlasmis(); if (kapsam) S.planli.push({ id: 'buyuk_kacak', gun: S.gun + 1, c: { blok: 'C', m: p.lider, p: yz ? yz.id : null } }); else { etkiUygula({ kac: 25, ger: 5 }, baglamCoz({ blok: 'C' })); log('Telsiz', 'C Blok’a büyük miktarda kaçak eşya girdiği konuşuluyor.', 'kriz'); } yaz = 'Rüşvet ağıyla büyük kaçakçılık'; break;
    case 'radikal': if (kapsam) S.planli.push({ id: 'radikal_kriz', gun: S.gun + 1, c: c }); else etkiUygula({ gerB: { A: 6, D: 4 } }, {}); yaz = 'Radikalleştirme faaliyeti adli koğuşlara sıçradı'; break;
    case 'kodlu': if (kapsam) S.planli.push({ id: 'kodlu_talimat', gun: S.gun + 1, c: c }); else etkiUygula({ guv: -3 }, {}); yaz = 'Kodlu haberleşme ile dışarıya talimat ulaştı'; break;
  }
  return yaz;
}
SV.komploIpucu = {
  firar: ['E Blok oda araması (genel arama daha etkili)', 'Bayram Ateş’i başka kuruma nakil talebi', 'E Blok nöbetini iki tecrübeli memurla tutun', 'Güvenliği 60’ın üzerine çıkarın'],
  cete: ['Havalandırmayı gruplara ayrı saatlere bölün (Müdür politikası)', 'C Blok genel araması', 'Liderlerden biri için nakil veya yerleştirme', 'Öfke Kontrolü programı'],
  aclik: ['Sohbet hakkını genişletin', 'Temsilciyle birebir görüşün', 'Terör bloğundan gelen dilekçeleri bekletmeyin', 'D Blok gerilimini düşürün'],
  rusvet: ['Ele geçen telefonları adli bilişim incelemesine gönderin', 'Kamera kayıtlarını inceleyin', 'Şüpheli personel hakkında soruşturma (2. Müdür ve üzeri)', 'Sinyal kesici kurun'],
  radikal: ['Manevi Danışmanlık programı', 'Lideri ayrı bir bloğa veya tek kişilik odaya alın', 'Sohbet hakkı genişse ortak alan denetimini artırın'],
  kodlu: ['Mektup Okuma Komisyonu (İdare Memuru ve üzeri)', 'Avukat görüşlerinde yalnızca mevzuattaki tedbirler', 'Sinyal kesici']
};

/* ---------- eylemler ---------- */
var ESYA_MIKTAR = { telefon: function (n) { return n + ' adet cep telefonu'; }, sim: function (n) { return n + ' adet SIM kart'; }, madde: function (n) { return (n * RI(2, 6)) + ' paket sentetik kannabinoid'; }, hap: function (n) { return (n * RI(8, 30)) + ' adet reçetesiz uyarıcı hap'; }, sis: function (n) { return n + ' adet kesici alet (şiş)'; }, para: function (n) { return SV.para(n * RI(4, 25) * 100) + ' kaçak nakit'; }, yayin: function (n) { return n + ' adet örgütsel doküman'; }, ip: function () { return 'çarşaftan örülmüş halat'; }, testere: function (n) { return n + ' adet testere ağzı'; }, alkol: function (n) { return (n * RI(1, 3)) + ' litre kaçak üretim alkol'; } };
function arama(b, tur) {
  var genel = tur === 'genel';
  var oran = (genel ? 0.55 : 0.3) * (0.65 + Math.min(kapsama(b.id), 1.2) * 0.3) * (S.don.cctv ? 1.1 : 1);
  var bulunan = b.kac * oran;
  var ef = { kac: -Math.round(bulunan), ger: genel ? 7 : 3 };
  if (genel) { ef.pm = -1; ef.personelYor = 2; }
  var adet = Math.round(bulunan / 7 + R(0, 1.2)), es = {};
  for (var i = 0; i < adet; i++) { var e = agirlikliSec(Object.keys(SV.ESYA), function (x) { return SV.ESYA[x].a[b.grup] || 0; }); if (e) es[e] = (es[e] || 0) + 1; }
  var ek = '', fk = S.komplo.firar;
  if (b.id === fk.blok && fk.aktif && fk.ilerleme > 35 && Math.random() < (genel ? 0.75 : 0.35)) {
    es.testere = (es.testere || 0) + 1; es.ip = 1; ef.plot = { firar: -40 }; ef.bilgi = { firar: 2 };
    ek = ' Bayram Ateş’in odasında havalandırma ızgarasının vidaları gevşetilmiş; arkasında testere ağzı ve halat saklanmış.';
  }
  blokKomplolari(b.id).forEach(function (p) { if (p.id === 'firar' && ef.plot) return; ef.plot = ef.plot || {}; ef.plot[p.id] = (ef.plot[p.id] || 0) - (genel ? 14 : 6); });
  var liste = Object.keys(es).map(function (k) { return ESYA_MIKTAR[k](es[k]); });
  var txt, c = { blok: b.id };
  if (!liste.length) txt = (genel ? 'Blok boşaltıldı, tüm odalar didik didik arandı. ' : 'Odalar rutin olarak arandı. ') + 'Kayda değer bir şey çıkmadı. Ya gerçekten temizler ya da sizden önce haber aldılar.';
  else {
    txt = (genel ? 'Genel aramada ele geçirilenler: ' : 'Oda kontrolünde ele geçirilenler: ') + liste.join(', ') + '. Muhafaza tutanakları düzenlendi, Cumhuriyet Başsavcılığına suç duyurusunda bulunuldu.';
    ef.yakalama = 1;
    var ms = blokMahkumlari(b.id).filter(function (m) { return !m.lider || Math.random() < 0.3; });
    if (ms.length) { var sh = sec(ms); c.m = sh.id; ef.disiplin = { m: 'yasak' }; ef.rel = { m: [-6, 4] }; txt += ' Eşyaların bir kısmı ' + adEk(sh.ad, 'gen') + ' dolabından çıktı; disiplin dosyası açıldı.'; }
    if (es.telefon) { ef.telefon = es.telefon; txt += ' Telefonlar adli bilişim incelemesi için muhafazaya alındı.'; }
  }
  return { txt: txt + ek, ef: ef, c: c, mev: 'TCK 297: Kuruma yasak eşya sokmak ve bulundurmak suçtur. Ele geçen eşya tutanakla muhafazaya alınır.' };
}

var TUR_SOZ = ['Kapı kilitlerini ve pencere demirlerini tek tek yokladınız.', 'Ranza altlarını, dolap üstlerini ve lavabo giderlerini kontrol ettiniz.', 'Koğuş temsilcisiyle kısa bir hal hatır; ıslak zemin şikayetini not aldınız.', 'Havalandırma kapısının menteşesinde gevşeklik var; arıza tutanağına geçirdiniz.', 'Sıcak su saatleri yüzünden söylenmeler var; idareye ileteceğinizi söylediniz.'];

SV.EYLEMLER = [
  { id: 'tur', ad: 'Koğuş Turu', kat: 'Güvenlik', min: 1, ep: 1, hedef: 'blok', acik: 'Kapı, demir ve ranza altlarını kontrol eder, koğuşla hal hatır edersiniz. İstihbarat kazandırır, gerilimi yatıştırır.',
    calis: function (b) {
      var ef = { ist: 7, ger: -3 }, ek = '', c = { blok: b.id };
      var ms = blokMahkumlari(b.id); if (ms.length) { var m = sec(ms); c.m = m.id; ef.rel = { m: [2, 1] }; }
      var p = blokKomplolari(b.id).filter(function (x) { return x.bilgi < 1; })[0];
      if (p && Math.random() < 0.35) { ef.bilgi = {}; ef.bilgi[p.id] = 1; ek += ' Koridorda alışılmadık bir sessizlik var; bazı odalarda siz yaklaşınca fısıltılar kesiliyor.'; }
      if (Math.random() < b.kac / 220) { ef.kac = -4; ef.yakalama = 1; ek += ' Lavabo giderinin içinde naylona sarılı küçük bir paket buldunuz; tutanakla muhafazaya alındı.'; }
      return { txt: sec(TUR_SOZ) + ek, ef: ef, c: c };
    } },
  { id: 'oda', ad: 'Oda Kontrolü', kat: 'Güvenlik', min: 1, ep: 2, hedef: 'blok', acik: 'Rutin arama. Kaçak eşyanın bir kısmını bulur, bloktaki gizli planları yavaşlatır. Gerilimi biraz artırır.', mev: 'TCK 297; arama tutanakla belgelenir.',
    calis: function (b) { return arama(b, 'rutin'); } },
  { id: 'ust', ad: 'Üst Araması', kat: 'Güvenlik', min: 1, ep: 1, hedef: 'mahkum', acik: 'Tek bir mahkumun üstünü ve eşyasını ararsınız. Bağımlı ve örgütlü mahkumlarda isabet yüksektir.', mev: 'Arama insan onuruna saygıyla ve aynı cinsiyetten personelce yapılır.',
    calis: function (m) {
      var b = S.bloklar[m.blok], c = { blok: b.id, m: m.id };
      var p = 0.12 + b.kac / 180 + (m.ozellik.indexOf('Bağımlı') >= 0 ? 0.12 : 0) + (m.grup === 'organize' ? 0.08 : 0);
      if (Math.random() < p) {
        var e = agirlikliSec(['telefon', 'madde', 'sis', 'sim', 'para'], function (x) { return SV.ESYA[x].a[b.grup] || 0.5; });
        var ef = { kac: -3, yakalama: 1, rel: { m: [-5, 5] }, disiplin: { m: 'yasak' } };
        if (e === 'telefon') ef.telefon = 1;
        return { txt: m.ad + ' üzerinde ' + ESYA_MIKTAR[e](1) + ' bulundu. Tutanak tutuldu, disiplin dosyası açıldı.' + (e === 'telefon' ? ' Cihaz adli bilişim incelemesi için muhafazaya alındı.' : ''), ef: ef, c: c };
      }
      return { txt: 'Üst araması temiz çıktı. ' + m.ad.split(' ')[0] + ' “Her gün beni mi arayacaksınız?” diye söyleniyor.', ef: { rel: { m: [m.guven > 30 ? -7 : -4, 2] } }, c: c };
    } },
  { id: 'sohbet', ad: 'Birebir Görüşme', kat: 'İlişki', min: 1, ep: 1, hedef: 'mahkum', ui: 'sohbet', acik: 'Mahkumla baş başa konuşursunuz. Tonunuzu seçin: samimi, resmi, uyarı, dert dinleme ya da bilgi isteme.' },
  { id: 'havalandirma', ad: 'Havalandırma Nezareti', kat: 'Güvenlik', min: 1, ep: 1, hedef: 'blok', acik: 'Havalandırma saatini bizzat izlersiniz. Bu gece o blokta kavga ihtimali yarıya iner.',
    calis: function (b) { var f = {}; f['hav_' + b.id] = true; return { txt: 'Havalandırmanın köşesinde durdunuz. Grupların kimle yürüdüğünü, kimin kimden uzak durduğunu not ettiniz.', ef: { ger: -3, ist: 4, bugun: f }, c: { blok: b.id } }; } },
  { id: 'gorus_nezaret', ad: 'Görüş Salonu Nezareti', kat: 'Güvenlik', min: 1, ep: 1, acik: 'Görüş günlerinde salonda bizzat bulunursunuz. Bugün görüşten giren kaçak eşya yarıya iner.', kosul: function () { return SV.gorusBugun().length > 0; },
    calis: function () { var ist = {}; SV.gorusBugun().forEach(function (id) { ist[id] = 4; }); return { txt: 'Görüş kabinlerinin arkasında, ziyaretçi masalarının yanında yürüdünüz. Bebek bezleri, yiyecek paketleri ve sarılmalar tek tek gözden geçti.', ef: { bugun: { gorusNezaret: true }, istB: ist }, c: {} }; } },
  { id: 'revir', ad: 'Revire Refakat', kat: 'İlişki', min: 1, ep: 1, hedef: 'mahkum', acik: 'Mahkumu revire götürürsünüz. Sağlık ve güven artar.',
    calis: function (m) { var ek = m.ozellik.indexOf('Psikiyatrik Takip') >= 0 ? ' Kurum tabibi ilaç dozunu yeniden düzenledi.' : m.ozellik.indexOf('Kronik Hasta') >= 0 ? ' Tahlil sonuçları için hastane sevki planlandı.' : ''; return { txt: m.ad + ' Dr. Nihat Arslan’a muayene ettirildi.' + ek, ef: { saglik: { m: 15 }, ruh: { m: m.ozellik.indexOf('Psikiyatrik Takip') >= 0 ? 10 : 3 }, rel: { m: [4, 1] } }, c: { m: m.id, blok: m.blok } }; } },
  { id: 'psiko', ad: 'Psikososyal Servise Yönlendir', kat: 'İlişki', min: 1, ep: 1, hedef: 'mahkum', acik: 'Psikolog veya sosyal çalışmacıyla görüşme ayarlarsınız. İntihar riskini ve öfkeyi azaltır.',
    calis: function (m) {
      var ef = { ruh: { m: 12 }, islah: 0.5, rel: { m: [3, 0] } }, ek = '';
      if (m.ozellik.indexOf('İntihar Riski') >= 0 && Math.random() < 0.45) { ef.ozSil = { m: 'İntihar Riski' }; ek = ' Düzenli görüşme planı yapıldı; risk değerlendirmesi düştü.'; }
      return { txt: m.ad + ', Psikolog Elif Sezer ile görüştürüldü.' + ek, ef: ef, c: { m: m.id, blok: m.blok } };
    } },
  { id: 'adli', ad: 'Adli Bilişim: Delil Zinciri', kat: 'İstihbarat', min: 1, ep: 1, ui: 'adli', acik: 'Ele geçirilen telefonlar için delil zincirini kurarsınız. Doğru usul, geçerli delil ve büyük istihbarat demektir.', kosul: function () { return S.telefonlar.length > 0; } },
  { id: 'genel_arama', ad: 'Blok Genel Araması', kat: 'Güvenlik', min: 2, ep: 2, hedef: 'blok', acik: 'Blok boşaltılır, tüm odalar aranır. Kaçağın yarısından fazlası bulunur, planlar ciddi sekteye uğrar. Gerilim belirgin artar.', mev: 'TCK 297; aramalar tutanakla belgelenir.',
    calis: function (b) { return arama(b, 'genel'); } },
  { id: 'nobet', ad: 'Nöbet Çizelgesi', kat: 'Personel', min: 2, ep: 0, ui: 'nobet', acik: 'Vardiya ekibini nöbet yerlerine dağıtırsınız. Boş nöbet yeri güvenliği düşürür; yorgun personel hata yapar.' },
  { id: 'brifing', ad: 'Vardiya Brifingi', kat: 'Personel', min: 2, ep: 1, acik: 'Vardiya başında ekibi toplayıp risk noktalarını anlatırsınız. Moral ve güvenlik artar.',
    calis: function () { return { txt: 'Ekip toplandı. Bugünün görüş listesi, riskli odalar ve dünkü olaylar tek tek konuşuldu. Telsiz kodları tazelendi.', ef: { pm: 4, guv: 2, personelMoral: 3 }, c: {} }; } },
  { id: 'tatbikat', ad: 'Olay Müdahale Tatbikatı', kat: 'Güvenlik', min: 2, ep: 2, acik: 'İsyan, rehine ve firar senaryoları üzerine tatbikat. Kriz anında başarı şansı artar; personeli yorar.',
    calis: function () { return { txt: 'Spor salonunda isyan ve rehine senaryosu çalışıldı. Kalkan hattı, kelepçeleme ve tahliye koridoru tekrarlandı.', ef: { guv: 3, pm: -2, personelYor: 4, tatbikat: S.oyuncu.rol === 'basmemur' ? 2 : 1 }, c: {} }; } },
  { id: 'kamera', ad: 'Kamera Kayıtlarını İncele', kat: 'İstihbarat', min: 2, ep: 1, acik: 'Kontrol merkezinde kayıtları izlersiniz. Tüm bloklarda istihbarat artar; personel kaynaklı sızıntılar görünür hale gelebilir.',
    calis: function () {
      var ef = { istHepsi: S.don.cctv ? 11 : 6 }, txt = 'Kontrol merkezinde gece kayıtları hızlandırılmış olarak izlendi.';
      var yz = yozlasmis();
      if (yz && !yz.supheli && S.komplo.rusvet.aktif && Math.random() < (S.don.cctv ? 0.45 : 0.15)) {
        yz.supheli = true; ef.bilgi = { rusvet: 2 };
        txt += ' İKM ' + yz.ad + ', C Blok koridorunun kör noktasında dört dakika bekliyor ve cebine bir şey koyuyor. Görüntü dosyaya alındı.';
      } else txt += S.don.cctv ? ' Yeni kayıt sistemi sayesinde ortak alanlardaki gruplaşmalar net görülüyor.' : ' Eski kameraların yarısı bulanık; kör noktalar çok.';
      return { txt: txt, ef: ef, c: {} };
    } },
  { id: 'dilekce', ad: 'Dilekçe Masası', kat: 'İdari', min: 3, ep: 1, ui: 'dilekce', acik: 'Bekleyen dilekçeleri mevzuata göre kabul eder, reddeder ya da üst makama gönderirsiniz.', kosul: function () { return S.dilekceler.length > 0; } },
  { id: 'disiplin', ad: 'Disiplin Kurulu Dosyaları', kat: 'İdari', min: 3, ep: 1, ui: 'disiplin', acik: 'Açık disiplin dosyalarını usulüne göre sonuçlandırırsınız: savunma, delil, orantılı ceza, tebliğ.', kosul: function () { return S.disiplin.length > 0; } },
  { id: 'mektup', ad: 'Mektup Okuma Komisyonu', kat: 'İstihbarat', min: 3, ep: 1, ui: 'mektup', acik: 'Gelen ve giden mektuplar denetlenir. Kodlu haberleşmeyi keser, örgütlü bloklarda istihbarat sağlar.', mev: '5275 s. K. md. 68' },
  { id: 'gorus_plan', ad: 'Görüş ve Ziyaret Planlaması', kat: 'İdari', min: 3, ep: 1, acik: 'Görüş listelerini, ziyaretçi kayıtlarını ve kabin düzenini yeniden planlarsınız. Bugün ve yarın kaçak girişi azalır.',
    calis: function () { S.bayrak.gorusPlan = S.gun + 1; return { txt: 'Ziyaretçi listeleri UYAP kayıtlarıyla eşleştirildi. Sabıkalı iki ziyaretçinin kaydı askıya alındı, kabin numaraları değiştirildi.', ef: { hukuk: 1, bugun: { gorusPlan: true } }, c: {} }; } },
  { id: 'sevk', ad: 'Sevk ve Duruşma İşlemleri', kat: 'İdari', min: 3, ep: 1, acik: 'Hastane ve duruşma sevklerini, SEGBİS randevularını düzenlersiniz. Tutukluların kaygısı azalır.',
    calis: function () { return { txt: 'Bu haftanın duruşma listesi jandarma ile koordine edildi. Dört tutuklu için SEGBİS randevusu alındı, iki hastane sevki sıraya kondu.', ef: { gerB: { B: -5 }, hukuk: 2, relGrup: { tutuklu: 2 } }, c: {} }; } },
  { id: 'uyap', ad: 'UYAP İnfaz Kayıt Kontrolü', kat: 'İdari', min: 3, ep: 1, acik: 'İnfaz hesaplamalarını ve tahliye tarihlerini kontrol edersiniz. Hesaplama hatası hukuka aykırı tutulmaya yol açar.',
    calis: function () {
      if (Math.random() < 0.4) return { txt: 'Bir kayıtta tutarsızlık var. Dosyayı açıyorsunuz…', ef: { simdi: 'infaz_hata' }, c: {} };
      return { txt: 'Son ayın kabul ve tahliye kayıtları müzekkerelerle tek tek karşılaştırıldı. Kayıtlar tutarlı.', ef: { hukuk: 1.5 }, c: {} };
    } },
  { id: 'kantin', ad: 'Kantin Denetimi', kat: 'İdari', min: 3, ep: 1, acik: 'Fiyatları, son kullanma tarihlerini ve kantin kartı hareketlerini incelersiniz.',
    calis: function () { if (Math.random() < 0.35) return { txt: 'Kantin kartı hareketlerinde tuhaf bir düzen var…', ef: { hukuk: 1, simdi: 'tefeci' }, c: {} }; return { txt: 'Fiyat listesi asıldı, tarihi geçmiş iki koli ürün iade edildi.', ef: { hukuk: 1, gerHepsi: -1 }, c: {} }; } },
  { id: 'yerlestir', ad: 'Oda ve Blok Yerleştirme', kat: 'Yönetim', min: 4, ep: 1, hedef: 'mahkum', ui: 'yerlestir', acik: 'Mahkumu başka bloğa alırsınız. Lideri yerinden etmek planları bozar; grupları karıştırmak gerilim ve hukuki sorun doğurur.' },
  { id: 'program', ad: 'İyileştirme Programı Başlat', kat: 'Yönetim', min: 4, ep: 1, ui: 'program', acik: 'SAMBA, öfke kontrolü, açık öğretim, meslek kursu, manevi rehberlik, aile programı.' },
  { id: 'kurul', ad: 'İdare ve Gözlem Kurulu', kat: 'Yönetim', min: 4, ep: 2, acik: 'İyi hal değerlendirmesi yapılır. Uygun hükümlüler açık kuruma ayrılır; diğerleri için iyileştirme hedefi konur.',
    calis: function () {
      var uygun = S.mahkumlar.filter(function (m) { return m.aktif && (m.grup === 'adli' || m.grup === 'koruma') && m.iyiHal >= 75 && m.risk < 50 && !m.lider; }).slice(0, 2);
      var txt = 'Kurul toplandı; ' + RI(28, 46) + ' hükümlünün dosyası görüşüldü.';
      uygun.forEach(function (m) { mahkumCikar(m, 'Açık kuruma ayrıldı'); });
      if (uygun.length) txt += ' ' + uygun.map(function (m) { return m.ad; }).join(' ve ') + ' açık kuruma ayrılmaya uygun bulundu.';
      S.mahkumlar.forEach(function (m) { if (m.aktif && m.iyiHal >= 60) m.iyiHal = kis(m.iyiHal + 3); });
      return { txt: txt + ' Diğerleri için bireysel iyileştirme hedefleri belirlendi.', ef: { islah: 3, gerHepsi: -1, hukuk: 1 }, c: {} };
    } },
  { id: 'toplanti', ad: 'Güvenlik Koordinasyon Toplantısı', kat: 'İstihbarat', min: 4, ep: 1, acik: 'Servis sorumlularından bilgi toplanır. İstihbarat artar, ilerlemiş tehditler panoda belirir.',
    calis: function () {
      var ef = { istHepsi: 8, bilgi: {} };
      Object.keys(S.komplo).forEach(function (k) { var p = S.komplo[k]; if (p.aktif) { if (p.ilerleme > 60) ef.bilgi[k] = 2; else if (p.ilerleme > 30) ef.bilgi[k] = 1; } });
      return { txt: 'Psikolog, sosyal servis, başmemurlar ve idare masaya oturdu. Her bloktan bir “dikkat edilecekler” listesi çıktı.', ef: ef, c: {} };
    } },
  { id: 'saglik', ad: 'Sağlık Taraması', kat: 'Yönetim', min: 4, ep: 1, bedel: 15000, acik: 'Tüm koğuşlarda sağlık taraması. Salgın riskini 10 gün düşürür, sağlığı artırır.',
    calis: function () { S.mahkumlar.forEach(function (m) { if (m.aktif) m.saglik = kis(m.saglik + 8); }); S.bayrak.salginKoruma = S.gun + 10; return { txt: 'İl Sağlık Müdürlüğü ekibiyle tarama yapıldı: deri hastalıkları, tüberküloz ve kronik hastalık takibi.', ef: { hukuk: 1, butce: -15000 }, c: {} }; } },
  { id: 'politika', ad: 'Kurum Politikaları', kat: 'Müdürlük', min: 5, ep: 0, ui: 'politika', acik: 'Arama sıklığı, sohbet hakkı, etkinlik, kantin, havalandırma ve telefon düzeni.' },
  { id: 'yatirim', ad: 'Donanım ve Yatırım', kat: 'Müdürlük', min: 5, ep: 1, ui: 'yatirim', acik: 'Kamera, X-ray, tarayıcı, sinyal kesici, iş yurdu ve diğer yatırımlar.' },
  { id: 'kadro', ad: 'CTE’den Personel Talebi', kat: 'Müdürlük', min: 5, ep: 1, acik: 'Ceza ve Tevkifevleri Genel Müdürlüğünden ek İKM kadrosu istersiniz. Onaylanırsa birkaç gün içinde iki yeni memur gelir.',
    calis: function () { if (S.talepler.some(function (t) { return t.tur === 'kadro'; })) return { iptal: true, hata: 'Bekleyen bir kadro talebiniz zaten var.' }; S.talepler.push({ tur: 'kadro', gun: S.gun + RI(4, 6), p: 0.75 }); return { txt: 'Doluluk oranı, nöbet açığı ve fazla mesai tabloları ekli resmi yazı CTE Personel Dairesine gönderildi.', ef: {}, c: {} }; } },
  { id: 'nakil', ad: 'Kurumlar Arası Nakil Talebi', kat: 'Müdürlük', min: 5, ep: 1, hedef: 'mahkum', acik: 'Güvenlik ve disiplin gerekçesiyle mahkumun başka kuruma naklini talep edersiniz. Gerekçesiz nakil hukuki risk taşır.',
    calis: function (m) { if (S.talepler.some(function (t) { return t.mId === m.id; })) return { iptal: true, hata: 'Bu mahkum için bekleyen bir talep var.' }; S.talepler.push({ tur: 'nakil', mId: m.id, gun: S.gun + 2, p: 0.45 + (m.risk >= 70 ? 0.25 : 0) + (m.gecmis.length ? 0.1 : 0) }); return { txt: m.ad + ' için gerekçeli nakil talebi CTE’ye iletildi. Sonuç iki gün içinde bekleniyor.', ef: { ger: -2 }, c: { blok: m.blok, m: m.id } }; } },
  { id: 'basavci', ad: 'Başsavcılık Koordinasyonu', kat: 'Müdürlük', min: 5, ep: 1, acik: 'Cumhuriyet Başsavcısı ile kurum durumunu görüşürsünüz. Hukuka uygunluk artar; üç gün boyunca kriz masasında destek alırsınız.',
    calis: function () { S.bayrak.basavciGun = S.gun; return { txt: 'Başsavcıvekiliyle kurumdaki riskler, bekleyen suç duyuruları ve olası kriz senaryoları görüşüldü. Jandarma komutanlığıyla ortak irtibat hattı teyit edildi.', ef: { hukuk: 3 }, c: {} }; } }
];
SV.EYLEM_MAP = {};
SV.EYLEMLER.forEach(function (e) { SV.EYLEM_MAP[e.id] = e; });

SV.eylemKullanilabilir = function (e) {
  if (e.min > rutbe()) return { ok: false, neden: SV.ROLLER[SV.ROL_SIRA[e.min - 1]].kisa + ' yetkisi' };
  if (e.ep > S.ep) return { ok: false, neden: 'EP yetersiz' };
  if (e.bedel && S.k.butce < e.bedel) return { ok: false, neden: 'Bütçe yetersiz' };
  if (e.kosul && !e.kosul()) return { ok: false, neden: e.id === 'gorus_nezaret' ? 'Bugün görüş yok' : 'Bekleyen iş yok' };
  return { ok: true };
};
SV.epHarca = function (n) { S.ep = Math.max(0, S.ep - n); S.epKul += n; };
SV.eylemYap = function (id, hedefId) {
  var e = SV.EYLEM_MAP[id];
  var k = SV.eylemKullanilabilir(e);
  if (!k.ok) return { hata: k.neden };
  var hedef = null;
  if (e.hedef === 'blok') { hedef = S.bloklar[hedefId]; if (!hedef) return { hata: 'Blok seçin.' }; if (!kapsamda(hedef.id)) return { hata: 'Bu blok görev alanınız dışında.' }; }
  if (e.hedef === 'mahkum') { hedef = mahkum(hedefId); if (!hedef || !hedef.aktif) return { hata: 'Mahkum seçin.' }; if (!kapsamda(hedef.blok) && e.min < 4) return { hata: 'Bu mahkum görev alanınız dışında.' }; }
  var r = e.calis(hedef) || {};
  if (r.iptal) return { hata: r.hata || 'İşlem yapılamadı.' };
  S.ep -= e.ep; S.epKul += e.ep;
  var d = etkiUygula(r.ef, baglamCoz(r.c || {}));
  log(hedef && hedef.ad ? hedef.ad : 'Kurum', e.ad + (hedef && hedef.ad ? '' : ''), 'eylem');
  araOlay();
  return { baslik: e.ad, txt: r.txt, d: d, mev: r.mev || e.mev };
};
function araOlay() {
  if (S.bugun.olay < 3 && Math.random() < 0.3) { var o = olaySec(); if (o) { S.bugun.olay++; S.kuyruk.push(o); } }
}
SV.araOlay = araOlay;

/* ---------- birebir görüşme ---------- */
var SOZ = {
  samimi: { pos: ['“Sağ ol amirim. Burada insan yerine koyan az.”', '“Çayını içerim ama borçlu kalmam, bilesin.”', '“Annem hep derdi: devletin kapısında da insan var.”'], neg: ['“Bu tatlı dil neyin karşılığı?”', '“Bugün samimisin, yarın oda araması. Bilirim ben bu işleri.”'] },
  resmi: { pos: ['“Anlaşıldı. Kurallar neyse ona uyarım.”', '“Hakkımı kanunla isterim, ben de kanunla konuşanı severim.”'], neg: ['“Resmi konuşmanı tutanağa da yazarsın herhalde.”'] },
  uyari: { pos: ['“Tamam, tamam. Sınırı anladım.”', '“Haklısın, koğuşta biraz fazla sesimiz çıktı.”'], neg: ['“Tehdit mi ediyorsun? Avukatıma söyleyeceğim.”', '“Sen de gidersin, ben buradayım. Unutma.”'] },
  dert: { pos: ['“Kızım bu yıl liseyi bitiriyor. Mezuniyetine gidemeyeceğim.”', '“Geceleri uyuyamıyorum. Mahkemeyi düşünüyorum hep.”', '“Kimse sormuyordu. Sağ ol.”'], neg: ['“Derdimi sana mı anlatacağım?”'] }
};
var IPUCU_SOHBET = {
  firar: '“E Blok’tan gece tıkırtı geliyormuş. Kurt’un odasından. Ben söylemedim.”',
  cete: '“Akrep’in adamları havalandırmada Kuzgun’lara hesap soracak. Tarih bile konuştular.”',
  aclik: '“D’de açlık grevi hazırlığı var. Sohbet hakkı ve kitaplar için. Listeyi Erkol hazırlıyor.”',
  rusvet: '“Paket görüş günü değil, nöbet değişiminde geliyor. Sizden biri taşıyor, amirim.”',
  radikal: '“Ebu Hamza’nın adamları bizim koğuştaki gençlere para teklif ediyor. Namaza zorluyorlar.”',
  kodlu: '“Ulu Hoca’nın mektupları hep aynı dualarla başlıyor. Ama her seferinde sayfa sayısı farklı.”'
};
SV.IPUCU_SOHBET = IPUCU_SOHBET;
SV.TONLAR = [
  { id: 'samimi', ad: 'Samimi sohbet', not: 'Güven ↑, saygı ↓' },
  { id: 'resmi', ad: 'Resmi ve net', not: 'Saygı ↑, güven ↑ az' },
  { id: 'uyari', ad: 'Uyar, sınır koy', not: 'Saygı ↑↑, güven ↓' },
  { id: 'dert', ad: 'Derdini dinle', not: 'Ruh hali ↑, güven ↑' },
  { id: 'bilgi', ad: 'Bilgi iste', not: 'Güven ≥ 35 gerekir' }
];
SV.sohbetYap = function (mId, ton) {
  var m = mahkum(mId); if (!m || S.ep < 1) return null;
  SV.epHarca(1);
  var c = { m: m.id, blok: m.blok }, ef, soz, ek = '';
  var manip = m.ozellik.indexOf('Manipülatif') >= 0;
  if (ton === 'samimi') { ef = { rel: { m: [6, -1] }, ruh: { m: 5 } }; soz = sec(m.guven >= -10 ? SOZ.samimi.pos : SOZ.samimi.neg); }
  else if (ton === 'resmi') { ef = { rel: { m: [2, 4] } }; soz = sec(m.saygi >= 25 ? SOZ.resmi.pos : SOZ.resmi.neg); }
  else if (ton === 'uyari') { ef = { rel: { m: [-5, 7] }, ger: -1 }; soz = sec(m.ozellik.indexOf('Saldırgan') >= 0 || m.lider ? SOZ.uyari.neg : SOZ.uyari.pos); if (m.ozellik.indexOf('Saldırgan') >= 0) ef.ger = 1; }
  else if (ton === 'dert') { ef = { rel: { m: [4, 1] }, ruh: { m: 10 } }; soz = sec(m.guven > -20 ? SOZ.dert.pos : SOZ.dert.neg); if (m.ozellik.indexOf('İntihar Riski') >= 0 && m.ruh < 40) ek = ' Konuşmanın sonunda gözleri doldu. Psikososyal servise yönlendirmek iyi olabilir.'; }
  else {
    var sadik = m.ozellik.indexOf('Sadık Asker') >= 0 || m.ozellik.indexOf('Örgüt Disiplini') >= 0;
    var esik = sadik ? 60 : 35;
    var p = blokKomplolari(m.blok).filter(function (x) { return x.lider !== m.id && x.bilgi < 2; })[0];
    if (m.guven >= esik && !m.lider) {
      ef = { rel: { m: [-3, 0] }, ist: 12 };
      if (p) { ef.bilgi = {}; ef.bilgi[p.id] = 2; soz = IPUCU_SOHBET[p.id]; ek = ' Bilgi tehdit panosuna işlendi.'; }
      else soz = '“Koğuşta şu an ' + (S.bloklar[m.blok].kac > 40 ? 'epey' : 'az') + ' mal var. Kimin dolabında olduğunu sorma, söylemem.”';
    } else if (m.lider) { ef = { rel: { m: [-6, 2] } }; soz = '“Benden muhbirlik mi bekliyorsun? Yanlış kapı.”'; }
    else { ef = { rel: { m: [-6, 0] } }; soz = sadik ? '“Örgütüm hakkında konuşmam. Boşuna uğraşma.”' : '“Muhbir mi arıyorsun? Duyan olursa beni burada yaşatmazlar.”'; }
  }
  if (manip && m.guven >= 30 && m.saygi < 35 && !S.bayrak['iyilik_' + m.id] && Math.random() < 0.6) { S.bayrak['iyilik_' + m.id] = true; S.planli.push({ id: 'iyilik', gun: S.gun + 1, c: { m: m.id, blok: m.blok } }); ek += ' Ayrılırken omzunuza dokundu: “Bir ara bir ricam olacak.”'; }
  var d = etkiUygula(ef, baglamCoz(c));
  log(m.ad, 'Birebir görüşme (' + SV.TONLAR.filter(function (t) { return t.id === ton; })[0].ad + ')', 'eylem');
  araOlay();
  return { baslik: 'Birebir Görüşme', txt: '<p class="soz">' + soz + '</p>' + (ek ? '<p>' + ek + '</p>' : ''), d: d };
};

/* ---------- mektup okuma ---------- */
SV.mektupKarar = function (mod) {
  SV.epHarca(1);
  var ef, txt;
  if (mod === 'olculu') { ef = { hukuk: 1, plot: { kodlu: -25, radikal: -5 }, istB: { D: 12, C: 6 }, bugun: { mektup: true } }; if (S.komplo.kodlu.aktif && S.komplo.kodlu.ilerleme > 20) ef.bilgi = { kodlu: 2 }; txt = 'Komisyon 214 mektubu inceledi. Üç mektup, aynı dua kalıplarının farklı sayfa düzenleriyle tekrarlandığı gerekçesiyle sakıncalı bulundu; gerekçeli karar tebliğ edildi.'; }
  else if (mod === 'genis') { ef = { hukuk: -4, plot: { kodlu: -35, radikal: -8 }, istB: { D: 15, C: 6 }, gerB: { D: 6 }, relGrup: { teror: -4 }, bugun: { mektup: true } }; txt = 'Komisyon “şüpheli” bulduğu tüm mektupları bekletti. Kodlu yazışmalar kesildi ama 40’tan fazla aile mektubu da gecikti. İzleme Kurulu’na şikayetler başladı.'; }
  else { ef = { hukuk: -1, plot: { kodlu: 4 }, relGrup: { teror: 2 } }; txt = 'Yoğunluk nedeniyle mektuplar göz gezdirilerek teslim edildi. Komisyon kararı imzalandı ama içerik denetimi fiilen yapılmadı.'; }
  var d = etkiUygula(ef, {});
  log('Mektup Okuma Komisyonu', { olculu: 'Mevzuata uygun denetim', genis: 'Geniş kapsamlı bekletme', hizli: 'Yüzeysel denetim' }[mod], 'idari');
  return { baslik: 'Mektup Okuma Komisyonu', txt: txt, d: d, mev: '5275 s. K. md. 68: Sakıncalı mektuplar gerekçeli kararla verilmez; karar tebliğ edilir, başvuru yolu açıktır.' };
};

/* ---------- yerleştirme / program / politika / yatırım ---------- */
SV.yerlestir = function (mId, hedef) {
  var m = mahkum(mId); if (!m || m.blok === hedef || S.ep < 1) return null;
  SV.epHarca(1);
  var hg = S.bloklar[hedef].grup, ef = { gerB: {} }, notlar = [];
  var uyum = hg === m.grup || (hedef === 'K' && m.ozellik.indexOf('Hedefte') >= 0) || (hedef === 'E' && m.risk >= 75);
  if (!uyum) { ef.hukuk = -3; ef.gerB[hedef] = 8; notlar.push('Sınıflandırma ilkesine aykırı yerleştirme: farklı suç gruplarını karıştırmak gerilim ve şikayet doğurur.'); if (m.grup === 'teror') { ef.plot = { radikal: 15 }; } }
  else { ef.hukuk = 1; notlar.push('Yerleştirme sınıflandırma ilkesine uygun.'); }
  Object.keys(S.komplo).forEach(function (k) { var p = S.komplo[k]; if (p.aktif && p.lider === m.id) { ef.plot = ef.plot || {}; ef.plot[k] = (ef.plot[k] || 0) - 40; notlar.push(p.ad + ' liderinden koptu; ciddi sekteye uğradı.'); } });
  ef.gerB[m.blok] = (ef.gerB[m.blok] || 0) - 2;
  if (hedef === 'E' && m.grup !== 'tehlikeli') ef.ruh = { m: -10 };
  if (hedef === 'K' && m.ozellik.indexOf('Hedefte') >= 0) ef.ruh = { m: 12 };
  ef.tasi = { m: hedef };
  var d = etkiUygula(ef, baglamCoz({ m: m.id, blok: m.blok }));
  return { baslik: 'Yerleştirme', txt: m.ad + ' ' + adEk(S.bloklar[hedef].ad, 'dat') + ' alındı. ' + notlar.join(' '), d: d };
};
SV.programBedel = function (p) { return Math.round(p.bedel * (S.oyuncu.rol === 'ikinci' ? 0.75 : 1)); };
SV.programBaslat = function (pid, blok) {
  var p = SV.PROGRAMLAR.filter(function (x) { return x.id === pid; })[0];
  var bedel = SV.programBedel(p);
  if (S.ep < 1 || S.k.butce < bedel || programAktif(pid, blok)) return null;
  SV.epHarca(1);
  S.programlar.push({ id: pid, blok: blok, bitis: S.gun + p.sure, ad: p.kisa });
  var d = etkiUygula({ butce: -bedel, islah: 1 }, {});
  log(S.bloklar[blok].ad, p.kisa + ' programı başladı (' + p.sure + ' gün).', 'idari');
  return { baslik: 'İyileştirme Programı', txt: p.ad + ' ' + adEk(S.bloklar[blok].ad, 'loc') + ' başladı. ' + p.sure + ' gün sürecek. ' + p.ef, d: d };
};
SV.politikaDegistir = function (k, v) {
  if (S.pol[k] === v) return null;
  if (S.polGun[k] === S.gun) return { hata: 'Bu politika bugün zaten değiştirildi.' };
  var eski = S.pol[k];
  var sira = SV.POLITIKALAR[k].sec.map(function (x) { return x.id; });
  var kisit = (k === 'arama' && sira.indexOf(v) > sira.indexOf(eski)) || (k !== 'arama' && sira.indexOf(v) < sira.indexOf(eski)) || (k === 'kantin' && v === 'yuksek');
  if (k === 'havalandirma') kisit = false;
  S.polGun[k] = S.gun;
  var ef = { pol: {} }; ef.pol[k] = v;
  if (kisit) ef.gerHepsi = 1.5; else ef.gerHepsi = -0.5;
  var d = etkiUygula(ef, {});
  log('Müdürlük', SV.POLITIKALAR[k].ad + ': ' + polAd(k, v), 'idari');
  return { d: d };
};
SV.donanimAl = function (id) {
  var x = SV.DONANIM.filter(function (y) { return y.id === id; })[0];
  if (S.don[id] || S.k.butce < x.bedel || S.ep < 1) return null;
  SV.epHarca(1);
  S.don[id] = true;
  var ef = { butce: -x.bedel };
  if (id === 'cctv') ef.guv = 6;
  if (id === 'xray') ef.guv = 3;
  if (id === 'tarayici') { ef.guv = 3; ef.hukuk = 2; }
  if (id === 'jammer') { ef.guv = 3; ef.gerB = { C: 8, D: 5 }; ef.plot = { rusvet: -15, kodlu: -10 }; }
  if (id === 'atolye') ef.islah = 5;
  if (id === 'kutuphane') ef.islah = 3;
  if (id === 'spor') ef.gerHepsi = -3;
  var d = etkiUygula(ef, {});
  log('Müdürlük', x.ad + ' devreye alındı.', 'idari');
  return { baslik: 'Yatırım', txt: x.ad + ' ihalesi tamamlandı ve devreye alındı. ' + x.acik, d: d };
};

/* ---------- personel eylemleri ---------- */
SV.PERSONEL_EYLEM = [
  { id: 'tesekkur', ad: 'Teşekkür et', min: 1, ep: 0, acik: 'Moral +8 (günde bir kez)' },
  { id: 'izin', ad: 'Yarın izin ver', min: 2, ep: 0, acik: 'Yarın dinlenir, yorgunluk düşer' },
  { id: 'egitim', ad: 'Hizmet içi eğitime gönder', min: 4, ep: 1, acik: '3 gün yok; deneyim ve dürüstlük artar (4769 s. K.)' },
  { id: 'sorusturma', ad: 'Disiplin soruşturması aç', min: 4, ep: 1, acik: '657 s. DMK; yanlış kişiye açılırsa moral çöker' }
];
SV.personelEylem = function (pid, tur) {
  var p = personel(pid); if (!p || p.ayrildi) return null;
  var e = SV.PERSONEL_EYLEM.filter(function (x) { return x.id === tur; })[0];
  if (e.min > rutbe()) return { hata: 'Yetkiniz yok.' };
  if (e.ep > S.ep) return { hata: 'EP yetersiz.' };
  var c = baglamCoz({ p: pid }), ef = {}, txt = '';
  if (tur === 'tesekkur') {
    if (S.bugun.bayrak['tsk_' + pid]) return { hata: 'Bugün zaten teşekkür ettiniz.' };
    S.bugun.bayrak['tsk_' + pid] = true; ef = { pMoral: 8 }; p.guven = kis(p.guven + 5); txt = p.ad + ': “Sağ olun amirim, bu nöbetler insanı yıpratıyor.”';
    if (rutbe() === 1) txt = p.ad + ': “Eyvallah kardeşim. Sen de dikkat et, C’de işler karışık.”';
  } else if (tur === 'izin') { p.izinGun = S.gun + 1; txt = p.ad + ' yarın izinli olacak.'; ef = { pMoral: 4 }; }
  else if (tur === 'egitim') { p.egitim = S.gun + 3; p.gorev = null; ef = { pm: 1 }; txt = p.ad + ' üç günlük hizmet içi eğitime (CTE Eğitim Merkezi) gönderildi.'; }
  else if (tur === 'sorusturma') {
    if (p.durustluk < 35) {
      ef = { pAyril: true, hukuk: 4, sicil: 5, guv: 3, pm: -2, plot: { rusvet: -100 } };
      txt = 'Kamera kayıtları, HTS dökümü ve tanık beyanları ' + adEk(p.ad, 'gen') + ' kaçakçılık ağıyla bağlantısını doğruladı. 657 sayılı DMK uyarınca görevden uzaklaştırıldı; TCK 252 ve 297 kapsamında Başsavcılığa suç duyurusunda bulunuldu.';
      S.komplo.rusvet.aktif = false; S.komplo.rusvet.bekle = S.gun + 20;
    } else {
      ef = { pMoral: -30, pm: -8, hukuk: -3, sicil: -2 }; p.guven = kis(p.guven - 30);
      txt = 'Soruşturmada ' + p.ad + ' aleyhine hiçbir delil bulunamadı. Haksız yere şüphe altında kalan memur ve ekip arkadaşları kırgın.';
    }
  }
  SV.epHarca(e.ep);
  var d = etkiUygula(ef, c);
  log('Personel', p.ad + ': ' + e.ad, 'personel');
  return { baslik: e.ad, txt: txt, d: d };
};

/* ---------- gün döngüsü ---------- */
function anlik() { return { k: JSON.parse(JSON.stringify(S.k)), og: ortGer() }; }
SV.gunBasla = function () {
  S.faz = 'gunduz';
  S.ep = SV.ROLLER[S.oyuncu.rol].ep; S.epKul = 0;
  S.bugun = { olay: 0, bayrak: {}, bas: anlik() };
  S.personel.forEach(function (p) { if (p.egitim && p.egitim === S.gun && !p.ayrildi) { p.deneyim += 3; p.durustluk = kis(p.durustluk + 10); p.moral = kis(p.moral + 6); log('Personel', p.ad + ' hizmet içi eğitimden döndü.', 'personel'); } });
  if (rutbe() < 2 || !S.nobetElle) otoNobet();
  else S.personel.forEach(function (p) { if (p.izinGun === S.gun || (p.egitim > S.gun)) { p.gorev = null; p.izinli = p.izinGun === S.gun; } });
  S.kuyruk = [];
  S.planli = S.planli.filter(function (p) { if (p.gun <= S.gun) { S.kuyruk.push(p); return false; } return true; });
  if (S.kriz && S.kriz.tur === 'aclik') {
    S.kriz.gun++;
    S.kriz.saglik = kis(S.kriz.saglik - (S.kriz.tibbi ? 3 : 5.5));
    if (!S.kriz.npc && kapsamda('D')) S.kuyruk.unshift({ id: 'aclik_gun', c: { blok: 'D', m: S.kriz.lider } });
  }
  kanca('gunBasi', S);
  if (S.kuyruk.length < 2 && Math.random() < 0.85) { var o = olaySec(); if (o) { S.bugun.olay++; S.kuyruk.push(o); } }
  var sayim = SV.BLOK_ID.map(function (id) { var b = S.bloklar[id]; return { id: id, ad: b.ad, mevcut: b.mevcut, kap: b.kap, eksik: b.eksik || 0 }; });
  SV.BLOK_ID.forEach(function (id) { S.bloklar[id].eksik = 0; });
  return { sayim: sayim, toplam: toplamMevcut() };
};

SV.gunuBitir = function () {
  var rapor = { gun: S.gun, tarih: SV.tarihYazi(S.gun), olaylar: [], notlar: [], denetim: null, donemSonu: false };
  var bas = S.bugun.bas || anlik();
  var gorus = SV.gorusBugun();
  var cumartesi = SV.haftaGunu(S.gun) === 6;

  // programlar
  S.programlar = S.programlar.filter(function (p) {
    var b = S.bloklar[p.blok];
    b.ger = kis(b.ger - (p.id === 'ofke' ? 1.6 : 0.8));
    if (p.id === 'samba') b.kac = kis(b.kac - 1.2);
    blokMahkumlari(p.blok).forEach(function (m) { m.iyiHal = kis(m.iyiHal + 0.6); m.ruh = kis(m.ruh + 0.8); if (p.id === 'samba' && m.ozellik.indexOf('Bağımlı') >= 0) m.saglik = kis(m.saglik + 2); });
    if (S.gun >= p.bitis) {
      S.donem.programTamam++; S.ist.programTamam++;
      var bonus = { samba: 3, ofke: 3, egitim: 4, meslek: 6, manevi: 3, aile: 3 }[p.id];
      S.k.islah = kis(S.k.islah + bonus);
      if (p.id === 'samba') blokMahkumlari(p.blok).forEach(function (m) { if (m.ozellik.indexOf('Bağımlı') >= 0 && Math.random() < 0.5) { m.ozellik.splice(m.ozellik.indexOf('Bağımlı'), 1); } });
      rapor.notlar.push(p.ad + ' programı ' + adEk(b.ad, 'loc') + ' tamamlandı. Islah +' + bonus + '.');
      log(b.ad, p.ad + ' programı tamamlandı; sertifikalar dağıtıldı.', 'idari');
      return false;
    }
    return true;
  });

  // bloklar
  var aramaCarpan = { gevsek: 1.4, rutin: 1, siki: 0.7, cokSiki: 0.45 }[S.pol.arama];
  var aramaGer = { gevsek: -0.8, rutin: 0, siki: 0.8, cokSiki: 2 }[S.pol.arama];
  var polGer = ({ kapali: 1.5, '5': 0, '10': -1.2 })[S.pol.sohbet] + ({ az: 1, normal: 0, yogun: -1.2 })[S.pol.etkinlik] + ({ ucuz: -0.8, standart: 0, yuksek: 1 })[S.pol.kantin] + (S.pol.telefon === 'odul' ? -0.4 : S.pol.telefon === 'goruntulu' ? -0.7 : 0) + aramaGer;
  var bazGer = { adli: 0.35, tutuklu: 0.55, organize: 0.35, teror: 0.25, tehlikeli: 0.45, koruma: 0.1 };
  var grupKac = { adli: 1.1, tutuklu: 1, organize: 1.5, teror: 0.6, tehlikeli: 0.8, koruma: 0.3 };
  var giris = kapsama('giris'), gorusK = kapsama('gorus'), yz = yozlasmis();
  SV.BLOK_ID.forEach(function (id) {
    var b = S.bloklar[id], cov = kapsama(id), r = b.mevcut / b.kap;
    var d = bazGer[b.grup] + (r > 1 ? (r - 1) * 4.5 : 0) + (1 - Math.min(cov, 1)) * 4 + polGer + b.kac / 60 - (S.don.spor ? 0.6 : 0) - (S.don.kutuphane ? 0.3 : 0) + R(-1.8, 1.8) - (b.ger - 35) * 0.12;
    blokKomplolari(id).forEach(function (p) { d += p.ilerleme / 90; });
    if (S.pol.havalandirma === 'ayri' && id === 'C') d -= 0.8;
    if (gorus.indexOf(id) >= 0 && programAktif('aile', id)) d -= 1;
    b.ger = kis(b.ger + d);
    var giren = S.don.antidrone ? 0.3 : 0.6;
    if (gorus.indexOf(id) >= 0 && S.don.cocukGorus) b.ger = kis(b.ger - 0.5);
    if (gorus.indexOf(id) >= 0) {
      giren += (3 + (100 - S.k.guv) / 20) * (cumartesi ? 0.6 : 1);
      giren *= aramaCarpan * (S.don.xray ? 0.6 : 1) * (S.don.tarayici ? 0.7 : 1) * (giris < 0.8 ? 1.3 : 1) * (gorusK < 0.8 ? 1.25 : 1) * (S.bugun.bayrak.gorusNezaret ? 0.5 : 1) * ((S.bugun.bayrak.gorusPlan || S.bayrak.gorusPlan === S.gun) ? 0.6 : 1) * (S.bugun.bayrak.gorusKabul ? 0.6 : 1);
    }
    if (yz && (yz.gorev === id || (id === 'C' && ['giris', 'gorus'].indexOf(yz.gorev) >= 0)) && S.komplo.rusvet.aktif) giren += 3;
    if (programAktif('samba', id)) giren *= 0.8;
    if (S.pol.telefon === 'odul') giren *= 0.9;
    if (S.pol.telefon === 'goruntulu' && b.grup !== 'teror') giren *= 0.85;
    b.kac = kis(b.kac * 0.95 + giren * grupKac[b.grup]);
    b.ist = kis(b.ist - 4 + (S.don.cctv ? 3 : 0) + (kapsama('kontrol') >= 1 ? 1 : 0) + (S.oyuncu.rol === 'memur' && S.oyuncu.blok === id ? 3 : 0));
  });

  // komplolar
  komploIlerlet().forEach(function (y) { rapor.olaylar.push('İstihbarat: ' + y + '.'); });

  // isyan kontrolü
  SV.BLOK_ID.forEach(function (id) {
    var b = S.bloklar[id];
    if (b.ger >= 88) b.yuksek++; else b.yuksek = 0;
    if (b.yuksek >= 2 && !S.planli.some(function (p) { return p.kriz === 'isyan'; })) {
      b.yuksek = 0;
      if (kapsamda(id)) { S.planli.push({ kriz: 'isyan', gun: S.gun + 1, c: { blok: id } }); rapor.olaylar.push(b.ad + ': gerilim iki gündür kritik seviyede. Gece boyunca kapılar vuruldu, sloganlar atıldı.'); }
      else { krizOtomatik({ kriz: 'isyan', c: { blok: id } }); rapor.olaylar.push(b.ad + ': isyan girişimi amirlerce bastırıldı.'); }
    }
  });

  // gece olayları
  var GECE = { adli: ['kavga', 'bonzai', 'kumar', 'yangin'], tutuklu: ['kavga', 'bonzai', 'kapi_vurma'], organize: ['kavga', 'cete_tehdit', 'tefeci'], teror: ['slogan', 'sayim_reddi'], tehlikeli: ['saldiri', 'kendine_zarar'], koruma: ['koruma_hedef'] };
  SV.BLOK_ID.forEach(function (id) {
    var b = S.bloklar[id];
    var p = Math.max(0, (b.ger - 45) / 110) + b.kac / 450;
    if (S.bugun.bayrak['hav_' + id]) p *= 0.5;
    if (Math.random() < p) {
      var olay = sec(GECE[b.grup]);
      if (kapsamda(id)) { S.planli.push({ id: olay, gun: S.gun + 1, blok: id }); }
      else {
        etkiUygula({ gerB: (function () { var o = {}; o[id] = 3; return o; })(), duz: -1 }, {});
        rapor.olaylar.push(b.ad + ': gece ' + pad(RI(0, 4)) + ':' + pad(RI(0, 59)) + ' ' + { kavga: 'kavga ihbarı', bonzai: 'madde krizi', kumar: 'kumar borcu kavgası', yangin: 'battaniye yakma', kapi_vurma: 'kapı vurma eylemi', cete_tehdit: 'çete tehdidi', tefeci: 'tefecilik şikayeti', slogan: 'slogan eylemi', sayim_reddi: 'sayım gerginliği', saldiri: 'personele saldırı girişimi', kendine_zarar: 'kendine zarar verme', koruma_hedef: 'tehdit notu' }[olay] + '. Gece başmemuru Nuri Çelik müdahale etti.');
      }
    }
  });

  // intihar riski
  S.mahkumlar.forEach(function (m) {
    if (!m.aktif || m.ozellik.indexOf('İntihar Riski') < 0 || m.ruh >= 25) return;
    if (Math.random() < 0.18) {
      if (kapsamda(m.blok)) S.planli.push({ id: 'intihar', gun: S.gun + 1, c: { m: m.id, blok: m.blok } });
      else if (Math.random() < 0.5) { m.ruh = 35; rapor.olaylar.push(S.bloklar[m.blok].ad + ': bir intihar girişimi koğuş arkadaşlarınca fark edilip önlendi.'); }
    }
  });

  // açlık grevi
  if (S.kriz && S.kriz.tur === 'aclik') {
    var kz = S.kriz;
    if (kz.npc || !kapsamda('D')) {
      kz.tibbi = true;
      if (kz.gun >= RI(8, 12)) { SV.aclikBitir('amirlerin müzakeresiyle, bazı taleplerin kısmen karşılanması sonucu'); rapor.olaylar.push('D Blok: açlık grevi müzakereyle sona erdi.'); }
    } else if (kz.saglik <= 30 && !kz.tibbi && Math.random() < 0.35) {
      var l = mahkum(kz.lider);
      etkiUygula({ olum: 1, sicil: -20, hukuk: -18, gerHepsi: 10, duz: -8 }, baglamCoz({ blok: 'D' }));
      rapor.olaylar.push('D Blok: açlık grevindeki bir hükümlü tıbbi takip yapılmadığı için hayatını kaybetti. Başsavcılık soruşturma başlattı; olay kamuoyunda büyük tepki çekti.');
      SV.aclikBitir('bir grevcinin ölümü üzerine');
      if (l) l.ruh = 10;
    } else if (kz.saglik <= 18) {
      SV.aclikBitir('grevciler hastaneye sevk edildi; grev hastanede sürüyor');
      etkiUygula({ gerB: { D: 6 }, hukuk: -2 }, {});
      rapor.olaylar.push('D Blok: sağlığı kritikleşen grevciler hastaneye sevk edildi.');
    }
  }

  // mahkumlar
  S.mahkumlar.forEach(function (m) {
    if (!m.aktif) return;
    var b = S.bloklar[m.blok];
    m.ruh = kis(m.ruh + (50 - m.ruh) * 0.05 - (b.ger - 50) / 40 + (m.guven > 40 ? 0.5 : 0) + R(-2, 2));
    m.saglik = kis(m.saglik + (m.ozellik.indexOf('Kronik Hasta') >= 0 ? -0.8 : 0.4) + (S.don.revir ? 0.3 : 0));
    if (m.hucre && m.hucre <= S.gun) { m.hucre = 0; }
    if (m.guven > 0) m.guven = m.guven - 0.4;
  });

  // nüfus
  [['A', 0, 3, 0, 2], ['B', 0, 4, 0, 3], ['C', 0, 1, 0, 1], ['D', 0, 1, 0, 1]].forEach(function (x) {
    var b = S.bloklar[x[0]]; var gel = RI(x[1], x[2]), git = RI(x[3], x[4]);
    if (b.mevcut > b.kap * 1.22) git += RI(0, 2);
    b.mevcut = Math.max(Math.round(b.kap * 0.8), Math.min(Math.round(b.kap * 1.38), b.mevcut + gel - git));
  });

  // personel
  var ekGor = { gevsek: -1, rutin: 0, siki: 2, cokSiki: 4 }[S.pol.arama] + (S.pol.havalandirma === 'ayri' ? 1 : 0);
  S.personel.forEach(function (p) {
    if (p.ayrildi || p.egitim > S.gun) return;
    if (p.izinli || !p.gorev) p.yor = kis(p.yor - 35);
    else p.yor = kis(p.yor + ((['E', 'A', 'C'].indexOf(p.gorev) >= 0 ? 11 : 8) + ekGor) * vd().yor);
    p.moral = kis(p.moral + (p.yor > 75 ? -3 : 0.6) + vd().moral + (S.k.pm - 50) / 50);
  });
  if (!yozlasmis() && Math.random() < 0.03) { var zayif = S.personel.filter(function (p) { return !p.ayrildi && p.moral < 35; })[0]; if (zayif) zayif.durustluk = RI(15, 30); }

  // talepler
  S.talepler = S.talepler.filter(function (t) {
    if (t.gun > S.gun) return true;
    if (t.tur === 'kadro') {
      if (Math.random() < t.p) {
        var yeni = [sec(SV.ADLAR) + ' ' + sec(SV.SOYADLAR), sec(SV.ADLAR) + ' ' + sec(SV.SOYADLAR)];
        yeni.forEach(function (ad) { S.personel.push({ id: 'P' + (S.seq++), ad: ad, deneyim: 1, ozellik: 'Acemi', kadin: false, gorev: null, izinli: false, yor: 5, moral: 75, durustluk: RI(55, 95), guven: 20, izinGun: 0, egitim: 0, supheli: false, ayrildi: false }); });
        rapor.notlar.push('CTE kadro talebini onayladı: ' + yeni.join(' ve ') + ' göreve başladı.');
        log('CTE', 'İki yeni İKM ataması yapıldı.', 'personel');
      } else rapor.notlar.push('CTE kadro talebini “genel kadro yetersizliği” gerekçesiyle reddetti.');
    } else if (t.tur === 'nakil') {
      var m = mahkum(t.mId);
      if (m && m.aktif) {
        if (Math.random() < t.p) {
          var hk = m.risk < 60 ? -2 : 0;
          mahkumCikar(m, 'Başka kuruma nakledildi');
          etkiUygula({ hukuk: hk, relGrup: (function () { var o = {}; o[m.grup] = -3; return o; })() }, {});
          rapor.notlar.push('CTE ' + adEk(m.ad, 'gen') + ' naklini onayladı; sevk jandarma refakatinde yapıldı.');
        } else rapor.notlar.push('CTE ' + m.ad + ' için nakil talebini yeterli gerekçe bulunmadığından reddetti.');
      }
    }
    return false;
  });

  // dilekçeler
  var yeniD = RI(1, 3); for (var i = 0; i < yeniD; i++) dilekceUret();
  var eski = S.dilekceler.filter(function (d) { return S.gun - d.gun > 4; }).length;
  var eskiDis = S.disiplin.filter(function (d) { return S.gun - d.gun > 5; }).length;
  {
    var npcD = rutbe() < 3 ? RI(1, 3) : rutbe() === 3 ? RI(0, 1) : RI(0, 2), npcF = rutbe() < 3 ? 2 : rutbe() === 3 ? 0 : 1;
    S.dilekceler.splice(0, Math.min(S.dilekceler.length, npcD));
    for (var nf = 0; nf < npcF && S.disiplin.length; nf++) { var f = S.disiplin.shift(); var fm = mahkum(f.mId); if (fm) fm.gecmis.push(SV.tarihYazi(S.gun, true) + ': ' + SV.DISIPLIN_EYLEM[f.eylem].ad + ' → kurul kararı'); }
  }

  // küresel göstergeler
  var postlar = SV.NOBET.map(function (n) { return Math.min(1.2, kapsama(n.id)); });
  var ortCov = postlar.reduce(function (a, b) { return a + b; }, 0) / postlar.length;
  var calisan = S.personel.filter(function (p) { return !p.ayrildi && p.gorev && !p.izinli; });
  var ortYor = calisan.length ? calisan.reduce(function (a, p) { return a + p.yor; }, 0) / calisan.length : 50;
  var og = ortGer();
  var guvH = 30 + ortCov * 32 + (S.don.cctv ? 8 : 0) + (S.don.xray ? 4 : 0) + (S.don.tarayici ? 4 : 0) + (S.don.jammer ? 4 : 0) - Math.max(0, ortYor - 50) / 3 + Math.min(S.tatbikat, 3) * 2;
  S.k.guv = kis(S.k.guv + (guvH - S.k.guv) * 0.18);
  var duzH = 95 - og * 0.9 + ({ gevsek: -6, rutin: 0, siki: 4, cokSiki: 7 })[S.pol.arama];
  S.k.duz = kis(S.k.duz + (duzH - S.k.duz) * 0.15);
  var eksikNobet = postlar.filter(function (x) { return x < 0.5; }).length;
  var pmH = 82 - ortYor * 0.4 + (S.k.guv - 50) / 10 - eksikNobet * 1.5;
  S.k.pm = kis(S.k.pm + (pmH - S.k.pm) * 0.12 + (S.oyuncu.rol === 'basmemur' ? 1 : 0));
  S.k.hukuk = kis(S.k.hukuk + (62 - S.k.hukuk) * 0.03 - eski * 0.3 - eskiDis * 0.3 - (S.pol.arama === 'cokSiki' ? 0.8 : 0) - (S.pol.sohbet === 'kapali' ? 0.5 : 0) + (S.don.tarayici ? 0.3 : 0) + (S.oyuncu.rol === 'idare' && S.dilekceler.length <= 3 ? 0.4 : 0));
  var ortIyi = 0, nIyi = 0; S.mahkumlar.forEach(function (m) { if (m.aktif) { ortIyi += m.iyiHal; nIyi++; } });
  var islahH = 22 + S.programlar.length * 7 + (S.don.kutuphane ? 6 : 0) + (S.don.atolye ? 8 : 0) + ({ az: -4, normal: 0, yogun: 5 })[S.pol.etkinlik] + ({ kapali: -4, '5': 0, '10': 5 })[S.pol.sohbet] + (S.pol.telefon === 'odul' ? 3 : S.pol.telefon === 'goruntulu' ? 4 : 0) + (nIyi ? ortIyi / nIyi / 8 : 0) + (SV.calisanSayisi ? SV.calisanSayisi() * 1.2 : 0);
  S.k.islah = kis(S.k.islah + (islahH - S.k.islah) * 0.12 + (S.oyuncu.rol === 'ikinci' ? 1 : 0));

  // bütçe
  var gider = 6000 + vd().gider + ({ az: 0, normal: 1500, yogun: 4000 })[S.pol.etkinlik] + ({ ucuz: 3000, standart: 0, yuksek: -2500 })[S.pol.kantin] - (S.don.atolye ? 9000 : 0);
  S.k.butce -= gider;
  rapor.gider = gider;

  kanca('gunSonu', S, rapor);

  // salgın
  if (!(S.bayrak.salginKoruma > S.gun) && !S.bayrak.salginOldu && S.gun > 4 && Math.random() < (S.don.revir ? 0.03 : 0.06)) { S.bayrak.salginOldu = true; S.planli.push({ id: 'uyuz', gun: S.gun + 1 }); }

  // istatistik
  S.ist.gun++;

  // haftalık
  if (S.gun % 7 === 0) {
    var odenek = Math.round(90000 * (S.oyuncu.rol === 'mudur' ? 1.2 : 1));
    S.k.butce += odenek;
    rapor.notlar.push('Haftalık işletme ödeneği yattı: +' + SV.para(odenek) + '.');
    rapor.denetim = denetimYap();
  }

  // değişim
  rapor.degisim = Object.keys(ETIKET).filter(function (k) { return k !== 'sicil' || true; }).map(function (k) { return { e: ETIKET[k], once: bas.k[k], sonra: S.k[k] }; });
  rapor.degisim.push({ e: 'Ortalama Gerilim', once: bas.og, sonra: ortGer(), ters: true });
  rapor.butce = { once: bas.k.butce, sonra: S.k.butce };
  rapor.sayim = toplamMevcut();
  var yarin = SV.gorusBugun(S.gun + 1);
  rapor.yarin = yarin.length ? (SV.haftaGunu(S.gun + 1) === 6 ? 'Yarın açık görüş günü (tüm bloklar).' : 'Yarın görüş günü: ' + yarin.map(function (id) { return S.bloklar[id].ad; }).join(', ') + '.') : 'Yarın görüş yok.';

  sonKontrol();
  S.gun++;
  S.oyuncu.donemGun++;
  rapor.donemSonu = S.oyuncu.donemGun > SV.DONEM_GUN + (S.oyuncu.uzatma ? 7 : 0);
  S.faz = 'rapor';
  S.sonRapor = rapor;
  return rapor;
};

function denetimYap() {
  var tur = SV.DENETIM_TUR[S.denetimler.length % SV.DENETIM_TUR.length];
  var og = ortGer();
  var puan = S.k.guv * 0.2 + S.k.duz * 0.15 + S.k.hukuk * 0.3 + S.k.islah * 0.15 + S.k.pm * 0.1 + (100 - og) * 0.1 - Math.max(0, S.dilekceler.length - 4) * 1.5 - S.disiplin.filter(function (d) { return S.gun - d.gun > 5; }).length;
  if (tur.indexOf('İzleme') >= 0) puan += (S.k.hukuk - 60) * 0.15 + (S.k.islah - 50) * 0.1;
  if (tur.indexOf('Güvenlik') >= 0) puan += (S.k.guv - 60) * 0.2;
  puan = kis(puan + R(-3, 3) + 8);
  var not = puan >= 85 ? 'Çok İyi' : puan >= 70 ? 'İyi' : puan >= 55 ? 'Orta' : 'Zayıf';
  var t = [];
  if (S.k.hukuk < 55) t.push(['-', 'Dilekçelerin süresinde cevaplanmadığı ve disiplin kararlarında usul eksikliği tespit edildi.']);
  if (S.k.hukuk >= 70) t.push(['+', 'Kayıt düzeni ve başvuruların takibi örnek nitelikte.']);
  if (S.k.guv < 55) t.push(['-', 'Nöbet yerlerinde personel eksikliği ve kamera kör noktaları mevcut.']);
  if (S.k.guv >= 70) t.push(['+', 'Güvenlik tedbirleri yeterli; nöbet çizelgesi düzenli.']);
  if (S.k.islah < 45) t.push(['-', 'İyileştirme faaliyetleri yetersiz; hükümlülerin büyük kısmı programlara katılmıyor.']);
  if (S.k.islah >= 60) t.push(['+', 'Eğitim ve iyileştirme programlarına katılım yüksek.']);
  if (og > 55) t.push(['-', 'Koğuşlarda yüksek gerilim, kalabalık ve şikayet yoğunluğu gözlendi.']);
  if (S.k.pm < 50) t.push(['-', 'Personelde yorgunluk ve fazla mesai yükü dikkat çekici.']);
  var dol = toplamMevcut() / kapasite();
  if (dol > 1.05) t.push(['-', 'Kurum kapasitesinin %' + Math.round(dol * 100 - 100) + ' üzerinde doluluk; bu durum CTE’ye raporlandı.']);
  if (!t.length) t.push(['+', 'Kurum genel olarak mevzuata uygun işletiliyor.']);
  var carpan = [0, 6, 5, 4.5, 4, 3.5][rutbe()];
  var etki = Math.round((puan - 60) / carpan);
  S.k.sicil = kis(S.k.sicil + etki);
  var d = { gun: S.gun, tur: tur, puan: puan, not: not, tespit: t, sicil: etki };
  S.denetimler.push(d);
  log('Denetim', tur + ': ' + not + ' (' + Math.round(puan) + ')', 'idari');
  return d;
}

/* ---------- dönem ve terfi ---------- */
SV.donemDegerlendir = function () {
  var hed = SV.HEDEFLER[S.oyuncu.rol].map(function (h) { var r = h.d(S); return { ad: h.ad, ok: r.ok, deger: r.deger }; });
  var n = hed.filter(function (h) { return h.ok; }).length;
  var gecti = n >= 2 && S.k.sicil >= 55;
  var ustun = n === 3 && S.k.sicil >= 70;
  var i = SV.ROL_SIRA.indexOf(S.oyuncu.rol);
  return { hed: hed, n: n, gecti: gecti, ustun: ustun, sicil: S.k.sicil, rol: S.oyuncu.rol, sonraki: SV.ROL_SIRA[i + 1] || null, uzatma: S.oyuncu.uzatma };
};
SV.donemUygula = function (ev) {
  if (ev.gecti) {
    S.rozetler.push({ rol: ev.rol, ustun: ev.ustun, gun: S.gun });
    rozetKaydet(ev.rol, ev.ustun);
    if (!ev.sonraki) { S.bitti = { tur: 'zafer', baslik: 'Kariyerin Zirvesi', metin: 'Kurum Müdürü olarak görev döneminizi başarıyla tamamladınız. Ceza ve Tevkifevleri Genel Müdürlüğü sizi daire başkanlığına önerdi. Kuzeykent T Tipi, yönetiminizde örnek kurum olarak raporlandı.' }; return; }
    var eskiRol = S.oyuncu.rol;
    S.oyuncu.rol = ev.sonraki; S.oyuncu.blok = null; S.oyuncu.donemGun = 1; S.oyuncu.donemNo++; S.oyuncu.uzatma = false;
    S.donem = yeniDonem(); S.nobetElle = false;
    S.k.sicil = Math.max(50, Math.round(S.k.sicil - 8));
    log('Atama', SV.ROLLER[eskiRol].ad + ' görevinden ' + SV.ROLLER[ev.sonraki].ad + ' görevine terfi ettiniz.', 'idari');
  } else if (!S.oyuncu.uzatma) {
    S.oyuncu.uzatma = true;
    log('Atama', 'Görev döneminiz 7 gün uzatıldı.', 'idari');
  } else {
    S.bitti = { tur: 'basarisiz', baslik: 'Görev Dönemi Sona Erdi', metin: 'Uzatılan görev döneminde de hedeflere ulaşılamadı. Başka bir kuruma, aynı unvanla atandınız. Kariyeriniz burada duraksadı; ama her kurum yeni bir başlangıçtır.' };
  }
};

/* ---------- kayıt ---------- */
var ANAHTAR = 'sayimVakti.kayit.v1', ROZET = 'sayimVakti.rozet.v1';
SV.kaydet = function () { try { if (S) localStorage.setItem(ANAHTAR, JSON.stringify(S)); } catch (e) { /* depolama yok */ } };
SV.kayitVar = function () { try { return !!localStorage.getItem(ANAHTAR); } catch (e) { return false; } };
SV.kayitYukle = function () { try { var x = JSON.parse(localStorage.getItem(ANAHTAR)); if (x && x.v === 1 && x.oyuncu) { S = x; if (SV.goc) SV.goc(S); return true; } } catch (e) { /* bozuk kayıt */ } return false; };
SV.kayitSil = function () { try { localStorage.removeItem(ANAHTAR); } catch (e) { /* yok */ } };
SV.durumAyarla = function (x) { if (x && x.v === 1 && x.oyuncu) { S = x; if (SV.goc) SV.goc(S); return true; } return false; };
SV.mahkumUret = function (g, b) { return rastgeleMahkum(g, b); };
SV.mahkumCikar = function (m, sebep) { mahkumCikar(m, sebep); };
function rozetKaydet(rol, ustun) { try { var r = JSON.parse(localStorage.getItem(ROZET) || '{}'); r[rol] = Math.max(r[rol] || 0, ustun ? 2 : 1); localStorage.setItem(ROZET, JSON.stringify(r)); } catch (e) { /* yok */ } }
SV.rozetler = function () { try { return JSON.parse(localStorage.getItem(ROZET) || '{}'); } catch (e) { return {}; } };

})();
