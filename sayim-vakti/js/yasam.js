/* Sayım Vakti — kurum yaşamı: kabul ve sınıflandırma, yargılama ve tahliye, revir, görüş kapısı,
   görevli hükümlüler, ödüllendirme, bina ve tesis, takvim */
(function () {
'use strict';
var SV = window.SV, u = SV.u;
var R = u.R, RI = u.RI, sec = u.sec, kis = u.kis;
function S() { return SV.durum(); }
function mh(id) { return SV.mahkum(id); }
function log(k, m, t) { SV.log(k, m, t); }

/* ================= VERİ ================= */
SV.TESISLER.kabul = { ad: 'Kabul Birimi', alt: 'Arama · Kayıt · Gözlem' };
SV.TESISLER.mutfak = { ad: 'Mutfak ve Fırın', alt: 'Günde üç öğün' };
SV.TESISLER.camasir = { ad: 'Çamaşırhane', alt: 'Yatak takımları' };

SV.DONANIM.push({ id: 'antidrone', ad: 'Anti-Drone Sistemi', bedel: 200000, acik: 'Kurum hava sahasındaki drone’ları tespit eder, sinyalini keser. Dışarıdan atılan paketler büyük ölçüde engellenir.' });
SV.DONANIM.push({ id: 'cocukGorus', ad: 'Çocuk Dostu Görüş Odası', bedel: 60000, acik: 'Çocuklu aileler için oyun köşeli görüş odası. Görüş günlerinde gerilim düşer, aile bağları güçlenir.' });

SV.POLITIKALAR.vardiya = { ad: 'Vardiya Sistemi', acik: 'İnfaz ve koruma personelinin çalışma düzeni. Kısa vardiya yorgunluğu azaltır ama aynı anda nöbette daha az kişi olur.', sec: [
  { id: '24', ad: '24/48', not: 'Tam kapsama; yorgunluk yüksek.' },
  { id: '12', ad: '12/36', not: 'Yorgunluk %20 az, moral artar; kapsama %7 düşer, günlük 1.500 ₺ fazla mesai.' },
  { id: '8', ad: '8 saatlik üçlü', not: 'Yorgunluk %40 az, moral belirgin artar; kapsama %14 düşer, günlük 3.000 ₺.' }] };

Object.assign(SV.OZELLIK_ACIK, {
  'Yaşlı': 'İleri yaşta; sağlık ve erişilebilirlik ihtiyacı yüksek.',
  'Engelli': 'Erişilebilir oda ve destek gerekir.',
  'Yabancı Uyruklu': 'Türkçe bilmiyor; tercüman ve konsolosluk bildirimi gerekir.',
  'İlk Kez': 'İlk kez cezaevinde; koğuş baskısına ve uyum sorunlarına açık.',
  'Eski Kamu Görevlisi': 'Geçmişteki görevi nedeniyle diğer mahkumlardan tehdit alabilir.',
  'Etkin Pişmanlık': 'Davasında itirafçı oldu; örgütler onu hedef alabilir.',
  'Ünlü': 'Medyanın ilgisi üzerinde; ayrıcalık talebi ve kıskançlık riski.'
});

SV.ISLER = [
  { id: 'mutfak', ad: 'Mutfak ve fırın', hareket: true, not: 'Tüm bloklara yemek gider; eşya taşımaya en elverişli görev.' },
  { id: 'temizlik', ad: 'Koridor temizliği', hareket: true, not: 'Bloklar arası koridorlarda dolaşır.' },
  { id: 'camasir', ad: 'Çamaşırhane', hareket: true, not: 'Torbalar her gün bütün bloklara gider.' },
  { id: 'kantin', ad: 'Kantin görevlisi', hareket: true, not: 'Sipariş ve kantin kartlarıyla uğraşır; tefeciliğe açık.' },
  { id: 'cay', ad: 'Çay ocağı', hareket: false, not: 'Koğuşun sosyal merkezi; çayı dağıtanın sözü geçer.' },
  { id: 'kutuphane', ad: 'Kütüphane görevlisi', hareket: false, islah: true, not: 'Kitap dağıtımı ve okuma saatleri.' },
  { id: 'revirY', ad: 'Revir yardımcısı', hareket: true, not: 'Hasta taşır, revir temizler; ilaçlara yakın.' },
  { id: 'atolye1', ad: 'Marangoz atölyesi', uretim: true, not: 'İş Yurdu üretimi; günlük gelir getirir.' },
  { id: 'atolye2', ad: 'Tekstil atölyesi', uretim: true, not: 'İş Yurdu üretimi; günlük gelir getirir.' },
  { id: 'atolye3', ad: 'El sanatları atölyesi', uretim: true, don: 'atolye', not: 'İş Yurdu genişletmesiyle açılır.' },
  { id: 'atolye4', ad: 'Ekmek fırını', uretim: true, don: 'atolye', not: 'İş Yurdu genişletmesiyle açılır.' }
];
SV.IS_MAP = {}; SV.ISLER.forEach(function (j) { SV.IS_MAP[j.id] = j; });

SV.ODULLER = [
  { id: 'takdir', ad: 'Takdir belgesi', not: 'İyi hal ve saygı artar; dosyaya işlenir.' },
  { id: 'telefon', ad: 'Ek telefon görüşmesi', not: 'Ruh hali ve güven artar.' },
  { id: 'gorus', ad: 'Ek açık görüş', not: 'Ruh hali çok artar; görüşte kaçak riski vardır.' },
  { id: 'kurs', ad: 'Kurs ve kütüphane önceliği', not: 'İyi hal ve ıslah artar.' }
];

SV.GUNLUK_AKIS = [
  ['06:30', 'Kalkış, koğuş düzeni'], ['07:30', 'Sabah sayımı'], ['08:00', 'Kahvaltı · ilaç dağıtımı'], ['09:00', 'Havalandırma (1. grup) · revir muayenesi'],
  ['10:00', 'Kurslar, atölye, görüş · duruşma sevkleri'], ['12:00', 'Öğle yemeği'], ['13:30', 'Havalandırma (2. grup) · sohbet saati'],
  ['15:00', 'Hastane ve duruşma dönüşleri · kantin siparişi'], ['17:30', 'Akşam yemeği'], ['19:30', 'Akşam sayımı'], ['23:00', 'Yatış · gece nöbeti']
];

SV.TAKVIM = { '24.11': 'ogretmenler', '10.12': 'insan_haklari', '31.12': 'yilbasi' };

var KORUMA_NEDEN = [
  ['Görevi kötüye kullanma (eski polis memuru)', 'TCK 257', 'Eski Kamu Görevlisi'],
  ['Uyuşturucu ticareti; davada itirafçı', 'TCK 188, 192', 'Etkin Pişmanlık'],
  ['Cinsel saldırı', 'TCK 102', null],
  ['Rüşvet (eski infaz ve koruma memuru)', 'TCK 252', 'Eski Kamu Görevlisi']
];
var TEHLIKELI_NOT = ['Önceki kurumunda bir memuru şişle yaraladı.', 'İki yıl önce sevk sırasında firar etti, dört ay sonra yakalandı.', 'Ağırlaştırılmış müebbet; önceki kurumda üç kez hücre cezası almış.'];
var BULGU = ['iç çamaşırına dikilmiş SIM kart', 'ayakkabı tabanında jilet', 'çorap içinde 3 adet hap', 'kemer tokasına gizlenmiş mini telefon'];
var DILLER = ['Farsça', 'Rusça', 'İngilizce', 'Arapça', 'Almanca'];
var KADIN_ADLAR = ['Ayşe', 'Fatma', 'Emine', 'Hatice', 'Zeynep', 'Elif', 'Meryem', 'Şerife', 'Sultan', 'Hülya', 'Gülsüm', 'Esra', 'Songül', 'Derya', 'Nurcan', 'Sevgi'];

/* ================= YARDIMCILAR ================= */
function kalanGunHesap(m) {
  if (m.kalanGun !== undefined || m.durusmaGun !== undefined) return;
  var k = String(m.kalan || '');
  if (m.statu === 'Tutuklu') {
    var g = /(\d+)\s*gün/.exec(k), w = /(\d+)\s*hafta/.exec(k), a = /(\d+)\s*ay/.exec(k);
    m.durusmaGun = (S() ? S().gun : 1) + (g ? +g[1] : w ? +w[1] * 7 : a ? +a[1] * 30 : RI(6, 24));
    m.kalanGun = null; return;
  }
  m.durusmaGun = null;
  if (/Ömür/i.test(k) || /müebbet/i.test(m.ceza || '')) { m.kalanGun = null; return; }
  var y = /(\d+)\s*yıl/.exec(k), ay = /(\d+)\s*ay/.exec(k), gn = /(\d+)\s*gün/.exec(k);
  m.kalanGun = (y ? +y[1] * 365 : 0) + (ay ? +ay[1] * 30 : 0) + (gn ? +gn[1] : 0) || RI(200, 1500);
}
SV.kalanYazi = function (m) {
  var s = S();
  if (m.statu === 'Tutuklu' && m.durusmaGun) { var d = m.durusmaGun - s.gun; return d <= 0 ? 'Duruşma bugün' : 'Duruşma ' + d + ' gün sonra'; }
  if (m.kalanGun === null || m.kalanGun === undefined) return m.kalan || 'Ömür boyu';
  if (m.kalanGun <= 60) return m.kalanGun + ' gün';
  var y = Math.floor(m.kalanGun / 365), a = Math.floor((m.kalanGun % 365) / 30);
  return (y ? y + ' yıl ' : '') + (a ? a + ' ay' : '');
};
SV.isBul = function (mId) { var s = S(); if (!s.isler) return null; for (var k in s.isler) if (s.isler[k] === mId) return k; return null; };
SV.kuryeRiski = function (m) {
  return (m.grup === 'organize' ? 2 : 0) + (m.ozellik.indexOf('Manipülatif') >= 0 ? 1 : 0) + (m.lider ? 1 : 0) + (m.guven < -20 ? 1 : 0) + (m.ozellik.indexOf('Bağımlı') >= 0 ? 1 : 0) + (m.ozellik.indexOf('Lojistikçi') >= 0 ? 2 : 0) + (m.ozellik.indexOf('Sadık Asker') >= 0 ? 1 : 0);
};
SV.calisanSayisi = function () { var s = S(), n = 0; if (!s || !s.isler) return 0; Object.keys(s.isler).forEach(function (k) { var m = s.isler[k] && mh(s.isler[k]); if (m && m.aktif) n++; }); return n; };
SV.isUygun = function (m) { return m.aktif && m.blok !== 'E' && !(m.hucre > S().gun); };
function blokAdiAd(id) { return S().bloklar[id].ad; }

/* ================= GÖÇ (eski kayıtlar) ================= */
SV.goc = function (s) {
  if (s.altyapi === undefined) s.altyapi = 58;
  if (!s.kabul) s.kabul = [];
  if (!s.revir) s.revir = [];
  if (!s.isler) { s.isler = {}; SV.ISLER.forEach(function (j) { s.isler[j.id] = null; }); }
  if (!s.pol.vardiya) s.pol.vardiya = '24';
  if (!s.ist.kabul) s.ist.kabul = 0;
  if (!s.ist.revir) s.ist.revir = 0;
  if (!s.ist.tahliye) s.ist.tahliye = 0;
  s.mahkumlar.forEach(kalanGunHesapS(s));
};
function kalanGunHesapS(s) { return function (m) { if (m.kalanGun === undefined && m.durusmaGun === undefined) { var g = s.gun; var k = String(m.kalan || ''); if (m.statu === 'Tutuklu') { var x = /(\d+)\s*gün/.exec(k), w = /(\d+)\s*hafta/.exec(k), a = /(\d+)\s*ay/.exec(k); m.durusmaGun = g + (x ? +x[1] : w ? +w[1] * 7 : a ? +a[1] * 30 : RI(6, 24)); m.kalanGun = null; } else kalanGunHesap(m); } }; }

/* ================= KABUL VE SINIFLANDIRMA ================= */
function adayUret() {
  var s = S(), r = Math.random(), grup, statu;
  if (r < 0.34) { grup = 'tutuklu'; statu = 'Tutuklu'; }
  else if (r < 0.6) { grup = 'adli'; statu = 'Hükümlü'; }
  else if (r < 0.72) { grup = 'organize'; statu = Math.random() < 0.5 ? 'Tutuklu' : 'Hükümlü'; }
  else if (r < 0.82) { grup = 'teror'; statu = Math.random() < 0.5 ? 'Tutuklu' : 'Hükümlü'; }
  else if (r < 0.89) { grup = 'tehlikeli'; statu = 'Hükümlü'; }
  else { grup = 'koruma'; statu = 'Hükümlü'; }
  var dogru = { adli: 'A', tutuklu: 'B', organize: 'C', teror: 'D', tehlikeli: 'E', koruma: 'K' }[grup];
  var m = SV.mahkumUret(grup, dogru);
  m.statu = statu;
  var notlar = [];
  if (statu === 'Tutuklu' && grup !== 'tutuklu') { m.ceza = 'Yargılaması sürüyor'; m.kalan = 'Duruşma: ' + RI(8, 30) + ' gün sonra'; }
  if (grup === 'adli' && Math.random() < 0.3) m.kalan = RI(12, 50) + ' gün';
  if (grup === 'koruma') { var k = sec(KORUMA_NEDEN); m.suc = k[0]; m.tck = k[1]; m.ozellik = k[2] ? [k[2], 'Hedefte'] : ['Hedefte']; notlar.push('Kendi beyanı: “Genel koğuşta beni yaşatmazlar.”'); }
  if (grup === 'tehlikeli') notlar.push('Önceki kurumun yazısı: ' + sec(TEHLIKELI_NOT));
  if (grup === 'organize' && m.cete) notlar.push('Dosyada ' + SV.CETELER[m.cete].ad + ' ile bağlantı kaydı var.');
  if (grup === 'teror') notlar.push(m.cete ? 'İddianameye göre ' + SV.CETELER[m.cete].ad + ' üyesi.' : 'Terör suçundan yargılanıyor.');
  var oz = Math.random();
  if (oz < 0.1) { m.yas = RI(70, 81); m.ozellik.push('Yaşlı'); notlar.push('İleri yaşta; merdiven çıkmakta zorlanıyor.'); }
  else if (oz < 0.18) { m.ozellik.push('Yabancı Uyruklu'); m.dil = sec(DILLER); notlar.push('Türkçe bilmiyor; konuştuğu dil: ' + m.dil + '.'); }
  else if (oz < 0.23) { m.ozellik.push('Engelli'); notlar.push('Tekerlekli sandalye kullanıyor.'); }
  else if (oz < 0.42 && (grup === 'adli' || grup === 'tutuklu')) { m.ozellik.push('İlk Kez'); m.yas = RI(18, 23); notlar.push('İlk kez cezaevine giriyor; çok tedirgin.'); }
  m.kalanGun = undefined; m.durusmaGun = undefined;
  return { id: 'Y' + (s.seq++), m: m, dogru: dogru, notlar: notlar, gun: s.gun, bulgu: Math.random() < 0.25 ? sec(BULGU) : null, darp: Math.random() < 0.15 };
}
SV.kabulEkle = function (n) { var s = S(); for (var i = 0; i < n; i++) s.kabul.push(adayUret()); };
SV.kabulKarar = function (kid, karar) {
  var s = S(), k = s.kabul.filter(function (x) { return x.id === kid; })[0]; if (!k) return null;
  var m = k.m, b = karar.blok, hg = s.bloklar[b].grup, notlar = [], puan = 100, ef = { hukuk: 0 };
  if (b === k.dogru) { notlar.push(['ok', 'Yerleştirme sınıflandırmaya uygun: ' + blokAdiAd(b) + '.']); ef.hukuk += 1.5; }
  else {
    puan -= 40; ef.hukuk -= 2; ef.gerB = {}; ef.gerB[b] = 5;
    notlar.push(['hata', 'Doğru yer ' + blokAdiAd(k.dogru) + ' (' + s.bloklar[k.dogru].alt + ') olmalıydı.']);
    if (m.grup === 'teror' && hg !== 'teror') { ef.plot = { radikal: 10 }; notlar.push(['hata', 'Terör suçlusunun adli koğuşa verilmesi devşirme riski doğurur.']); }
    if (m.grup === 'koruma') { s.planli.push({ id: 'koruma_talep', gun: s.gun + RI(1, 3), c: { m: m.id, blok: b } }); notlar.push(['hata', 'Koruma gerektiren kişi genel koğuşa verildi; can güvenliği risk altında.']); }
    if (m.grup === 'tehlikeli') { ef.guv = -3; notlar.push(['hata', 'Yüksek riskli hükümlü tek kişilik odada değil; firar ve saldırı riski.']); }
    if (m.statu === 'Tutuklu' && hg === 'adli') { ef.hukuk -= 1; notlar.push(['hata', 'Tutuklular hükümlülerden ayrı tutulmalıdır.']); }
  }
  if (karar.arama) { if (k.bulgu) { notlar.push(['ok', 'Üst aramasında ' + k.bulgu + ' bulundu; tutanak tutuldu.']); ef.yakalama = 1; } else notlar.push(['ok', 'Üst araması ve emanet eşya kaydı yapıldı.']); }
  else { puan -= 20; notlar.push(['uyari', 'Üst araması yapılmadı.']); if (k.bulgu) { ef.kacB = {}; ef.kacB[b] = 4; notlar.push(['hata', 'Üzerindeki ' + k.bulgu + ' koğuşa girdi.']); } }
  if (karar.muayene) { notlar.push(['ok', 'Kurum tabibi muayenesi yapıldı' + (k.darp ? '; vücuttaki eski darp izleri raporlandı ve Başsavcılığa bildirildi.' : '.')]); if (k.darp) ef.hukuk += 1.5; }
  else { puan -= 25; notlar.push(['hata', 'Kabul muayenesi yapılmadı; sonradan çıkan yaralardan kurum sorumlu tutulabilir.']); if (k.darp) s.planli.push({ id: 'darp_iddiasi', gun: s.gun + RI(1, 3), c: { m: m.id, blok: b } }); }
  if (karar.bilgi) notlar.push(['ok', 'Hak ve yükümlülükler yazılı olarak anlatıldı' + (m.ozellik.indexOf('Yabancı Uyruklu') >= 0 ? ' (tercümanla).' : '.')]);
  else { puan -= 10; ef.hukuk -= 1; notlar.push(['uyari', 'Haklar hakkında bilgilendirme yapılmadı.']); }
  if (karar.gozlem) {
    if (m.ozellik.indexOf('İlk Kez') >= 0 || m.ozellik.indexOf('Bağımlı') >= 0 || m.ozellik.indexOf('Yaşlı') >= 0 || m.ozellik.indexOf('Engelli') >= 0) { notlar.push(['ok', 'Gözlem odasında uyum süreci: risk ve ihtiyaçlar belirlendi.']); m.ruh = kis(m.ruh + 12); ef.islah = 0.5; }
    else notlar.push(['ok', 'Gözlem odasında kısa değerlendirme yapıldı.']);
  } else if (m.ozellik.indexOf('İlk Kez') >= 0) { m.ruh = kis(m.ruh - 8); notlar.push(['uyari', 'İlk kez gelen biri doğrudan koğuşa verildi; uyum süreci zorlaşır.']); }
  m.blok = b; m.giris = s.gun;
  kalanGunHesap(m);
  s.mahkumlar.push(m);
  s.kabul = s.kabul.filter(function (x) { return x.id !== kid; });
  s.ist.kabul++;
  var d = SV.etkiUygula(ef, SV.baglamCoz({ m: m.id, blok: b }));
  log('Kabul Birimi', m.ad + ' kabul edildi → ' + blokAdiAd(b), 'idari');
  return { puan: kis(puan), notlar: notlar, d: d, dogru: k.dogru };
};
function kabulNpc(s, rapor) {
  var islenecek = SV.rutbe() < 3 ? s.kabul.length : Math.min(1, s.kabul.length);
  for (var i = 0; i < islenecek; i++) {
    var k = s.kabul[0];
    var b = Math.random() < 0.85 ? k.dogru : sec(SV.BLOK_ID);
    SV.kabulKarar(k.id, { blok: b, arama: true, muayene: Math.random() < 0.9, bilgi: true, gozlem: true });
  }
  if (islenecek) rapor.hareket.push('Kabul birimi ' + islenecek + ' yeni dosyayı sınıflandırdı.');
}

/* ================= YARGILAMA VE TAHLİYE ================= */
function durusma(m, rapor) {
  var s = S();
  var hazir = s.bayrak.sevkGun && s.gun - s.bayrak.sevkGun <= 6;
  if (!hazir && Math.random() < 0.15) { m.durusmaGun = s.gun + RI(10, 20); m.ruh = kis(m.ruh - 10); s.k.hukuk = kis(s.k.hukuk - 1.5); rapor.hareket.push(m.ad + ': SEGBİS randevusu alınmadığı için duruşma ertelendi.'); return; }
  var r = Math.random(), sonuc;
  if (r < 0.3) { sonuc = 'tahliye'; SV.mahkumCikar(m, 'Duruşmada tahliye edildi'); s.ist.tahliye++; rapor.hareket.push(m.ad + ' duruşmada tahliye edildi.'); }
  else if (r < 0.72) { sonuc = 'devam'; m.durusmaGun = s.gun + RI(14, 30); m.ruh = kis(m.ruh - 12); rapor.hareket.push(m.ad + ': tutukluluğun devamına karar verildi.'); }
  else {
    sonuc = 'hukum';
    var y = RI(2, 12); m.statu = 'Hükümlü'; m.ceza = y + ' yıl'; m.kalanGun = Math.round(y * 365 * R(0.3, 0.6)); m.durusmaGun = null; m.ruh = kis(m.ruh - 20);
    if (m.grup === 'tutuklu') { m.grup = 'adli'; s.bloklar[m.blok].mevcut--; m.blok = 'A'; s.bloklar.A.mevcut++; }
    if ((m.ozellik.indexOf('Kaygılı') >= 0 || m.ozellik.indexOf('İlk Kez') >= 0) && m.ozellik.indexOf('İntihar Riski') < 0) m.ozellik.push('İntihar Riski');
    rapor.hareket.push(m.ad + ' duruşmada ' + y + ' yıl hapis cezası aldı; artık hükümlü.');
  }
  m.sonDurusma = sonuc;
  if (SV.kapsamda(m.blok) || sonuc === 'tahliye' && SV.kapsamda(m.blok)) s.planli.push({ id: 'durusma_sonuc', gun: s.gun + 1, c: { m: m.id, blok: m.blok } });
  log('Adliye', m.ad + ': duruşma sonucu · ' + { tahliye: 'tahliye', devam: 'tutukluluğun devamı', hukum: 'mahkumiyet' }[sonuc], 'idari');
}
function cezaSayaci(s, rapor) {
  s.mahkumlar.forEach(function (m) {
    if (!m.aktif) return;
    if (m.statu === 'Tutuklu') { if (m.durusmaGun && m.durusmaGun <= s.gun) durusma(m, rapor); return; }
    if (m.kalanGun === null || m.kalanGun === undefined || m.tahliyeBekliyor) return;
    m.kalanGun--;
    if (m.kalanGun <= 0) {
      m.kalanGun = 0;
      if (SV.kapsamda(m.blok)) { m.tahliyeBekliyor = true; s.planli.push({ id: 'tahliye_gunu', gun: s.gun + 1, c: { m: m.id, blok: m.blok } }); }
      else { SV.mahkumCikar(m, 'Cezası bitti, tahliye edildi'); s.ist.tahliye++; rapor.hareket.push(m.ad + ' cezasını tamamlayıp tahliye edildi.'); }
    }
  });
}

/* ================= REVİR ================= */
var REVIR = {
  hafif: [['Üç gündür boğaz ağrısı ve hafif ateş.', 'Ateş 37,8 · nabız 88'], ['Bel ağrısı; ranzadan inerken incitmiş.', 'Ateş normal · hareket kısıtlı'], ['Diş ağrısı, yanakta hafif şişlik.', 'Ateş 37,4'], ['Elinde yüzeysel kesik.', 'Kanama durmuş']],
  ciddi: [['İki haftadır kilo kaybı, gece terlemesi, balgamda kan.', 'Ateş 38,2 · altı kilo kayıp'], ['Şekeri 380; bulanık görme, sık idrar.', 'Kan şekeri 380'], ['Dizinde şişlik; basamıyor, kırık şüphesi.', 'Belirgin deformite'], ['Gözlerinin akı sararmış, karın ağrısı.', 'Sarılık bulgusu']],
  acil: [['Göğsünde baskı, sol koluna yayılan ağrı, soğuk terleme.', 'Tansiyon 90/60 · nabız 118'], ['Konuşması bozuldu, yüzünün sağ tarafı düştü.', 'Ani başlangıç, 20 dakika önce'], ['Sağ alt karın ağrısı, 39 ateş, kusma.', 'Karında hassasiyet'], ['Nefes darlığı, dudaklar morarmış.', 'Oksijen satürasyonu %86']],
  temaruz: [['Dayanılmaz baş ağrısı; şikayet hep hastane sevk günlerinde başlıyor.', 'Ateş, tansiyon, nabız normal'], ['Bayılma nöbetleri; hep kimse görmeden oluyor.', 'Muayene bulgusu yok'], ['Kalp çarpıntısı ve “ölüyorum” hissi.', 'Nabız 72 · EKG normal']],
  psikiyatrik: [['Sesler duyduğunu, yemeğine zehir katıldığını söylüyor.', 'Uykusuz, ajite'], ['Üç gecedir uyumuyor, durmadan konuşuyor, eşyalarını dağıtıyor.', 'Hızlı konuşma, taşkınlık'], ['Günlerdir yataktan çıkmıyor, “artık anlamı yok” diyor.', 'Kilo kaybı, içe kapanma']]
};
SV.REVIR_KARAR = [
  { id: 'revir', ad: 'Revirde tedavi' }, { id: 'hastane', ad: 'Planlı hastane sevki', kap: true }, { id: 'ambulans', ad: '112 acil ambulans' },
  { id: 'psikiyatri', ad: 'Psikiyatri sevki', kap: true }, { id: 'gozlem', ad: 'Temaruz şüphesi: revirde gözlem' }
];
var REVIR_DOGRU = { hafif: 'revir', ciddi: 'hastane', acil: 'ambulans', temaruz: 'gozlem', psikiyatrik: 'psikiyatri' };
SV.sevkKapasite = function () {
  var s = S();
  return Math.max(0, 2 + (s.don.revir ? 1 : 0) + (SV.kapsama('revir') >= 0.95 ? 1 : 0) - (s.bugun.bayrak.sevkEksi || 0) - (s.bugun.bayrak.sevkKul || 0));
};
function revirUret(s) {
  var bekleyen = s.revir.map(function (v) { return v.mId; });
  var ad = s.mahkumlar.filter(function (m) { return m.aktif && bekleyen.indexOf(m.id) < 0; });
  var m = u.agirlikliSec ? null : null;
  var t = 0, ws = ad.map(function (x) { var w = (100 - x.saglik) + (x.ozellik.indexOf('Kronik Hasta') >= 0 ? 30 : 0) + (x.ozellik.indexOf('Yaşlı') >= 0 ? 30 : 0) + (x.ozellik.indexOf('Psikiyatrik Takip') >= 0 ? 25 : 0) + (x.grup === 'tehlikeli' ? 15 : 0) + 5; t += w; return w; });
  var r = Math.random() * t; for (var i = 0; i < ad.length; i++) { r -= ws[i]; if (r <= 0) { m = ad[i]; break; } }
  if (!m) return;
  var tur, x = Math.random();
  var tm = (m.ozellik.indexOf('Firar Geçmişi') >= 0 || m.grup === 'tehlikeli') ? 0.4 : 0.1;
  if (x < tm) tur = 'temaruz';
  else if ((m.ozellik.indexOf('Psikiyatrik Takip') >= 0 || m.ozellik.indexOf('İntihar Riski') >= 0) && Math.random() < 0.5) tur = 'psikiyatrik';
  else {
    var agir = m.ozellik.indexOf('Kronik Hasta') >= 0 || m.ozellik.indexOf('Yaşlı') >= 0 || m.saglik < 50;
    var y = Math.random() * 100;
    tur = y < (agir ? 35 : 55) ? 'hafif' : y < (agir ? 70 : 82) ? 'ciddi' : y < (agir ? 90 : 90) ? 'acil' : 'psikiyatrik';
  }
  var sb = sec(REVIR[tur]);
  s.revir.push({ id: 'V' + (s.seq++), mId: m.id, tur: tur, sikayet: sb[0], bulgu: sb[1], gun: s.gun });
}
var REVIR_SONUC = {
  hafif: 'Kurum tabibi tedaviyi başlattı; iki gün istirahat verildi.',
  ciddi: 'Hastanede ileri tetkik yapıldı; tanı kondu, tedavi planı kurumla paylaşıldı.',
  acil: 'Ambulans dakikalar içinde geldi; hastanede zamanında müdahale yapıldı.',
  temaruz: 'Revirde 24 saatlik gözlemde bulgu çıkmadı. Şikayetin, hastane sevkini “fırsat” saydığı anlaşıldı.',
  psikiyatrik: 'Psikiyatri uzmanı ilaç tedavisi başlattı; düzenli takip planlandı.'
};
SV.revirKarar = function (vid, karar) {
  var s = S(), v = s.revir.filter(function (x) { return x.id === vid; })[0]; if (!v) return null;
  var m = mh(v.mId), dogru = REVIR_DOGRU[v.tur], ef = {}, txt, ok = karar === dogru;
  var kap = SV.REVIR_KARAR.filter(function (x) { return x.id === karar; })[0].kap;
  if (kap) { if (SV.sevkKapasite() <= 0) return { hata: 'Bugünkü sevk kapasitesi doldu (jandarma refakat ekibi).' }; s.bugun.bayrak.sevkKul = (s.bugun.bayrak.sevkKul || 0) + 1; }
  var tehlikeli = m && (m.grup === 'tehlikeli' || m.ozellik.indexOf('Firar Geçmişi') >= 0);
  if (ok) { txt = REVIR_SONUC[v.tur]; ef = { saglik: { m: v.tur === 'temaruz' ? 0 : 15 }, hukuk: 1, rel: { m: [v.tur === 'temaruz' ? -3 : 5, 2] } }; if (v.tur === 'psikiyatrik' && m && m.ozellik.indexOf('Psikiyatrik Takip') < 0) ef.ozEkle = { m: 'Psikiyatrik Takip' }; if (v.tur === 'psikiyatrik') ef.ruh = { m: 15 }; }
  else if (v.tur === 'acil') {
    if (karar === 'hastane') { ok = Math.random() < 0.5; txt = ok ? 'Planlı sevk sırası beklenmeden yola çıkarıldı; son anda yetişildi.' : 'Planlı sevk için jandarma refakati beklenirken iki saat kaybedildi; hasta yoğun bakımda.'; ef = ok ? { saglik: { m: -10 }, hukuk: 0 } : { saglik: { m: -40 }, hukuk: -4, sicil: -2 }; }
    else if (Math.random() < 0.35 && m) { txt = 'Acil durum ' + (karar === 'revir' ? 'revirde' : 'gözlemde') + ' fark edilmedi. ' + m.ad + ' hayatını kaybetti; Başsavcılık soruşturma başlattı.'; ef = { olum: 1, hukuk: -10, sicil: -12, gerHepsi: 4, cikar: { m: 'Hayatını kaybetti (sağlık ihmali)' } }; }
    else { txt = 'Durum kötüleşince sonradan ambulans çağrıldı; kalıcı hasar riski var.'; ef = { saglik: { m: -35 }, hukuk: -5, sicil: -3 }; }
  } else if (v.tur === 'ciddi') {
    if (karar === 'ambulans') { ok = true; txt = 'Ambulansla hastaneye götürüldü; acil gerekmiyordu ama tedavi başladı.'; ef = { saglik: { m: 10 }, hukuk: 0.5 }; }
    else { txt = 'Ciddi tablo ' + (karar === 'gozlem' ? '“temaruz” sanıldı' : 'revirde geçiştirildi') + '; şikayet ağırlaştı. Avukatı sağlık hakkı ihlali için başvurdu.'; ef = { saglik: { m: -22 }, hukuk: -3, rel: { m: [-8, 0] } }; if (/balgamda kan/.test(v.sikayet)) { ef.gerHepsi = 2; txt += ' Tüberküloz şüphesi koğuşa yayılma riski taşıyor.'; } }
  } else if (v.tur === 'temaruz') {
    if (karar === 'hastane' || karar === 'ambulans' || karar === 'psikiyatri') { txt = 'Hastanede bir şey çıkmadı. Sevk kapasitesi boşa gitti' + (tehlikeli ? '; refakat ekibi hastane koridorunda şüpheli bir yakını fark etti.' : '.'); ef = { rel: { m: [4, -4] } }; if (tehlikeli) { ef.plot = { firar: 12 }; ef.guv = -2; } }
    else { txt = 'Revirde tedavi verildi; şikayet ertesi gün kayboldu.'; ef = { rel: { m: [2, -2] } }; }
  } else if (v.tur === 'psikiyatrik') { txt = 'Psikiyatrik tablo gözden kaçtı; koğuşta taşkınlık ve kavga riski arttı.'; ef = { ruh: { m: -15 }, ger: 3, hukuk: -2 }; if (m && Math.random() < 0.4) s.planli.push({ id: 'saldiri', gun: s.gun + 1, c: null, blok: m.blok }); }
  else { txt = 'Hafif şikayet için gereksiz sevk; kapasite boşa harcandı' + (tehlikeli ? ' ve riskli bir hükümlü kurum dışına çıktı.' : '.'); ef = { saglik: { m: 8 } }; if (tehlikeli) ef.plot = { firar: 8 }; }
  s.revir = s.revir.filter(function (x) { return x.id !== vid; });
  s.ist.revir++;
  var d = SV.etkiUygula(ef, SV.baglamCoz({ m: v.mId, blok: m ? m.blok : null }));
  log('Revir', (m ? m.ad : 'Hasta') + ': ' + SV.REVIR_KARAR.filter(function (x) { return x.id === karar; })[0].ad, 'idari');
  return { ok: ok, dogru: dogru, txt: txt, d: d, tur: v.tur };
};
function revirNpc(s, rapor) {
  var dogruOran = SV.rutbe() < 2 ? 0.9 : 0.7, olumler = 0;
  s.revir.forEach(function (v) {
    var m = mh(v.mId); if (!m || !m.aktif) return;
    if (Math.random() < dogruOran) { m.saglik = kis(m.saglik + 10); return; }
    if (v.tur === 'acil' && Math.random() < 0.3) { SV.mahkumCikar(m, 'Hayatını kaybetti'); olumler++; s.ist.olum++; s.k.hukuk = kis(s.k.hukuk - 6); if (SV.rutbe() >= 2) { s.k.sicil = kis(s.k.sicil - 6); s.donem.olum++; } rapor.olaylar.push('Revir: ' + m.ad + ' acil durumda geç kalınan müdahale sonucu hayatını kaybetti. Revir masası gün içinde açılmamıştı.'); }
    else m.saglik = kis(m.saglik - 10);
  });
  if (s.revir.length && !olumler) rapor.hareket.push('Revirdeki ' + s.revir.length + ' başvuru kurum tabibince sonuçlandırıldı.');
  s.revir = [];
}

/* ================= GÖRÜŞ KAPISI ================= */
SV.ziyaretciUret = function () {
  var s = S(), gb = SV.gorusBugun().filter(SV.kapsamda);
  var ms = s.mahkumlar.filter(function (m) { return m.aktif && gb.indexOf(m.blok) >= 0; });
  if (!ms.length) return [];
  var liste = [];
  for (var i = 0; i < 4; i++) {
    var m = sec(ms), soyad = m.ad.split(' ').slice(-1)[0];
    var yak = sec(['Annesi', 'Eşi', 'Kız kardeşi', 'Erkek kardeşi', 'Babası', 'Oğlu', 'Arkadaşı', 'Nişanlısı']);
    var kadin = ['Annesi', 'Eşi', 'Kız kardeşi', 'Nişanlısı'].indexOf(yak) >= 0;
    var ad = (kadin ? sec(KADIN_ADLAR) : sec(SV.ADLAR)) + ' ' + (yak === 'Arkadaşı' || yak === 'Nişanlısı' ? sec(SV.SOYADLAR) : soyad);
    var gercek, r = Math.random();
    if (m.ziyaretYasak > s.gun && r < 0.6) gercek = 'yasakli';
    else if (r < 0.52) gercek = 'temiz';
    else if (r < 0.52 + (m.grup === 'organize' || m.ozellik.indexOf('Bağımlı') >= 0 ? 0.3 : 0.2)) gercek = 'kacak';
    else if (r < 0.82) gercek = 'sahte';
    else if (r < 0.92) gercek = 'listede_yok';
    else gercek = 'yasakli';
    var kimlik = 'T.C. kimlik kartı (çipli)', listede = true, ipucu = [];
    if (gercek === 'temiz' && Math.random() < 0.35) ipucu.push(sec(['Biraz gergin; ilk kez cezaevine geliyor.', 'Uzun yoldan gelmiş, yorgun.', 'Elinde çocuğunun yaptığı bir resim var.', 'Getirdiği çamaşır paketi kurallara uygun.']));
    if (gercek === 'kacak') ipucu.push(sec(['X-ray: yiyecek kabında yoğunluk farkı.', 'Kucağındaki bebeğin bezi fazla kalın.', 'Ayakkabı topuğu yeni yapıştırılmış görünüyor.', 'Saçında çok sayıda toka var; dedektör ötmedi.', 'Sürekli saatine bakıyor, terlemiş.']));
    if (gercek === 'sahte') { kimlik = 'Eski tip nüfus cüzdanı'; ipucu.push(sec(['Kimlikteki fotoğraf çok eski; yüz benzemiyor.', 'Kimlik numarası UYAP’taki ziyaretçi kaydıyla bir hane farklı.'])); }
    if (gercek === 'listede_yok') { listede = false; ipucu.push('“Ben de kardeşiyim, listeye yazdırmayı unuttu” diyor.'); }
    if (gercek === 'yasakli') ipucu.push(m.ziyaretYasak > s.gun ? 'UYAP: hükümlü hakkında ziyaretçi kabulünden yoksun bırakma cezası sürüyor.' : 'UYAP: ziyaretçi hakkında mahkemece verilmiş görüş yasağı kaydı var.');
    liste.push({ id: 'Z' + (s.seq++), mId: m.id, ad: ad, yakinlik: yak, kimlik: kimlik, listede: listede, ipucu: ipucu, gercek: gercek, karar: null });
  }
  return liste;
};
SV.ziyaretKarar = function (z, karar) {
  var s = S(), m = mh(z.mId), ef = {}, txt, ok;
  var c = SV.baglamCoz({ m: z.mId, blok: m.blok });
  switch (z.gercek) {
    case 'temiz': ok = karar !== 'ret'; txt = karar === 'kabul' ? 'Görüş olağan geçti.' : karar === 'arama' ? 'Aramada bir şey çıkmadı; ziyaretçi kırgın ama görüş yapıldı.' : 'Haklı bir ziyaret engellendi; aile şikayet dilekçesi verdi.';
      ef = karar === 'kabul' ? { rel: { m: [2, 0] }, ruh: { m: 6 } } : karar === 'arama' ? { ruh: { m: 3 }, rel: { m: [-1, 0] } } : { hukuk: -2, rel: { m: [-8, 0] }, ruh: { m: -10 } }; break;
    case 'kacak': ok = karar !== 'kabul'; txt = karar === 'arama' ? 'Detaylı aramada gizlenmiş paket bulundu: sentetik madde ve SIM kart. Ziyaretçi hakkında TCK 297 kapsamında işlem yapıldı.' : karar === 'ret' ? 'Görüş yapılmadı. Ne taşıdığı anlaşılamadı.' : 'Görüş yapıldı. Akşam koğuşta yeni “mal” konuşuluyor.';
      ef = karar === 'arama' ? { yakalama: 1, disiplin: { m: 'gorus' }, hukuk: 0.5, rel: { m: [-6, 4] } } : karar === 'ret' ? { rel: { m: [-4, 0] } } : { kac: 5, plot: { rusvet: 3 } }; break;
    case 'sahte': ok = karar === 'ret'; txt = karar === 'ret' ? 'Kimlik incelemesinde sahtecilik anlaşıldı; kişi kolluğa teslim edildi (TCK 204).' : 'Sahte kimlikli kişi görüşe alındı. Kim olduğu ve ne konuştuğu bilinmiyor.';
      ef = karar === 'ret' ? { guv: 2, hukuk: 1, ist: 6 } : { guv: -4, plot: Math.random() < 0.5 ? { kodlu: 6 } : { firar: 6 } }; break;
    case 'listede_yok': ok = karar === 'ret'; txt = karar === 'ret' ? 'Listede olmadığı için görüşe alınmadı; hükümlünün listeye ekleme dilekçesi vermesi gerektiği anlatıldı.' : 'Ziyaretçi listesi dışından biri görüşe alındı; kayıt düzeni bozuldu.';
      ef = karar === 'ret' ? { hukuk: 0.5 } : { hukuk: -1.5, rel: { m: [3, 0] } }; break;
    default: ok = karar === 'ret'; txt = karar === 'ret' ? 'Yasak kaydı nedeniyle görüş yapılmadı; durum ziyaretçiye gerekçesiyle anlatıldı.' : 'Yasak kaydı olduğu halde görüş yapıldı; denetimde tespit edilirse sorumluluk sizde.';
      ef = karar === 'ret' ? { hukuk: 1 } : { hukuk: -3 };
  }
  z.karar = karar; z.ok = ok; z.txt = txt;
  return { ok: ok, txt: txt, d: SV.etkiUygula(ef, c) };
};

/* ================= GÖREVLİ HÜKÜMLÜLER ================= */
SV.isAta = function (isId, mId) {
  var s = S();
  if (!mId) { s.isler[isId] = null; return { ok: true }; }
  var m = mh(mId); if (!m || !SV.isUygun(m)) return { hata: 'Bu mahkum çalıştırılamaz.' };
  Object.keys(s.isler).forEach(function (k) { if (s.isler[k] === mId) s.isler[k] = null; });
  s.isler[isId] = mId;
  log('İş Yurdu', m.ad + ' → ' + SV.IS_MAP[isId].ad, 'idari');
  return { ok: true };
};
function isEtkileri(s, rapor) {
  var gelir = 0;
  Object.keys(s.isler).forEach(function (k) {
    var m = s.isler[k] && mh(s.isler[k]); var is = SV.IS_MAP[k];
    if (!m || !m.aktif || m.blok === 'E') { s.isler[k] = null; return; }
    if (is.don && !s.don[is.don]) return;
    if (m.hucre > s.gun) return;
    m.iyiHal = kis(m.iyiHal + 0.5); m.ruh = kis(m.ruh + 0.6);
    if (is.uretim) gelir += s.don.atolye ? 2500 : 1200;
    if (is.islah) s.k.islah = kis(s.k.islah + 0.2);
    var kr = SV.kuryeRiski(m);
    if (is.hareket && kr >= 2) { var hb = sec(SV.BLOK_ID); s.bloklar[hb].kac = kis(s.bloklar[hb].kac + 1.2); if (s.komplo.rusvet.aktif) s.komplo.rusvet.ilerleme = kis(s.komplo.rusvet.ilerleme + 0.8); }
    if (m.grup === 'teror' && (is.hareket || is.uretim) && s.komplo.radikal.aktif) s.komplo.radikal.ilerleme = kis(s.komplo.radikal.ilerleme + 1);
    if (k === 'cay' && m.lider) s.bloklar[m.blok].ger = kis(s.bloklar[m.blok].ger - 0.4);
    if (k === 'mutfak' && m.ozellik.indexOf('Saldırgan') >= 0 && Math.random() < 0.06) s.planli.push({ id: 'mutfak_bicak', gun: s.gun + 1, c: { m: m.id, blok: m.blok } });
    if (k === 'revirY' && m.ozellik.indexOf('Bağımlı') >= 0 && Math.random() < 0.08) s.planli.push({ id: 'ilac_hata', gun: s.gun + 1, c: { m: m.id, blok: m.blok } });
    if (k === 'kantin' && m.ozellik.indexOf('Manipülatif') >= 0 && Math.random() < 0.05) s.planli.push({ id: 'tefeci', gun: s.gun + 1, c: { m: m.id, blok: m.blok } });
  });
  if (gelir) { s.k.butce += gelir; rapor.notlar.push('İş Yurdu üretim geliri: +' + SV.para(gelir) + '.'); }
}

/* ================= ÖDÜLLENDİRME ================= */
SV.odulVer = function (mId, tur) {
  var s = S(), m = mh(mId); if (!m || s.ep < 1) return null;
  if (m.odulGun && s.gun - m.odulGun < 7) return { hata: 'Bu mahkum son yedi gün içinde ödül aldı.' };
  SV.epHarca(1);
  m.odulGun = s.gun;
  var ef = { rel: { m: [5, 3] } }, notlar = [];
  if (tur === 'takdir') { ef.iyiHal = { m: 6 }; ef.rel = { m: [4, 5] }; }
  if (tur === 'telefon') { ef.ruh = { m: 12 }; ef.rel = { m: [7, 1] }; }
  if (tur === 'gorus') { ef.ruh = { m: 18 }; ef.rel = { m: [8, 1] }; ef.kac = 2; }
  if (tur === 'kurs') { ef.iyiHal = { m: 4 }; ef.islah = 0.6; }
  var acik = s.disiplin.some(function (f) { return f.mId === mId; }) || m.hucre > s.gun;
  if (acik) { ef.hukuk = -2; notlar.push('Açık disiplin dosyası olan mahkuma ödül verildi; usule aykırı.'); }
  if (m.lider) { ef.ger = 2; notlar.push('Koğuşta “idare ağaya yaranıyor” diye konuşuluyor.'); }
  if (!acik && !m.lider && m.iyiHal >= 60) { ef.islah = (ef.islah || 0) + 0.8; notlar.push('İyi hal ödüllendirmesi koğuşta örnek oldu.'); }
  var o = SV.ODULLER.filter(function (x) { return x.id === tur; })[0];
  var d = SV.etkiUygula(ef, SV.baglamCoz({ m: mId, blok: m.blok }));
  log(m.ad, 'Ödül: ' + o.ad, 'idari');
  SV.araOlay();
  return { baslik: 'Ödüllendirme', txt: m.ad + ' için ' + o.ad.toLocaleLowerCase('tr') + ' verildi. ' + notlar.join(' '), d: d, mev: 'Ödüllendirme iyi hal ve iyileştirme sürecinin parçasıdır; disiplin dosyası açık olanlara ödül verilmez.' };
};

/* ================= YENİ EYLEMLER ================= */
var YENI = [
  { id: 'gorus_kabul', ad: 'Görüş Kabul Masası', kat: 'Güvenlik', min: 1, ep: 1, ui: 'gorusKabul', acik: 'Bugünkü ziyaretçileri kimlik, ziyaretçi listesi ve X-ray bulgularına göre kabul eder, detaylı aramaya alır ya da reddedersiniz.',
    kosul: function () { var s = S(); return !s.bugun.bayrak.gorusKabul && SV.gorusBugun().some(SV.kapsamda); } },
  { id: 'revir_masa', ad: 'Revir ve Sevk Masası', kat: 'Sağlık', min: 2, ep: 1, ui: 'revir', acik: 'Revire başvuranları kurum tabibinin bulgularıyla değerlendirip tedavi, hastane, ambulans, psikiyatri ya da gözlem kararı verirsiniz. Sevk kapasitesi sınırlı.',
    kosul: function () { return S().revir.length > 0; } },
  { id: 'kabul', ad: 'Kabul ve Sınıflandırma', kat: 'İdari', min: 3, ep: 1, ui: 'kabul', acik: 'Yeni gelenlerin aramasını, muayenesini, bilgilendirmesini ve doğru bloğa yerleştirilmesini yönetirsiniz.',
    kosul: function () { return S().kabul.length > 0; } },
  { id: 'calistirma', ad: 'Görevli Hükümlüler', kat: 'Yönetim', min: 3, ep: 1, ui: 'calistirma', acik: 'Mutfak, çamaşırhane, kantin, çay ocağı ve atölyelere kimin çalışacağına karar verirsiniz. İş iyi hal getirir; yanlış kişi kurye olur.' },
  { id: 'odul', ad: 'Ödüllendirme', kat: 'İlişki', min: 3, ep: 1, hedef: 'mahkum', ui: 'odul', acik: 'İyi halli mahkuma takdir belgesi, ek telefon, ek görüş ya da kurs önceliği verirsiniz.' },
  { id: 'temsilci', ad: 'Oda Temsilcileri Toplantısı', kat: 'İlişki', min: 2, ep: 1, acik: 'Blok temsilcileriyle toplanıp sorunları dinlersiniz. Gerilim düşer, istihbarat artar.',
    calis: function () { var s = S(); s.mahkumlar.forEach(function (m) { if (m.aktif && m.lider && SV.kapsamda(m.blok)) m.guven = kis(m.guven + 3, -100, 100); }); return { txt: 'Temsilciler sıcak su saatleri, kantin listesi ve görüş sıraları hakkındaki şikayetlerini sıraladı. Her biri tutanağa geçti; cevap tarihi verildi.', ef: { gerHepsi: -2, istHepsi: 4, hukuk: 1 }, c: {} }; } },
  { id: 'denetimli', ad: 'Denetimli Serbestlik Değerlendirmesi', kat: 'İdari', min: 3, ep: 1, acik: 'Kalan cezası bir yılın altındaki iyi halli hükümlüleri denetimli serbestlik için değerlendirirsiniz. Kalabalık azalır, ıslah artar.', mev: '5275 s. K. md. 105/A',
    calis: function () {
      var s = S();
      var ad = s.mahkumlar.filter(function (m) { return m.aktif && m.statu === 'Hükümlü' && m.kalanGun !== null && m.kalanGun !== undefined && m.kalanGun <= 365 && m.iyiHal >= 60 && !m.lider && !s.disiplin.some(function (f) { return f.mId === m.id; }) && (m.grup === 'adli' || m.grup === 'koruma'); }).slice(0, 2);
      ad.forEach(function (m) { SV.mahkumCikar(m, 'Denetimli serbestlikle salıverildi'); s.ist.tahliye++; });
      var toplu = RI(3, 9); s.bloklar.A.mevcut = Math.max(90, s.bloklar.A.mevcut - toplu);
      return { txt: 'İdare ve Gözlem Kurulu raporlarıyla dosyalar infaz hakimliğine gönderildi. ' + (ad.length ? ad.map(function (m) { return m.ad; }).join(' ve ') + ' dahil ' : '') + (toplu + ad.length) + ' hükümlü denetimli serbestlik ile salıverildi; denetimli serbestlik müdürlüğüne yönlendirildi.', ef: { islah: 1.5, hukuk: 1, gerB: { A: -2 } }, c: {} };
    } },
  { id: 'hijyen', ad: 'Hijyen ve İlaçlama', kat: 'Sağlık', min: 4, ep: 1, bedel: 12000, acik: 'Koğuşlar ilaçlanır, yatak takımları değiştirilir. On gün boyunca haşere ve salgın riski düşer.',
    calis: function () { var s = S(); s.bayrak.hijyen = s.gun + 10; s.bayrak.salginKoruma = Math.max(s.bayrak.salginKoruma || 0, s.gun + 6); return { txt: 'Bütün bloklar sırayla ilaçlandı, çamaşırhane tam kapasite çalıştı. Koğuşlarda keskin bir dezenfektan kokusu var.', ef: { butce: -12000, hukuk: 1, gerHepsi: -1, altyapi: 2 }, c: {} }; } },
  { id: 'bakim', ad: 'Bakım ve Onarım', kat: 'Müdürlük', min: 5, ep: 1, bedel: 60000, acik: 'Çatı, tesisat, kapı ve kilitler, kalorifer. Bina durumu düştükçe arıza, salgın ve gerilim artar.',
    calis: function () { return { txt: 'Teknik ekip bir hafta boyunca tesisatı, çatı akıntılarını ve kırık pencere demirlerini onardı. Kilit mekanizmaları yağlandı.', ef: { butce: -60000, altyapi: 18, guv: 1 }, c: {} }; } }
];
YENI.forEach(function (e) { SV.EYLEMLER.push(e); SV.EYLEM_MAP[e.id] = e; });
SV.EYLEM_MAP.saglik.kat = 'Sağlık';
SV.EYLEM_MAP.revir.kat = 'Sağlık';
SV.EYLEM_MAP.psiko.kat = 'Sağlık';
var sevkEski = SV.EYLEM_MAP.sevk.calis;
SV.EYLEM_MAP.sevk.calis = function () { S().bayrak.sevkGun = S().gun; return sevkEski(); };

/* ================= KANCALAR ================= */
SV.KANCA.yeniOyun.push(function (s) {
  SV.goc(s);
  var id = function (ad) { var m = s.mahkumlar.filter(function (x) { return x.ad === ad; })[0]; return m ? m.id : null; };
  var serbest = function (f) { return s.mahkumlar.filter(function (m) { return m.aktif && !m.lider && SV.isBul(m.id) === null && f(m); })[0]; };
  s.isler.cay = id('Remzi Topal'); s.isler.kantin = id('Kadir Şahin');
  var a = serbest(function (m) { return m.grup === 'adli' && m.ozellik.indexOf('Yaşlı') < 0 && m.ad !== 'Emre Yıldız'; }); if (a) s.isler.mutfak = a.id;
  a = serbest(function (m) { return m.grup === 'adli' && m.ozellik.indexOf('Yaşlı') < 0 && m.ad !== 'Emre Yıldız'; }); if (a) s.isler.atolye1 = a.id;
  a = serbest(function (m) { return m.grup === 'tutuklu' && m.ad !== 'Murat Aksoy' && m.ad !== 'Daniel Weber'; }); if (a) s.isler.temizlik = a.id;
  a = serbest(function (m) { return m.grup === 'organize'; }); if (a) s.isler.camasir = a.id;
  s.mahkumlar.filter(function (m) { return m.grup === 'adli' && !m.lider && m.ozellik.indexOf('Yaşlı') < 0; }).slice(0, 2).forEach(function (m, i) { if (i === 1) m.kalanGun = RI(9, 16); });
  SV.kabulEkle(2);
  for (var i = 0; i < 2; i++) revirUret(s);
});
SV.KANCA.gunBasi.push(function (s) {
  if (!s.isler) SV.goc(s);
  var d = SV.tarih(s.gun), key = d.getDate() + '.' + (d.getMonth() + 1), t = SV.TAKVIM[key];
  if (t && SV.OLAY_MAP[t] && s.cd[t] === undefined) { s.cd[t] = s.gun; s.kuyruk.unshift({ id: t }); }
  var n = RI(1, 3); for (var i = 0; i < n; i++) revirUret(s);
});
SV.KANCA.gunSonu.push(function (s, rapor) {
  rapor.hareket = rapor.hareket || [];
  cezaSayaci(s, rapor);
  revirNpc(s, rapor);
  isEtkileri(s, rapor);
  var aktifSay = s.mahkumlar.filter(function (m) { return m.aktif; }).length;
  var gelen = s.kabul.length < 6 ? (aktifSay > 50 ? RI(0, 1) : RI(0, 2)) : 0; SV.kabulEkle(gelen);
  if (gelen) rapor.hareket.push('Kabul birimine ' + gelen + ' yeni dosya geldi.');
  kabulNpc(s, rapor);
  var eskiKabul = s.kabul.filter(function (k) { return s.gun - k.gun > 4; }).length;
  if (eskiKabul) s.k.hukuk = kis(s.k.hukuk - 0.25 * eskiKabul);
  var dol = SV.toplamMevcut() / SV.kapasite();
  s.altyapi = kis(s.altyapi - 0.35 - Math.max(0, dol - 1) * 1.5);
  if (SV.rutbe() < 5 && s.altyapi < 45 && Math.random() < 0.2) { s.altyapi = kis(s.altyapi + 16); s.k.butce -= 60000; rapor.notlar.push('Müdürlük bakım ve onarım başlattı: bina ve tesis +16.'); log('Müdürlük', 'Bakım ve onarım çalışması başladı.', 'idari'); }
  if (s.altyapi < 50) SV.BLOK_ID.forEach(function (id) { s.bloklar[id].ger = kis(s.bloklar[id].ger + (50 - s.altyapi) / 100); });
  if (s.altyapi < 35 && Math.random() < 0.25) { var arz = sec(['elektrik', 'tahtakurusu', 'kalorifer']); if (SV.OLAY_MAP[arz]) s.planli.push({ id: arz, gun: s.gun + 1 }); }
});

/* ================= REHBER EKLERİ ================= */
SV.MEVZUAT.push(
  { b: 'Kabul, gözlem ve sınıflandırma', m: 'Kuruma gelen kişi aranır, eşyası kayda alınır, kurum tabibince muayene edilir, hak ve yükümlülükleri hakkında bilgilendirilir. Suç türü, tutuklu ya da hükümlü olması, yaşı, sağlığı ve riskine göre yerleştirilir. Kabul muayenesi, sonradan ileri sürülebilecek kötü muamele iddialarına karşı da güvencedir.' },
  { b: 'Tutuklu yargılaması ve SEGBİS', m: 'Tutuklular hükümlülerden ayrı tutulur. Duruşmalara fiziki sevkle ya da SEGBİS ile katılırlar; sonuç tahliye, tutukluluğun devamı ya da mahkumiyet olabilir. Mahkumiyete karşı istinaf yolu açıktır.' },
  { b: 'Hastalık nedeniyle infazın ertelenmesi (5275 s. K. md. 16)', m: 'Ağır hastalık veya engellilik nedeniyle kurum koşullarında hayatını yalnız idame ettiremeyen hükümlünün cezasının infazı, Adli Tıp Kurumu raporuyla ertelenebilir.' },
  { b: '5402 sayılı Denetimli Serbestlik Hizmetleri Kanunu', m: 'Denetimli serbestlik müdürlükleri salıverilen kişilerin takibini yürütür; koruma kurulları tahliye sonrası barınma, iş ve sosyal destek sağlar.' },
  { b: '4301 sayılı İş Yurtları Kurumu Kanunu', m: 'Hükümlülerin kurum atölyelerinde çalıştırılmasını ve üretimin değerlendirilmesini düzenler. Çalışma iyi hal değerlendirmesine yansır.' },
  { b: 'Ziyaret ve görüş', m: 'Hükümlü ve tutuklular ziyaretçi listesindeki yakınlarıyla açık ve kapalı görüş yapar. Ziyaretçiler kimlik kontrolünden ve aramadan geçer; ziyaretçi kabulünden yoksun bırakma cezası süresince görüş yapılmaz.' },
  { b: 'Dış denetim: CPT, TİHEK, TBMM, AYM', m: 'Avrupa İşkencenin Önlenmesi Komitesi (CPT) ve 6701 sayılı Kanunla kurulan TİHEK ulusal önleme mekanizması kurumları habersiz ziyaret edebilir. TBMM İnsan Haklarını İnceleme Komisyonu (2934 s. K.) inceleme yapabilir. Anayasa Mahkemesinin bireysel başvuru kararları (6216 s. K. md. 50) idareyi bağlar.' },
  { b: 'Yabancı uyruklu hükümlüler', m: 'Viyana Konsolosluk İlişkileri Sözleşmesi md. 36 uyarınca konsolosluğa gecikmeksizin bildirim yapılır; kişi anladığı dilde bilgilendirilir, gerektiğinde tercüman sağlanır.' },
  { b: 'Dijital delil ve bilgi güvenliği', m: 'Sosyal medyadaki içerik kaldırılmadan önce indirilip özet (hash) değeriyle ve zaman damgalı tespitle korunmalıdır; içerik kaldırma 5651 sayılı Kanun kapsamında istenir. Kurum bilgisayarlarındaki olaylarda önce izolasyon ve uçucu verinin korunması gelir (6698 s. KVKK md. 12).' }
);
SV.NASIL.splice(SV.NASIL.length - 1, 0,
  ['Kurumun gündelik işleyişi', 'Her gün yeni kişiler kabul birimine gelir; tutukluların duruşmaları olur, cezası bitenler tahliye edilir. Revire başvurular düşer, görüş günlerinde ziyaretçiler kapıya gelir. Bu işler için ayrı masalar var: Kabul ve Sınıflandırma, Revir ve Sevk, Görüş Kabul. Masayı açmazsanız iş amirlerinize ya da kurum tabibine kalır, ama sonucu her zaman iyi olmaz.'],
  ['Görevli hükümlüler', 'Mutfak, çamaşırhane, kantin, çay ocağı, kütüphane ve atölyelerde hükümlüler çalışır. Çalışmak iyi hali ve ıslahı artırır, atölyeler gelir getirir. Bloklar arasında dolaşan görevlere yanlış kişiyi verirseniz kaçak eşya taşınır.'],
  ['Bina ve vardiya', 'Bina ve tesis her gün yıpranır; kalabalık bunu hızlandırır. Vardiya düzeni (24/48, 12/36, 8 saat) kapsama ile yorgunluk arasında bir tercihtir.']
);
})();
