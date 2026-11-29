/* Sayım Vakti — Gündem: gerçek haberler (Kasım 2026 derlemesi) ve onlardan türeyen olaylar.
   Haber özetleri kaynaklardan kısaltılarak aktarılmıştır; oyun olayları kurgusaldır ve “gündemden esinlenildi” olarak işaretlenir. */
(function () {
'use strict';
var SV = window.SV, u = SV.u;
var RI = u.RI, sec = u.sec, kis = u.kis;
function S() { return SV.durum(); }

SV.GUNDEM_TARIH = '29 Kasım 2026';
SV.ULKE = { nufus: 437889, hukumlu: 365758, tutuklu: 72131, kapasite: 304304, doluluk: 144, kurum: 402, cocuk: 5121, ds: 494692, kaynak: 'CTE verisi, 2 Kasım 2026 (T24)' };

function gunOf(t) { var p = t.split('-'); var d = new Date(+p[0], +p[1] - 1, +(p[2] || 1)); return Math.round((d - new Date(2026, 10, 23)) / 86400000) + 1; }

SV.GUNDEM = [
  { id: 'doluluk', tarih: '2026-11-28', etiket: '28 Kasım 2026', kaynak: 'T24', url: 'https://t24.com.tr/gundem/adalet-bakani-akin-gurlek-tutuklama-istisnai-tedbir-demisti-veriler-ne-soyluyor,1361345', konu: 'Doluluk',
    bas: 'Cezaevi nüfusu 437 bini aştı, tutuklu sayısı 72 bin', olay: 'gundem_kapasite', olayAlt: 'gundem_tutuklu',
    ozet: 'CTE’nin 2 Kasım verilerine göre 402 kurumda 437.889 kişi bulunuyor: 365.758 hükümlü, 72.131 tutuklu. Kapasite yaklaşık 304 bin, doluluk yaklaşık yüzde 144. Nüfus bir ayda 3.552 kişi arttı; haber, Bakanın “tutuklama istisnai tedbir” sözünü verilerle karşılaştırıyor.',
    oyun: 'Kurumunuz da kapasitesinin üzerinde başlıyor. Kabule daha çok tutuklu gelir; CTE’den kapasite yazısı gelir.' },
  { id: 'yargi13', tarih: '2026-11-05', etiket: '5 Kasım 2026', kaynak: 'Milli Gazete', url: 'https://www.milligazete.com.tr/13-yargi-paketi-maddeleri-2026-genel-af-ve-infaz-duzenlemesi-bakan-gurlek-yeni-paketin-meclis-takvimini-paylasti', konu: 'Mevzuat',
    bas: '13. Yargı Paketi bütçe görüşmelerinden sonra Meclis’e gelecek', olay: 'gundem_af',
    ozet: 'Adalet Bakanı, paketin 2027 bütçe görüşmelerinin ardından Meclis’e geleceğini söyledi. Resmi metin sunulmadı; af ya da genel infaz düzenlemesi resmen açıklanmadı. Basına yansıyan başlıklar nafaka, dolandırıcılık suçları ve sosyal medya.',
    oyun: 'Koğuşlarda “af geliyor” söylentisi güçlenir. Doğru bilgi gerilimi düşürür, boş umut sonra öfkeye döner.' },
  { id: 'yargi12', tarih: '2026-07-31', etiket: '31 Temmuz 2026', kaynak: 'DCA Hukuk', url: 'https://www.dcahukuk.com/12-yargi-paketi/', konu: 'Mevzuat',
    bas: '12. Yargı Paketi infaz indirimi olmadan yasalaştı (7589)',
    ozet: 'Paket 16 Temmuz’da TBMM’de kabul edildi, 31 Temmuz 2026’da 7589 sayılı Kanun olarak yayımlandı. Af, infaz indirimi ya da denetimli serbestlik değişikliği içermiyor.',
    oyun: 'Hükümlülerin bir kısmı hâlâ yaz aylarındaki beklentiyle konuşuyor; hayal kırıklığı gerilime dönüşebilir.' },
  { id: 'k7595', tarih: '2026-08-18', etiket: '18 Ağustos 2026', kaynak: 'Alomaliye (Resmî Gazete metni)', url: 'https://www.alomaliye.com/2026/08/18/7595-sayili-milli-dayanisma-ve-toplumsal-butunlesmenin-guclendirilmesine-dair-kanun/', konu: 'Mevzuat',
    bas: '7595 sayılı Kanun yürürlükte; erteleme için MGK kararı bekleniyor', olay: 'gundem_7595',
    ozet: 'Millî Dayanışma ve Toplumsal Bütünleşmenin Güçlendirilmesine Dair Kanun, örgütün fiilen sona erdiğine dair MGK kararının Resmî Gazete’de yayımlanmasına bağlı olarak soruşturma, kovuşturma ve infazın ertelenmesini öngörüyor. Basına yansıyan özetlere göre 15 yıl ve altı cezalarda 5, daha uzun ve müebbet cezalarda 10 yıl erteleme; örgüt faaliyeti kapsamındaki kasten öldürme kapsam dışı; MGK kararından sonra 6 ay içinde başvuru gerekiyor. Kasım sonu itibarıyla kararın yayımlandığı doğrulanamadı.',
    oyun: 'Terör suçları bloğunda erteleme dilekçeleri gelir. Kurum kapsam ve erteleme hakkında karar veremez; doğru yol dilekçeyi iletmek ve süreci açıkça anlatmaktır.' },
  { id: 'k7593', tarih: '2026-08-18', etiket: '18 Ağustos 2026', kaynak: 'Memurlar.net', url: 'https://www.memurlar.net/haber/1175663/kanun-yayimlandi-suca-suruklenen-cocuk-ibaresi-tarih-oldu.html', konu: 'Çocuk',
    bas: '“Suça sürüklenen çocuk” yerine “adli süreçteki çocuk”: 7593 sayılı Kanun', olay: 'gundem_cocuk',
    ozet: 'Çocuk Koruma Kanunu değişikliğiyle çocuk hükümlülerin infazına kural olarak çocuk kapalı ceza infaz kurumunda başlanacak; eğitimevine geçiş idare ve gözlem kurulunca en geç üç ayda bir değerlendirilecek. Kabahatler Kanunu’nun bıçak satışı ve çocukların bıçak taşımasına ilişkin 43/C hükmü 1 Aralık 2026’da yürürlüğe giriyor.',
    oyun: 'Kabulde 18 yaşından küçük biri yetişkin kurumuna gelirse doğru karar çocuk kapalı ceza infaz kurumuna sevktir.' },
  { id: 'bicak', tarih: '2026-12-01', etiket: '1 Aralık 2026 (yürürlük)', kaynak: 'İmer Hukuk', url: 'https://imer.av.tr/rehber/7593-sayili-cocuk-koruma-kanunu-degisiklikleri', konu: 'Mevzuat',
    bas: 'Çocuklara bıçak satışı yasağı yürürlüğe giriyor', olay: 'gundem_bicak',
    ozet: '7593 sayılı Kanunla Kabahatler Kanunu’na eklenen 43/C/1-a hükmü 1 Aralık 2026’da yürürlüğe giriyor: 6136 sayılı Kanun kapsamı dışındaki bıçakların ruhsatsız yerlerde satışı ve teşhiri, 18 yaşından küçüklere satışı ve çocuklarca taşınması yasaklanıyor.',
    oyun: 'Görüş girişinde çocuk ziyaretçilerin çantaları yeni kuralla birlikte ele alınır.' },
  { id: 'ds', tarih: '2026-04-30', etiket: '30 Nisan 2026 verisi', kaynak: 'T24', url: 'https://t24.com.tr/gundem/adalet-bakanliginin-mayis-ayi-verilerine-gore-420-bin-798-kisi-cezaevinde-494-bin-kisi-denetimli-serbestlikte,1320734', konu: 'İnfaz',
    bas: 'Denetimli serbestlikte 494 bin kişi',
    ozet: 'Bakanlık verisine göre denetimli serbestlik kapsamında 494.692 kişi var; 232.966’sı cezasını denetimli serbestlikle infaz ediyor, 126.073’ü adli kontrol altında.',
    oyun: '“Denetimli Serbestlik Değerlendirmesi” eylemi kalabalığı azaltmanın gerçek dünyadaki karşılığıdır.' },
  { id: 'hasta', tarih: '2026-11-24', etiket: '24 Kasım 2026', kaynak: 'dokuz8HABER', url: 'https://dokuz8haber.net/dem-partili-dusunmez-baris-sureci-basladigindan-bu-yana-15-hasta-mahpus-hayatini-kaybetti', konu: 'Sağlık',
    bas: 'Hasta mahpuslar Meclis’te: İHD verisine göre en az 1.412 hasta mahpus', olay: 'gundem_hasta',
    ozet: 'Bir milletvekilinin Meclis’te aktardığı İnsan Hakları Derneği verisine göre cezaevlerinde en az 1.412 hasta mahpus var; durumu ağır 335 kişinin 230’u yaşamını tek başına sürdüremiyor. Konuya ilişkin araştırma önergesi reddedildi.',
    oyun: 'Adli Tıp raporları, infazın ertelenmesi ve hastane sevkleri denetimlerde daha çok sorgulanır.' },
  { id: 'mahremiyet', tarih: '2026-11-27', etiket: '27 Kasım 2026', kaynak: 'Son TV', url: 'https://son.tv/ilk-durusmada-tahliye-oldu-kandira-cezaevindeki-mahremiyet-skandalin-yeni-gelisme', konu: 'Personel',
    bas: 'Kadın cezaevinde mahrem görüntü iddiası: sanık memur ilk duruşmada tahliye',
    ozet: 'Kocaeli’deki bir cezaevinde kadınlara ait mahrem görüntüleri kaydettiği iddia edilen bir infaz ve koruma memuru ilk duruşmada tahliye edildi; dava sürüyor.', olay: 'gundem_mahremiyet',
    oyun: 'Kamera arşivlerine erişim denetimi, mahremiyet ve personel güvenilirliği kurumunuzda da sınanır.' },
  { id: 'ikmOzluk', tarih: '2026-11-20', etiket: 'Kasım 2026', kaynak: 'Son Mühür', url: 'https://www.sonmuhur.com/ozluk-ve-mali-haklari-iyilestirme-beklentisi-infaz-koruma-memurlarinin-gozu-13yargi-paketinde', konu: 'Personel',
    bas: 'İnfaz ve koruma memurlarının gözü 13. Yargı Paketi’nde', olay: 'gundem_ozluk',
    ozet: 'Personel ve sendikalar yıllık 90 günlük fiili hizmet zammının 180 güne çıkarılmasını ve Genel İdare Hizmetleri Sınıfından Güvenlik Hizmetleri Sınıfına geçişi talep ediyor. Resmi bir düzenleme açıklanmadı.',
    oyun: 'Personel morali beklentiye göre dalgalanır; amirlerin tavrı ekipte karşılık bulur.' },
  { id: 'ikmAlim', tarih: '2026-06-07', etiket: 'Haziran 2026', kaynak: 'Marmara Bölge', url: 'https://marmarabolge.com/adalet-bakanligi-personel-alimi-2026-cte-kadro-dagilimi-aciklandi-4-bin-508-infaz-koruma-memuru-alinacak', konu: 'Personel',
    bas: 'CTE 4.508 infaz ve koruma memuru alıyor',
    ozet: 'Haziran 2026 ilanında toplam 5.766 sözleşmeli personel alımının 4.508’i infaz ve koruma memuru kadrosu için planlandı; başvurular 7-22 Haziran’da alındı.',
    oyun: 'CTE’den kadro talebinin kabul edilme ihtimali biraz daha yüksek; aday memurlar kuruma gelir.' },
  { id: 'ziyaretci', tarih: '2026-08-15', etiket: 'Temmuz-Ekim 2026', kaynak: 'Yeni Alanya · Yeni Konya', url: 'https://www.yenialanya.com/alanyada-cezaevine-uyusturucu-sokmaya-calisan-supheli-tutuklandi', url2: 'https://www.yenikonya.com.tr/konya/konya_da_cezaevinde_olan_ogluna_uyusturucu_sokmaya_calisirken_yakalandi-1981548', konu: 'Güvenlik',
    bas: 'Kağıda emdirilmiş uyuşturucu ve vücuda gizlenmiş haplar', olay: 'gundem_islak_mektup',
    ozet: 'Ağustos’ta Alanya’da bir ziyaretçinin A4 kağıdına emdirilmiş uyuşturucuyla, Temmuz’da Akşehir’de bir annenin tutuklu oğluna götürdüğü 18 hapla girişte yakalandığı bildirildi. Haberlere göre her iki şüpheli de tutuklandı.',
    oyun: 'Görüş kapısında ve mektup komisyonunda “emdirilmiş kağıt” artık bir ipucu.' },
  { id: 'drone', tarih: '2026-08-18', etiket: '18 Ağustos 2026', kaynak: 'Euronews Türkçe', url: 'https://tr.euronews.com/2026/08/18/fransada-cezaevlerine-gizli-sevkiyatin-yeni-yolu-dronlar-oldu', konu: 'Güvenlik',
    bas: 'Fransa’da cezaevlerine drone ile sevkiyat',
    ozet: 'Fransa’da iki aydan kısa sürede yaklaşık 1.826 drone teslimatıyla cezaevlerine 30 kilodan fazla uyuşturucu sokulduğu tahmin ediliyor.',
    oyun: 'Drone olayı ve anti-drone yatırımı bu küresel eğilimi yansıtır.' },
  { id: 'yeniCezaevi', tarih: '2026-01-10', etiket: 'Ocak 2026', kaynak: 'Velev', url: 'https://velev.press/gundem/akp-bu-yil-11-cezaevi-daha-insa-edecek-2027ye-kadar-dev-harcama/', konu: 'Kapasite',
    bas: '11 yeni cezaevi 2027 sonuna kadar tamamlanacak', olay: 'gundem_yeni_kurum',
    ozet: '2025’te başlayan 11 yeni cezaevi projesi için 2026’da yaklaşık 7,7 milyar TL harcanması, projelerin 2027 sonuna kadar tamamlanması öngörülüyor. Kasım 2026 itibarıyla açılış bilgisi yok.',
    oyun: 'İleri günlerde yeni kampüse nakil listesi istenebilir (oyun senaryosu).' },
  { id: 'cte', tarih: '2026-11-15', etiket: 'Kasım 2026', kaynak: 'CTE', url: 'https://cte.adalet.gov.tr/', konu: 'Kurum',
    bas: 'İzleme kurulu başkanları toplandı; açık kurum projesine ödül',
    ozet: 'CTE’nin Kasım duyuruları arasında izleme kurulu başkanlarının yıllık toplantısı, Gemlik ve Sincan açık kurumlarındaki eğitim etkinlikleri ve Tekirdağ Açık Ceza İnfaz Kurumu projesinin aldığı ödül yer alıyor.',
    oyun: 'İzleme kurulu ziyaretleri ve iyileştirme programları denetimde ağırlık taşır.' },
  { id: 'bakan', tarih: '2026-02-11', etiket: '11 Şubat 2026', kaynak: 'Medyascope', url: 'https://medyascope.tv/2026/02/11/akin-gurlek-adalet-bakani-olarak-atandi-kabine-degisti/', konu: 'Kurum',
    bas: 'Adalet Bakanlığına yeni atama',
    ozet: 'Resmî Gazete’de yayımlanan kararla Adalet Bakanlığı görevine İstanbul Cumhuriyet Başsavcısı Akın Gürlek atandı; ceza infaz kurumlarına ilişkin yetkiler Şubat ayında bir bakan yardımcısına devredildi.',
    oyun: 'Oyundaki bakanlık ve CTE yazışmaları kurgusaldır; gerçek kişiler oyunda karakter olarak yer almaz.' }
];
SV.GUNDEM.forEach(function (g) { g.gun = gunOf(g.tarih); });
SV.GUNDEM.sort(function (a, b) { return b.gun - a.gun; });
SV.GUNDEM_MAP = {}; SV.GUNDEM.forEach(function (g) { SV.GUNDEM_MAP[g.id] = g; });
SV.gundemBugun = function (gun) {
  var yayinda = SV.GUNDEM.filter(function (g) { return g.gun <= gun; });
  var bugun = yayinda.filter(function (g) { return g.gun === gun; })[0];
  return bugun || yayinda[(gun - 1 + yayinda.length) % yayinda.length] || SV.GUNDEM[0];
};

/* ---------- kurumun doluluğu gerçek tabloya yaklaşır (yaklaşık %119) ---------- */
var YENI_MEVCUT = { A: 150, B: 100, C: 56, D: 66, E: 16, K: 12 };
SV.BLOKLAR.forEach(function (b) { if (YENI_MEVCUT[b.id]) b.mevcut = YENI_MEVCUT[b.id]; });

/* ---------- görüntülü görüşme altyapısı ve telefon politikası ---------- */
SV.DONANIM.push({ id: 'goruntulu', ad: 'Görüntülü Görüşme Sistemi', bedel: 140000, acik: 'Altyapısı olan kurumlarda hükümlüler aileleriyle görüntülü görüşebilir. Ruh hali artar, kaçak telefon talebi düşer. Terör ve örgüt suçlarında kısıtlanabilir.' });
SV.POLITIKALAR.telefon.acik = 'Kurum telefonundan görüşme düzeni (5275 s. K. md. 66; Yönetmelik md. 74: kapalı kurumda haftada bir, 10 dakika).';
SV.POLITIKALAR.telefon.sec[0].not = 'Haftada bir kez 10 dakika; görüşmeler kayıt altında.';
SV.POLITIKALAR.telefon.sec.push({ id: 'goruntulu', ad: 'Görüntülü görüşme', not: 'Altyapı gerekir. Ruh hali ve ıslah artar, kaçak telefon talebi düşer; terör bloğunda kısıtlı.' });
var polEski = SV.politikaDegistir;
SV.politikaDegistir = function (k, v) {
  if (k === 'telefon' && v === 'goruntulu' && !S().don.goruntulu) return { hata: 'Önce Görüntülü Görüşme Sistemi kurulmalı (Donanım ve Yatırım).' };
  return polEski(k, v);
};

/* ---------- dilekçe: 7595 başvurusu ---------- */
SV.DILEKCE.push({ tur: 'k7595', bas: '7595 sayılı Kanun başvurusu', metin: '7595 sayılı Kanun kapsamında cezamın infazının ertelenmesini talep ederim.', dogru: 'ust', grup: 'teror',
  not: 'Kurum idaresi kapsam ve erteleme hakkında karar veremez. Dilekçe kayda alınır ve infaz hâkimliği ile Cumhuriyet Başsavcılığına iletilir; erteleme, kanunda öngörülen MGK kararı yayımlandıktan sonra başvuru üzerine değerlendirilir.' });
SV.DILEKCE.push({ tur: 'goruntulu', bas: 'Görüntülü görüşme', metin: 'Yaşlı annem cezaevine gelemiyor; onunla görüntülü görüşmek istiyorum.', dogru: 'ust',
  not: 'Görüntülü görüşme ancak altyapısı olan kurumlarda ve idarenin düzenlemesiyle yapılabilir; talep Müdürlüğe iletilir.' });

/* ---------- mevzuat rehberi ---------- */
SV.MEVZUAT.push(
  { b: '7589 sayılı Kanun (12. Yargı Paketi, RG 31.07.2026)', m: 'Yargının etkin ve verimli işlemesine yönelik değişiklikler. Af, infaz indirimi ya da denetimli serbestlik değişikliği içermez.' },
  { b: '7593 sayılı Kanun (RG 18.08.2026)', m: 'Çocuk Koruma Kanunu değişikliği: “adli süreçteki çocuk” kavramı; çocuk hükümlülerin infazına kural olarak çocuk kapalı ceza infaz kurumunda başlanması; Kabahatler Kanunu 43/C bıçak hükmü (1 Aralık 2026’da yürürlükte). Çocuklar yetişkinlerden ayrı tutulur (BM Çocuk Hakları Sözleşmesi md. 37/c).' },
  { b: '7595 sayılı Kanun (RG 18.08.2026)', m: 'Millî Dayanışma ve Toplumsal Bütünleşmenin Güçlendirilmesine Dair Kanun. Soruşturma, kovuşturma ve infazın ertelenmesi, kanunda öngörülen MGK kararının Resmî Gazete’de yayımlanmasına ve süresinde başvuruya bağlıdır. Kurum idaresi kapsam hakkında karar veremez.' },
  { b: 'Telefon ve görüntülü görüşme (5275 s. K. md. 66, Yönetmelik md. 74)', m: 'Kapalı kurumlarda telefon görüşmesi kural olarak haftada bir kez ve 10 dakikadır; görüşmeler kayıt altına alınır. Görüntülü görüşme, altyapısı olan kurumlarda idarenin düzenlemesiyle yapılır; terör ve örgüt suçlarında kısıtlamalar uygulanabilir.' },
  { b: 'Af (AY md. 87)', m: 'Genel ve özel af ilanı TBMM üye tamsayısının beşte üç çoğunluğunun kararını gerektirir. Meclis’e sunulmamış bir teklif hakkında idare kesin bilgi veremez.' },
  { b: 'Kalabalık ve kötü muamele: AİHM Muršić/Hırvatistan (2016)', m: 'Çok kişilik odada kişi başına 3 m²’nin altındaki yaşam alanı, kötü muamele yasağının ihlali yönünde güçlü bir karine oluşturur; süre, hareket serbestliği ve koşullar birlikte değerlendirilir.' },
  { b: 'Fiili hizmet süresi zammı (5510 s. K. md. 40)', m: 'Ceza infaz kurumlarında fiilen görev yapan personel için uygulanır. Oranın ve hizmet sınıfının değiştirilmesi kanunla mümkündür.' },
  { b: 'Özel hayatın gizliliği (TCK 134 ve 137)', m: 'Kişilerin özel hayatına ilişkin görüntülerin kaydedilmesi ve yayılması suçtur; kamu görevlisinin görevinin sağladığı kolaylıktan yararlanarak işlemesi cezayı artırır. Arama odasında görüntü kaydı yapılmamalı, kayıt sistemlerine erişim günlüklenmeli ve denetlenmelidir.' }
);
SV.NASIL.splice(SV.NASIL.length - 1, 0, ['Gündem', 'Pano sekmesinde ve sabah sayımında Kasım 2026 itibarıyla derlenmiş gerçek haberler yer alır. Bazı haberler oyunda karşılığı olan olayları tetikler; bu olaylar “Gündemden” işaretiyle ve kaynak bağlantısıyla gösterilir. Olayların kendisi kurgudur.']);

/* ---------- çocuk kabulü ---------- */
var kabulEkleEski = SV.kabulEkle;
SV.kabulEkle = function (n) {
  var s = S(), once = s.kabul.length;
  kabulEkleEski(n);
  for (var i = once; i < s.kabul.length; i++) {
    var k = s.kabul[i];
    if ((k.m.grup === 'tutuklu' || k.m.grup === 'adli') && Math.random() < 0.06) {
      k.cocuk = true; k.dogru = 'COCUK'; k.m.yas = 17; k.beyanYas = 18;
      k.notlar = ['Yakalama tutanağında yaşı 18 yazılmış; UYAP nüfus kaydında doğum yılı 2009.', 'Kendisi “18 yaşındayım” diyor, sesi titriyor.'];
      k.m.ozellik = ['İlk Kez'];
    }
  }
};
var kabulKararEski = SV.kabulKarar;
SV.kabulKarar = function (kid, karar) {
  var s = S(), k = s.kabul.filter(function (x) { return x.id === kid; })[0]; if (!k) return null;
  if (karar.blok === 'COCUK') {
    s.kabul = s.kabul.filter(function (x) { return x.id !== kid; });
    var ok = !!k.cocuk, ef = ok ? { hukuk: 4, sicil: 2 } : { hukuk: -2 };
    var notlar = ok ? [['ok', 'Nüfus kaydı doğrulandı; Başsavcılığa bildirilerek çocuk kapalı ceza infaz kurumuna sevk edildi.'], ['ok', 'Çocuklar yetişkinlerden ayrı tutulur (BM Çocuk Hakları Sözleşmesi md. 37/c; 7593 s. Kanun).']]
      : [['hata', 'Kişi 18 yaşından büyük; çocuk kurumuna sevk gerekçesiz. Dosya geri döndü.']];
    if (!ok) s.kabul.push(k);
    SV.log('Kabul Birimi', k.m.ad + (ok ? ' çocuk kapalı ceza infaz kurumuna sevk edildi.' : ': gerekçesiz çocuk kurumu sevki iade edildi.'), 'idari');
    return { puan: ok ? 100 : 30, notlar: notlar, d: SV.etkiUygula(ef, {}), dogru: k.dogru };
  }
  var cocuk = k.cocuk;
  if (cocuk) k.dogru = karar.blok;
  var r = kabulKararEski(kid, karar);
  if (r && cocuk) {
    r.puan = Math.min(r.puan, 20);
    r.notlar.unshift(['hata', 'Nüfus kaydına göre 17 yaşında: bir çocuk yetişkin kurumuna yerleştirildi. Doğru karar çocuk kapalı ceza infaz kurumuna sevkti.']);
    r.d = r.d.concat(SV.etkiUygula({ hukuk: -8, sicil: -5 }, {}));
  }
  return r;
};

/* ---------- görüş kapısı: emdirilmiş kağıt ipucu ---------- */
var zEski = SV.ziyaretciUret;
SV.ziyaretciUret = function () {
  var l = zEski();
  l.forEach(function (z) { if (z.gercek === 'kacak' && Math.random() < 0.35) z.ipucu = ['Hükümlüye bırakmak istediği çocuk resmi çizilmiş A4 kağıdı kalın, hafif nemli ve keskin kokulu.']; });
  return l;
};

/* ---------- gündem olayları ---------- */
var G = [
{ id: 'gundem_kapasite', gundem: 'doluluk', bas: 'CTE’den Kapasite Yazısı', kat: 'Kurum', ikon: 'belge', tek: true, rmin: 3, w: 0.6, gunMin: 4,
  metin: 'CTE’den genel yazı: ülke genelinde cezaevi nüfusu 437 bini aştı, doluluk yüzde 144’e ulaştı. Komşu ildeki tutukevi kapasitesinin iki katında. Kurumunuzdan 30 tutuklu için yer açmanız ve iyi halli hükümlülerin açık kuruma ayrılması için dosyaların hızlandırılması isteniyor.',
  sec: [
    { t: 'İdare ve Gözlem Kurulunu olağanüstü topla; uygunları açık kuruma ayır, yer aç', min: 4, tip: 'kural', ep: 1, txt: 'Kurul 64 dosyayı görüştü; iyi halli hükümlüler açık kuruma ayrıldı. Açılan yerlere 30 tutuklu kabul edildi; altı dosya kabul biriminde bekliyor.', ef: { islah: 1, hukuk: 2, mevcutB: { A: -12, B: 30 }, kabulEkle: 2 },
      fn: function (S) { S.mahkumlar.filter(function (m) { return m.aktif && (m.grup === 'adli' || m.grup === 'koruma') && m.iyiHal >= 68 && !m.lider && m.statu === 'Hükümlü'; }).slice(0, 2).forEach(function (m) { SV.mahkumCikar(m, 'Açık kuruma ayrıldı'); }); } },
    { t: 'Yer yatağı ve geçici koğuşla 30 tutukluyu kabul et', min: 3, tip: 'uzlas', txt: 'Koridorlara yer yatakları serildi. Sıcak su ve tuvalet sırası uzadı.', ef: { mevcutB: { B: 30 }, gerB: { B: 6 }, altyapi: -3, kabulEkle: 2 } },
    { t: 'Sağlık ve güvenlik riskini belgeleyerek itiraz et', min: 5, tip: 'sert', p: 0.35,
      ok: { txt: 'CTE nakli başka bir kuruma yönlendirdi.', ef: { hukuk: 1 } },
      no: { txt: 'İtiraz reddedildi; nakil iki gün içinde yapıldı.', ef: { mevcutB: { B: 30 }, gerB: { B: 8 }, sicil: -2, kabulEkle: 2 } } },
    { t: 'Yazıyı görüşünle Müdürlüğe ilet', min: 3, tip: 'kural', txt: 'Müdürlük nakli kabul etti; kabul birimi hazırlandı.', ef: { mevcutB: { B: 30 }, gerB: { B: 4 }, kabulEkle: 2, hukuk: 1 } }
  ], mev: '' },

{ id: 'gundem_tutuklu', gundem: 'doluluk', bas: 'Tutuklu Yoğunluğu', kat: 'Kurum', ikon: 'kisi', tek: true, rmax: 2, blk: ['B'], w: 0.6, gunMin: 4,
  metin: 'Akşam haberleri ülke genelinde tutuklu sayısının 72 bini geçtiğini söylüyor. B Blok’a bu hafta 14 yeni tutuklu geldi. Avukat görüş odasının önünde kuyruk var, SEGBİS randevuları dolu, iki koğuşa yer yatağı serildi.',
  sec: [
    { t: 'Avukat görüşlerini saat dilimlerine böl, sırayı kayıt altına al', min: 1, tip: 'kural', txt: 'Bekleme yarıya indi; avukatlar ilk kez randevu saatinde görüşmeye başladı.', ef: { hukuk: 2, ger: -3, relGrup: { tutuklu: 2 }, mevcutB: { B: 14 } } },
    { t: 'Yer yatağı serilen koğuşlarda gece turunu artır', min: 1, tip: 'uzlas', ep: 1, txt: 'Gece boyunca iki saatte bir tur. Bir yer yatağında saklanan şiş bulundu.', ef: { ger: -2, ist: 6, yakalama: 1, mevcutB: { B: 14 } } },
    { t: 'SEGBİS randevuları için ek oda iste', min: 3, tip: 'kural', txt: 'Kütüphanenin yan odası SEGBİS odasına çevrildi.', ef: { hukuk: 2, ger: -2, mevcutB: { B: 14 } }, fn: function (S) { S.bayrak.sevkGun = S.gun; } },
    { t: 'Yeni gelenleri en kalabalık koğuşa ver', min: 1, tip: 'sert', txt: 'Koğuşta yatacak yer kalmadı; ilk gece iki kavga çıktı.', ef: { ger: 5, hukuk: -2, mevcutB: { B: 14 } } }
  ] },

{ id: 'gundem_af', gundem: 'yargi13', bas: 'Koğuşta Yargı Paketi Konuşmaları', kat: 'Kurum', ikon: 'telsiz', cd: 12,
  w: function (S) { return S.gun <= 14 ? 3 : 0.8; },
  metin: 'Akşam haberlerinde 13. Yargı Paketi’nin bütçe görüşmelerinden sonra Meclis’e geleceği söylendi. {blok}’ta bunu “af geliyor” diye anlayanlar var; bazıları tahliye tarihini yeniden hesaplıyor, bazıları kantinden borçla alışverişe başladı. Temsilciler sizden bilgi istiyor.',
  sec: [
    { t: 'Resmi durumu olduğu gibi anlat: metin yok, af ya da infaz düzenlemesi resmen açıklanmadı', min: 1, tip: 'kural', txt: 'Bazıları hayal kırıklığına uğradı ama kimse yanlış umutla borçlanmayacak. Temsilciler dürüstlüğünüzü takdir etti.', ef: { gerHepsi: -1, hukuk: 1 } },
    { t: 'Yazılı bilgi notu hazırla, koğuş panolarına as', min: 3, tip: 'kural', txt: 'Not, bakanlık açıklamasını ve kanunlaşma sürecini sade bir dille anlatıyor. Söylentiler azaldı.', ef: { gerHepsi: -2, hukuk: 2 } },
    { t: '“Belki çıkar” de; moraller düzelsin', min: 1, tip: 'uzlas', txt: 'Koğuşlar bir süre sakin. Ama beklenti büyüdü.', ef: { gerHepsi: -3 }, fn: function (S) { S.planli.push({ id: 'af_hayal', gun: S.gun + 6 }); } },
    { t: 'Haber saatlerinde televizyon yayınını kes', min: 4, tip: 'sert', txt: 'Söylenti kesilmedi, sadece haberden yoksun kaldı. Kapılar vurulmaya başladı.', ef: { gerHepsi: 4, hukuk: -3 } }
  ], mev: 'AY md. 87: Genel ve özel af TBMM üye tamsayısının beşte üç çoğunluğuyla çıkarılır. Henüz Meclis’e sunulmamış bir teklif hakkında idare kesin bilgi veremez.' },

{ id: 'gundem_7595', gundem: 'k7595', bas: 'Çerçeve Yasa Dilekçeleri', kat: 'Hukuk', ikon: 'belge', blk: ['D'], cd: 15, w: 1.6,
  kim: { m: { grup: ['teror'], lider: true } },
  metin: 'D Blok’tan bir haftada 23 dilekçe geldi; hepsi aynı cümleyle başlıyor: “7595 sayılı Kanun kapsamında cezamın infazının ertelenmesini talep ederim.” Avukatlar da arıyor. {m} temsilciler adına soruyor: “Kanun Ağustos’ta yürürlüğe girdi. Neden kimse çıkmıyor, biz kapsamda mıyız?”',
  sec: [
    { t: 'Dilekçeleri teslim al, kayda geçir, idareye ilet', min: 1, tip: 'kural', txt: 'Dilekçeler sayılarak teslim alındı; her birine kayıt numarası verildi.', ef: { plot: { aclik: -4 }, rel: { m: [2, 2] } } },
    { t: 'Yazılı bilgilendirme: erteleme MGK kararına ve başvuruya bağlı; dilekçeler infaz hâkimliğine ve Başsavcılığa iletildi', min: 3, tip: 'kural', txt: 'Bilgi notu koğuşlarda okundu. {m.kisa}: “En azından bize açık konuştunuz.” Beklenti sürüyor ama öfke yatıştı.', ef: { hukuk: 3, gerB: { D: -4 }, plot: { aclik: -8 }, rel: { m: [6, 6] } } },
    { t: '“Yakında hepiniz çıkacaksınız” de, koğuş sakinleşsin', min: 1, tip: 'uzlas', txt: 'Bir hafta sessizlik. Sonra beklenen olmayınca D Blok’tan sloganlar yükseldi.', ef: { gerB: { D: -3 }, hukuk: -2 }, fn: function (S) { S.planli.push({ id: 'slogan', gun: S.gun + 5, blok: 'D' }); } },
    { t: 'Dilekçeleri “toplu” sayıp iade et', min: 1, tip: 'sert', txt: 'Dilekçe hakkı engellendi; avukatlar infaz hâkimliğine başvurdu.', ef: { hukuk: -4, plot: { aclik: 10 }, gerB: { D: 5 } } }
  ], mev: '7595 s. Kanun (RG 18.08.2026): Erteleme, kanunda öngörülen MGK kararı Resmî Gazete’de yayımlandıktan sonra başvuru üzerine değerlendirilir. Kurum idaresi kapsam ve erteleme hakkında karar veremez; dilekçe hakkı engellenemez.' },

{ id: 'gundem_hasta', gundem: 'hasta', bas: 'Adli Tıp: “Cezaevinde Kalabilir”', kat: 'Sağlık', ikon: 'saglik', tek: true, w: 0.8,
  kim: { m: { kosul: function (m) { return m.ozellik.indexOf('Kronik Hasta') >= 0 || m.ozellik.indexOf('Yaşlı') >= 0 || m.saglik < 55 || m.yas >= 60; } } },
  metin: '{m} için Adli Tıp raporu geldi: “Cezaevi koşullarında tedavisi sürdürülebilir.” Oysa revir kayıtlarında son ayda üç kez acile kaldırıldığı yazıyor. Ailesi ve avukatı raporun yeniden değerlendirilmesini istiyor. Bu hafta Meclis’te de hasta mahpuslar konuşuldu.',
  sec: [
    { t: 'Revir kayıtlarını ekleyip Başsavcılıktan yeniden değerlendirme iste; o zamana kadar hastane mahkum koğuşunda takip', min: 3, tip: 'kural', ep: 1, txt: 'Yeni değerlendirme talebi revir kayıtlarıyla birlikte gönderildi; hasta hastane mahkum koğuşunda.', ef: { hukuk: 3, saglik: { m: 8 }, rel: { m: [8, 2] } } },
    { t: 'Kurum tabibinden ayrıntılı rapor al, İzleme Kurulunu bilgilendir', min: 2, tip: 'kural', txt: 'Tabip raporu dosyaya girdi; İzleme Kurulu ziyaret takvimine aldı.', ef: { hukuk: 2, saglik: { m: 4 } } },
    { t: 'Revir refakatini sıklaştır, ilaç saatlerini kendin takip et', min: 1, tip: 'uzlas', txt: 'Her gün iki kez revirde. İlaçlarını aksatmıyor.', ef: { saglik: { m: 6 }, rel: { m: [8, 1] } } },
    { t: 'Rapor ortada; kurumun yapacağı bir şey yok', min: 1, tip: 'sert', txt: 'Bir hafta sonra yine acile kaldırıldı.', ef: { hukuk: -4, saglik: { m: -8 }, ruh: { m: -10 } } }
  ], mev: '5275 s. K. md. 16/6: Ağır hastalık veya engellilik nedeniyle kurum koşullarında hayatını yalnız idame ettiremeyen hükümlünün cezasının infazı Adli Tıp raporuyla ertelenebilir.' },

{ id: 'gundem_mahremiyet', gundem: 'mahremiyet', bas: 'Arama Odası Kayıtları', kat: 'Personel', ikon: 'kamera', tek: true, w: 0.7,
  kim: { p: {} },
  metin: 'Kamera kayıt sunucusunun erişim günlüğünde bir satır: dün gece 02:14’te İKM {p}’in hesabıyla arama odası kamerasının arşivi açılmış, harici bir belleğe 3,2 GB veri aktarılmış. Arama odasında kamera bulunması zaten tartışmalıydı. Aynı hafta başka bir ilde benzer bir iddiayla yargılanan bir memur haberlere çıktı.',
  sec: [
    { t: 'Sunucuyu ve belleği delil olarak koru: imaj al, hash’le; Başsavcılığa suç duyurusu, tedbiren görevden uzaklaştırma', min: 4, tip: 'kural', ep: 1, txt: 'Bilgi işlem uzmanı sunucunun ve belleğin imajını aldı; SHA-256 değerleri tutanağa geçti. Görüntülerin başkalarına iletilip iletilmediği soruşturuluyor. {p} hakkında TCK 134 ve 137 kapsamında suç duyurusunda bulunuldu ve tedbiren görevden uzaklaştırıldı.', ef: { hukuk: 5, sicil: 4, pm: -2, pAyril: true } },
    { t: 'Kontrol merkezi sorumlusuna ve amirine hemen yazılı bildir', min: 1, tip: 'kural', txt: 'Bildirim saatiyle kayda geçti. Günlükler silinmeden korumaya alındı.', ef: { hukuk: 2, sicil: 2 } },
    { t: 'Arama odasındaki kamerayı kaldır; aramaları aynı cinsiyetten iki personelle ve tutanakla yap', min: 5, tip: 'kural', txt: 'Kamera söküldü; arama usulü yazılı talimata bağlandı. Kayıt sistemine erişim artık iki kişilik onayla.', ef: { hukuk: 3, guv: 1 } },
    { t: 'Personeli çağır, dosyaları önünde sildirip konuyu kapat', min: 2, tip: 'yoz', txt: 'Silme işlemi de günlüğe düştü. Delil karartma şüphesi artık sizi de kapsıyor.', ef: { hukuk: -10, sicil: -10 } }
  ], mev: 'TCK 134: Özel hayatın gizliliğini ihlal; TCK 137: kamu görevlisinin görevinin sağladığı kolaylıkla işlemesi cezayı artırır. 6698 s. KVKK md. 12: veri güvenliği. Günlükler silinmeden önce imajı alınarak korunmalıdır (CMK 134).' },

{ id: 'gundem_islak_mektup', gundem: 'ziyaretci', bas: 'Kokulu Mektup', kat: 'Güvenlik', ikon: 'belge', cd: 10, w: 1.3,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'] } },
  metin: 'Mektup dağıtımında {m}’e gelen zarftan kalın, hafif nemli ve keskin kokulu bir A4 kağıdı çıktı; üzerinde çocuk eliyle çizilmiş bir ev resmi var. Son aylarda kağıda emdirilmiş sentetik uyuşturucuyla cezaevine girmeye çalışanların yakalandığı haberler çıkıyor.',
  sec: [
    { t: 'Kağıdı eldivenle al, delil poşetine koy; tutanakla kriminal incelemeye gönder; hükümlüye fotokopisini ver', min: 1, tip: 'kural', txt: 'Kriminal laboratuvar kağıtta sentetik kannabinoid tespit etti. {m.kisa} resmin fotokopisini aldı; gönderen hakkında soruşturma başladı.', ef: { yakalama: 1, kac: -3, hukuk: 2, rel: { m: [-3, 2] } } },
    { t: 'Bütün mektuplarda aslı yerine renkli fotokopi verilsin', min: 5, tip: 'sert', txt: 'Kaçak girişi azaldı; bazı aileler el yazısının dokusunun kaybolmasından şikayetçi.', ef: { kacHepsi: -3, hukuk: -1 } },
    { t: 'Kağıdı hükümlüye ver; resim sadece resim', min: 1, tip: 'uzlas', txt: 'O gece koğuşta bir kişi madde krizine girdi.', ef: { kac: 4, rel: { m: [4, -3] } }, fn: function (S, c) { S.planli.push({ id: 'bonzai', gun: S.gun + 1, blok: c.blok }); } },
    { t: 'Kağıdı yırtıp çöpe at', min: 1, tip: 'sert', txt: 'Delil yok edildi; ne içerik ne gönderen tespit edilebildi.', ef: { hukuk: -3 } }
  ], mev: 'TCK 297 ve 188; 5275 s. K. md. 68: Haberleşme denetlenebilir. Delil niteliğindeki eşya tutanakla muhafaza edilir ve incelemeye gönderilir; haberleşmenin içeriği hükümlüye ulaştırılabilir.' },

{ id: 'gundem_ozluk', gundem: 'ikmOzluk', bas: 'Yıpranma Payı Dilekçesi', kat: 'Personel', ikon: 'ekip', cd: 20, w: 1.1,
  metin: 'Vardiya odasında bir dilekçe dolaşıyor: infaz ve koruma memurlarının yıllık 90 günlük fiili hizmet zammının 180 güne çıkarılması ve Güvenlik Hizmetleri Sınıfına geçiş. 13. Yargı Paketi’nde bir düzenleme olacağı konuşuluyor ama resmi açıklama yok. Ekip “bizi kimse duymuyor” diyor.',
  sec: [
    { t: 'Dilekçeyi imzala, ekibin yanında dur', min: 1, tip: 'uzlas', txt: 'İmzanız listede. Çay ocağında “bizden biri” diyorlar.', ef: { pm: 2, personelMoral: 3 } },
    { t: 'Ekibin taleplerini ve fazla mesai tablolarını CTE’ye resmi görüş olarak yaz', min: 4, tip: 'kural', txt: 'Görüş yazısı gönderildi; ekip yazının bir örneğini panoya astı.', ef: { pm: 6, personelMoral: 4 } },
    { t: 'Kurum içinde yapılabileni yap: dinlenme odası, servis saatleri, nöbet sonrası izin', min: 5, tip: 'uzlas', bedel: 25000, txt: 'Dinlenme odası yenilendi, nöbet çıkışına servis kondu.', ef: { pm: 8, personelYor: -5 } },
    { t: 'Bu konular Meclis’in işi; işimize bakalım', min: 2, tip: 'sert', txt: 'Ekip sustu; ertesi gün iki rapor geldi.', ef: { pm: -5, personelMoral: -4 } }
  ], mev: '5510 s. K. md. 40: Ceza infaz kurumlarında fiilen görev yapan personel için fiili hizmet süresi zammı uygulanır; oran ve hizmet sınıfı kanunla değiştirilebilir.' },

{ id: 'gundem_bicak', gundem: 'bicak', ozel: true, bas: 'Çantada Sustalı', kat: 'Güvenlik', ikon: 'kilit',
  metin: 'Bugün 1 Aralık; Kabahatler Kanunu’nun çocuklara bıçak satışını ve çocukların bıçak taşımasını yasaklayan hükmü yürürlüğe girdi. Görüş girişinde X-ray, babasını ziyarete gelen 16 yaşındaki bir gencin çantasında sustalı bir çakı gösterdi. Annesi “haberimiz yoktu” diyor.',
  sec: [
    { t: 'Çakıyı tutanakla emanete al; kolluğa ve ebeveyne bilgi ver, görüşü yaptır', min: 1, tip: 'kural', txt: 'Çakı emanete alındı, kolluk bilgilendirildi; görüş olaysız yapıldı. Çocuğun durumu kolluk ve sosyal hizmetlerce değerlendirilecek.', ef: { hukuk: 2, guv: 1 } },
    { t: 'Görüşü iptal et, aileyi kapıdan çevir', min: 1, tip: 'sert', txt: 'Baba görüşü kaçırdı; koğuşta öfkeli.', ef: { hukuk: -2, ger: 2 } },
    { t: 'Çakıyı geri ver, uyar', min: 1, tip: 'uzlas', txt: 'Çakı çantaya döndü. Kayıt yok.', ef: { guv: -2, hukuk: -1 } }
  ], mev: '7593 s. Kanunla eklenen Kabahatler Kanunu 43/C 1 Aralık 2026’da yürürlüğe girer. Kuruma silah niteliğindeki kesici aletlerin sokulması ayrıca TCK 297 kapsamında suçtur.' },

{ id: 'gundem_cocuk', gundem: 'k7593', bas: 'Kabulde On Yedi Yaş', kat: 'Hukuk', ikon: 'kisi', cd: 20, w: 0.7,
  metin: 'Gece getirilen tutuklunun yakalama tutanağında yaşı 18 yazılmış; ama UYAP’taki nüfus kaydına göre doğum yılı 2009, yani 17 yaşında. Kendisi korkudan “18’im” diyor. Kabul memuru “sabah bakarız” diyerek onu yetişkin tutuklularla gözlem odasına koymak üzere.',
  sec: [
    { t: 'Durdur: kaydı doğrula, Başsavcılığa bildir, çocuk kapalı ceza infaz kurumuna sevkini sağla', min: 1, tip: 'kural', txt: 'Kayıt doğrulandı; çocuk gece yarısı çocuk kapalı ceza infaz kurumuna sevk edildi. Kabul memuruna usul hatırlatıldı.', ef: { hukuk: 4, sicil: 3 } },
    { t: 'Sabaha kadar tek kişilik odada, gözetim altında tut; sabah sevk et', min: 2, tip: 'uzlas', txt: 'Gece yetişkinlerden ayrı geçti; sabah sevk edildi.', ef: { hukuk: 2 } },
    { t: 'Tutanakta 18 yazıyor; yetişkin koğuşuna yerleştir', min: 1, tip: 'sert', txt: 'İki gün sonra avukatının başvurusuyla durum ortaya çıktı; bir çocuğun yetişkinlerle tutulması soruşturma konusu oldu.', ef: { hukuk: -8, sicil: -5 } }
  ], mev: 'Çocuklar yetişkinlerden ayrı tutulur (BM Çocuk Hakları Sözleşmesi md. 37/c). 7593 s. Kanun: çocuk hükümlülerin infazına kural olarak çocuk kapalı ceza infaz kurumunda başlanır.' },

{ id: 'gundem_yeni_kurum', gundem: 'yeniCezaevi', bas: 'Yeni Kampüs İçin Nakil Listesi', kat: 'Kurum', ikon: 'belge', tek: true, rmin: 4, gunMin: 15, w: 0.6,
  metin: 'Oyun senaryosu: CTE, inşası süren yeni kurumlardan birinin erken devreye alınacağını bildirdi ve kurumunuzdan 30 düşük riskli hükümlünün nakil listesini istedi. Gerçek gündemde 11 yeni cezaevi projesinin 2027 sonuna kadar tamamlanması öngörülüyor.',
  sec: [
    { t: 'Risk puanı düşük ve ailesi o ile yakın olanları seç; listeyi gerekçeli hazırla', min: 4, tip: 'kural', txt: 'Liste kabul edildi; 30 hükümlü yeni kuruma nakledildi.', ef: { mevcutB: { A: -20, B: -10 }, hukuk: 2, gerHepsi: -2 } },
    { t: 'Listeyi hükümlülerin rızasını alarak hazırla', min: 4, tip: 'uzlas', txt: 'Gönüllüler önceliklendirildi; 23 kişi nakledildi.', ef: { mevcutB: { A: -15, B: -8 }, hukuk: 3, islah: 1 } },
    { t: 'Sorun çıkaranları listeye yaz', min: 4, tip: 'sert', txt: 'CTE listeyi “düşük risk” ölçütüne uymadığı için kısmen geri çevirdi; yarısı nakledildi.', ef: { mevcutB: { A: -10, B: -5 }, hukuk: -4, gerHepsi: -1 } }
  ], mev: 'Nakillerde bireysel değerlendirme ve aile bağlarının korunması esastır.' }
];
G.forEach(function (e) { SV.OLAYLAR.push(e); SV.OLAY_MAP[e.id] = e; });
if (SV.OLAY_MAP.af) SV.OLAY_MAP.af.w = 0.4;

/* ---------- gündem günleri: haberin tarihinde ilgili olay ---------- */
SV.KANCA.gunBasi.push(function (s) {
  SV.GUNDEM.forEach(function (g) {
    if (g.gun !== s.gun || !g.olay) return;
    var id = g.olay, ev = SV.OLAY_MAP[id];
    if (g.olayAlt && ev && ev.rmin && SV.rutbe() < ev.rmin) id = g.olayAlt;
    ev = SV.OLAY_MAP[id];
    if (!ev || s.cd[id] !== undefined) return;
    if (ev.rmin && SV.rutbe() < ev.rmin) return;
    if (ev.rmax && SV.rutbe() > ev.rmax) return;
    if (ev.blk && !ev.blk.some(SV.kapsamda)) return;
    s.cd[id] = s.gun;
    s.kuyruk.unshift({ id: id });
  });
});
/* kadro talebi: 2026 alımı sonrası biraz daha olası */
var kadro = SV.EYLEM_MAP.kadro, kadroEski = kadro.calis;
kadro.calis = function () { var r = kadroEski(); var t = S().talepler.filter(function (x) { return x.tur === 'kadro'; })[0]; if (t && !r.iptal) t.p = Math.min(0.9, t.p + 0.08); return r; };
})();
