/* Sayım Vakti — arayüz */
(function () {
'use strict';
var SV = window.SV, u = SV.u;
var U = { ekran: 'baslik', sekme: 'kurum', filtre: 'hepsi', secRol: 'memur', secBlok: 'B', ad: 'Deniz Yılmaz', modal: [], aktif: null, arama: '' };
var $app, $katman, $bildirim;
function $(id) { return document.getElementById(id); }
var esc = u.kacis, duz = u.duz;
var HARF = 'ABCDEFG';
var ROMA = ['I', 'II', 'III', 'IV', 'V'];

/* ---------- ikonlar ---------- */
var IKON = {
  alarm: '<path d="M5 19h14"/><path d="M7 19v-6a5 5 0 0 1 10 0v6"/><path d="M12 3v2"/><path d="M4 7l1.5 1.5"/><path d="M20 7l-1.5 1.5"/>',
  kilit: '<rect x="5" y="11" width="14" height="9" rx="1.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  kisi: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>',
  belge: '<path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M9.5 12h6M9.5 15.5h6"/>',
  telefon: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>',
  saglik: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="M12 8v8M8 12h8"/>',
  terazi: '<path d="M12 4v16M7 20h10M5 8h14"/><path d="M5 8l-2.5 6h5z"/><path d="M19 8l-2.5 6h5z"/>',
  telsiz: '<rect x="7" y="8" width="10" height="13" rx="1.5"/><path d="M10 8V3"/><path d="M10 12h4M10 15h4"/>',
  anahtar: '<circle cx="8" cy="12" r="4"/><path d="M12 12h9M18 12v3M21 12v2"/>',
  kamera: '<path d="M3 8l12-3 2 6-12 3z"/><path d="M9 13l1 4H5"/><path d="M17 9l4-1"/>',
  ates: '<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-3 2-4 2-6 1 1 2 2 2 3 0-3 1-5 1-7z"/>',
  deprem: '<path d="M2 12h4l2-5 3 10 3-8 2 3h6"/>',
  kalkan: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/>',
  para: '<rect x="3" y="6" width="18" height="12" rx="1.5"/><circle cx="12" cy="12" r="2.5"/>',
  kitap: '<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19a2 2 0 0 1 2-2h13"/>',
  plan: '<rect x="3" y="3" width="18" height="18" rx="1.5"/><path d="M3 9h18M9 9v12M15 3v6"/>',
  dosya: '<path d="M3 6a1 1 0 0 1 1-1h5l2 2h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/>',
  ekip: '<circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2.5"/><path d="M3 19c.8-3.5 3.2-5 6-5s5.2 1.5 6 5"/><path d="M15 14.5c2.5 0 4.5 1.3 5.2 4"/>',
  gorev: '<rect x="5" y="4" width="14" height="17" rx="1.5"/><path d="M9 4V3h6v1"/><path d="M8.5 11l2 2 4-4M8.5 17h7"/>',
  pano: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l6-6"/>',
  kapat: '<path d="M6 6l12 12M18 6L6 18"/>',
  geri: '<path d="M15 5l-7 7 7 7"/>',
  ay: '<path d="M20 14A8 8 0 1 1 10 4a6 6 0 0 0 10 10z"/>',
  ok: '<path d="M5 12l4 4 10-10"/>'
};
function ikon(ad, cls) { return '<svg class="ik ' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true">' + (IKON[ad] || IKON.alarm) + '</svg>'; }

/* ---------- yardımcılar ---------- */
function gerRenk(v) { return v < 35 ? 'var(--yesil)' : v < 55 ? 'var(--sari)' : v < 75 ? 'var(--turuncu)' : 'var(--kirmizi)'; }
function olcRenk(v) { return v >= 60 ? 'var(--yesil)' : v >= 40 ? 'var(--sari)' : 'var(--kirmizi)'; }
function S() { return SV.durum(); }
function avatar(m, buyuk) {
  var g = SV.GRUPLAR[m.grup];
  var bh = m.ad.split(' ').map(function (x) { return x.charAt(0); }).join('').slice(0, 2);
  return '<div class="avatar' + (buyuk ? ' buyuk' : '') + '" style="--gr:' + g.renk + '"><span class="bas-harf">' + bh + '</span><svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="18" r="8" style="fill:' + g.renk + ';opacity:.55"/><path d="M5 46c2-11 8.5-16 17-16s15 5 17 16z" style="fill:' + g.renk + ';opacity:.38"/></svg></div>';
}
function grupCip(g) { var x = SV.GRUPLAR[g]; return '<span class="cip grup" style="background:' + x.renk + '">' + x.uzun + '</span>'; }
function miniBar(et, v, cift) {
  var i;
  if (cift) { i = v >= 0 ? '<i style="left:50%;width:' + (v / 2) + '%;background:var(--yesil)"></i>' : '<i style="right:50%;width:' + (-v / 2) + '%;background:var(--kirmizi)"></i>'; }
  else i = '<i style="left:0;width:' + v + '%;background:var(--sari)"></i>';
  return '<span class="mini-bar">' + et + '<span>' + i + '</span></span>';
}
function ciftCubuk(v) {
  return v >= 0 ? '<span class="cift-cubuk"><i style="left:50%;width:' + (v / 2) + '%;background:var(--yesil)"></i></span>' : '<span class="cift-cubuk"><i style="right:50%;width:' + (-v / 2) + '%;background:var(--kirmizi)"></i></span>';
}
function tekCubuk(v, renk) { return '<span class="cubuk cubuk-s"><i style="width:' + Math.round(v) + '%;background:' + (renk || olcRenk(v)) + '"></i></span>'; }
function iliskiNot(m) {
  if (m.guven >= 40 && m.saygi >= 40) return 'Size güveniyor ve sözünüzü dinliyor.';
  if (m.guven >= 40 && m.saygi < 25) return 'Sizi yumuşak buluyor; bu güveni istismar edebilir.';
  if (m.guven <= -30) return 'Size karşı düşmanca.';
  if (m.saygi >= 50 && m.guven < 0) return 'Sizden çekiniyor ama güvenmiyor.';
  if (m.guven >= 20) return 'Size ısınmaya başladı.';
  return 'Mesafeli; henüz sizi tartıyor.';
}
function riskAd(r) { return r >= 80 ? 'Çok yüksek' : r >= 60 ? 'Yüksek' : r >= 40 ? 'Orta' : 'Düşük'; }
function dgHtml(d) {
  if (!d || !d.length) return '';
  var h = d.filter(function (x) { return x.bilgi || x.adet || Math.abs(x.v) >= 0.5; }).map(function (x) {
    if (x.bilgi) return '<span class="dg not">' + esc(x.e) + '</span>';
    if (x.para) return '<span class="dg ' + (x.v >= 0 ? 'art' : 'az') + '">' + esc(x.e) + ' ' + (x.v >= 0 ? '+' : '') + SV.para(x.v) + '</span>';
    if (x.adet) return '<span class="dg not">' + esc(x.e) + ' +' + x.v + '</span>';
    var iyi = x.ters ? x.v < 0 : x.v > 0;
    var deger = x.nitel ? (x.v > 0 ? '↑' : '↓') : (x.v > 0 ? '+' : '−') + Math.abs(Math.round(x.v));
    return '<span class="dg ' + (iyi ? 'art' : 'az') + '">' + esc(x.e) + ' ' + deger + '</span>';
  }).join('');
  return h ? '<div class="degisim">' + h + '</div>' : '';
}
function mevHtml(m) { return m ? '<div class="mevzuat"><span>' + m + '</span></div>' : ''; }
function rolKisa(min) { return SV.ROLLER[SV.ROL_SIRA[min - 1]].kisa; }
function tost(msg) {
  var d = document.createElement('div'); d.className = 'tost'; d.textContent = msg; $bildirim.appendChild(d);
  setTimeout(function () { d.remove(); }, 2600);
}

/* ---------- modal yönetimi ---------- */
function sheet(baslik, govde, alt, opt) {
  opt = opt || {};
  return '<div class="sayfa-modal" role="dialog" aria-modal="true" aria-label="' + esc(duz(baslik)) + '">' + (opt.serit || '') +
    '<div class="modal-bas gut"><h2>' + baslik + '</h2>' + (opt.kapatma === false ? '' : '<button class="kapat" data-a="kapat" aria-label="Kapat">' + ikon('kapat') + '</button>') + '</div>' +
    '<div class="modal-ic gut">' + govde + '</div>' + (alt ? '<div class="modal-alt gut">' + alt + '</div>' : '') + '</div>';
}
function modalAc(html, opt) { U.modal.push({ html: html, opt: opt || {} }); modalCiz(); }
function modalDegistir(html, opt) { if (U.modal.length) U.modal[U.modal.length - 1] = { html: html, opt: opt || {} }; else U.modal.push({ html: html, opt: opt || {} }); modalCiz(); }
function modalKapat() { U.modal.pop(); modalCiz(); }
function modalTemizle() { U.modal = []; modalCiz(); }
function modalCiz() {
  if (!U.modal.length) { $katman.hidden = true; $katman.innerHTML = ''; $katman.className = 'katman'; return; }
  var m = U.modal[U.modal.length - 1];
  $katman.hidden = false;
  $katman.className = 'katman' + (m.opt.orta ? ' orta' : '');
  $katman.innerHTML = m.html;
  var ic = $katman.querySelector('.modal-ic'); if (ic) ic.scrollTop = 0;
  var f = $katman.querySelector('[data-odak]') || $katman.querySelector('.secenek:not(:disabled), .btn.ana, button');
  if (f) try { f.focus({ preventScroll: true }); } catch (e) { /* yok */ }
}

/* ---------- ekranlar ---------- */
function ciz() {
  if (U.ekran === 'baslik') return baslikCiz();
  if (U.ekran === 'rol') return rolCiz();
  if (U.ekran === 'son') return sonCiz();
  return oyunCiz();
}

function kayitOzet() {
  try { var x = JSON.parse(localStorage.getItem('sayimVakti.kayit.v1')); if (x && x.oyuncu && !x.bitti) return x; } catch (e) { /* yok */ }
  return null;
}
function baslikCiz() {
  var k = kayitOzet();
  var rz = SV.rozetler();
  var rozet = SV.ROL_SIRA.map(function (r) { var v = rz[r] || 0; return '<span class="rozet' + (v ? ' var' : '') + (v === 2 ? ' ustun' : '') + '">' + (v ? ikon('ok', 'k') : ikon('kilit', 'k')) + SV.ROLLER[r].kisa + '</span>'; }).join('');
  $app.innerHTML = '<div class="baslik-ekran"><div class="isik"></div><div class="baslik-ic gut">' +
    '<div class="logo-ust">Kuzeykent T Tipi · Kurgusal kurum</div>' +
    '<h1 class="logo">SAYIM<span>VAKTİ</span></h1>' +
    '<p class="logo-alt">Bir ceza infaz kurumunda personel ve mahkum ilişkilerini yönettiğiniz strateji oyunu.</p>' +
    '<div class="serit" aria-hidden="true"></div>' +
    '<div class="menu">' +
    (k ? '<button class="btn ana tam devam-kart" data-a="devamEt">Göreve devam et<small>Gün ' + k.gun + ' · ' + SV.ROLLER[k.oyuncu.rol].ad + ' · ' + esc(duz(k.oyuncu.ad)) + '</small></button>' : '') +
    '<button class="btn ' + (k ? '' : 'ana ') + 'tam" data-a="yeni">Yeni görev</button>' +
    '<button class="btn hayalet tam" data-a="nasil">Nasıl oynanır</button>' +
    '<button class="btn hayalet tam" data-a="mevzuat">Mevzuat rehberi</button>' +
    '<button class="btn hayalet tam" data-a="gundem">Gündem · Kasım 2026</button>' +
    '</div>' +
    '<div class="bolum"><div class="etiket-k">Kariyer rozetleri</div><div class="rozetler">' + rozet + '</div></div>' +
    '<p class="yasal">Bu oyun eğitim ve eğlence amaçlı bir simülasyondur. Kurum, kişi ve örgüt adları kurgusaldır. Kurgu; 5275 sayılı Kanun, ilgili yönetmelikler ve Adalet Bakanlığı Ceza ve Tevkifevleri Genel Müdürlüğü uygulamaları esas alınarak sadeleştirilmiştir ve hukuki görüş yerine geçmez.</p>' +
    '</div></div>';
}

var BLOK_ZORLUK = { A: 'Kalabalık adli koğuşlar · Orta', B: 'Tutuklular, kaygı yüksek · Kolay', C: 'Organize suç, rüşvet · Zor', D: 'Terör, toplu eylem · Zor', E: 'Firar ve saldırı · Çok zor', K: 'Koruma koğuşu · Kolay' };
function rolCiz() {
  var kartlar = SV.ROL_SIRA.map(function (id, i) {
    var r = SV.ROLLER[id], sec = U.secRol === id;
    var det = sec ? '<div class="rol-detay"><div><b>Görev alanı:</b> ' + r.kapsam + '</div><div><b>Yetenek · ' + r.yetenek[0] + ':</b> ' + r.yetenek[1] + '</div><div><b>Başlıca görevler:</b> ' + r.gorevler.join(', ') + '</div><div><b>Dönem hedefleri:</b><ul style="margin:4px 0 0;padding-left:18px">' + SV.HEDEFLER[id].map(function (h) { return '<li>' + h.ad + '</li>'; }).join('') + '</ul></div></div>' : '';
    return '<button class="rol-kart" data-a="rolSec" data-x="' + id + '" aria-pressed="' + sec + '"><span class="rol-no">' + ROMA[i] + '</span><span class="rol-ad">' + r.ad + '</span><span class="rol-ozet">' + r.ozet + '</span><span class="rol-meta"><span class="cip sari">' + r.ep + ' EP / gün</span><span class="cip">' + r.zorluk + '</span>' + (i < 4 ? '<span class="cip">Terfi: ' + SV.ROLLER[SV.ROL_SIRA[i + 1]].kisa + '</span>' : '<span class="cip">Zirve</span>') + '</span>' + det + '</button>';
  }).join('');
  var bloklar = U.secRol === 'memur' ? '<div class="bolum"><div class="etiket-k">Nöbet tutacağınız blok</div><div class="blok-sec">' + SV.BLOKLAR.map(function (b) {
    return '<button data-a="blokSecYeni" data-x="' + b.id + '" aria-pressed="' + (U.secBlok === b.id) + '"><b style="color:' + SV.GRUPLAR[b.grup].renk + '">' + b.id + '</b><small>' + b.alt + '</small><small>' + BLOK_ZORLUK[b.id] + '</small></button>';
  }).join('') + '</div></div>' : '';
  $app.innerHTML = '<div class="sayfa gut">' +
    '<div class="sayfa-bas"><button class="kapat" data-a="geriBaslik" aria-label="Geri">' + ikon('geri') + '</button><h2>Görev Seçimi</h2></div>' +
    '<div class="alan"><label for="adGir">Adınız ve soyadınız</label><input id="adGir" maxlength="40" autocomplete="off" value="' + esc(U.ad) + '"></div>' +
    '<div class="etiket-k">Rütbe · her dönem 14 gün, başarı terfi getirir</div>' +
    '<div class="merdiven">' + kartlar + '</div>' + bloklar +
    '<button class="btn ana tam" data-a="basla">Göreve başla</button></div>';
}

function sonCiz() {
  var s = S(), b = s.bitti || { tur: 'basarisiz', baslik: 'Görev sona erdi', metin: '' };
  var muhur = b.tur === 'zafer' ? 'ÜSTÜN BAŞARI' : b.tur === 'gorevden' ? 'GÖREVDEN UZAKLAŞTIRMA' : 'DOSYA KAPANDI';
  var rz = s.rozetler.map(function (r) { return '<span class="rozet var' + (r.ustun ? ' ustun' : '') + '">' + ikon('ok', 'k') + SV.ROLLER[r.rol].kisa + '</span>'; }).join('') || '<span class="rozet">Rozet yok</span>';
  var st = s.ist;
  $app.innerHTML = '<div class="sayfa gut"><div class="kagit"><div class="ust-yazi">' + SV.KURUM.ad.toUpperCase() + '<br>PERSONEL SİCİL ÖZETİ</div><h3>' + esc(b.baslik) + '</h3>' +
    '<p class="murekkep">' + s.oyuncu.ad + '</p><p>' + b.metin + '</p>' +
    '<h4>Kariyer</h4><p>Son rütbe: <b>' + SV.ROLLER[s.oyuncu.rol].ad + '</b> · Görevde geçen gün: ' + (s.gun - 1) + '</p>' +
    '<h4>İstatistikler</h4><table>' +
    [['Ele geçirilen kaçak eşya', st.yakalama], ['Yönetilen olay', st.olay], ['Usulüne uygun disiplin kararı', st.disiplinUsul], ['Cevaplanan dilekçe', st.dilekce], ['Adli bilişim incelemesi', st.adliBilisim], ['Tamamlanan program', st.programTamam], ['Firar', st.firar], ['İsyan', st.isyan], ['Ölüm', st.olum]].map(function (x) { return '<tr><td>' + x[0] + '</td><td>' + x[1] + '</td></tr>'; }).join('') + '</table>' +
    '<h4>Son göstergeler</h4><table>' + Object.keys(SV.ETIKET).map(function (k) { return '<tr><td>' + SV.ETIKET[k] + '</td><td>' + Math.round(s.k[k]) + '</td></tr>'; }).join('') + '</table>' +
    '<div class="kagit-bosluk"></div><span class="muhur damga">' + muhur + '</span></div>' +
    '<div class="bolum"><div class="etiket-k">Kazanılan rozetler</div><div class="rozetler">' + rz + '</div></div>' +
    '<button class="btn ana tam" data-a="yeniBastan">Yeni görev</button><button class="btn hayalet tam" data-a="anaMenu">Ana menü</button></div>';
}

/* ---------- oyun ekranı ---------- */
function oyunCiz() {
  var s = S();
  var eski = $('icerik'), kay = eski ? eski.scrollTop : 0, ayni = U._son === U.sekme;
  $app.innerHTML = ustCiz(s) + '<main class="icerik gut" id="icerik">' + sekmeCiz(s) + '</main>' + gunBarCiz(s) + navCiz(s);
  if (ayni) $('icerik').scrollTop = kay;
  U._son = U.sekme;
}
function ustCiz(s) {
  var r = SV.ROLLER[s.oyuncu.rol], ep = '';
  for (var i = 0; i < r.ep; i++) ep += '<i class="' + (i < s.ep ? 'dolu' : '') + '"></i>';
  var og = SV.ortGer();
  var m = [['Güvenlik', s.k.guv, 0, 'guv'], ['Düzen', s.k.duz, 0, 'duz'], ['Gerilim', og, 1, 'ger'], ['P. Moral', s.k.pm, 0, 'pm'], ['Hukuk', s.k.hukuk, 0, 'hukuk'], ['Islah', s.k.islah, 0, 'islah']];
  var olc = m.map(function (x) { var v = Math.round(x[1]); var renk = x[2] ? gerRenk(v) : olcRenk(v); return '<button class="olcer" data-a="olcer" data-x="' + x[3] + '"><span class="olcer-ad">' + x[0] + '</span><span class="olcer-d">' + v + '</span><span class="cubuk"><i style="width:' + v + '%;background:' + renk + '"></i></span></button>'; }).join('');
  return '<header class="ust gut"><div class="ust-1"><div class="gun-yazi"><b>GÜN ' + s.gun + '</b><span>' + SV.tarihYazi(s.gun) + '</span></div><div class="ep" role="img" aria-label="Eylem puanı ' + s.ep + ' / ' + r.ep + '">EP ' + ep + '</div></div>' +
    '<div class="ust-2"><span class="rol-cip">' + r.ad + (s.oyuncu.blok ? ' · ' + s.bloklar[s.oyuncu.blok].ad : '') + '</span><span class="saat">' + SV.saat() + '</span>' + (SV.rutbe() >= 4 ? '<span class="saat">' + SV.para(s.k.butce) + '</span>' : '') + '<span class="sicil" style="color:' + olcRenk(s.k.sicil) + '">Sicil ' + Math.round(s.k.sicil) + '</span></div>' +
    '<div class="olcer-izgara">' + olc + '</div></header>';
}
function gunBarCiz(s) {
  var lim = SV.DONEM_GUN + (s.oyuncu.uzatma ? 7 : 0);
  var info = s.ep > 0 ? '<b>' + s.ep + ' EP</b> kaldı · ' + SV.saat() : '<b>Mesai doldu.</b> Akşam sayımına geçin.';
  return '<div class="gun-bar gut"><div class="bilgi">' + info + '<br>Dönem ' + s.oyuncu.donemNo + ' · Gün ' + Math.min(s.oyuncu.donemGun, lim) + '/' + lim + (s.oyuncu.uzatma ? ' (uzatma)' : '') + '</div><button class="btn ' + (s.ep === 0 ? 'ana' : '') + '" data-a="gunBitir">' + ikon('ay', 'k') + 'Akşam sayımı</button></div>';
}
function navCiz(s) {
  var tehdit = Object.keys(s.komplo).filter(function (k) { return s.komplo[k].aktif && s.komplo[k].bilgi >= 1; }).length;
  var isler = (SV.rutbe() >= 3 ? s.dilekceler.length + s.disiplin.length + s.kabul.length : 0) + (SV.rutbe() >= 2 ? s.revir.length : 0) + s.telefonlar.length;
  var t = [['kurum', 'Kurum', 'plan', 0], ['dosya', 'Dosyalar', 'dosya', 0], ['personel', 'Personel', 'ekip', 0], ['gorev', 'Görevler', 'gorev', isler], ['pano', 'Pano', 'pano', tehdit]];
  return '<nav class="sekmeler" aria-label="Sekmeler">' + t.map(function (x) {
    return '<button class="sekme" data-a="sekme" data-x="' + x[0] + '"' + (U.sekme === x[0] ? ' aria-current="page"' : '') + '>' + ikon(x[2], 'b') + x[1] + (x[3] ? '<span class="say">' + x[3] + '</span>' : '') + '</button>';
  }).join('') + '</nav>';
}
function sekmeCiz(s) {
  switch (U.sekme) {
    case 'dosya': return dosyaCiz(s);
    case 'personel': return personelCiz(s);
    case 'gorev': return gorevCiz(s);
    case 'pano': return panoCiz(s);
    default: return kurumCiz(s);
  }
}

/* --- Kurum --- */
function blokKart(s, id) {
  var b = s.bloklar[id], g = SV.GRUPLAR[b.grup];
  var tehdit = SV.blokKomplolari(id).filter(function (p) { return p.bilgi >= 1; }).length;
  var tags = [];
  if (SV.gorusBugun().indexOf(id) >= 0) tags.push('<span class="tag">GÖRÜŞ</span>');
  if (tehdit) tags.push('<span class="tag kirmizi">' + tehdit + ' TEHDİT</span>');
  if (s.kriz && s.kriz.tur === 'aclik' && id === 'D') tags.push('<span class="tag kirmizi">AÇLIK GREVİ</span>');
  if (s.programlar.some(function (p) { return p.blok === id; })) tags.push('<span class="tag">PROGRAM</span>');
  var cls = 'blok' + (!SV.kapsamda(id) ? ' disarida' : '') + (s.oyuncu.blok === id ? ' benim' : '');
  return '<button class="' + cls + '" style="grid-area:' + id + '" data-a="blokAc" data-x="' + id + '" aria-label="' + b.ad + ', gerilim ' + Math.round(b.ger) + '"><span><span class="harf" style="color:' + g.renk + '">' + id + '</span><br><span class="alt">' + b.alt + '</span></span><span class="rozetler-b">' + tags.join('') + '</span>' +
    '<span class="alt-satir"><span class="mevcut">' + b.mevcut + '/' + b.kap + ' · G' + Math.round(b.ger) + '</span><span class="ger"><i style="width:' + Math.round(b.ger) + '%;background:' + gerRenk(b.ger) + '"></i></span></span></button>';
}
function tesisKart(s, id) {
  var t = SV.TESISLER[id], kur = t.don && s.don[t.don];
  return '<button class="tesis' + (kur ? ' kurulu' : '') + '" style="grid-area:' + id + '" data-a="tesisAc" data-x="' + id + '"><b>' + t.ad + '</b><small>' + t.alt + '</small>' + (kur ? '<span class="kur">Yenilendi</span>' : '') + '</button>';
}
function kurumCiz(s) {
  var dol = SV.toplamMevcut() / SV.kapasite();
  var plan = '<div class="plan">' + tesisKart(s, 'giris') + tesisKart(s, 'idare') + tesisKart(s, 'gorus') + blokKart(s, 'A') + tesisKart(s, 'kontrol') + blokKart(s, 'B') +
    blokKart(s, 'C') + '<div class="koridor" aria-hidden="true"><span>ANA KORİDOR</span></div>' + blokKart(s, 'D') + blokKart(s, 'E') + tesisKart(s, 'revir') + blokKart(s, 'K') +
    tesisKart(s, 'atolye') + tesisKart(s, 'egitim') + tesisKart(s, 'spor') + tesisKart(s, 'kabul') + tesisKart(s, 'mutfak') + tesisKart(s, 'camasir') + '</div>';
  var gor = SV.gorusBugun();
  var li = [];
  li.push(['telsiz', gor.length ? (SV.haftaGunu(s.gun) === 6 ? 'Bugün açık görüş: tüm bloklar. Kaçak eşya için riskli gün.' : 'Bugün görüş günü: ' + gor.map(function (id) { return s.bloklar[id].ad; }).join(', ') + '.') : 'Bugün görüş yok.']);
  li.push(['kisi', 'Kurum mevcudu ' + SV.toplamMevcut() + ' · kapasite ' + SV.kapasite() + ' (%' + Math.round(dol * 100) + ' doluluk)']);
  li.push(['belge', 'Türkiye geneli: ' + SV.ULKE.nufus.toLocaleString('tr-TR') + ' kişi, ' + SV.ULKE.kurum + ' kurum, doluluk %' + SV.ULKE.doluluk + ' (' + SV.ULKE.kaynak + ')']);
  s.programlar.forEach(function (p) { li.push(['kitap', p.ad + ' · ' + s.bloklar[p.blok].ad + ' · ' + Math.max(0, p.bitis - s.gun) + ' gün kaldı']); });
  if (s.kriz && s.kriz.tur === 'aclik') li.push(['saglik', 'Açlık grevi sürüyor: ' + s.kriz.katilim + ' kişi, ' + s.kriz.gun + '. gün']);
  s.talepler.forEach(function (t) { var m = t.mId && SV.mahkum(t.mId); li.push(['belge', t.tur === 'kadro' ? 'CTE kadro talebi değerlendirmede' : 'Nakil talebi: ' + (m ? m.ad : '') + ' (değerlendirmede)']); });
  var pol = Object.keys(SV.POLITIKALAR).map(function (k) { return '<span class="cip">' + SV.POLITIKALAR[k].ad + ': ' + SV.polAd(k, s.pol[k]) + '</span>'; }).join('');
  return '<section class="bolum"><div class="bolum-bas"><h3>Kurum Planı</h3><small>' + SV.KURUM.kisa + '</small></div>' + plan +
    '<p class="satir-alt" style="margin:0;white-space:normal">Bloklara dokunarak ayrıntıları ve blok görevlerini açın. G: gerilim. Alt yarıdaki yeşil, kurum duvarlarının yağlı boyası.</p></section>' +
    isleyisCiz(s) + akisCiz(s) +
    '<section class="bolum"><div class="bolum-bas"><h3>Bugün</h3><small>' + SV.tarihYazi(s.gun, true) + '</small></div><div class="panel"><ul class="bugun-liste">' + li.map(function (x) { return '<li>' + ikon(x[0], 'k') + '<span>' + x[1] + '</span></li>'; }).join('') + '</ul></div></section>' +
    '<section class="bolum"><div class="bolum-bas"><h3>Kurum Politikaları</h3><small>' + (SV.rutbe() >= 5 ? 'Görevler › Kurum Politikaları' : 'Müdürlük kararı') + '</small></div><div class="cipler" style="margin:0">' + pol + '</div></section>';
}
function akisCiz(s) {
  var simdi = SV.saat(), gor = SV.gorusBugun(), hg = SV.haftaGunu(s.gun);
  var aktifIdx = 0; SV.GUNLUK_AKIS.forEach(function (x, i) { if (x[0] <= simdi) aktifIdx = i; });
  var satir = SV.GUNLUK_AKIS.map(function (x, i) {
    var ek = '';
    if (x[0] === '10:00') ek = gor.length ? (hg === 6 ? ' · açık görüş' : ' · görüş: ' + gor.map(function (id) { return s.bloklar[id].ad; }).join(', ')) : (hg === 0 ? ' · pazar: kurs yok' : '');
    if (x[0] === '13:30' && hg === 5) ek = ' · cuma namazı (blok bazlı)';
    return '<li class="' + (i === aktifIdx ? 'simdi' : i < aktifIdx ? 'gecti' : '') + '"><time>' + x[0] + '</time><span>' + x[1] + ek + '</span></li>';
  }).join('');
  return '<section class="bolum"><div class="bolum-bas"><h3>Kurumda Bir Gün</h3><small>Şu an ' + simdi + '</small></div><ol class="akis">' + satir + '</ol></section>';
}
function isleyisCiz(s) {
  var r = SV.rutbe();
  var yak = s.mahkumlar.filter(function (m) { return m.aktif && SV.kapsamda(m.blok) && ((m.statu === 'Tutuklu' && m.durusmaGun && m.durusmaGun - s.gun <= 5) || (m.statu !== 'Tutuklu' && m.kalanGun !== null && m.kalanGun !== undefined && m.kalanGun <= 10)); })
    .sort(function (a, b) { var x = a.statu === 'Tutuklu' ? a.durusmaGun - s.gun : a.kalanGun, y = b.statu === 'Tutuklu' ? b.durusmaGun - s.gun : b.kalanGun; return x - y; }).slice(0, 6);
  var kutu = function (b, et, alt, a) { return '<button class="isk" ' + (a ? 'data-a="eylem" data-x="' + a + '"' : 'data-a="olcer" data-x="altyapi"') + '><b>' + b + '</b><span>' + et + '</span>' + (alt ? '<small>' + alt + '</small>' : '') + '</button>'; };
  return '<section class="bolum"><div class="bolum-bas"><h3>Kurum İşleyişi</h3><small>Vardiya ' + SV.polAd('vardiya', s.pol.vardiya) + '</small></div><div class="isleyis">' +
    kutu(s.kabul.length, 'Kabul bekleyen', r >= 3 ? 'Kabul masası' : 'İdare işliyor', r >= 3 ? 'kabul' : null) +
    kutu(s.revir.length, 'Revir başvurusu', r >= 2 ? 'Sevk kapasitesi ' + SV.sevkKapasite() : 'Tabip işliyor', r >= 2 ? 'revir_masa' : null) +
    kutu(SV.calisanSayisi(), 'Görevli hükümlü', r >= 3 ? 'Görevlendir' : 'İdare belirliyor', r >= 3 ? 'calistirma' : null) +
    '</div><div class="cubuklar"><span>Bina ve tesis</span>' + tekCubuk(s.altyapi, olcRenk(s.altyapi)) + '<span class="deger">' + Math.round(s.altyapi) + '</span></div>' +
    (yak.length ? '<div class="etiket-k">Yaklaşan duruşma ve tahliyeler</div><div class="cipler" style="margin:0">' + yak.map(function (m) { return '<button class="cip ' + (m.statu === 'Tutuklu' ? 'sari' : 'iyi') + '" data-a="mahkumAc" data-x="' + m.id + '">' + m.ad + ' · ' + SV.kalanYazi(m) + '</button>'; }).join('') + '</div>' : '') + '</section>';
}
function blokModal(id) {
  var s = S(), b = s.bloklar[id], g = SV.GRUPLAR[b.grup], kap = SV.kapsama(id);
  var kac = b.ist >= 50 ? (b.kac < 20 ? 'Düşük' : b.kac < 45 ? 'Orta' : b.kac < 70 ? 'Yüksek' : 'Çok yüksek') : 'Bilinmiyor';
  var komp = SV.blokKomplolari(id).filter(function (p) { return p.bilgi >= 1; });
  var ms = SV.blokMahkumlari(id);
  var nob = s.personel.filter(function (p) { return !p.ayrildi && p.gorev === id && !p.izinli; }).map(function (p) { return p.ad; });
  if (s.oyuncu.rol === 'memur' && s.oyuncu.blok === id) nob.unshift(s.oyuncu.ad + ' (siz)');
  var kapsam = SV.kapsamda(id);
  var eyl = ['tur', 'oda', 'genel_arama', 'havalandirma'].map(function (eid) { return eylemButon(eid, id); }).join('');
  var govde = '<div class="cipler" style="margin:0">' + grupCip(b.grup) + '<span class="cip">' + b.oda + '</span>' + (kapsam ? '' : '<span class="cip kotu">Görev alanınız dışında</span>') + '</div>' +
    '<p class="satir-alt" style="white-space:normal;margin:0">' + g.acik + '</p>' +
    '<div class="cubuklar"><span>Gerilim</span>' + tekCubuk(b.ger, gerRenk(b.ger)) + '<span class="deger">' + Math.round(b.ger) + '</span>' +
    '<span>İstihbarat</span>' + tekCubuk(b.ist, 'var(--mavi)') + '<span class="deger">' + Math.round(b.ist) + '</span>' +
    '<span>Nöbet</span>' + tekCubuk(Math.min(100, kap * 100), olcRenk(kap * 70)) + '<span class="deger">%' + Math.round(kap * 100) + '</span></div>' +
    '<dl class="bilgi-tablo"><dt>Mevcut</dt><dd>' + b.mevcut + ' / ' + b.kap + ' (%' + Math.round(b.mevcut / b.kap * 100) + ')</dd><dt>Kaçak eşya</dt><dd>' + kac + (b.ist < 50 ? ' <span class="satir-alt">(istihbarat 50 altında)</span>' : '') + '</dd><dt>Görüş günü</dt><dd>' + SV.GUNLER[b.gorus] + ' ve cumartesi açık görüş</dd><dt>Nöbetteki</dt><dd>' + (nob.length ? nob.join(', ') : '<span style="color:var(--kirmizi)">Nöbet yeri boş</span>') + '</dd></dl>' +
    (komp.length ? '<div class="bolum"><div class="etiket-k">Bilinen tehditler</div>' + komp.map(tehditKart).join('') + '</div>' : '') +
    (kapsam ? '<div class="bolum"><div class="etiket-k">Blok görevleri</div><div class="eylemler">' + eyl + '</div></div>' : '') +
    '<div class="bolum"><div class="etiket-k">Öne çıkan dosyalar</div><div class="liste">' + (ms.map(mahkumSatir).join('') || '<div class="bos">Kayıtlı dosya yok.</div>') + '</div></div>';
  modalAc(sheet(b.ad + ' · ' + b.alt, govde));
}
function tesisModal(id) {
  var s = S(), t = SV.TESISLER[id];
  var nob = SV.NOBET.filter(function (n) { return n.id === id; })[0];
  var don = t.don ? SV.DONANIM.filter(function (d) { return d.id === t.don; })[0] : null;
  var govde = '<p style="margin:0">' + t.alt + '</p>';
  if (nob) { var kap = SV.kapsama(id); var ps = s.personel.filter(function (p) { return !p.ayrildi && p.gorev === id && !p.izinli; }).map(function (p) { return p.ad; }); govde += '<dl class="bilgi-tablo"><dt>Nöbet</dt><dd>' + (ps.join(', ') || '<span style="color:var(--kirmizi)">Boş</span>') + ' · %' + Math.round(kap * 100) + '</dd></dl>' + (nob.not ? '<p class="satir-alt" style="white-space:normal;margin:0">' + nob.not + '</p>' : ''); }
  if (don) govde += '<div class="panel"><div class="etiket-k">' + (s.don[don.id] ? 'Kurulu yatırım' : 'Olası yatırım · ' + SV.para(don.bedel)) + '</div><p style="margin:6px 0 0"><b>' + don.ad + '.</b> ' + don.acik + '</p></div>';
  if (id === 'idare') govde += '<p class="satir-alt" style="white-space:normal;margin:0">Bekleyen dilekçe: ' + s.dilekceler.length + ' · açık disiplin dosyası: ' + s.disiplin.length + '</p>';
  var ilgili = { idare: ['dilekce', 'disiplin', 'uyap'], gorus: ['gorus_kabul', 'gorus_nezaret', 'gorus_plan'], revir: ['revir_masa', 'saglik', 'hijyen'], kabul: ['kabul', 'denetimli'], atolye: ['calistirma', 'program'], mutfak: ['calistirma'], camasir: ['calistirma', 'hijyen'], kontrol: ['kamera', 'nobet'], egitim: ['program', 'kurul'], spor: ['temsilci'], giris: ['gorus_plan', 'yatirim'] }[id];
  if (id === 'kabul') govde += '<p style="margin:0">Kabulde bekleyen dosya: <b>' + s.kabul.length + '</b>. Her yeni gelen aranır, muayene edilir, hakları anlatılır ve suç türü ile riskine göre bloğuna yerleştirilir.</p>';
  if (id === 'mutfak' || id === 'camasir') govde += '<p style="margin:0">Bu birimde görevli hükümlüler çalışır. Bloklar arasında dolaştıkları için yanlış kişi kurye olur.</p>';
  if (ilgili) govde += '<div class="eylemler">' + ilgili.map(function (e) { return SV.EYLEM_MAP[e] ? eylemButon(e) : ''; }).join('') + '</div>';
  var alt = don && !s.don[don.id] && SV.rutbe() >= 5 ? '<button class="btn ana" data-a="uiAc" data-x="yatirim">Yatırım ekranı</button>' : '';
  modalAc(sheet(t.ad, govde, alt));
}

/* --- Dosyalar --- */
function mahkumSatir(m) {
  var s = S(), tags = [];
  if (m.lider) tags.push('<span class="cip sari">Lider</span>');
  if (m.hucre > s.gun) tags.push('<span class="cip kotu">Hücrede</span>');
  if (m.ozellik.indexOf('İntihar Riski') >= 0) tags.push('<span class="cip kotu">İntihar riski</span>');
  if (m.statu === 'Tutuklu' && m.durusmaGun && m.durusmaGun - s.gun <= 5) tags.push('<span class="cip sari">' + SV.kalanYazi(m) + '</span>');
  if (m.statu !== 'Tutuklu' && m.kalanGun !== null && m.kalanGun !== undefined && m.kalanGun <= 14) tags.push('<span class="cip iyi">Tahliye ' + m.kalanGun + ' gün</span>');
  if (SV.isBul(m.id)) tags.push('<span class="cip">' + SV.IS_MAP[SV.isBul(m.id)].ad + '</span>');
  return '<button class="satir" data-a="mahkumAc" data-x="' + m.id + '">' + avatar(m) + '<span style="min-width:0;display:flex;flex-direction:column;gap:2px"><span class="satir-ad">' + m.ad + (m.lakap ? ' <em>“' + m.lakap + '”</em>' : '') + '</span><span class="satir-alt">' + s.bloklar[m.blok].ad + ' · ' + m.suc + '</span>' + (tags.length ? '<span class="cipler" style="margin:2px 0 0">' + tags.join('') + '</span>' : '') + '</span><span class="satir-sag">' + miniBar('G', Math.round(m.guven), true) + miniBar('S', Math.round(m.saygi)) + '</span></button>';
}
function dosyaCiz(s) {
  var f = [['hepsi', 'Tümü']];
  if (s.oyuncu.rol === 'memur') f.push(['benim', 'Bloğum']);
  Object.keys(SV.GRUPLAR).forEach(function (g) { f.push([g, SV.GRUPLAR[g].ad]); });
  var ms = s.mahkumlar.filter(function (m) { return m.aktif; });
  if (U.filtre === 'benim') ms = ms.filter(function (m) { return m.blok === s.oyuncu.blok; });
  else if (U.filtre !== 'hepsi') ms = ms.filter(function (m) { return m.grup === U.filtre; });
  ms.sort(function (a, b) { var ka = SV.kapsamda(a.blok) ? 0 : 1, kb = SV.kapsamda(b.blok) ? 0 : 1; return ka - kb || a.blok.localeCompare(b.blok) || b.risk - a.risk; });
  var cik = s.mahkumlar.filter(function (m) { return !m.aktif; });
  return '<section class="bolum"><div class="bolum-bas"><h3>Mahkum Dosyaları</h3><small>' + ms.length + ' dosya</small></div>' +
    '<div class="filtreler" role="group" aria-label="Suç grubu filtresi">' + f.map(function (x) { return '<button class="filtre" data-a="filtre" data-x="' + x[0] + '" aria-pressed="' + (U.filtre === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>' +
    '<p class="satir-alt" style="white-space:normal;margin:0">G: size güveni (−100…100), S: size saygısı. Kurumda ' + SV.toplamMevcut() + ' kişi var; burada izlemeye aldığınız öne çıkan dosyalar listelenir.</p>' +
    '<div class="liste">' + (ms.map(mahkumSatir).join('') || '<div class="bos">Bu filtrede dosya yok.</div>') + '</div></section>' +
    (cik.length ? '<section class="bolum"><div class="etiket-k">Kurumdan ayrılanlar</div><div class="panel" style="font-size:13px;color:var(--soluk)">' + cik.map(function (m) { return m.ad + ': ' + m.cikis; }).join('<br>') + '</div></section>' : '');
}
function mahkumModal(id) {
  var s = S(), m = SV.mahkum(id); if (!m) return;
  var g = SV.GRUPLAR[m.grup];
  var cipler = [grupCip(m.grup), '<span class="cip">' + m.statu + '</span>', '<span class="cip">' + s.bloklar[m.blok].ad + '</span>'];
  if (m.lider) cipler.push('<span class="cip sari">Lider</span>');
  if (m.hucre > s.gun) cipler.push('<span class="cip kotu">Hücrede · ' + (m.hucre - s.gun) + ' gün</span>');
  var kapsam = SV.kapsamda(m.blok);
  var eyl = ['sohbet', 'ust', 'revir', 'psiko', 'odul', 'yerlestir', 'nakil'].map(function (e) { return aksiyonButon(e, m); }).join('');
  var dosyalar = s.disiplin.filter(function (f) { return f.mId === m.id; }).map(function (f) { return '<li>Açık dosya: ' + SV.DISIPLIN_EYLEM[f.eylem].ad + '</li>'; }).concat(m.gecmis.map(function (x) { return '<li>' + x + '</li>'; }));
  var govde = '<div class="dosya-bas">' + avatar(m, true) + '<div><h3>' + m.ad + (m.lakap ? '<br><span style="color:var(--sari);font-size:20px">“' + m.lakap + '”</span>' : '') + '</h3><div class="no">Dosya No ' + m.no + ' · ' + m.yas + ' yaşında</div><div class="cipler">' + cipler.join('') + '</div></div></div>' +
    '<div class="iliski-not">' + iliskiNot(m) + '</div>' +
    '<dl class="bilgi-tablo"><dt>Suç</dt><dd>' + m.suc + '</dd><dt>Madde</dt><dd>' + m.tck + '</dd><dt>Ceza</dt><dd>' + m.ceza + '</dd><dt>' + (m.statu === 'Tutuklu' ? 'Duruşma' : 'Kalan') + '</dt><dd>' + SV.kalanYazi(m) + '</dd>' + (SV.isBul(m.id) ? '<dt>Görevi</dt><dd>' + SV.IS_MAP[SV.isBul(m.id)].ad + '</dd>' : '') + (m.dil ? '<dt>Dil</dt><dd>' + m.dil + '</dd>' : '') + (m.ziyaretYasak > s.gun ? '<dt>Ziyaret</dt><dd style="color:var(--kirmizi)">Ziyaretçi yasağı · ' + (m.ziyaretYasak - s.gun) + ' gün</dd>' : '') + (m.cete ? '<dt>Yapı</dt><dd>' + SV.CETELER[m.cete].ad + ' <span class="satir-alt">(' + SV.CETELER[m.cete].tip + ')</span></dd>' : '') + '<dt>RİD riski</dt><dd>' + Math.round(m.risk) + ' · ' + riskAd(m.risk) + '</dd></dl>' +
    '<div class="cubuklar"><span>Güven</span>' + ciftCubuk(m.guven) + '<span class="deger">' + Math.round(m.guven) + '</span>' +
    '<span>Saygı</span>' + tekCubuk(m.saygi, 'var(--sari)') + '<span class="deger">' + Math.round(m.saygi) + '</span>' +
    '<span>Ruh hali</span>' + tekCubuk(m.ruh) + '<span class="deger">' + Math.round(m.ruh) + '</span>' +
    '<span>Sağlık</span>' + tekCubuk(m.saglik) + '<span class="deger">' + Math.round(m.saglik) + '</span>' +
    '<span>İyi hal</span>' + tekCubuk(m.iyiHal) + '<span class="deger">' + Math.round(m.iyiHal) + '</span></div>' +
    '<div class="bolum"><div class="etiket-k">Özellikler</div><div class="ozellikler">' + (m.ozellik.map(function (o) { return '<div class="ozellik"><b>' + o + ':</b> ' + (SV.OZELLIK_ACIK[o] || '') + '</div>'; }).join('') || '<div class="ozellik">Belirgin özellik yok.</div>') + '</div></div>' +
    '<div class="bolum"><div class="etiket-k">Gözlem notu</div><p style="margin:0;font-size:14.5px">' + m.hikaye + '</p></div>' +
    (dosyalar.length ? '<div class="bolum"><div class="etiket-k">Disiplin</div><ul style="margin:0;padding-left:18px;font-size:13.5px;color:var(--soluk)">' + dosyalar.join('') + '</ul></div>' : '') +
    '<div class="bolum"><div class="etiket-k">İşlemler</div>' + (kapsam || SV.rutbe() >= 4 ? '<div class="aksiyonlar">' + eyl + '</div>' : '<div class="bos">Bu mahkum görev alanınız dışında.</div>') + '</div>';
  modalAc(sheet('Mahkum Dosyası', govde));
}
function aksiyonButon(eid, m) {
  var e = SV.EYLEM_MAP[eid], k = SV.eylemKullanilabilir(e);
  if (k.ok && !SV.kapsamda(m.blok) && e.min < 4) k = { ok: false, neden: 'Alan dışı' };
  return '<button class="btn" data-a="eylemHedef" data-x="' + eid + '" data-y="' + m.id + '"' + (k.ok ? '' : ' aria-disabled="true"') + '>' + e.ad + '<small>' + (k.ok ? e.ep + ' EP' : k.neden) + '</small></button>';
}

/* --- Personel --- */
function personelCiz(s) {
  var yetki = SV.rutbe() >= 2;
  var postlar = SV.NOBET.map(function (n) { var k = SV.kapsama(n.id); return '<span class="cip ' + (k >= 0.95 ? 'iyi' : k >= 0.5 ? 'sari' : 'kotu') + '">' + n.ad + ' %' + Math.round(k * 100) + '</span>'; }).join('');
  var secenek = function (p) {
    var ops = '<option value="izin"' + (!p.gorev || p.izinli ? ' selected' : '') + '>İzinli / boşta</option>' + SV.NOBET.map(function (n) { return '<option value="' + n.id + '"' + (p.gorev === n.id && !p.izinli ? ' selected' : '') + '>' + n.ad + '</option>'; }).join('');
    return '<select data-nobet="' + p.id + '" aria-label="' + p.ad + ' nöbet yeri">' + ops + '</select>';
  };
  var satirlar = s.personel.filter(function (p) { return !p.ayrildi; }).map(function (p) {
    var egit = p.egitim > s.gun;
    var yer = egit ? 'Eğitimde (' + (p.egitim - s.gun) + ' gün)' : (!p.gorev || p.izinli ? 'İzinli' : (SV.NOBET.filter(function (n) { return n.id === p.gorev; })[0] || {}).ad);
    return '<div class="nobet-satir"><div><div class="personel-ad">' + p.ad + (p.kadin ? '<span class="cip">K</span>' : '') + (p.supheli ? '<span class="cip kotu">Şüpheli</span>' : '') + '</div><div class="personel-alt">İKM · ' + p.deneyim + ' yıl · ' + p.ozellik + '</div></div>' +
      (yetki && !egit ? secenek(p) : '<div class="personel-alt" style="text-align:right">' + yer + '</div>') +
      '<div class="bar-ikili"><div class="cubuklar" style="grid-template-columns:max-content 1fr 28px"><span>Yorgunluk</span>' + tekCubuk(p.yor, p.yor > 75 ? 'var(--kirmizi)' : p.yor > 55 ? 'var(--sari)' : 'var(--yesil)') + '<span class="deger">' + Math.round(p.yor) + '</span></div><div class="cubuklar" style="grid-template-columns:max-content 1fr 28px"><span>Moral</span>' + tekCubuk(p.moral) + '<span class="deger">' + Math.round(p.moral) + '</span></div></div>' +
      '<button class="btn kucuk hayalet" style="grid-column:1/-1" data-a="personelAc" data-x="' + p.id + '">İşlemler</button></div>';
  }).join('');
  var kadro = SV.ROL_SIRA.slice().reverse().filter(function (r) { return r !== 'memur'; }).map(function (r) {
    var a = SV.AMIRLER[r];
    return '<div class="hedef" style="grid-template-columns:1fr auto"><span><b>' + (s.oyuncu.rol === r ? s.oyuncu.ad + ' (siz)' : a.ad) + '</b><br><span class="satir-alt" style="white-space:normal">' + a.unvan + (s.oyuncu.rol === r ? '' : ' · ' + a.tarz) + '</span></span></div>';
  }).join('') + SV.UZMANLAR.map(function (x) { return '<div class="hedef" style="grid-template-columns:1fr"><span><b>' + x.ad + '</b> <span class="satir-alt">' + x.unvan + '</span></span></div>'; }).join('');
  return '<section class="bolum"><div class="bolum-bas"><h3>Nöbet Çizelgesi</h3><small>' + (yetki ? (s.nobetElle ? 'Elle düzenlendi' : 'Otomatik plan') : 'Başmemur ' + SV.AMIRLER.basmemur.ad + ' planlıyor') + '</small></div>' +
    '<div class="kapsama-cipleri">' + postlar + '</div>' +
    (yetki ? '<div style="display:flex;gap:8px"><button class="btn kucuk" data-a="nobetOto">Otomatik planla</button><span class="satir-alt" style="white-space:normal;align-self:center">Yorgunluğu 80’i aşan personeli dinlendirin. Elle yapılan plan sonraki günlere taşınır.</span></div>' : '<p class="satir-alt" style="white-space:normal;margin:0">Nöbet planı başmemurun yetkisinde. Başmemur rütbesinde çizelgeyi siz yaparsınız.</p>') +
    '</section><section class="bolum"><div class="etiket-k">Vardiya ekibi · ' + s.personel.filter(function (p) { return !p.ayrildi; }).length + ' İKM</div><div class="liste">' + satirlar + '</div></section>' +
    '<section class="bolum"><div class="etiket-k">Kurum kadrosu</div><div class="panel">' + kadro + '</div></section>';
}
function personelModal(pid) {
  var s = S(), p = SV.personelBul(pid); if (!p) return;
  var btn = SV.PERSONEL_EYLEM.map(function (e) {
    var kilit = e.min > SV.rutbe(), ep = e.ep > s.ep;
    return '<button class="btn" data-a="personelEylem" data-x="' + pid + '" data-y="' + e.id + '"' + (kilit || ep ? ' aria-disabled="true"' : '') + '>' + e.ad + '<small>' + (kilit ? rolKisa(e.min) + ' yetkisi' : (e.ep ? e.ep + ' EP · ' : '') + e.acik) + '</small></button>';
  }).join('');
  var govde = '<dl class="bilgi-tablo"><dt>Unvan</dt><dd>İnfaz ve Koruma Memuru</dd><dt>Deneyim</dt><dd>' + p.deneyim + ' yıl</dd><dt>Karakter</dt><dd>' + p.ozellik + '</dd><dt>Yorgunluk</dt><dd>' + Math.round(p.yor) + '</dd><dt>Moral</dt><dd>' + Math.round(p.moral) + '</dd><dt>Size güveni</dt><dd>' + Math.round(p.guven) + '</dd></dl>' +
    (p.supheli ? '<div class="iliski-not" style="border-color:var(--kirmizi)">İstihbarat bu personeli kaçakçılık ağıyla ilişkilendiriyor. 2. Müdür ve üzeri disiplin soruşturması açabilir.</div>' : '') +
    '<div class="aksiyonlar">' + btn + '</div>';
  modalAc(sheet(p.ad, govde));
}

/* --- Görevler --- */
function eylemButon(eid, hedef) {
  var e = SV.EYLEM_MAP[eid], k = SV.eylemKullanilabilir(e);
  var ep = ''; for (var i = 0; i < e.ep; i++) ep += '<i></i>';
  var alt = k.ok ? (e.ep ? '<span class="ep-k" aria-label="' + e.ep + ' EP">' + ep + '</span>' : '<span class="cip">Ücretsiz</span>') + (e.bedel ? '<span class="cip">' + SV.para(e.bedel) + '</span>' : '') : '<span class="kilit">' + ikon('kilit', 'k') + k.neden + '</span>';
  return '<button class="eylem" data-a="' + (hedef ? 'eylemHedef' : 'eylem') + '" data-x="' + eid + '"' + (hedef ? ' data-y="' + hedef + '"' : '') + (k.ok ? '' : ' aria-disabled="true"') + '><span class="eylem-bas"><span class="eylem-ad">' + e.ad + '</span></span><span class="eylem-acik">' + e.acik + '</span><span class="eylem-alt">' + alt + '</span></button>';
}
function gorevCiz(s) {
  var r = SV.rutbe();
  var gorusVar = SV.gorusBugun().some(SV.kapsamda) && !s.bugun.bayrak.gorusKabul ? 1 : 0;
  var ozet = [['dilekce', s.dilekceler.length, 'Dilekçe', r >= 3], ['disiplin', s.disiplin.length, 'Disiplin dosyası', r >= 3], ['adli', s.telefonlar.length, 'İncelenecek cihaz', true], ['kabul', s.kabul.length, 'Kabul bekleyen', r >= 3], ['revir_masa', s.revir.length, 'Revir başvurusu', r >= 2], ['gorus_kabul', gorusVar, 'Görüş kapısı', true]];
  var oz = '<div class="is-ozet">' + ozet.map(function (x) { return '<button data-a="' + (x[0] === 'talep' ? 'sekme' : 'eylem') + '" data-x="' + (x[0] === 'talep' ? 'kurum' : x[0]) + '" class="' + (x[1] && x[3] ? 'acil' : '') + '"><b>' + x[1] + '</b><small>' + x[2] + '</small></button>'; }).join('') + '</div>';
  var katlar = ['Güvenlik', 'İlişki', 'Sağlık', 'İstihbarat', 'Personel', 'İdari', 'Yönetim', 'Müdürlük'];
  var html = katlar.map(function (k) {
    var es = SV.EYLEMLER.filter(function (e) { return e.kat === k; });
    var acik = es.filter(function (e) { return e.min <= r; }).length;
    return '<section class="bolum"><div class="bolum-bas"><h3>' + k + '</h3><small>' + (acik ? acik + '/' + es.length + ' yetkili' : 'Üst rütbe yetkisi') + '</small></div><div class="eylemler">' + es.map(function (e) { return eylemButon(e.id); }).join('') + '</div></section>';
  }).join('');
  return '<section class="bolum"><div class="bolum-bas"><h3>Masadaki İşler</h3><small>' + SV.ROLLER[s.oyuncu.rol].kisa + ' · ' + s.ep + ' EP</small></div>' + oz + '</section>' + html;
}

/* --- Pano --- */
function tehditKart(p) {
  var s = S(), l = p.lider && SV.mahkum(p.lider), dog = p.bilgi >= 2;
  return '<div class="tehdit' + (dog ? ' dogrulandi' : '') + '"><div class="tehdit-bas"><b>' + p.ad + '</b><span class="cip ' + (dog ? 'kotu' : 'sari') + '">' + (dog ? 'Doğrulandı' : 'Şüphe') + '</span></div>' +
    '<div class="satir-alt">' + s.bloklar[p.blok].ad + (dog && l ? ' · Lider: ' + l.ad : '') + '</div>' +
    (dog ? '<div class="ilerleme" role="img" aria-label="Hazırlık yüzde ' + Math.round(p.ilerleme) + '"><i style="width:' + Math.round(p.ilerleme) + '%;background:' + gerRenk(p.ilerleme) + '"></i></div><div class="satir-alt">Hazırlık %' + Math.round(p.ilerleme) + (p.ilerleme > 75 ? ' · Patlamak üzere' : '') + '</div>' : '<div class="satir-alt" style="white-space:normal">Hazırlık düzeyi bilinmiyor. Blok istihbaratını 70’e çıkarın ya da güvendiğiniz bir kaynağa sorun.</div>') +
    '<div class="etiket-k">Karşı önlemler</div><ul>' + SV.komploIpucu[p.id].map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul></div>';
}
function panoCiz(s) {
  var lim = SV.DONEM_GUN + (s.oyuncu.uzatma ? 7 : 0);
  var hed = SV.HEDEFLER[s.oyuncu.rol].map(function (h) { var r = h.d(s); return '<div class="hedef"><span class="durum ' + (r.ok ? 'ok' : '') + '">' + (r.ok ? ikon('ok', 'k') : '') + '</span><span>' + h.ad + '</span><small>' + r.deger + '</small></div>'; }).join('');
  var bilinen = Object.keys(s.komplo).map(function (k) { return s.komplo[k]; }).filter(function (p) { return p.aktif && p.bilgi >= 1; }).sort(function (a, b) { return b.bilgi - a.bilgi || b.ilerleme - a.ilerleme; });
  var den = s.denetimler[s.denetimler.length - 1];
  var lg = s.log.slice(0, 50).map(function (l) { return '<div class="' + l.t + '"><time>G' + l.g + ' ' + l.s + '</time><p><b>' + esc(l.k) + ':</b> ' + esc(l.m) + '</p></div>'; }).join('');
  return '<section class="bolum"><div class="bolum-bas"><h3>Görev Dönemi</h3><small>Gün ' + Math.min(s.oyuncu.donemGun, lim) + '/' + lim + '</small></div><div class="ilerleme"><i style="width:' + Math.min(100, (s.oyuncu.donemGun - 1) / lim * 100) + '%"></i></div>' +
    '<div class="panel">' + hed + '<p class="satir-alt" style="white-space:normal;margin:8px 0 0">Terfi için dönem sonunda en az 2 hedef ve en az 55 sicil gerekir. Üç hedef ve 70 sicil “üstün başarı” rozeti getirir.</p></div></section>' +
    '<section class="bolum"><div class="bolum-bas"><h3>Gündem</h3><small>' + SV.GUNDEM_TARIH + ' derlemesi</small></div>' + SV.GUNDEM.filter(function (g) { return g.gun <= s.gun; }).slice(0, 3).map(function (g) { return gundemKart(g, s.gun); }).join('') + '<button class="btn kucuk" data-a="gundem">Tüm gündem ve ülke verileri</button></section>' +
    '<section class="bolum"><div class="bolum-bas"><h3>Tehdit Panosu</h3><small>' + bilinen.length + ' bilinen</small></div>' + (bilinen.map(tehditKart).join('') || '<div class="bos">Henüz tespit edilmiş bir tehdit yok. Bu, tehdit olmadığı anlamına gelmez: istihbaratı düşük bloklarda planlar sessizce ilerler.</div>') + '</section>' +
    (s.kriz && s.kriz.tur === 'aclik' ? '<section class="bolum"><div class="bolum-bas"><h3>Açlık Grevi</h3><small>' + s.kriz.gun + '. gün</small></div><div class="panel"><div class="cubuklar"><span>Grevci sağlığı</span>' + tekCubuk(s.kriz.saglik) + '<span class="deger">' + Math.round(s.kriz.saglik) + '</span></div><p class="satir-alt" style="white-space:normal;margin:8px 0 0">' + s.kriz.katilim + ' katılımcı · ' + (s.kriz.tibbi ? 'tıbbi takip var' : 'tıbbi takip yok') + '</p></div></section>' : '') +
    (den ? '<section class="bolum"><div class="bolum-bas"><h3>Son Denetim</h3><small>Gün ' + den.gun + '</small></div><div class="panel"><b>' + den.tur + '</b><br>Not: ' + den.not + ' (' + Math.round(den.puan) + ') · Sicil ' + (den.sicil >= 0 ? '+' : '') + den.sicil + '</div></section>' : '') +
    '<section class="bolum"><div class="bolum-bas"><h3>Telsiz Kaydı</h3><small>son 50 kayıt</small></div><div class="telsiz">' + (lg || '<div><time></time><p>Kayıt yok.</p></div>') + '</div></section>' +
    '<section class="bolum"><div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px"><button class="btn kucuk" data-a="mevzuat">Mevzuat</button><button class="btn kucuk" data-a="nasil">Nasıl oynanır</button><button class="btn kucuk" data-a="anaMenu">Ana menü</button></div></section>';
}

/* ---------- olay akışı ---------- */
function kuyrukIsle() {
  var s = S();
  SV.kaydet();
  if (s.bitti) { modalTemizle(); U.ekran = 'son'; SV.kayitSil(); ciz(); return; }
  modalTemizle();
  oyunCiz();
  while (s.kuyruk.length) {
    var k = s.kuyruk.shift();
    var v = SV.olayHazirla(k);
    if (!v) continue;
    U.aktif = k;
    olayGoster(v);
    return;
  }
  U.aktif = null;
}
function olayGoster(v) {
  var kisiler = v.kisiler.length ? '<div class="kisiler">' + v.kisiler.map(function (m) { return '<span class="kisi">' + avatar(m) + m.ad + (m.lakap ? ' <em style="color:var(--sari);font-style:normal">“' + m.lakap + '”</em>' : '') + '</span>'; }).join('') + (v.p ? '<span class="kisi">' + ikon('kisi', 'k') + ' İKM ' + v.p.ad + '</span>' : '') + '</div>' : (v.p ? '<div class="kisiler"><span class="kisi">' + ikon('kisi', 'k') + ' İKM ' + v.p.ad + '</span></div>' : '');
  var sec;
  if (v.kriz && v.krizDevir) {
    sec = '<button class="secenek amire" data-a="krizSec" data-x="-1" data-odak><span class="harf-no">' + ikon('telsiz', 'k') + '</span><span>Bu aşamada yetki sizde değil. Kriz masasındaki kararı izle.</span></button>';
  } else {
    sec = v.sec.map(function (x, i) {
      var meta = [];
      if (x.kilit) meta.push('<span class="cip">' + ikon('kilit', 'k') + rolKisa(x.min) + ' yetkisi</span>');
      if (x.ep) meta.push('<span class="cip sari">' + x.ep + ' EP</span>');
      if (x.bedel) meta.push('<span class="cip">' + SV.para(x.bedel) + '</span>');
      if (x.risk) meta.push('<span class="cip">Sonuç belirsiz</span>');
      if (!x.kilit && x.epYok) meta.push('<span class="cip kotu">EP yetersiz</span>');
      if (!x.kilit && x.paraYok) meta.push('<span class="cip kotu">Bütçe yetersiz</span>');
      var dis = x.kilit || x.epYok || x.paraYok;
      return '<button class="secenek" data-a="' + (v.kriz ? 'krizSec' : 'olaySec') + '" data-x="' + x.i + '"' + (dis ? ' disabled' : '') + '><span class="harf-no">' + HARF[i] + '</span><span>' + x.t + '</span>' + (meta.length ? '<span class="meta">' + meta.join('') + '</span>' : '') + '</button>';
    }).join('');
    if (v.amire && !v.kriz) { var am = SV.amir(); sec += '<button class="secenek amire" data-a="amire"><span class="harf-no">' + ikon('telsiz', 'k') + '</span><span>Amirine bildir: ' + am.unvan + ' ' + am.ad + '<br><small style="color:var(--soluk)">' + am.tarz + ' Doğru kanal küçük sicil puanı getirir.</small></span></button>'; }
  }
  var serit = '<div class="olay-serit gut' + (v.kriz || v.kat === 'Kriz' ? ' kriz' : '') + '">' + ikon(v.ikon, 'k') + '<span>' + v.kat + '</span><span class="yer">' + SV.saat() + ' · ' + v.yer + '</span></div>';
  var gnd = v.gundem && SV.GUNDEM_MAP[v.gundem];
  var gNot = gnd ? '<div class="gundem-not"><span class="cip sari">Gündemden</span><span>Bu olay gerçek bir haberden esinlenen kurgudur: <a href="' + gnd.url + '" target="_blank" rel="noopener">' + esc(gnd.kaynak) + ' · ' + gnd.etiket + ' ↗</a></span></div>' : '';
  var govde = '<h2 class="olay-bas">' + v.bas + '</h2>' + kisiler + '<div class="olay-metin">' + v.metin + '</div>' + gNot + '<div class="secenekler">' + sec + '</div>';
  modalTemizle();
  modalAc('<div class="sayfa-modal" role="dialog" aria-modal="true" aria-label="' + esc(duz(v.bas)) + '">' + serit + '<div class="modal-ic gut">' + govde + '</div></div>', { olay: true });
}
function sonucGoster(baslik, r, buton, aksiyon, kat) {
  var serit = kat ? '<div class="olay-serit gut' + (kat === 'Kriz' ? ' kriz' : '') + '">' + ikon('belge', 'k') + '<span>Sonuç</span><span class="yer">' + SV.saat() + '</span></div>' : '';
  var govde = '<h2 class="olay-bas">' + baslik + '</h2><div class="sonuc-metin">' + (r.txt && r.txt.charAt(0) === '<' ? r.txt : '<p>' + (r.txt || '') + '</p>') + '</div>' + dgHtml(r.d) + mevHtml(r.mev);
  var html = '<div class="sayfa-modal" role="dialog" aria-modal="true" aria-label="Sonuç">' + serit + '<div class="modal-ic gut">' + govde + '</div><div class="modal-alt gut"><button class="btn ana" data-a="' + (aksiyon || 'devam') + '" data-odak>' + (buton || 'Devam') + '</button></div></div>';
  modalTemizle();
  modalAc(html, { olay: true });
}

/* ---------- gün döngüsü ---------- */
function sabah() {
  var veri = SV.gunBasla();
  SV.kaydet();
  oyunCiz();
  var eksik = veri.sayim.some(function (x) { return x.eksik; });
  var satir = veri.sayim.map(function (x, i) { return '<div><span>' + x.ad + '</span><span class="say" data-hedef="' + x.mevcut + '" style="--i:' + i + '">' + x.mevcut + '</span><span class="kap ' + (x.eksik ? 'eksik' : '') + '">' + (x.eksik ? 'EKSİK ' + x.eksik : '/ ' + x.kap) + '</span></div>'; }).join('');
  var html = '<div class="sayim" role="dialog" aria-modal="true" aria-label="Sabah sayımı"><div class="sayim-ic gut"><div class="alt">' + SV.tarihYazi(S().gun) + ' · 07:30</div><h2>SABAH<br>SAYIMI</h2>' +
    '<div class="sayim-tablo">' + satir + '</div><div class="sayim-toplam"><span class="alt">Kurum mevcudu</span><b data-hedef="' + veri.toplam + '">' + veri.toplam + '</b><span class="sayim-damga' + (eksik ? ' kotu' : '') + '">' + (eksik ? 'EKSİK VAR' : 'SAYIM TAMAM') + '</span></div>' +
    mansetHtml(S().gun) + '<button class="btn ana tam" data-a="sayimTamam" data-odak>Güne başla</button></div></div>';
  modalTemizle();
  modalAc(html, { tam: true });
  sayac();
}
function mansetHtml(gun) {
  var g = SV.gundemBugun(gun); if (!g) return '';
  return '<div class="manset"><span class="etiket-k">' + (g.gun === gun ? 'Bugünün manşeti' : 'Gündemden') + ' · ' + esc(g.kaynak) + ' · ' + g.etiket + '</span><b>' + g.bas + '</b></div>';
}
function gundemKart(g, gun) {
  var yeni = g.gun === gun, gelecek = g.gun > gun;
  return '<article class="gundem-kart' + (yeni ? ' yeni' : '') + '"><div class="gundem-ust"><span class="cip">' + g.konu + '</span><span class="gundem-tarih">' + g.etiket + (yeni ? ' · bugün' : gelecek ? ' · ileri tarihli' : '') + '</span></div>' +
    '<h4>' + g.bas + '</h4><p>' + g.ozet + '</p><p class="gundem-oyun"><b>Oyundaki karşılığı:</b> ' + g.oyun + '</p>' +
    '<a class="gundem-link" href="' + g.url + '" target="_blank" rel="noopener">Kaynak: ' + esc(g.kaynak) + ' ↗</a>' + (g.url2 ? ' <a class="gundem-link" href="' + g.url2 + '" target="_blank" rel="noopener">İkinci kaynak ↗</a>' : '') + '</article>';
}
function gundemModal() {
  var s = S(), oyunda = s && U.ekran === 'oyun';
  var gun = oyunda ? s.gun : Math.round((new Date().setHours(0, 0, 0, 0) - new Date(2026, 10, 23)) / 86400000) + 1;
  var u2 = SV.ULKE;
  var govde = '<div class="ulke"><div><b>' + u2.nufus.toLocaleString('tr-TR') + '</b><span>kişi cezaevinde</span></div><div><b>%' + u2.doluluk + '</b><span>doluluk (' + u2.kurum + ' kurum)</span></div><div><b>' + u2.tutuklu.toLocaleString('tr-TR') + '</b><span>tutuklu</span></div><div><b>' + u2.ds.toLocaleString('tr-TR') + '</b><span>denetimli serbestlikte</span></div></div>' +
    '<p class="satir-alt" style="white-space:normal;margin:0">Sayılar: ' + u2.kaynak + '; denetimli serbestlik 30 Nisan 2026 Bakanlık verisi. Haberler ' + SV.GUNDEM_TARIH + ' itibarıyla derlendi ve kısaltılarak aktarıldı; resmî metinler için Resmî Gazete ve CTE esas alınmalıdır.</p>' +
    SV.GUNDEM.map(function (g) { return gundemKart(g, gun); }).join('');
  modalAc(sheet('Gündem · Kasım 2026', govde));
}
function sayac() {
  var hareket = !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (!hareket) return;
  var el = $katman.querySelectorAll('[data-hedef]'); var t0 = null, sure = 900;
  el.forEach(function (x) { x.textContent = '0'; });
  function ad(t) {
    if (!t0) t0 = t;
    var o = Math.min(1, (t - t0) / sure);
    el.forEach(function (x) { x.textContent = String(Math.round(+x.getAttribute('data-hedef') * (1 - Math.pow(1 - o, 3)))); });
    if (o < 1) requestAnimationFrame(ad);
  }
  requestAnimationFrame(ad);
}
function gunBitir() {
  var r = SV.gunuBitir();
  SV.kaydet();
  raporGoster(r);
}
function raporGoster(r) {
  var s = S();
  var satirlar = r.degisim.map(function (x) { var d = x.sonra - x.once; var iyi = x.ters ? d < 0 : d > 0; return '<tr><td>' + x.e + '</td><td>' + Math.round(x.once) + ' → ' + Math.round(x.sonra) + ' <span class="' + (Math.abs(d) < 0.5 ? '' : iyi ? 'art' : 'az') + '">(' + (d >= 0 ? '+' : '−') + Math.abs(Math.round(d)) + ')</span></td></tr>'; }).join('');
  var den = '';
  if (r.denetim) {
    var dd = r.denetim;
    den = '<h4>' + dd.tur + '</h4><p>Değerlendirme notu: <b>' + dd.not + '</b> (' + Math.round(dd.puan) + '/100) · Sicil etkisi: ' + (dd.sicil >= 0 ? '+' : '') + dd.sicil + '</p><ul>' + dd.tespit.map(function (t) { return '<li>' + (t[0] === '+' ? '(+) ' : '(−) ') + t[1] + '</li>'; }).join('') + '</ul>';
  }
  var html = '<div class="kagit"><div class="ust-yazi">' + SV.KURUM.ad.toUpperCase() + '<br>GÜNLÜK VUKUAT RAPORU</div><h3>' + r.tarih + '</h3>' +
    '<p>Akşam sayımı 19:30 itibarıyla kurum mevcudu <b>' + r.sayim + '</b>. Nöbet devri gece başmemuruna yapıldı.</p>' +
    '<h4>Göstergeler</h4><table>' + satirlar + '<tr><td>Bütçe</td><td>' + SV.para(r.butce.sonra) + '</td></tr></table>' +
    (r.olaylar.length ? '<h4>Gece ve blok olayları</h4><ul>' + r.olaylar.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '<h4>Gece</h4><p>Gece olaysız geçti.</p>') +
    (r.hareket && r.hareket.length ? '<h4>Kabul, duruşma ve tahliye</h4><ul>' + r.hareket.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '') +
    (r.notlar.length ? '<h4>Notlar</h4><ul>' + r.notlar.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' : '') + den +
    '<h4>Ertesi gün</h4><p>' + r.yarin + '</p><div class="kagit-bosluk"></div><span class="muhur damga">GÖRÜLDÜ</span></div>';
  var buton = s.bitti ? '<button class="btn ana" data-a="sonaGit" data-odak>Sonucu gör</button>' : '<button class="btn ana" data-a="ertesiGun" data-odak>' + (r.donemSonu ? 'Dönem değerlendirmesi' : 'Ertesi güne geç') + '</button>';
  modalTemizle();
  modalAc(sheet('Vukuat Raporu · Gün ' + r.gun, html, buton, { kapatma: false }));
}
function donemGoster() {
  var ev = SV.donemDegerlendir(); U.donemEv = ev;
  var s = S();
  var hed = ev.hed.map(function (h) { return '<tr><td>' + (h.ok ? '[✓] ' : '[ ] ') + h.ad + '</td><td>' + h.deger + '</td></tr>'; }).join('');
  var karar = ev.gecti ? (ev.sonraki ? 'Terfi: ' + SV.ROLLER[ev.sonraki].ad : 'Kariyer zirvesi: dönem başarıyla tamamlandı') : (ev.uzatma ? 'Başarısız: görev dönemi sona erdi' : 'Yetersiz: görev dönemi 7 gün uzatıldı');
  var html = '<div class="kagit"><div class="ust-yazi">' + SV.KURUM.ad.toUpperCase() + '<br>DÖNEM SONU DEĞERLENDİRME FORMU</div><h3>' + SV.ROLLER[ev.rol].ad + '</h3>' +
    '<p class="murekkep">' + s.oyuncu.ad + '</p><h4>Hedefler</h4><table>' + hed + '<tr><td>Sicil notu (en az 55)</td><td>' + Math.round(ev.sicil) + '</td></tr></table>' +
    '<h4>Karar</h4><p><b>' + karar + '</b>' + (ev.ustun ? ' · Üstün başarı rozeti' : '') + '</p><div class="kagit-bosluk"></div><span class="muhur damga">' + (ev.gecti ? 'ONAYLANDI' : 'İNCELENDİ') + '</span></div>';
  modalTemizle();
  modalAc(sheet('Dönem Değerlendirmesi', html, '<button class="btn ana" data-a="donemUygula" data-odak>Tebellüğ ettim</button>', { kapatma: false }));
}
function gorevlendirmeGoster(yeniRol) {
  var s = S(), r = SV.ROLLER[s.oyuncu.rol];
  var html = '<div class="kagit"><div class="ust-yazi">' + SV.KURUM.ad.toUpperCase() + ' MÜDÜRLÜĞÜ<br>(KURGUSAL)</div>' +
    '<p>Sayı: 2026/GRV-' + (1000 + s.gun * 7 + s.oyuncu.donemNo) + '<br>Konu: ' + (yeniRol ? 'Terfi ve atama' : 'Görevlendirme') + '</p>' +
    '<p>Sayın <span class="murekkep">' + s.oyuncu.ad + '</span>,</p>' +
    '<p>' + SV.tarihYazi(s.gun) + ' tarihinden itibaren kurumumuzda <b>' + r.ad + '</b> olarak ' + (yeniRol ? 'terfien atanmanız' : 'görevlendirilmeniz') + ' uygun görülmüştür.' + (s.oyuncu.blok ? ' Nöbet yeriniz: <b>' + s.bloklar[s.oyuncu.blok].ad + ' (' + s.bloklar[s.oyuncu.blok].alt + ')</b>.' : '') + '</p>' +
    '<p>' + r.kapsam + '</p><h4>14 günlük görev döneminde değerlendirme ölçütleri</h4><ul>' + SV.HEDEFLER[s.oyuncu.rol].map(function (h) { return '<li>' + h.ad + '</li>'; }).join('') + '</ul>' +
    '<h4>Kurumun durumu</h4><p>Mevcut ' + SV.toplamMevcut() + ' · kapasite ' + SV.kapasite() + '. Kalabalık koğuşlar, örgütlü suç ve terör bloklarında gizli faaliyet şüphesi, personel açığı. Kurum Müdürü ' + (s.oyuncu.rol === 'mudur' ? 'sizsiniz.' : SV.AMIRLER.mudur.ad + '.') + '</p>' +
    '<p>Bilgilerinizi ve gereğini rica ederim.</p><div class="kagit-bosluk"></div><span class="muhur damga">' + (yeniRol ? 'ATANDI' : 'ONAYLANDI') + '</span></div>';
  modalTemizle();
  modalAc(sheet(yeniRol ? 'Atama Yazısı' : 'Görevlendirme Yazısı', html, '<button class="btn ana" data-a="sabah" data-odak>Sabah sayımına geç</button>', { kapatma: false }));
}

/* ---------- eylem başlatma ---------- */
function eylemBaslat(id, hedef) {
  var s = S(), e = SV.EYLEM_MAP[id];
  var k = SV.eylemKullanilabilir(e);
  if (!k.ok) { tost(k.neden); return; }
  if (e.ui === 'sohbet' || e.ui === 'yerlestir' || e.ui === 'odul') { if (hedef) return uiAc(e.ui, hedef); return mahkumSecici(id); }
  if (e.ui) return uiAc(e.ui);
  if (e.hedef === 'blok') { if (hedef) return eylemCalistir(id, hedef); var kb = SV.kapsamBloklari(); if (kb.length === 1) return eylemCalistir(id, kb[0]); return blokSecici(id); }
  if (e.hedef === 'mahkum') { if (hedef) return eylemCalistir(id, hedef); return mahkumSecici(id); }
  eylemCalistir(id, null);
}
function eylemCalistir(id, hedef) {
  var r = SV.eylemYap(id, hedef);
  if (r.hata) { tost(r.hata); return; }
  sonucGoster(r.baslik, r, 'Tamam', 'devam');
}
function blokSecici(id) {
  var s = S(), e = SV.EYLEM_MAP[id];
  var govde = '<div class="liste">' + SV.kapsamBloklari().map(function (b) { var x = s.bloklar[b]; return '<button class="satir" data-a="hedefSec" data-x="' + id + '" data-y="' + b + '" style="grid-template-columns:44px minmax(0,1fr) auto"><span class="avatar" style="--gr:' + SV.GRUPLAR[x.grup].renk + ';align-items:center"><b style="font-family:var(--f-stensil);font-size:22px;color:' + SV.GRUPLAR[x.grup].renk + '">' + b + '</b></span><span><span class="satir-ad">' + x.ad + '</span><br><span class="satir-alt">' + x.alt + ' · istihbarat ' + Math.round(x.ist) + '</span></span><span class="satir-sag"><span class="cip" style="color:' + gerRenk(x.ger) + '">G ' + Math.round(x.ger) + '</span></span></button>'; }).join('') + '</div>';
  modalAc(sheet(e.ad + ': blok seçin', govde));
}
function mahkumSecici(id) {
  var e = SV.EYLEM_MAP[id]; U.secEylem = id; U.arama = '';
  modalAc(sheet(e.ad + ': mahkum seçin', '<div class="alan"><label for="aramaGir">İsimle ara</label><input id="aramaGir" autocomplete="off" placeholder="Örn. Remzi"></div><div class="liste" id="seciciListe">' + seciciListe() + '</div>'));
}
function seciciListe() {
  var s = S(), e = SV.EYLEM_MAP[U.secEylem];
  var q = U.arama.toLocaleLowerCase('tr');
  var ms = s.mahkumlar.filter(function (m) { return m.aktif && (SV.kapsamda(m.blok) || e.min >= 4) && (!q || m.ad.toLocaleLowerCase('tr').indexOf(q) >= 0 || (m.lakap || '').toLocaleLowerCase('tr').indexOf(q) >= 0); });
  return ms.map(function (m) { return mahkumSatir(m).replace('data-a="mahkumAc" data-x="' + m.id + '"', 'data-a="hedefSec" data-x="' + U.secEylem + '" data-y="' + m.id + '"'); }).join('') || '<div class="bos">Uygun mahkum yok.</div>';
}

/* ---------- mini oyun ekranları ---------- */
function uiAc(tur, arg) {
  var s = S();
  if (tur === 'nobet') { modalTemizle(); U.sekme = 'personel'; oyunCiz(); return; }
  if (tur === 'sohbet') {
    var m = SV.mahkum(arg);
    var govde = '<div class="dosya-bas">' + avatar(m, true) + '<div><h3>' + m.ad + '</h3><div class="iliski-not" style="margin-top:8px">' + iliskiNot(m) + '</div></div></div><div class="etiket-k">Konuşmanın tonu · 1 EP</div><div class="secenekler">' +
      SV.TONLAR.map(function (t, i) { return '<button class="secenek" data-a="ton" data-x="' + m.id + '" data-y="' + t.id + '"><span class="harf-no">' + HARF[i] + '</span><span>' + t.ad + '</span><span class="meta"><span class="cip">' + t.not + '</span></span></button>'; }).join('') + '</div>';
    modalTemizle(); modalAc(sheet('Birebir Görüşme', govde)); return;
  }
  if (tur === 'yerlestir') {
    var mm = SV.mahkum(arg);
    var govde2 = '<p style="margin:0">' + mm.ad + ' şu an ' + SV.ek(s.bloklar[mm.blok].ad, 'loc') + '. Hedef bloğu seçin (1 EP).</p><div class="liste">' + SV.BLOKLAR.filter(function (b) { return b.id !== mm.blok; }).map(function (b) {
      var uyum = b.grup === mm.grup || (b.id === 'K' && mm.ozellik.indexOf('Hedefte') >= 0) || (b.id === 'E' && mm.risk >= 75);
      return '<button class="satir" data-a="yerlestir" data-x="' + mm.id + '" data-y="' + b.id + '" style="grid-template-columns:minmax(0,1fr) auto"><span><span class="satir-ad">' + b.ad + ' · ' + b.alt + '</span><br><span class="satir-alt" style="white-space:normal">' + (uyum ? 'Sınıflandırmaya uygun' : 'Uyumsuz: farklı suç grubu, gerilim ve hukuki risk') + '</span></span><span class="cip ' + (uyum ? 'iyi' : 'kotu') + '">' + (uyum ? 'Uygun' : 'Riskli') + '</span></button>';
    }).join('') + '</div>';
    modalTemizle(); modalAc(sheet('Yerleştirme', govde2)); return;
  }
  if (tur === 'dilekce') { SV.epHarca(1); U.dilekce = { kalan: 5, sonuc: {}, ids: s.dilekceler.slice(0, 5).map(function (d) { return d.id; }), veri: {} }; U.dilekce.ids.forEach(function (id) { U.dilekce.veri[id] = JSON.parse(JSON.stringify(s.dilekceler.filter(function (d) { return d.id === id; })[0])); }); return dilekceCiz(); }
  if (tur === 'disiplin') { SV.epHarca(1); U.disiplin = { kalan: 3, acik: null, karar: { ceza: 'kinama', sure: 1, teblig: false }, sonuclar: [] }; return disiplinCiz(); }
  if (tur === 'adli') { SV.epHarca(1); U.adli = { tel: s.telefonlar[0].id, sira: [], karisik: u.karistir(SV.ADLI_ADIMLAR.map(function (a) { return a.id; })) }; return adliCiz(); }
  if (tur === 'mektup') {
    var g = '<p style="margin:0">Komisyon bu hafta 214 gelen ve giden mektubu inceleyecek. Denetimin kapsamını belirleyin (1 EP).</p><div class="secenekler">' +
      [['olculu', 'Mevzuata uygun denetim', 'Sadece somut örgütsel haberleşme ve güvenlik riski içerenler gerekçeli kararla verilmez.'], ['genis', 'Geniş kapsamlı bekletme', 'Şüpheli her mektup bekletilir. Etkili ama hak ihlali riski yüksek.'], ['hizli', 'Yüzeysel denetim', 'Yoğunluk nedeniyle göz gezdirilir. Hızlı ama kör.']].map(function (x, i) { return '<button class="secenek" data-a="mektup" data-x="' + x[0] + '"><span class="harf-no">' + HARF[i] + '</span><span><b>' + x[1] + '</b><br><span style="color:var(--soluk);font-size:13.5px">' + x[2] + '</span></span></button>'; }).join('') + '</div>' + mevHtml('5275 s. K. md. 68: Mektuplar mektup okuma komisyonunca denetlenir; sakıncalı bulunanlar için gerekçeli karar tebliğ edilir.');
    modalTemizle(); modalAc(sheet('Mektup Okuma Komisyonu', g)); return;
  }
  if (tur === 'gorusKabul') { SV.epHarca(1); s.bugun.bayrak.gorusKabul = true; U.gorusMasa = { liste: SV.ziyaretciUret() }; return gorusKabulCiz(); }
  if (tur === 'revir') { SV.epHarca(1); U.revirMasa = { ids: s.revir.slice(0, 4).map(function (v) { return v.id; }), veri: {}, sonuc: {} }; s.revir.slice(0, 4).forEach(function (v) { U.revirMasa.veri[v.id] = JSON.parse(JSON.stringify(v)); }); return revirCiz(); }
  if (tur === 'kabul') { SV.epHarca(1); U.kabulMasa = { kalan: 3, acik: null, karar: null, sonuclar: [] }; return kabulCiz(); }
  if (tur === 'calistirma') { SV.epHarca(1); return calistirmaCiz(); }
  if (tur === 'odul') {
    var om = SV.mahkum(arg);
    var og = '<div class="dosya-bas">' + avatar(om, true) + '<div><h3>' + om.ad + '</h3><div class="no">İyi hal ' + Math.round(om.iyiHal) + ' · ' + s.bloklar[om.blok].ad + '</div>' + (s.disiplin.some(function (f) { return f.mId === om.id; }) ? '<div class="cip kotu" style="margin-top:6px">Açık disiplin dosyası var</div>' : '') + '</div></div><div class="etiket-k">Ödül türü · 1 EP</div><div class="secenekler">' +
      SV.ODULLER.map(function (o, i) { return '<button class="secenek" data-a="odulVer" data-x="' + om.id + '" data-y="' + o.id + '"><span class="harf-no">' + HARF[i] + '</span><span>' + o.ad + '</span><span class="meta"><span class="cip">' + o.not + '</span></span></button>'; }).join('') + '</div>';
    modalTemizle(); modalAc(sheet('Ödüllendirme', og)); return;
  }
  if (tur === 'program') return programCiz();
  if (tur === 'politika') return politikaCiz();
  if (tur === 'yatirim') return yatirimCiz();
}
function dilekceCiz() {
  var s = S(), D = U.dilekce;
  var kartlar = D.ids.map(function (id) {
    var d = D.veri[id], t = SV.DILEKCE.filter(function (x) { return x.tur === d.tur; })[0], m = SV.mahkum(d.mId), sn = D.sonuc[id];
    var kimden = '<div class="kimden"><span>' + (m ? m.ad + ' · ' + s.bloklar[m.blok].ad : 'Mahkum') + '</span><span>' + (s.gun - d.gun) + ' gündür bekliyor</span></div>';
    var karar = sn ? '<div class="sonuc">Kararınız: <b>' + { kabul: 'Kabul', ret: 'Ret', ust: 'Üst makama' }[sn.karar] + '</b> · <b class="' + (sn.dogru ? 'd">Mevzuata uygun' : 'y">Hatalı; doğrusu: ' + { kabul: 'Kabul', ret: 'Ret', ust: 'Üst makama' }[sn.dogruCevap]) + '</b><br>' + sn.not + '</div>' :
      '<div class="karar"><button data-a="dilekceKarar" data-x="' + id + '" data-y="kabul">Kabul</button><button data-a="dilekceKarar" data-x="' + id + '" data-y="ret">Ret</button><button data-a="dilekceKarar" data-x="' + id + '" data-y="ust">Üst makama</button></div>';
    return '<div class="dilekce">' + kimden + '<div class="etiket-k" style="color:#5a5446">Konu: ' + t.bas + '</div><div class="govde">“' + t.metin + '”</div>' + karar + '</div>';
  }).join('');
  var dogru = Object.keys(D.sonuc).filter(function (k) { return D.sonuc[k].dogru; }).length;
  var govde = '<p style="margin:0">Masaya en eski ' + D.ids.length + ' dilekçe geldi. Her biri için mevzuata uygun kararı verin. Doğru karar hukuka uygunluğu ve güveni artırır; haklı talebin reddi infaz hakimliğine şikayet doğurabilir.</p>' + (kartlar || '<div class="bos">Bekleyen dilekçe yok.</div>');
  var alt = '<button class="btn ana" data-a="masaKapat" data-odak>Masayı kapat · ' + dogru + '/' + Object.keys(D.sonuc).length + ' doğru</button>';
  if (U.modal.length && U.modal[U.modal.length - 1].opt.dilekce) modalDegistir(sheet('Dilekçe Masası', govde, alt, { kapatma: false }), { dilekce: true });
  else { modalTemizle(); modalAc(sheet('Dilekçe Masası', govde, alt, { kapatma: false }), { dilekce: true }); }
}
function disiplinCiz() {
  var s = S(), D = U.disiplin, govde, alt;
  if (!D.acik) {
    var liste = s.disiplin.map(function (f) { var m = SV.mahkum(f.mId); return '<button class="satir" data-a="disiplinAc" data-x="' + f.id + '" style="grid-template-columns:44px minmax(0,1fr) auto"' + (D.kalan <= 0 ? ' disabled' : '') + '>' + (m ? avatar(m) : '') + '<span><span class="satir-ad">' + (m ? m.ad : 'Mahkum') + '</span><br><span class="satir-alt" style="white-space:normal">' + SV.DISIPLIN_EYLEM[f.eylem].ad + '</span></span><span class="cip">' + (s.gun - f.gun) + ' gün</span></button>'; }).join('');
    var gecmis = D.sonuclar.map(function (x) { return '<div class="panel"><b>' + x.ad + '</b> · usul puanı ' + x.puan + '/100' + x.notlar.map(function (n) { return '<div class="not-koyu"><span class="i-' + n[0] + '">' + (n[0] === 'ok' ? '✓' : n[0] === 'hata' ? '✗' : '!') + '</span><span>' + n[1] + '</span></div>'; }).join('') + '</div>'; }).join('');
    govde = '<p style="margin:0">Kurul bu oturumda en fazla ' + 3 + ' dosyayı karara bağlayabilir. Kalan: <b>' + D.kalan + '</b>.</p>' + gecmis + '<div class="liste">' + (liste || '<div class="bos">Açık dosya kalmadı.</div>') + '</div>' + mevHtml('5275 s. K. md. 37 vd.: Eylem tutanakla tespit edilir, savunma alınır, ceza eylemle orantılı olur ve karar başvuru yolu gösterilerek tebliğ edilir.');
    alt = '<button class="btn ana" data-a="masaKapat" data-odak>Kurulu kapat</button>';
  } else {
    var f = s.disiplin.filter(function (x) { return x.id === D.acik; })[0], m = SV.mahkum(f.mId), ey = SV.DISIPLIN_EYLEM[f.eylem];
    var cz = SV.DISIPLIN_CEZA.filter(function (x) { return x.id === D.karar.ceza; })[0];
    govde = '<div class="kagit" style="padding:14px"><div class="ust-yazi">DİSİPLİN KURULU · DOSYA ' + f.id + '</div><p><b>Hakkında:</b> ' + (m ? m.ad + ' (' + m.no + ')' : '') + '<br><b>Eylem:</b> ' + ey.ad + '<br><b>Tarih:</b> ' + SV.tarihYazi(f.gun, true) + '</p><h4>Deliller</h4><ul>' + f.kanit.map(function (k) { return '<li>' + k + '</li>'; }).join('') + '</ul><h4>Savunma</h4>' +
      (f.savunma ? '<p class="murekkep">' + f.savunma + '</p>' : '<p>Henüz savunma alınmadı.</p>') + '</div>' +
      (f.savunma ? '' : '<button class="btn" data-a="savunma" data-x="' + f.id + '">Savunma al</button>') +
      '<div class="etiket-k">Ceza</div><div class="radyo">' + SV.DISIPLIN_CEZA.map(function (c) { return '<label><input type="radio" name="ceza" value="' + c.id + '"' + (D.karar.ceza === c.id ? ' checked' : '') + ' data-ceza="' + c.id + '"><span>' + c.ad + (c.sure ? ' <span class="satir-alt">(' + c.sure[0] + '–' + c.sure[1] + ' ' + c.birim + ')</span>' : '') + '</span></label>'; }).join('') + '</div>' +
      (cz.sure ? '<div class="kaydirac"><label for="sureGir" class="etiket-k">Süre</label><input type="range" id="sureGir" min="' + cz.sure[0] + '" max="' + cz.sure[1] + '" value="' + Math.min(cz.sure[1], Math.max(cz.sure[0], D.karar.sure)) + '"><output id="sureCik">' + Math.min(cz.sure[1], Math.max(cz.sure[0], D.karar.sure)) + ' ' + cz.birim + '</output></div>' : '') +
      '<label class="onay"><input type="checkbox" id="tebligGir"' + (D.karar.teblig ? ' checked' : '') + '><span>Karar gerekçeli yazılsın; infaz hakimliğine başvuru yolu ve süresi gösterilerek tebliğ edilsin.</span></label>';
    alt = '<button class="btn" data-a="disiplinGeri">Listeye dön</button><button class="btn ana" data-a="disiplinKarar" data-x="' + f.id + '">Kararı ver</button>';
  }
  if (U.modal.length && U.modal[U.modal.length - 1].opt.disiplin) modalDegistir(sheet('Disiplin Kurulu', govde, alt, { kapatma: false }), { disiplin: true });
  else { modalTemizle(); modalAc(sheet('Disiplin Kurulu', govde, alt, { kapatma: false }), { disiplin: true }); }
}
function adliCiz(rapor) {
  var s = S(), A = U.adli, govde, alt;
  if (rapor) {
    var sv = { gecerli: 'DELİL GEÇERLİ', tartismali: 'DELİL TARTIŞMALI', gecersiz: 'DELİL GEÇERSİZ' }[rapor.seviye];
    govde = '<div class="kagit"><div class="ust-yazi">ADLİ BİLİŞİM İNCELEME ÖZETİ<br>DELİL ZİNCİRİ DEĞERLENDİRMESİ</div><h3>Usul puanı: ' + rapor.puan + '/100</h3><h4>Usul</h4>' +
      rapor.notlar.map(function (n) { return '<div class="not-satir"><span class="i-' + n[0] + '">' + (n[0] === 'ok' ? '✓' : n[0] === 'hata' ? '✗' : '!') + '</span><span>' + n[1] + '</span></div>'; }).join('') +
      '<h4>Bulgular</h4><ul>' + rapor.bulgular.map(function (b) { return '<li>' + b + '</li>'; }).join('') + '</ul><p style="font-size:12px;color:#5a5446">Not: Kurum personeli cihaza el koyar ve muhafaza eder; imaj alma ve inceleme Cumhuriyet Başsavcılığı talimatıyla yetkili uzman veya kolluk birimi tarafından yapılır.</p><div class="kagit-bosluk"></div><span class="muhur damga">' + sv + '</span></div>' + dgHtml(rapor.d);
    alt = '<button class="btn ana" data-a="masaKapat" data-odak>Dosyayı kapat</button>';
  } else {
    var tel = s.telefonlar.filter(function (t) { return t.id === A.tel; })[0], m = tel.mId && SV.mahkum(tel.mId);
    var zincir = A.sira.map(function (id, i) { var a = SV.ADLI_ADIMLAR.filter(function (x) { return x.id === id; })[0]; return '<button class="adim secili" data-a="adliCikar" data-x="' + i + '"><span class="n">' + (i + 1) + '</span><span>' + a.ad + '</span></button>'; }).join('');
    var havuz = A.karisik.map(function (id) { var a = SV.ADLI_ADIMLAR.filter(function (x) { return x.id === id; })[0]; var kul = A.sira.indexOf(id) >= 0; return '<button class="adim" data-a="adliEkle" data-x="' + id + '"' + (kul ? ' disabled' : '') + '><span class="n">+</span><span>' + a.ad + '</span></button>'; }).join('');
    govde = '<div class="panel" style="display:flex;gap:10px;align-items:center">' + ikon('telefon', 'b') + '<div><b>Cihaz ' + tel.id + '</b> · ' + s.bloklar[tel.blok].ad + (m ? ' · ' + SV.ek(m.ad, 'gen') + ' dolabından' : '') + '<br><span class="satir-alt">Ekranı kilitli akıllı telefon, takılı SIM kart. Şarj %38.</span></div></div>' +
      '<p style="margin:0">Delil zincirini doğru sırayla kurun. Yanlış adımlar delili değiştirir; eksik adımlar delili hukuka aykırı hale getirebilir.</p>' +
      '<div class="etiket-k">Zinciriniz · ' + A.sira.length + ' adım (çıkarmak için dokunun)</div><div class="zincir">' + (zincir || '<div class="bos-z">Aşağıdaki adımlardan sırayla seçin.</div>') + '</div>' +
      '<div class="etiket-k">Olası adımlar</div><div class="adim-liste">' + havuz + '</div>' + mevHtml('CMK 134: Bilgisayar ve kütüklerde arama, kopyalama ve el koyma; AY md. 38/6 ve CMK 217/2: hukuka aykırı delil yasağı.');
    alt = '<button class="btn hayalet" data-a="masaKapat">Vazgeç</button><button class="btn" data-a="adliSifirla">Temizle</button><button class="btn ana" data-a="adliBitir"' + (A.sira.length ? '' : ' disabled') + '>Zinciri tamamla</button>';
  }
  var html = sheet('Adli Bilişim: Delil Zinciri', govde, alt, { kapatma: false });
  if (U.modal.length && U.modal[U.modal.length - 1].opt.adli) modalDegistir(html, { adli: true }); else { modalTemizle(); modalAc(html, { adli: true }); }
}
function masaAc(baslik, govde, alt, anahtar) {
  var o = {}; o[anahtar] = true;
  var html = sheet(baslik, govde, alt, { kapatma: false });
  if (U.modal.length && U.modal[U.modal.length - 1].opt[anahtar]) modalDegistir(html, o); else { modalTemizle(); modalAc(html, o); }
}
function notSatirlari(notlar) { return notlar.map(function (n) { return '<div class="not-koyu"><span class="i-' + n[0] + '">' + (n[0] === 'ok' ? '✓' : n[0] === 'hata' ? '✗' : '!') + '</span><span>' + n[1] + '</span></div>'; }).join(''); }
function gorusKabulCiz() {
  var s = S(), G = U.gorusMasa;
  var kart = G.liste.map(function (z) {
    var m = SV.mahkum(z.mId);
    var bas = '<div class="kimden"><span><b>' + z.ad + '</b> · ' + z.yakinlik + '</span><span>' + (m ? m.ad + ' · ' + s.bloklar[m.blok].ad : '') + '</span></div>';
    var bilgi = '<table><tr><td>Kimlik</td><td>' + z.kimlik + '</td></tr><tr><td>Ziyaretçi listesi</td><td>' + (z.listede ? 'Kayıtlı' : '<b style="color:var(--muhur)">Kayıtlı değil</b>') + '</td></tr></table>' +
      '<div class="gozlem">' + (z.ipucu.length ? z.ipucu.map(function (x) { return '• ' + x; }).join('<br>') : '• Olağan; dikkat çeken bir şey yok.') + '</div>';
    var karar = z.karar ? '<div class="sonuc"><b class="' + (z.ok ? 'd">Doğru karar' : 'y">Yanlış karar') + '</b> · ' + z.txt + '</div>' :
      '<div class="karar"><button data-a="ziyaretKarar" data-x="' + z.id + '" data-y="kabul">Kabul</button><button data-a="ziyaretKarar" data-x="' + z.id + '" data-y="arama">Detaylı arama</button><button data-a="ziyaretKarar" data-x="' + z.id + '" data-y="ret">Ret</button></div>';
    return '<div class="dilekce ziyaretci">' + bas + bilgi + karar + '</div>';
  }).join('');
  var dogru = G.liste.filter(function (z) { return z.ok; }).length, verilen = G.liste.filter(function (z) { return z.karar; }).length;
  var govde = '<p style="margin:0">Görüş kapısındasınız. Her ziyaretçinin kimliğini, ziyaretçi listesindeki kaydını ve X-ray ile gözlem notlarını değerlendirin. Haklı bir ziyareti engellemek de hak ihlalidir.</p>' + (kart || '<div class="bos">Bugün görev alanınızda görüş yok.</div>') +
    mevHtml('TCK 297: Kuruma yasak eşya sokmak. Ziyaretçiler ziyaretçi listesine kayıtlı olmalı; üst araması aynı cinsiyetten personelce yapılır.');
  masaAc('Görüş Kabul Masası', govde, '<button class="btn ana" data-a="masaKapat" data-odak>Görüşü kapat · ' + dogru + '/' + verilen + ' doğru</button>', 'gorus');
}
function revirCiz() {
  var s = S(), V = U.revirMasa, kap = SV.sevkKapasite();
  var kart = V.ids.map(function (id) {
    var v = V.veri[id], m = SV.mahkum(v.mId), sn = V.sonuc[id];
    if (!m) return '';
    var oz = m.ozellik.filter(function (o) { return ['Kronik Hasta', 'Yaşlı', 'Firar Geçmişi', 'Psikiyatrik Takip', 'İntihar Riski', 'Bağımlı'].indexOf(o) >= 0; });
    var bas = '<div class="vaka-bas">' + avatar(m) + '<div><b>' + m.ad + '</b> · ' + m.yas + ' yaşında<br><span class="satir-alt">' + s.bloklar[m.blok].ad + ' · ' + SV.GRUPLAR[m.grup].uzun + '</span>' + (oz.length ? '<div class="cipler" style="margin-top:4px">' + oz.map(function (o) { return '<span class="cip">' + o + '</span>'; }).join('') + '</div>' : '') + '</div></div>';
    var gv = '<p class="sikayet">“' + v.sikayet + '”</p><p class="bulgu">Tabip bulgusu: ' + v.bulgu + '</p>';
    var karar = sn ? '<div class="not-koyu"><span class="i-' + (sn.ok ? 'ok' : 'hata') + '">' + (sn.ok ? '✓' : '✗') + '</span><span>' + sn.txt + '</span></div>' + dgHtml(sn.d) :
      '<div class="revir-karar">' + SV.REVIR_KARAR.map(function (k) { var dis = k.kap && kap <= 0; return '<button class="btn kucuk" data-a="revirKarar" data-x="' + id + '" data-y="' + k.id + '"' + (dis ? ' disabled' : '') + '>' + k.ad + (k.kap ? ' <small>kapasite</small>' : '') + '</button>'; }).join('') + '</div>';
    return '<div class="panel vaka">' + bas + gv + karar + '</div>';
  }).join('');
  var govde = '<div class="cipler" style="margin:0"><span class="cip ' + (kap > 0 ? 'iyi' : 'kotu') + '">Bugünkü sevk kapasitesi: ' + kap + '</span><span class="cip">Bekleyen başvuru: ' + s.revir.length + '</span></div>' +
    '<p style="margin:0">Kurum tabibinin bulgularına göre karar verin. Hastane ve psikiyatri sevkleri jandarma refakat ekibine bağlıdır; acil vakada 112 beklenmez. Masada karar verilmeyen başvurular gün sonunda tabibe kalır.</p>' + (kart || '<div class="bos">Revirde bekleyen yok.</div>') +
    mevHtml('Hükümlünün sağlık hakkı ertelenemez; kurum tabibi muayenesi, gerektiğinde hastane sevki yapılır. Ağır hastalıkta infazın ertelenmesi 5275 s. K. md. 16’da düzenlenir.');
  masaAc('Revir ve Sevk Masası', govde, '<button class="btn ana" data-a="masaKapat" data-odak>Masayı kapat</button>', 'revir');
}
function kabulCiz() {
  var s = S(), K = U.kabulMasa, govde, alt;
  if (!K.acik) {
    var liste = s.kabul.map(function (k) { return '<button class="satir" data-a="kabulAc" data-x="' + k.id + '"' + (K.kalan <= 0 ? ' disabled' : '') + '>' + avatar(k.m) + '<span style="min-width:0"><span class="satir-ad">' + k.m.ad + '</span><br><span class="satir-alt">' + k.m.statu + ' · ' + k.m.suc + '</span></span><span class="cip">' + (s.gun - k.gun) + ' gün</span></button>'; }).join('');
    var gecmis = K.sonuclar.map(function (x) { return '<div class="panel"><b>' + x.ad + '</b> · usul puanı ' + x.puan + '/100' + notSatirlari(x.notlar) + '</div>'; }).join('');
    govde = '<p style="margin:0">Bu oturumda en fazla 3 kişiyi işleyebilirsiniz. Kalan: <b>' + K.kalan + '</b>. Kabul işlemleri: üst araması ve emanet kaydı, kurum tabibi muayenesi, hak ve yükümlülükler hakkında bilgilendirme, gözlem ve yerleştirme.</p>' + gecmis + '<div class="liste">' + (liste || '<div class="bos">Kabul bekleyen kimse kalmadı.</div>') + '</div>' +
      mevHtml('Hükümlü ve tutuklular suç türü, tutuklu ya da hükümlü olmaları, yaşları ve risklerine göre ayrı yerleştirilir; tutuklular hükümlülerden ayrı tutulur.');
    alt = '<button class="btn ana" data-a="masaKapat" data-odak>Masayı kapat</button>';
  } else {
    var k = s.kabul.filter(function (x) { return x.id === K.acik; })[0], m = k.m, kr = K.karar;
    var onay = function (id, et) { return '<label class="onay"><input type="checkbox" data-kabul="' + id + '"' + (kr[id] ? ' checked' : '') + '><span>' + et + '</span></label>'; };
    govde = '<div class="kagit" style="padding:14px"><div class="ust-yazi">KABUL BİRİMİ · GİRİŞ DOSYASI</div><p><b>Ad soyad:</b> ' + m.ad + ' (' + (k.beyanYas || m.yas) + ')<br><b>Statü:</b> ' + m.statu + '<br><b>Suç:</b> ' + m.suc + ' · ' + m.tck + '<br><b>Ceza:</b> ' + m.ceza + (m.statu === 'Tutuklu' ? '' : ' · kalan ' + m.kalan) + '</p>' +
      (k.notlar.length ? '<h4>Notlar</h4><ul>' + k.notlar.map(function (n) { return '<li>' + n + '</li>'; }).join('') + '</ul>' : '') + '</div>' +
      '<div class="etiket-k">Kabul işlemleri</div>' + onay('arama', 'Üst araması ve emanet eşya kaydı') + onay('muayene', 'Kurum tabibi muayenesi (darp ve sağlık durumu raporu)') + onay('bilgi', 'Hak ve yükümlülükler hakkında yazılı bilgilendirme') + onay('gozlem', 'Önce birkaç gün gözlem odasında tut') +
      '<div class="etiket-k">Yerleştirme</div><div class="segment">' + SV.BLOKLAR.map(function (b) { return '<button data-a="kabulBlok" data-x="' + b.id + '" aria-pressed="' + (kr.blok === b.id) + '">' + b.id + ' · ' + b.alt + '</button>'; }).join('') +
      '<button data-a="kabulBlok" data-x="COCUK" aria-pressed="' + (kr.blok === 'COCUK') + '">18 yaş altı: çocuk kapalı kurumuna sevk</button></div>';
    alt = '<button class="btn" data-a="kabulGeri">Listeye dön</button><button class="btn ana" data-a="kabulKarar"' + (kr.blok ? '' : ' disabled') + '>Kaydet ve yerleştir</button>';
  }
  masaAc('Kabul ve Sınıflandırma', govde, alt, 'kabul');
}
function calistirmaCiz() {
  var s = S();
  var uygun = s.mahkumlar.filter(SV.isUygun).sort(function (a, b) { return a.blok.localeCompare(b.blok) || b.iyiHal - a.iyiHal; });
  var gelir = 0;
  var satir = SV.ISLER.filter(function (j) { return !j.don || s.don[j.don]; }).map(function (j) {
    var m = s.isler[j.id] && SV.mahkum(s.isler[j.id]);
    if (m && j.uretim) gelir += s.don.atolye ? 2500 : 1200;
    var risk = m ? SV.kuryeRiski(m) : 0;
    var ops = '<option value="">Boş</option>' + uygun.map(function (x) { var r = SV.kuryeRiski(x); return '<option value="' + x.id + '"' + (m && m.id === x.id ? ' selected' : '') + '>' + x.ad + ' · ' + x.blok + ' · iyi hal ' + Math.round(x.iyiHal) + (r >= 2 ? ' · riskli' : '') + (x.grup === 'teror' ? ' · terör' : '') + '</option>'; }).join('');
    return '<div class="nobet-satir"><div><div class="personel-ad">' + j.ad + (m && j.hareket && risk >= 2 ? '<span class="cip kotu">Kurye riski</span>' : '') + (m && m.grup === 'teror' && (j.hareket || j.uretim) ? '<span class="cip kotu">Temas riski</span>' : '') + '</div><div class="personel-alt">' + j.not + '</div></div><select data-is="' + j.id + '" aria-label="' + j.ad + ' görevlisi">' + ops + '</select></div>';
  }).join('');
  var govde = '<div class="cipler" style="margin:0"><span class="cip iyi">Çalışan: ' + SV.calisanSayisi() + '</span><span class="cip sari">Günlük üretim geliri: ' + SV.para(gelir) + '</span></div>' +
    '<p style="margin:0">Çalışan hükümlünün iyi hali ve ruh hali her gün artar; ıslah yükselir. Bloklar arasında dolaşan görevlere örgütlü, manipülatif ya da bağımlı birini verirseniz kaçak eşya taşınır. E Blok ve hücredekiler çalıştırılamaz.</p>' + satir +
    mevHtml('Hükümlülerin çalıştırılması iyileştirmenin parçasıdır; atölye üretimi 4301 sayılı Kanunla kurulan İş Yurtları Kurumu aracılığıyla yürür.');
  masaAc('Görevli Hükümlüler', govde, '<button class="btn ana" data-a="masaKapat" data-odak>Kaydet ve kapat</button>', 'calistirma');
}
function programCiz() {
  var s = S();
  var govde = '<p style="margin:0">Program bir bloğa uygulanır ve süresi boyunca her gün etki eder. Tamamlanınca ek Islah puanı verir. Başlatmak 1 EP.</p>' + SV.PROGRAMLAR.map(function (p) {
    var bedel = SV.programBedel(p);
    return '<div class="panel" style="display:flex;flex-direction:column;gap:8px"><div><b>' + p.ad + '</b><br><span class="satir-alt" style="white-space:normal">' + p.ef + '</span></div><div class="cipler" style="margin:0"><span class="cip">' + p.sure + ' gün</span><span class="cip sari">' + SV.para(bedel) + '</span></div><div class="segment">' +
      p.bloklar.map(function (b) { var aktif = s.programlar.some(function (x) { return x.id === p.id && x.blok === b; }); return '<button data-a="programBaslat" data-x="' + p.id + '" data-y="' + b + '"' + (aktif || s.k.butce < bedel || s.ep < 1 ? ' disabled style="opacity:.45"' : '') + '>' + s.bloklar[b].ad + (aktif ? ' · sürüyor' : '') + '</button>'; }).join('') + '</div></div>';
  }).join('');
  modalTemizle(); modalAc(sheet('İyileştirme Programları', govde));
}
function politikaCiz() {
  var s = S();
  var govde = '<p style="margin:0">Politikalar her gün tüm kurumu etkiler. Kısıtlayıcı değişiklikler anlık gerilim yaratır. Her politika günde bir kez değiştirilebilir.</p>' + Object.keys(SV.POLITIKALAR).map(function (k) {
    var p = SV.POLITIKALAR[k];
    var sec = p.sec.filter(function (x) { return x.id === s.pol[k]; })[0];
    return '<div class="panel" style="display:flex;flex-direction:column;gap:8px"><div><b>' + p.ad + '</b><br><span class="satir-alt" style="white-space:normal">' + p.acik + '</span></div><div class="segment">' + p.sec.map(function (x) { return '<button data-a="politika" data-x="' + k + '" data-y="' + x.id + '" aria-pressed="' + (s.pol[k] === x.id) + '">' + x.ad + '</button>'; }).join('') + '</div><span class="satir-alt" style="white-space:normal">' + (sec ? sec.not : '') + '</span></div>';
  }).join('');
  if (U.modal.length && U.modal[U.modal.length - 1].opt.politika) modalDegistir(sheet('Kurum Politikaları', govde), { politika: true }); else { modalTemizle(); modalAc(sheet('Kurum Politikaları', govde), { politika: true }); }
}
function yatirimCiz() {
  var s = S();
  var govde = '<p style="margin:0">Bütçe: <b>' + SV.para(s.k.butce) + '</b>. Her hafta işletme ödeneği yatar. Satın alma ve kurulum 1 EP.</p>' + SV.DONANIM.map(function (d) {
    var var_ = s.don[d.id];
    return '<div class="panel" style="display:flex;flex-direction:column;gap:8px"><div><b>' + d.ad + '</b><br><span class="satir-alt" style="white-space:normal">' + d.acik + '</span></div><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span class="cip ' + (var_ ? 'iyi' : 'sari') + '">' + (var_ ? 'Kurulu' : SV.para(d.bedel)) + '</span>' + (var_ ? '' : '<button class="btn kucuk ana" data-a="donanim" data-x="' + d.id + '"' + (s.k.butce < d.bedel || s.ep < 1 ? ' disabled' : '') + '>Satın al</button>') + '</div></div>';
  }).join('');
  modalTemizle(); modalAc(sheet('Donanım ve Yatırım', govde));
}
function rehberModal(tur) {
  var govde;
  if (tur === 'mevzuat') govde = SV.MEVZUAT.map(function (x) { return '<div class="rehber-madde"><h4>' + x.b + '</h4><p>' + x.m + '</p></div>'; }).join('') + '<p class="yasal" style="margin-top:8px">Madde atıfları oyun amacıyla sadeleştirilmiştir. Güncel metin için resmi mevzuat bilgi sistemi esas alınmalıdır.</p>';
  else govde = SV.NASIL.map(function (x) { return '<div class="rehber-madde"><h4>' + x[0] + '</h4><p>' + x[1] + '</p></div>'; }).join('');
  modalAc(sheet(tur === 'mevzuat' ? 'Mevzuat Rehberi' : 'Nasıl Oynanır', govde));
}
var OLCER_ACIK = {
  guv: 'Güvenlik: nöbet kapsaması, personel yorgunluğu, donanım ve tatbikatlardan beslenir. Düşük güvenlik firarı ve kaçak eşyayı kolaylaştırır.',
  duz: 'Düzen: blok gerilimleri ve arama politikasıyla belirlenir.',
  ger: 'Gerilim: blokların ortalaması. Kalabalık, kaçak eşya, gizli planlar ve boş nöbet yerleri artırır; tur, program ve etkinlikler düşürür. 88’in üzerinde iki gün kalan blokta isyan çıkar.',
  pm: 'Personel morali: yorgunluk, boş nöbet yerleri ve amirlerin tutumuna bağlıdır.',
  hukuk: 'Hukuka uygunluk: dilekçe ve disiplin usulü, denetimlere açıklık ve hak ihlallerinden kaçınma. Denetimlerde en ağır ölçüttür.',
  islah: 'Islah: iyileştirme programları, eğitim, iş yurdu, görevli hükümlüler, sohbet hakkı ve iyi hal ortalaması.',
  altyapi: 'Bina ve tesis: her gün yıpranır, kalabalık yıpranmayı hızlandırır. 50’nin altında gerilim artar; 35’in altında elektrik, haşere ve kalorifer arızaları başlar. Müdür “Bakım ve Onarım” ile yeniler.'
};

/* ---------- eylem işleyicileri ---------- */
var A = {
  yeni: function () { U.ekran = 'rol'; ciz(); },
  devamEt: function () { if (!SV.kayitYukle()) { tost('Kayıt okunamadı.'); return; } oyunaGir(); },
  nasil: function () { rehberModal('nasil'); },
  mevzuat: function () { rehberModal('mevzuat'); },
  gundem: function () { gundemModal(); },
  geriBaslik: function () { U.ekran = 'baslik'; ciz(); },
  rolSec: function (x) { U.secRol = x; ciz(); },
  blokSecYeni: function (x) { U.secBlok = x; ciz(); },
  basla: function () {
    var ad = ($('adGir') && $('adGir').value.trim()) || 'Deniz Yılmaz';
    U.ad = ad;
    SV.yeniOyun(ad, U.secRol, U.secBlok);
    SV.kaydet();
    U.ekran = 'oyun'; U.sekme = 'kurum'; U.filtre = 'hepsi';
    oyunCiz();
    gorevlendirmeGoster(false);
  },
  sabah: function () { sabah(); },
  sayimTamam: function () { kuyrukIsle(); },
  sekme: function (x) { modalTemizle(); U.sekme = x; oyunCiz(); var ic = $('icerik'); if (ic) ic.scrollTop = 0; },
  filtre: function (x) { U.filtre = x; oyunCiz(); },
  olcer: function (x) { tost(OLCER_ACIK[x]); },
  blokAc: function (x) { blokModal(x); },
  tesisAc: function (x) { tesisModal(x); },
  mahkumAc: function (x) { mahkumModal(x); },
  personelAc: function (x) { personelModal(x); },
  kapat: function () { modalKapat(); },
  eylem: function (x) { eylemBaslat(x); },
  eylemHedef: function (x, y) { eylemBaslat(x, y); },
  hedefSec: function (x, y) { modalTemizle(); eylemBaslat(x, y); },
  uiAc: function (x) { uiAc(x); },
  olaySec: function (x) {
    var k = U.aktif; if (!k) return;
    var v = SV.OLAY_MAP[k.id];
    var r = SV.secimYap(k, +x);
    if (!r) { tost('Bu seçenek şu an kullanılamıyor.'); return; }
    sonucGoster(SV.sablon(v.bas, SV.baglamCoz(k.c)), r, 'Devam', 'devam', v.kat);
  },
  amire: function () {
    var k = U.aktif; if (!k) return;
    var v = SV.OLAY_MAP[k.id];
    var r = SV.amireBildir(k);
    sonucGoster(SV.sablon(v.bas, SV.baglamCoz(k.c)), r, 'Devam', 'devam', v.kat);
  },
  krizSec: function (x) {
    var k = U.aktif; if (!k) return;
    var r = SV.krizSec(k, +x);
    if (!r) { tost('Bu seçenek şu an kullanılamıyor.'); return; }
    sonucGoster(SV.sablon(SV.KRIZLER[k.kriz].bas, SV.baglamCoz(k.c)), r, r.bitti ? 'Devam' : 'Sonraki aşama', r.bitti ? 'devam' : 'krizDevam', 'Kriz');
  },
  krizDevam: function () { var v = SV.olayHazirla(U.aktif); olayGoster(v); },
  devam: function () { kuyrukIsle(); },
  gunBitir: function () {
    var s = S();
    if (s.ep > 0) {
      modalAc(sheet('Günü bitirmek istiyor musunuz?', '<p style="margin:0">Henüz <b>' + s.ep + ' EP</b> kullanmadınız. Kullanılmayan puan ertesi güne devretmez.</p>', '<button class="btn" data-a="kapat">Vazgeç</button><button class="btn ana" data-a="gunBitirOnay" data-odak>Akşam sayımı</button>'), { orta: true });
      return;
    }
    gunBitir();
  },
  gunBitirOnay: function () { modalTemizle(); gunBitir(); },
  ertesiGun: function () { var s = S(); if (s.sonRapor && s.sonRapor.donemSonu) return donemGoster(); sabah(); },
  donemUygula: function () {
    var s = S(), ev = U.donemEv || SV.donemDegerlendir();
    var eskiRol = s.oyuncu.rol;
    SV.donemUygula(ev);
    if (s.sonRapor) s.sonRapor.donemSonu = false;
    SV.kaydet();
    if (s.bitti) { modalTemizle(); U.ekran = 'son'; SV.kayitSil(); ciz(); return; }
    if (s.oyuncu.rol !== eskiRol) { U.sekme = 'kurum'; oyunCiz(); gorevlendirmeGoster(true); return; }
    tost('Görev döneminiz 7 gün uzatıldı.');
    sabah();
  },
  sonaGit: function () { modalTemizle(); U.ekran = 'son'; SV.kayitSil(); ciz(); },
  ton: function (x, y) { var r = SV.sohbetYap(x, y); if (!r) { tost('EP yetersiz.'); return; } sonucGoster(r.baslik, r, 'Tamam', 'devam'); },
  yerlestir: function (x, y) { var r = SV.yerlestir(x, y); if (!r) { tost('Yerleştirme yapılamadı.'); return; } sonucGoster(r.baslik, r, 'Tamam', 'devam'); },
  mektup: function (x) { var r = SV.mektupKarar(x); sonucGoster(r.baslik, r, 'Tamam', 'devam'); },
  programBaslat: function (x, y) { var r = SV.programBaslat(x, y); if (!r) { tost('Program başlatılamadı.'); return; } sonucGoster(r.baslik, r, 'Tamam', 'devam'); },
  politika: function (x, y) { var r = SV.politikaDegistir(x, y); if (r && r.hata) { tost(r.hata); return; } if (r) tost(SV.POLITIKALAR[x].ad + ': ' + SV.polAd(x, y)); SV.kaydet(); oyunCiz(); politikaCiz(); },
  donanim: function (x) { var r = SV.donanimAl(x); if (!r) { tost('Satın alma yapılamadı.'); return; } sonucGoster(r.baslik, r, 'Tamam', 'devam'); },
  nobetOto: function () { SV.otoNobet(); SV.kaydet(); oyunCiz(); tost('Nöbet çizelgesi otomatik planlandı.'); },
  personelEylem: function (x, y) {
    if (y === 'sorusturma' && U.onay !== x) { U.onay = x; tost('Emin misiniz? Yanlış kişiye soruşturma ekibin moralini çökertir. Onaylamak için tekrar dokunun.'); return; }
    U.onay = null;
    var r = SV.personelEylem(x, y);
    if (!r) return; if (r.hata) { tost(r.hata); return; }
    sonucGoster(r.baslik, r, 'Tamam', 'devam');
  },
  dilekceKarar: function (x, y) { var r = SV.dilekceKarar(x, y); if (!r) return; r.karar = y; U.dilekce.sonuc[x] = r; dilekceCiz(); },
  masaKapat: function () { U.dilekce = null; U.disiplin = null; U.adli = null; U.gorusMasa = null; U.revirMasa = null; U.kabulMasa = null; kuyrukIsle(); },
  ziyaretKarar: function (x, y) { var z = U.gorusMasa.liste.filter(function (q) { return q.id === x; })[0]; if (!z || z.karar) return; SV.ziyaretKarar(z, y); SV.kaydet(); gorusKabulCiz(); },
  revirKarar: function (x, y) { var r = SV.revirKarar(x, y); if (!r) return; if (r.hata) { tost(r.hata); return; } U.revirMasa.sonuc[x] = r; SV.kaydet(); revirCiz(); },
  kabulAc: function (x) { U.kabulMasa.acik = x; U.kabulMasa.karar = { blok: null, arama: false, muayene: false, bilgi: false, gozlem: false }; kabulCiz(); },
  kabulGeri: function () { U.kabulMasa.acik = null; kabulCiz(); },
  kabulBlok: function (x) { U.kabulMasa.karar.blok = x; kabulCiz(); },
  kabulKarar: function () {
    var K = U.kabulMasa, k = S().kabul.filter(function (q) { return q.id === K.acik; })[0]; if (!k || !K.karar.blok) return;
    var ad = k.m.ad, r = SV.kabulKarar(K.acik, K.karar); if (!r) return;
    K.kalan--; K.sonuclar.unshift({ ad: ad + ' → ' + (K.karar.blok === 'COCUK' ? 'Çocuk kapalı CİK' : S().bloklar[K.karar.blok].ad), puan: r.puan, notlar: r.notlar }); K.acik = null; SV.kaydet(); oyunCizArka(); kabulCiz();
  },
  odulVer: function (x, y) { var r = SV.odulVer(x, y); if (!r) { tost('EP yetersiz.'); return; } if (r.hata) { tost(r.hata); return; } sonucGoster(r.baslik, r, 'Tamam', 'devam'); },
  disiplinAc: function (x) { U.disiplin.acik = x; U.disiplin.karar = { ceza: 'kinama', sure: 1, teblig: false }; disiplinCiz(); },
  disiplinGeri: function () { U.disiplin.acik = null; disiplinCiz(); },
  savunma: function (x) { SV.savunmaAl(x); disiplinCiz(); },
  disiplinKarar: function (x) {
    var D = U.disiplin, f = S().disiplin.filter(function (y) { return y.id === x; })[0], m = f && SV.mahkum(f.mId);
    var r = SV.disiplinKarar(x, D.karar);
    if (!r) return;
    D.kalan--; D.sonuclar.unshift({ ad: (m ? m.ad : 'Dosya') + ' · ' + SV.DISIPLIN_CEZA.filter(function (c) { return c.id === D.karar.ceza; })[0].ad, puan: r.puan, notlar: r.notlar });
    D.acik = null; disiplinCiz(); oyunCizArka();
  },
  adliEkle: function (x) { U.adli.sira.push(x); adliCiz(); },
  adliCikar: function (x) { U.adli.sira.splice(+x, 1); adliCiz(); },
  adliSifirla: function () { U.adli.sira = []; adliCiz(); },
  adliBitir: function () { var r = SV.adliDegerlendir(U.adli.tel, U.adli.sira); if (!r) return; oyunCizArka(); adliCiz(r); },
  anaMenu: function () { SV.kaydet(); modalTemizle(); U.ekran = 'baslik'; ciz(); },
  yeniBastan: function () { SV.kayitSil(); U.ekran = 'rol'; ciz(); }
};
function oyunCizArka() { if (U.ekran === 'oyun') oyunCiz(); }

function oyunaGir() {
  var s = S();
  U.ekran = 'oyun'; U.sekme = 'kurum';
  modalTemizle();
  oyunCiz();
  if (s.bitti) { U.ekran = 'son'; ciz(); return; }
  if (s.faz === 'sabah') return gorevlendirmeGoster(false);
  if (s.faz === 'rapor' && s.sonRapor) return raporGoster(s.sonRapor);
  kuyrukIsle();
}

/* ---------- olay dinleyicileri ---------- */
document.addEventListener('click', function (e) {
  var t = e.target.closest('[data-a]');
  if (!t) {
    if (e.target === $katman && U.modal.length) { var m = U.modal[U.modal.length - 1]; if (!m.opt.olay && !m.opt.tam && !m.opt.dilekce && !m.opt.disiplin && !m.opt.adli && !m.opt.gorus && !m.opt.revir && !m.opt.kabul && !m.opt.calistirma && $katman.querySelector('[data-a="kapat"]')) modalKapat(); }
    return;
  }
  if (t.disabled || t.getAttribute('aria-disabled') === 'true') {
    var n = t.querySelector('.kilit, small'); if (n) tost(n.textContent);
    return;
  }
  var f = A[t.getAttribute('data-a')];
  if (f) f(t.getAttribute('data-x'), t.getAttribute('data-y'));
});
document.addEventListener('change', function (e) {
  var t = e.target;
  if (t.matches('[data-nobet]')) { SV.nobetAta(t.getAttribute('data-nobet'), t.value); SV.kaydet(); oyunCiz(); return; }
  if (t.matches('[data-is]')) { var ri = SV.isAta(t.getAttribute('data-is'), t.value); if (ri && ri.hata) tost(ri.hata); SV.kaydet(); oyunCizArka(); calistirmaCiz(); return; }
  if (t.matches('[data-kabul]') && U.kabulMasa && U.kabulMasa.karar) { U.kabulMasa.karar[t.getAttribute('data-kabul')] = t.checked; return; }
  if (t.matches('[data-ceza]') && U.disiplin) { U.disiplin.karar.ceza = t.value; var cz = SV.DISIPLIN_CEZA.filter(function (c) { return c.id === t.value; })[0]; if (cz.sure) U.disiplin.karar.sure = Math.min(cz.sure[1], Math.max(cz.sure[0], U.disiplin.karar.sure)); disiplinCiz(); return; }
  if (t.id === 'tebligGir' && U.disiplin) { U.disiplin.karar.teblig = t.checked; }
});
document.addEventListener('input', function (e) {
  var t = e.target;
  if (t.id === 'adGir') U.ad = t.value;
  if (t.id === 'aramaGir') { U.arama = t.value; var l = $('seciciListe'); if (l) l.innerHTML = seciciListe(); }
  if (t.id === 'sureGir' && U.disiplin) { U.disiplin.karar.sure = +t.value; var cz = SV.DISIPLIN_CEZA.filter(function (c) { return c.id === U.disiplin.karar.ceza; })[0]; var o = $('sureCik'); if (o) o.textContent = t.value + ' ' + cz.birim; }
});
document.addEventListener('keydown', function (e) {
  if (e.key === 'Escape' && U.modal.length) { var m = U.modal[U.modal.length - 1]; if ($katman.querySelector('[data-a="kapat"]') && !m.opt.olay) modalKapat(); }
});

/* ---------- açılış ---------- */
function baslat(veri) {
  $app = $('app'); $katman = $('katman'); $bildirim = $('bildirim');
  if (veri && veri.S && SV.durumAyarla(veri.S)) { U.sekme = veri.sekme || 'kurum'; oyunaGir(); return; }
  ciz();
}
var hot = window.claude && window.claude.hot;
if (hot && typeof hot.snapshot === 'function') { try { hot.snapshot(function () { return U.ekran === 'oyun' ? { S: SV.durum(), sekme: U.sekme } : {}; }); } catch (e) { /* yok */ } }
function hazir() { if (hot && typeof hot.ready === 'function') hot.ready(baslat); else baslat((hot && hot.data) || {}); }
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hazir); else hazir();
SV.UI = { U: U, ciz: ciz };
})();
