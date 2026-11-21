/* Sayım Vakti — olaylar ve kriz masaları */
(function () {
'use strict';
var SV = window.SV;
function blokGrupRel(c, v) { var o = {}; if (c.b) o[c.b.grup] = v; return o; }

SV.OLAYLAR = [
/* ===================== ADLİ / TUTUKLU ===================== */
{ id: 'kavga', bas: 'Havalandırmada Kavga', kat: 'Disiplin', ikon: 'alarm', blk: ['A', 'B', 'C'], cd: 3, w: 4,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], tercih: 'Saldırgan', hucreDegil: true }, m2: { ayniBlok: true, hucreDegil: true } },
  metin: 'Saat {saat}. {blok} havalandırmasında bağırışlar yükseliyor. {m} ile {m2} kantin borcu yüzünden yakalarına yapışmış; etraflarında halka olan kalabalık tezahürat yapıyor. Birinin elinde kırık bir plastik çatal parlıyor.',
  sec: [
    { t: 'Araya gir, ikisini ayır', min: 1, tip: 'sert', p: function (S, c) { return 0.45 + c.m.saygi / 250 + Math.min(c.kap, 1.2) / 6; },
      ok: { txt: 'Sesinizi yükseltip araya giriyorsunuz. Kalabalık geri çekiliyor; ikisi de koğuşa alınıyor. Kimse ciddi yaralanmadı ve herkes kimin sözünün geçtiğini gördü.', ef: { duz: 4, ger: -6, rel: { m: [0, 8], m2: [0, 6] }, sicil: 2, disiplin: { m: 'kavga' } } },
      no: { txt: 'Ayırmaya çalışırken bir dirsek de size geliyor. Destek ekip gelene kadar {m2} yaralandı ve revire sevk edildi.', ef: { duz: -3, ger: 5, pm: -3, saglik: { m2: -25 }, disiplin: { m: 'kavga', m2: 'kavga' } } } },
    { t: 'Düdük çal, telsizle destek iste, alanı boşalt', min: 1, tip: 'kural', txt: 'Telsizden “havalandırmada arbede” anonsu geçiyorsunuz. Üç dakikada ekip geliyor, havalandırma boşaltılıyor. Hafif sıyrıklar var; iki taraf hakkında olay tutanağı düzenlendi.', ef: { duz: 2, ger: -3, saglik: { m2: -8 }, disiplin: { m: 'kavga', m2: 'kavga' }, hukuk: 1 }, mev: 'Olay tutanakla tespit edilir; disiplin soruşturması tutanağa dayanır.' },
    { t: 'Taraflarla ayrı ayrı görüş, borcu araştır', min: 1, tip: 'uzlas', ep: 1, p: function (S, c) { return 0.5 + (c.m.guven + c.m2.guven) / 250; },
      ok: { txt: 'İkisini ayrı odalarda dinliyorsunuz. Borç koğuştaki kumar masasından çıkmış. Masayı kimin kurduğunu da öğrendiniz.', ef: { ger: -5, ist: 12, rel: { m: [6, 2], m2: [6, 2] }, disiplin: { m: 'kavga' } } },
      no: { txt: 'İkisi de birbirini suçluyor, kimse ağzını açmıyor. Koğuşta “memur arabuluculuk yapıyor” diye alay ediliyor.', ef: { ger: 2, rel: { m: [-2, -3], m2: [-2, -3] } } } },
    { t: 'Bloğa üç gün havalandırma kısıtlaması getir', min: 3, tip: 'sert', txt: 'Kısıtlama duyurulduğunda koğuşta homurtular başlıyor. Kavga etmeyenler de cezalandırıldığını düşünüyor.', ef: function (S, c) { return { duz: 3, ger: 7, hukuk: -3, relGrup: blokGrupRel(c, -3) }; }, mev: 'Toplu cezalandırma izlenimi veren tedbirler İzleme Kurulu raporlarında eleştirilir.' }
  ] },

{ id: 'bonzai', bas: 'Koğuşta Madde Krizi', kat: 'Sağlık', ikon: 'saglik', blk: ['A', 'B', 'C'], cd: 4, w: 3,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], tercih: 'Bağımlı' } },
  metin: 'Koğuştan çığlık: “Memur bey, çocuk kasılıyor!” {m} yatağında titriyor, gözleri kaymış, ağzından köpük geliyor. Ranzanın altında yarısı içilmiş sarma bir sigara var. Kokusu tanıdık: sentetik kannabinoid.',
  sec: [
    { t: 'Acil revir: tabibi çağır, sigarayı delil olarak muhafaza et', min: 1, tip: 'kural', txt: 'Dr. Nihat Arslan müdahale etti; {m.kisa} hastaneye sevk edildi ve kurtarıldı. Madde tutanakla muhafazaya alındı, Başsavcılığa bildirildi.', ef: { saglik: { m: -15 }, hukuk: 2, kac: -3, yakalama: 1, disiplin: { m: 'yasak' }, rel: { m: [6, 2] } }, mev: 'Kurum tabibi derhal bilgilendirilir; madde TCK 191 ve 297 kapsamında suç duyurusuna konu olur.' },
    { t: 'Revir, ardından SAMBA programına yönlendirme', min: 1, tip: 'uzlas', txt: '{m.kisa} revirde kendine geldi. Psikolog Elif Sezer ile ilk görüşme yapıldı; SAMBA listesine yazıldı. Koğuşta “cezalandırılmadı, tedaviye alındı” diye konuşuluyor.', ef: { saglik: { m: -10 }, rel: { m: [12, 0] }, islah: 1, ger: -2, iyiHal: { m: 2 } } },
    { t: 'Koğuşu hemen ara: malı kim soktu?', min: 1, tip: 'sert', ep: 1, txt: 'Sağlık ekibi {m.kisa} ile ilgilenirken siz koğuşu aradınız. İki paket daha çıktı; dağıtıcının izine ulaşıldı.', ef: { saglik: { m: -12 }, kac: -10, yakalama: 1, ger: 4, ist: 10, disiplin: { m: 'yasak' } } },
    { t: 'Yaygara yapma; kendine gelince uyar ve geç', min: 1, tip: 'uzlas', p: 0.55,
      ok: { txt: 'Bir saat sonra kendine geldi. Kimse bir şey duymadı ama koğuşta “bu memur görmezden geliyor” diye fısıldaşıyorlar.', ef: { kac: 4, rel: { m: [4, -6] }, duz: -2 } },
      no: { txt: 'Durumu ağırlaştı. Gece hastaneye kaldırıldı; geç müdahale soruşturma konusu oldu.', ef: { saglik: { m: -35 }, hukuk: -6, sicil: -5 } } }
  ] },

{ id: 'intihar', bas: 'Veda Mektubu', kat: 'Sağlık', ikon: 'kisi', cd: 6,
  w: function (S) { return S.mahkumlar.some(function (m) { return m.aktif && m.ozellik.indexOf('İntihar Riski') >= 0 && m.ruh < 45 && SV.kapsamda(m.blok); }) ? 3 : 0.4; },
  kim: { m: { oz: 'İntihar Riski' } },
  metin: '{m} sabah eşyalarını koğuş arkadaşlarına dağıtmış. Yastığının altından annesine yazılmış katlanmış bir mektup çıkıyor: “Beni affet, ben artık yoruldum.” Kendisi lavabonun başında, sessiz.',
  sec: [
    { t: 'Yanına otur, konuş; psikoloğu çağırt', min: 1, tip: 'uzlas', p: function (S, c) { return 0.5 + c.m.guven / 150; },
      ok: { txt: 'Uzun süre konuştunuz. Sonunda ağladı ve psikologla görüşmeyi kabul etti. Risk değerlendirmesi yapıldı, gözlem odasına alındı.', ef: { ruh: { m: 25 }, rel: { m: [15, 4] }, islah: 1, sicil: 2 } },
      no: { txt: 'Sizinle konuşmadı ama psikoloğu da reddetmedi. Kamera gözetimli odaya alındı.', ef: { ruh: { m: 10 }, rel: { m: [4, 0] } } } },
    { t: 'Kamera gözetimli odaya al, kesici eşyaları topla', min: 1, tip: 'kural', txt: 'Kemer, ayakkabı bağcığı ve jilet toplandı; 24 saat kamera takibine alındı. Hayati risk bertaraf edildi ama kendini bir kez daha yalnız hissediyor.', ef: { ruh: { m: 5 }, hukuk: 2, rel: { m: [-2, 3] } }, mev: 'Kurumun yaşam hakkını koruma yükümlülüğü vardır (AY md. 17, AİHS md. 2).' },
    { t: 'Ailesine ulaş, ek telefon görüşmesi ayarla', min: 3, tip: 'uzlas', ep: 1, txt: 'Sosyal çalışmacı Burak Tunç ailesine ulaştı. Annesiyle on beş dakika konuştu. Telefonu kapattığında ilk kez gülümsedi.', ef: { ruh: { m: 35 }, rel: { m: [10, 2] }, ozSil: { m: 'İntihar Riski' }, islah: 2 } },
    { t: 'Abartıyor, dikkat çekmek istiyor; geç', min: 1, tip: 'sert', p: 0.55,
      ok: { txt: 'Gün sakin geçti. Şimdilik.', ef: { ruh: { m: -10 }, rel: { m: [-8, 0] } } },
      no: { txt: 'Gece banyoda çarşafla kendini asmaya çalıştı. Koğuş arkadaşları son anda fark etti. Olay Başsavcılığa intikal etti; ihmal iddiasıyla soruşturma açıldı.', ef: { saglik: { m: -40 }, hukuk: -10, sicil: -8, ger: 6 } } }
  ] },

{ id: 'harac', bas: 'Koğuşta Haraç Düzeni', kat: 'İlişki', ikon: 'para', blk: ['A', 'B'], cd: 6, w: 2,
  kim: { m: { grup: ['adli', 'tutuklu'], lider: true }, m2: { ayniBlok: true, kosul: function (m) { return !m.lider; } } },
  metin: '{m2} sizi koridorda yakalıyor, sesi titriyor: “Kantin kartımdaki parayı her hafta {m.kisa}’in adamlarına aktarıyorum. Vermezsem yatağımı yakacaklarmış.” Göz ucuyla etrafı kolluyor.',
  sec: [
    { t: '{m.kisa} ile baş başa konuş, sınırı çiz', min: 1, tip: 'uzlas', p: function (S, c) { return 0.35 + c.m.saygi / 150 + c.m.guven / 250; },
      ok: { txt: '{m.kisa} sizi dinledi, sonra güldü: “Çocuk yanlış anlamış amirim.” Ama ertesi gün para trafiği kesildi. İkiniz de neyin konuşulduğunu biliyorsunuz.', ef: { ger: -4, rel: { m: [2, 8], m2: [12, 0] }, duz: 3 } },
      no: { txt: '{m.kisa} her şeyi inkar etti. Akşam {m2.kisa}’in yatağında “muhbir” yazan bir not bulundu.', ef: { ger: 5, rel: { m: [-6, 0], m2: [-4, 0] }, ruh: { m2: -15 } } } },
    { t: '{m2.kisa}’i koruma koğuşuna aldır', min: 4, tip: 'kural', txt: '{m2.kisa} K Koğuşu’na alındı. Can güvenliği sağlandı; koğuşta “ağanın düzeni bozuldu” diye homurtular var.', ef: { tasi: { m2: 'K' }, hukuk: 2, rel: { m2: [12, 0], m: [-5, 0] }, ger: 2 } },
    { t: 'Tutanak tut, kantin kartı hareketlerini idareye bildir', min: 1, tip: 'kural', txt: 'Kantin kartı dökümleri incelendi; dört mahkumdan aynı karta düzenli aktarım yapıldığı belgelendi. {m.kisa} hakkında disiplin dosyası açıldı.', ef: { disiplin: { m: 'yasak' }, hukuk: 2, rel: { m: [-10, 4], m2: [8, 0] }, ger: 3, ist: 8 } },
    { t: 'Mahkumlar arası mesele, karışma', min: 1, tip: 'sert', txt: '{m2.kisa} başını eğip gitti. İki gün sonra kolunda morluklarla revire geldi.', ef: { saglik: { m2: -20 }, ruh: { m2: -20 }, rel: { m2: [-15, 0], m: [4, -4] }, hukuk: -3 } }
  ] },

{ id: 'cenaze', bas: 'Acı Haber', kat: 'İlişki', ikon: 'kisi', cd: 7, w: 1.5,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize', 'koruma'], hucreDegil: true } },
  metin: 'Sosyal servis bildirdi: {m}’in babası bu sabah vefat etmiş. Cenaze yarın öğlen, 200 kilometre uzaktaki köyde. {m.kisa} haberi henüz bilmiyor.',
  sec: [
    { t: 'Haberi kendin, özenle ver; mazeret izni dilekçesini hazırlat', min: 1, tip: 'uzlas', txt: 'Haberi bir odada, sakin bir sesle verdiniz. Uzun süre sustu. Mazeret izni dilekçesi idareye ulaştırıldı.', ef: { rel: { m: [14, 4] }, ruh: { m: -15 } } },
    { t: 'Mazeret iznini Başsavcılık onayıyla, jandarma refakatinde kullandır', min: 3, tip: 'kural', ep: 1, txt: 'İzin onaylandı. {m.kisa} cenazeye jandarma refakatinde katıldı ve aynı gün kuruma döndü. Döndüğünde size başıyla selam verdi.', ef: { rel: { m: [18, 6] }, ruh: { m: 10 }, hukuk: 3, islah: 1, iyiHal: { m: 4 } }, mev: '5275 s. K. md. 95: Mazeret izni; güvenlik riskine göre gözetim altında kullandırılabilir.' },
    { t: 'Güvenlik riski var; sadece telefonla görüşme ayarla', min: 1, tip: 'sert', txt: 'Ailesiyle on dakika telefonda konuştu. Cenazeye gidemeyeceğini öğrenince duvarı yumrukladı.', ef: { rel: { m: [2, 0] }, ruh: { m: -20 }, ger: 2 } },
    { t: 'Mesai bitmek üzere, yarına bırak', min: 1, tip: 'kural', txt: 'Haberi ertesi gün koğuştaki bir mahkumdan öğrendi. Cenaze kaçırıldı. Koğuş idareye öfkeli.', ef: { rel: { m: [-25, -5] }, ruh: { m: -30 }, ger: 6, hukuk: -3 } }
  ] },

{ id: 'kapi_vurma', bas: 'Kapı Vurma Eylemi', kat: 'Disiplin', ikon: 'alarm', blk: ['A', 'B', 'C', 'D'], cd: 5,
  w: function (S) { return S.pol.kantin === 'yuksek' ? 4 : 1.5; },
  metin: '{blok}’ta onlarca koğuştan aynı anda demir kapılara vuruluyor. Sloganlar: “Sıcak su! Fiyatlar!” Kazan dairesindeki arıza üç gündür giderilmedi, kantin fiyatları da yeni zamlandı.',
  sec: [
    { t: 'Koğuş temsilcileriyle görüş, taleplerini yaz', min: 1, tip: 'uzlas', p: function (S) { return 0.55 + (S.k.hukuk - 50) / 200; },
      ok: { txt: 'Temsilciler taleplerini sıraladı. Tutanağa geçirip idareye ilettiniz. Kapılar sustu.', ef: { ger: -8, duz: 2, hukuk: 1 } },
      no: { txt: 'Temsilciler “söz değil, sıcak su” diyor. Eylem gece yarısına kadar sürdü.', ef: { ger: 3, duz: -3 } } },
    { t: 'Kazan arızası için acil teknik servis çağır', min: 3, tip: 'uzlas', bedel: 20000, txt: 'Teknik ekip akşamüstü arızayı giderdi. Sıcak su geldiğinde koğuşlardan alkış yükseldi.', ef: { ger: -12, duz: 4 } },
    { t: 'Kantin fiyatlarını eski haline döndür', min: 5, tip: 'uzlas', txt: 'Fiyat listesi geri çekildi. Kantin geliri düştü ama blok sakinleşti.', ef: { gerHepsi: -4, pol: { kantin: 'standart' } } },
    { t: 'Eylemi yapanlar hakkında toplu tutanak tut', min: 1, tip: 'sert', txt: 'Kırk iki kişi hakkında tutanak tutuldu. Eylem durdu ama koğuşlarda öfke birikiyor.', ef: { duz: 4, ger: 6, hukuk: -2 } }
  ] },

{ id: 'sis', bas: 'Yatağın Altında Şiş', kat: 'Güvenlik', ikon: 'kilit', blk: ['A', 'B', 'C', 'E'], cd: 5, w: 2,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize', 'tehlikeli'], tercih: 'Saldırgan' } },
  metin: 'Koğuş turunda {m}’in ranzasının yay telleri arasında bir parıltı görüyorsunuz: ucu bilenmiş, sapı bantla sarılmış 20 santimlik bir demir. {m.kisa} sizi izliyor; koğuşun yarısı da.',
  sec: [
    { t: 'Koğuşun önünde el koy, tutanak tut', min: 1, tip: 'kural', txt: 'Şişi herkesin önünde poşetlediniz, tutanağı iki tanıkla imzalattınız. Disiplin dosyası açıldı.', ef: { kac: -5, yakalama: 1, disiplin: { m: 'yasak' }, rel: { m: [-8, 6] }, duz: 3 }, mev: 'Kesici alet bulundurmak disiplin suçudur; TCK 297 kapsamında suç duyurusu yapılır.' },
    { t: 'Sessizce al, {m.kisa} ile baş başa konuş: “Kime karşı?”', min: 1, tip: 'uzlas', p: function (S, c) { return 0.35 + c.m.guven / 120; },
      ok: { txt: '“Kendimi korumak için amirim. Yarın havalandırmada bana gelecekler.” Kim olduğunu da söyledi.', ef: { kac: -5, yakalama: 1, rel: { m: [10, 2] }, ist: 15, ger: -3 } },
      no: { txt: '“Benim değil.” Konuşmadı. Ama şiş artık sizde.', ef: { kac: -5, yakalama: 1, rel: { m: [-3, 3] } } } },
    { t: 'Bütün koğuşu ara', min: 2, tip: 'sert', ep: 1, txt: 'Koğuş boşaltıldı. Üç şiş daha ve bir miktar madde çıktı. Herkes tedirgin.', ef: { kac: -14, yakalama: 1, ger: 5, disiplin: { m: 'yasak' }, ist: 6 } }
  ] },

{ id: 'yeni_gelen', bas: 'İlk Kez Gelen Genç', kat: 'İlişki', ikon: 'kisi', blk: ['A', 'B'], cd: 6, w: 1.5,
  metin: 'Kabul biriminden yeni bir hükümlü geldi: 18 yaşında, trafik kazasında taksirle ölüme sebebiyet vermekten 4 yıl almış. Titriyor. {blok}’ta onu yerleştirecek tek boş ranza, sabıkalıların koğuşunda.',
  sec: [
    { t: 'Önce kabul ve gözlem odasında tut, RİD değerlendirmesi yapılsın', min: 1, tip: 'kural', txt: 'Psikososyal servis risk ve ihtiyaç değerlendirmesini yaptı. Üç gün sonra daha sakin bir koğuşa yerleştirildi.', ef: { hukuk: 2, islah: 1, ger: -1 }, mev: 'Hükümlüler gözlem ve sınıflandırma sonucuna göre yerleştirilir.' },
    { t: 'Koğuş temsilcisine emanet et: “Gözün üstünde olsun”', min: 1, tip: 'uzlas', p: 0.6,
      ok: { txt: 'Temsilci çocuğu kanatları altına aldı. Ama artık ona bir “borcu” var.', ef: { ger: -2, duz: 1 } },
      no: { txt: 'İkinci gece çocuğun kantin kartı “ödünç” alındı, ayakkabıları kayboldu. Sabah ağlayarak size geldi.', ef: { ger: 3, hukuk: -2 } } },
    { t: 'Boş ranza neredeyse oraya; kapasite belli', min: 1, tip: 'sert', txt: 'Kalabalık koğuşta ilk gece kavga çıktı. Çocuk revirde.', ef: { ger: 4, hukuk: -3, duz: -2 } }
  ] },

{ id: 'kumar', bas: 'Okey Masasında Borç', kat: 'Disiplin', ikon: 'para', blk: ['A', 'B', 'C'], cd: 5, w: 2,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], tercih: 'Kumarbaz' } },
  metin: '{m}, kantin kartlarıyla dönen bir kumar masasının borçlusu. Borç 4.000 lirayı geçmiş; alacaklılar “ya ailen öder ya sen” demiş. {m.kisa} size gelmedi ama yüzü her şeyi anlatıyor.',
  sec: [
    { t: 'Masayı dağıt, kartları ve fişleri topla', min: 1, tip: 'sert', txt: 'Masa dağıtıldı; fiş yerine kullanılan sigara paketleri ve kantin kartı listeleri toplandı. Disiplin dosyası açıldı.', ef: { disiplin: { m: 'kumar' }, ger: 3, duz: 3, kac: -3, rel: { m: [-3, 3] } } },
    { t: '{m.kisa} ile konuş, sosyal servise yönlendir', min: 1, tip: 'uzlas', txt: 'Sosyal çalışmacı ailesiyle görüştü. Borcun büyük kısmının “faiz” olduğu ortaya çıktı.', ef: { ruh: { m: 10 }, rel: { m: [10, 0] }, ist: 8, islah: 1 } },
    { t: 'Bu düzeni kimin kurduğunu araştır', min: 1, tip: 'kural', ep: 1, txt: 'Para izi bloktaki örgütlü bir gruba çıkıyor. Dosyayı istihbarat notu olarak amirinize ilettiniz.', ef: { ist: 15, plot: { rusvet: -5 } } }
  ] },

{ id: 'atolye_talep', bas: 'Çalışmak İstiyorum', kat: 'Islah', ikon: 'anahtar', blk: ['A', 'B', 'K', 'C'], cd: 6, w: 1.5,
  kim: { m: { grup: ['adli', 'koruma', 'organize'], kosul: function (m) { return m.iyiHal >= 55 && !m.lider; } } },
  metin: '{m} her sabah sayımda aynı cümleyi kuruyor: “Atölyede yer açılırsa beni yazın. Boş durursam kafayı yiyeceğim. Çocuklarıma da bir şey göndermek istiyorum.”',
  sec: [
    { t: 'Talebini dilekçeyle idareye ilet, olumlu görüş yaz', min: 1, tip: 'kural', txt: 'Dilekçe ve olumlu görüşünüz idareye ulaştı.', ef: { rel: { m: [8, 2] }, iyiHal: { m: 4 } } },
    { t: 'İş yurdunda çalıştırılmasını onayla', min: 3, tip: 'uzlas', txt: function (S) { return S.don.atolye ? '{m.kisa} marangoz atölyesine yerleştirildi. İlk haftalığını eşine gönderdi.' : 'Atölye kapasitesi dar ama temizlik ekibine alındı. Gün sonunda yüzü gülüyordu.'; }, ef: { rel: { m: [12, 3] }, iyiHal: { m: 8 }, ruh: { m: 15 }, islah: 2 } },
    { t: 'Önce disiplin sicilini temiz tutsun, sonra bakarız', min: 1, tip: 'sert', txt: 'Başını salladı ama hevesi kaçtı.', ef: { rel: { m: [-4, 2] }, ruh: { m: -6 } } }
  ] },

{ id: 'diploma', bas: 'Açık Öğretim Sınavı', kat: 'Islah', ikon: 'kitap', cd: 8,
  w: function (S) { return S.programlar.some(function (p) { return p.id === 'egitim'; }) || S.don.kutuphane ? 2.5 : 0.8; },
  kim: { m: { grup: ['adli', 'tutuklu', 'koruma', 'teror'], kosul: function (m) { return m.iyiHal >= 50; } } },
  metin: '{m} elinde bir zarfla koşarak geliyor: Açık Öğretim Lisesi son dönem sınavlarını vermiş, lise diploması alacak. “Size göstermek istedim” diyor.',
  sec: [
    { t: 'Tebrik et, koğuş panosuna as', min: 1, tip: 'uzlas', txt: 'Belge koğuş panosuna asıldı. İki genç mahkum aynı gün kayıt yaptırmak için dilekçe yazdı.', ef: { rel: { m: [12, 4] }, islah: 2, ger: -2, iyiHal: { m: 5 } } },
    { t: 'İyi hal değerlendirmesine işle, Kurul’a bildir', min: 3, tip: 'kural', txt: 'Belge dosyasına işlendi. İdare ve Gözlem Kurulu’nun bir sonraki toplantısında dikkate alınacak.', ef: { rel: { m: [8, 6] }, iyiHal: { m: 10 }, islah: 1, hukuk: 1 } },
    { t: 'Kütüphanede küçük bir tören düzenle', min: 4, tip: 'uzlas', bedel: 5000, txt: 'Çay ve kurabiyeyle mini bir tören yapıldı. Öğretmen Ayşe Kaya’nın konuşmasında salonda ağlayanlar vardı.', ef: { rel: { m: [15, 6] }, islah: 4, gerHepsi: -2, pm: 2 } }
  ] },

{ id: 'segbis', bas: 'Duruşmaya Gitmek İstiyor', kat: 'Hukuk', ikon: 'terazi', blk: ['B'], cd: 5, w: 2.5,
  kim: { m: { grup: ['tutuklu'] } },
  metin: '{m} yarın duruşmaya SEGBİS ile bağlanacak. Ama ısrarcı: “Hakimin yüzünü görmek, kendimi anlatmak istiyorum. Ekrandan kimse beni dinlemiyor. Avukatım da dilekçe verdi.”',
  sec: [
    { t: 'Fiziki katılım talebini mahkemeye ilet, jandarma sevkini planla', min: 3, tip: 'uzlas', ep: 1, txt: 'Mahkeme talebi kabul etti, jandarma sevki planlandı. {m.kisa} gece ilk kez deliksiz uyudu.', ef: { rel: { m: [12, 2] }, ruh: { m: 15 }, hukuk: 2, ger: -2 }, mev: 'SEGBİS ile katılım kararı mahkemenindir; kurum talebi iletmekle yükümlüdür.' },
    { t: 'Kararın mahkemede olduğunu açıkla, dilekçenin iletildiğini göster', min: 1, tip: 'kural', txt: 'Dilekçenin UYAP’tan mahkemeye ulaştığını gösterdiniz. Tam ikna olmadı ama sakinleşti.', ef: { rel: { m: [4, 4] }, hukuk: 1 } },
    { t: '“Herkes SEGBİS’le bağlanıyor, sen de bağlanacaksın”', min: 1, tip: 'sert', txt: 'Odasına döndü ve kimseyle konuşmadı. Ertesi gün avukatı idareye şikayet yazısı bıraktı.', ef: { rel: { m: [-8, 0] }, ruh: { m: -12 }, hukuk: -2 } }
  ] },

{ id: 'tahliye_gece', bas: 'Gece Yarısı Tahliye Müzekkeresi', kat: 'Hukuk', ikon: 'belge', blk: ['B', 'A'], cd: 7, w: 1.5,
  kim: { m: { grup: ['tutuklu', 'adli'], kosul: function (m) { return !m.lider; } } },
  metin: 'Saat 23:40. UYAP’a {m} için tahliye müzekkeresi düştü. Nöbetçi idare memuru kurumda değil; kayıt işlemleri sabah sekizde başlıyor. {m.kisa} uyuyor; ailesi kapıda bekliyor olabilir.',
  sec: [
    { t: 'Nöbetçi idareyi çağır, tahliyeyi hemen yap', min: 3, tip: 'kural', txt: 'Kimlik tespiti, emanet eşya iadesi ve imzalar 01:15’te tamamlandı. {m.kisa} kapıdan çıkarken dönüp size teşekkür etti.', ef: { hukuk: 4, sicil: 2, cikar: { m: 'Tahliye edildi' }, pm: -1 }, mev: 'Tahliye müzekkeresi geldiğinde tahliye gecikmeksizin yapılır; gecikme kişi özgürlüğü ihlalidir (AY md. 19, AİHS md. 5).' },
    { t: 'Amirini ara, idare memurunu kuruma çağırt', min: 1, tip: 'kural', txt: 'İdare memuru telefonla kuruma çağrıldı. Tahliye 02:00’de yapıldı.', ef: { hukuk: 3, sicil: 1, cikar: { m: 'Tahliye edildi' } } },
    { t: 'Sabah mesaisinde işlem yapılsın', min: 1, tip: 'sert', txt: 'Tahliye sabah 09:30’da yapıldı. Avukat hukuka aykırı tutulma gerekçesiyle Başsavcılığa ve infaz hakimliğine başvurdu.', ef: { hukuk: -7, sicil: -4, cikar: { m: 'Tahliye edildi (gecikmeli)' } } }
  ] },

{ id: 'avukat', bas: 'Avukat Görüşü ve Dosya', kat: 'Hukuk', ikon: 'terazi', blk: ['A', 'B', 'C'], cd: 5, w: 2,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'] } },
  metin: '{m}’in avukatı görüş kabininde. Yanında kalın bir dosya ve bir flaş bellek var: “İddianamedeki dijital delilleri müvekkilimle birlikte incelememiz gerekiyor.” Nöbetçi memur belleği almak istiyor.',
  sec: [
    { t: 'Görüşmeyi yaptır; dosya incelenmez, bellek için idarenin çevrimdışı bilgisayarını tahsis et', min: 3, tip: 'kural', txt: 'Belleğin içeriği internet bağlantısı olmayan kurum bilgisayarında, avukatın gözetiminde açıldı. Görüşme kesintisiz yapıldı.', ef: { hukuk: 3, rel: { m: [6, 4] } }, mev: '5275 s. K. md. 59: Avukatla görüşme ve savunmaya ilişkin belgeler kural olarak denetlenemez.' },
    { t: 'Belleği al, içeriği kontrol edilmeden görüşme başlamasın', min: 1, tip: 'sert', txt: 'Avukat tutanak tutturdu; infaz hakimliğine şikayet edeceğini söyledi. Görüşme bir saat gecikti.', ef: { hukuk: -5, rel: { m: [-8, 0] }, guv: 1 } },
    { t: 'Avukatla mahkumu kabinde yalnız bırak, bellek konusunu idareye not et', min: 1, tip: 'uzlas', txt: 'Görüşme yapıldı. Bellek meselesini idareye not ettiniz.', ef: { hukuk: 1, rel: { m: [3, 0] } } }
  ] },

/* ===================== ORGANİZE ===================== */
{ id: 'rusvet', bas: 'Bir Teklif', kat: 'Yolsuzluk', ikon: 'para', blk: ['C', 'A', 'B'], cd: 8, w: 2,
  kim: { m: { grup: ['organize', 'adli', 'tutuklu'], kosul: function (m) { return m.ozellik.indexOf('Varlıklı') >= 0 || m.ozellik.indexOf('Manipülatif') >= 0 || m.lider; } } },
  metin: '{m}, sohbetin ortasında sesini alçaltıyor: “Senin maaşın belli. Çocuğun üniversiteye hazırlanıyor, değil mi? Haftada bir küçük bir paket. Kimse bilmez. Kapının önüne bir zarf bırakılır, o kadar.”',
  sec: [
    { t: 'Reddet, olay tutanağı tut ve amirine bildir', min: 1, tip: 'kural', txt: 'Teklifi reddettiniz ve tutanağa geçirdiniz. Başsavcılığa suç duyurusu yapıldı. {m.kisa} gülümsedi: “Yanlış anladın.”', ef: { sicil: 4, hukuk: 3, rel: { m: [-12, 10] }, disiplin: { m: 'saygisizlik' }, plot: { rusvet: -10 } }, mev: 'TCK 252: Rüşvet teklifi de suçtur. Personelin bildirim yükümlülüğü vardır.' },
    { t: 'Kabul eder gibi yap; Başsavcılıkla kontrollü teslim planla', min: 5, tip: 'sert', ep: 1, p: 0.7,
      ok: { txt: 'Zarf, Başsavcılık talimatıyla kayıt altına alınarak teslim alındı. Para izi dışarıdaki bir paravan şirkete çıktı. İçerideki ağ çöktü.', ef: { sicil: 8, hukuk: 3, plot: { rusvet: -60 }, bilgi: { rusvet: 2 }, rel: { m: [-20, 15] }, ist: 25 } },
      no: { txt: 'Zarfı getiren aracı son anda kokuyu aldı ve kayboldu. Plan boşa çıktı.', ef: { sicil: 1, ist: 8, rel: { m: [-10, 5] } } } },
    { t: 'Sessizce reddet, konuyu kapat', min: 1, tip: 'uzlas', txt: '“Bu konuşma hiç olmadı” dediniz. {m.kisa} omuz silkti. Ama kayıt da tutmadınız.', ef: { rel: { m: [0, 4] }, sicil: -1 } },
    { t: 'Kabul et', min: 1, tip: 'yoz', txt: 'Zarf ertesi gün kapınızdaydı. İçinde 20.000 lira. Artık onlara bir “iyilik” borçlusunuz ve bunu ikiniz de biliyorsunuz.', ef: { sicil: -12, kac: 15, rel: { m: [25, -20] }, plot: { rusvet: 20 }, bayrak: { rusvetAldi: true }, sonraki: { id: 'rusvet_bedel', gun: 3, ayni: true } } }
  ] },

{ id: 'rusvet_bedel', ozel: true, bas: 'İyiliğin Bedeli', kat: 'Yolsuzluk', ikon: 'para',
  metin: '{m} bu kez rica etmiyor: “Perşembe görüşünde bir paket gelecek. Sen nöbetteyken arama yapılmayacak. Anlaştık mı?” Arkasında iki adamı duruyor.',
  sec: [
    { t: 'Her şeyi itiraf et: Başsavcılığa git, aldığın parayı teslim et', min: 1, tip: 'kural', txt: 'İtiraf ettiniz. Etkin pişmanlık hükümleri değerlendirilecek; hakkınızda soruşturma açıldı. Ama ağ çöktü.', ef: { sicil: -15, hukuk: 4, plot: { rusvet: -60 }, bilgi: { rusvet: 2 }, rel: { m: [-30, 0] }, bayrak: { rusvetAldi: false } }, mev: 'TCK 254: Rüşvette etkin pişmanlık.' },
    { t: 'Paketin girmesine göz yum', min: 1, tip: 'yoz', p: 0.5,
      ok: { txt: 'Paket girdi. Kimse fark etmedi. Şimdilik.', ef: { kac: 25, sicil: -6, plot: { rusvet: 15 } } },
      no: { txt: 'Paket X-ray’de yakalandı. Kamera kaydında sizin aramayı atladığınız görüldü. Hakkınızda TCK 252 ve 297 kapsamında soruşturma başlatıldı.', ef: { sicil: -60 } } },
    { t: 'Reddet; tehdit edildiğini tutanağa geçir', min: 1, tip: 'sert', txt: 'Tehdidi tutanağa geçirdiniz. Ama aldığınız zarfın hesabını soran olursa ne diyeceksiniz?', ef: { sicil: -4, rel: { m: [-20, 5] }, ger: 4, disiplin: { m: 'saygisizlik' } } }
  ] },

{ id: 'cete_tehdit', bas: 'İki Çete, Bir Yemekhane', kat: 'Güvenlik', ikon: 'alarm', blk: ['C'], cd: 4,
  w: function (S) { return S.komplo.cete.aktif ? 3 : 1; },
  kim: { m: { grup: ['organize'], lider: true }, m2: { grup: ['organize'], rakip: true } },
  metin: 'Yemekhanede {m} ile {m2} karşı karşıya geçti. Kimse yumruk atmadı ama {m.kisa}’in “Havalandırmada görüşürüz” sözü salonda yankılandı. Adamları kaşıklarını bırakmadan bekliyor.',
  sec: [
    { t: 'Liderleri ayrı ayrı çağır, net bir uyarı yap', min: 1, tip: 'sert', p: function (S, c) { return 0.35 + (c.m.saygi + c.m2.saygi) / 300; },
      ok: { txt: 'İkisi de sizi dinledi. Bir süre için ateşkes var.', ef: { plot: { cete: -12 }, ger: -4, rel: { m: [0, 6], m2: [0, 6] } } },
      no: { txt: 'Uyarınıza güldüler. Gerilim tırmanıyor.', ef: { plot: { cete: 6 }, ger: 4, rel: { m: [-3, -3], m2: [-3, -3] } } } },
    { t: 'Havalandırma saatlerini gruplara ayır', min: 5, tip: 'kural', txt: 'Yeni çizelgeye göre iki grup artık aynı alanda karşılaşmıyor. Personel yükü arttı.', ef: { pol: { havalandirma: 'ayri' }, plot: { cete: -20 }, ger: -3, pm: -2 } },
    { t: 'Bloğu genel aramaya al', min: 2, tip: 'sert', ep: 2, txt: 'Arama sonunda iki şiş ve bir muşta çıktı. Hazırlık sekteye uğradı.', ef: { plot: { cete: -25 }, kac: -12, yakalama: 1, ger: 5, disiplin: { m: 'yasak' } } },
    { t: '{m.kisa}’i E Blok’ta tek kişilik odaya al', min: 4, tip: 'uzlas', txt: '{m.kisa} E Blok’a alındı. Rakip grubun koridordaki rahatlığı dikkat çekiyor.', ef: { tasi: { m: 'E' }, plot: { cete: -35 }, hukuk: -1, rel: { m: [-10, 0] } } }
  ] },

{ id: 'gorus_kacak', bas: 'Görüşte Bebek Bezi', kat: 'Güvenlik', ikon: 'kamera', cd: 4,
  w: function () { return SV.gorusBugun().length ? 4 : 0; }, kosul: function () { return SV.gorusBugun().length > 0; },
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], kosul: function (m) { return SV.gorusBugun().indexOf(m.blok) >= 0; } } },
  metin: 'Görüş salonunda {m}’in eşi kucağındaki bebeği uzatıyor. Kadın personel Hatice Bulut göz kırpıyor: bebeğin bezi fazla kalın. {m.kisa} bebeği kucaklamak için ayağa kalktı bile.',
  sec: [
    { t: 'Görüşü kibarca durdur; bezi kadın personel kontrol etsin', min: 1, tip: 'kural', txt: 'Bezin içinden üç paket sentetik madde ve bir SIM kart çıktı. Ziyaretçi hakkında TCK 297 kapsamında işlem yapıldı, {m.kisa} hakkında disiplin dosyası açıldı.', ef: { yakalama: 1, kac: -6, disiplin: { m: 'gorus' }, rel: { m: [-12, 6] }, hukuk: 1, sicil: 2 }, mev: 'TCK 297; ziyaretçinin üst araması aynı cinsiyetten personelce yapılır.' },
    { t: 'Görüş bitene kadar izle, çıkışta ziyaretçiyi ara', min: 1, tip: 'uzlas', p: 0.5,
      ok: { txt: 'Paketin el değiştirdiği an kamerada. Çıkışta ziyaretçide kalan kısım ele geçirildi. Delil sağlam.', ef: { yakalama: 1, kac: -4, disiplin: { m: 'gorus' }, ist: 10, rel: { m: [-8, 4] } } },
      no: { txt: 'Paket el değiştirdi ve kayboldu. Akşam sayımında koğuşta kahkahalar vardı.', ef: { kac: 6, rel: { m: [2, -6] } } } },
    { t: 'Bebek var, olay çıkarma', min: 1, tip: 'yoz', txt: 'Paket içeri girdi. Koğuşa yeni “mal” geldi.', ef: { kac: 8, rel: { m: [6, -8] }, plot: { rusvet: 5 } } }
  ] },

{ id: 'personel_tehdit', bas: '“Kızın Hangi Okulda, Biliyoruz”', kat: 'Personel', ikon: 'telsiz', blk: ['C', 'A', 'D'], cd: 7, w: 1.5,
  kim: { m: { grup: ['organize', 'adli', 'teror'], tercih: 'Saldırgan' }, p: { erkek: true } },
  metin: 'İKM {p} beti benzi atmış: {m}, koğuş kapısında ona dönüp kızının okulunun adını ve servis saatini söylemiş. Sonra gülümseyip “Selam söyle” demiş.',
  sec: [
    { t: 'Tutanak tut, Başsavcılığa suç duyurusu yap, personeli başka bloğa al', min: 2, tip: 'kural', txt: 'Tehdit tutanağa geçti, TCK 106 kapsamında suç duyurusu yapıldı. {p} geçici olarak başka nöbet yerine alındı; ailesine emniyet koordinasyonuyla bilgi verildi.', ef: { disiplin: { m: 'saygisizlik' }, pm: 3, pMoral: 10, hukuk: 2, rel: { m: [-8, 8] } }, mev: 'TCK 106: Tehdit. Personelin ve ailesinin güvenliği için kolluk bilgilendirilir.' },
    { t: '{p} ile konuş, yanında olduğunu göster', min: 1, tip: 'uzlas', txt: 'Çay ocağında uzun uzun konuştunuz. “Bu meslekte yalnız olmadığını bilmek önemli” dedi.', ef: { pMoral: 12, pm: 2 } },
    { t: '{m.kisa}’i tek kişilik odaya al', min: 4, tip: 'sert', txt: '{m.kisa} disiplin soruşturması sonuçlanana kadar ayrı odaya alındı. Personel rahatladı.', ef: { pm: 4, pMoral: 8, ger: 3, rel: { m: [-12, 5] }, disiplin: { m: 'saygisizlik' } } },
    { t: '“Laf atmışlar, takılma”', min: 1, tip: 'sert', txt: '{p} ertesi gün raporlu. Ekipte “amir sahip çıkmıyor” konuşuluyor.', ef: { pMoral: -20, pm: -6 } }
  ] },

{ id: 'tefeci', bas: 'Kantin Kartı Tefeciliği', kat: 'Yolsuzluk', ikon: 'para', blk: ['C', 'A', 'B'], cd: 6, w: 1.5,
  kim: { m: { grup: ['organize', 'adli'], kosul: function (m) { return m.lider || m.ozellik.indexOf('Varlıklı') >= 0 || m.ozellik.indexOf('Lojistikçi') >= 0; } } },
  metin: 'Kantin kartı dökümlerinde ilginç bir tablo: 23 farklı mahkum her hafta {m}’in kartına düzenli para aktarıyor. Tutarlar borcun verildiği günden itibaren katlanarak artmış. İçeride faizli borç düzeni işliyor.',
  sec: [
    { t: 'Kart hareketlerini dondur, Başsavcılığa bildir', min: 3, tip: 'kural', txt: 'Kart hareketleri donduruldu; mağdurların ifadeleri alındı. TCK 241 kapsamında suç duyurusu yapıldı.', ef: { hukuk: 3, ger: -3, rel: { m: [-15, 8] }, disiplin: { m: 'yasak' }, plot: { rusvet: -10 }, ist: 10 }, mev: 'TCK 241: Tefecilik.' },
    { t: 'Kartlar arası transfer limitini düşür', min: 5, tip: 'kural', txt: 'Genel limit getirildi. Tefecilik zorlaştı ama meşru aile desteği alan mahkumlar da şikayetçi.', ef: { ger: 2, plot: { rusvet: -8 }, hukuk: 1 } },
    { t: 'Mağdurlarla görüş, kimin baskı altında olduğunu tespit et', min: 1, tip: 'uzlas', ep: 1, txt: 'Üç mahkum açıkça tehdit edildiğini anlattı. İsimleri not aldınız.', ef: { ist: 15, relGrup: { adli: 2 } } }
  ] },

{ id: 'personel_supheli', bas: 'Fazla Rahat Bir Memur', kat: 'Yolsuzluk', ikon: 'kamera', cd: 6, rmin: 2,
  w: function (S) { return SV.yozlasmis() && S.komplo.rusvet.aktif ? 2.5 : 0; },
  kim: { p: { yoz: true } },
  metin: 'İKM {p} son haftalarda yeni bir araba aldı. Nöbet değişimlerinde C Blok kapısında fazla vakit geçiriyor; mahkumlardan biri ona “abi” diye sesleniyor. Söylentiler kontrol merkezine kadar ulaştı.',
  sec: [
    { t: 'Kamera kayıtlarını sessizce incele', min: 2, tip: 'kural', ep: 1, p: function (S) { return S.don.cctv ? 0.8 : 0.45; },
      ok: { txt: 'Kayıtlarda {p}’in görüş günlerinde aramayı atladığı ve kör noktada bir mahkumla paket alışverişi yaptığı görülüyor.', ef: { pSupheli: true, bilgi: { rusvet: 2 }, ist: 10 } },
      no: { txt: 'Kör noktalar yüzünden net bir görüntü yok.', ef: { ist: 4 } } },
    { t: 'Doğrudan yüzleş', min: 2, tip: 'sert', p: 0.35,
      ok: { txt: '{p} çözüldü ve her şeyi anlattı. Ağın yapısı ortaya çıktı.', ef: { pSupheli: true, bilgi: { rusvet: 2 }, plot: { rusvet: -20 } } },
      no: { txt: '{p} her şeyi inkar etti ve artık dikkatli. Ağ derine çekildi.', ef: { plot: { rusvet: 5 }, pm: -2 } } },
    { t: 'Disiplin soruşturması başlat', min: 4, tip: 'kural', ep: 1, txt: 'HTS kayıtları ve kamera görüntüleri {p} aleyhine. 657 sayılı DMK uyarınca görevden uzaklaştırıldı, TCK 252 ve 297 kapsamında suç duyurusu yapıldı.', ef: { pAyril: true, plot: { rusvet: -100 }, hukuk: 4, sicil: 5, pm: -2, guv: 3 } },
    { t: 'Dedikodu; arkadaşına iftira atma', min: 1, tip: 'uzlas', txt: 'Konu kapandı. C Blok’a giren paket sayısı artmaya devam ediyor.', ef: { plot: { rusvet: 8 }, kacB: { C: 6 } } }
  ] },

/* ===================== TERÖR ===================== */
{ id: 'toplu_dilekce', bas: 'Toplu Dilekçe', kat: 'Hukuk', ikon: 'belge', blk: ['D'], cd: 6, w: 2.5,
  kim: { m: { grup: ['teror'], cete: 'kizil' } },
  metin: '{m}, 31 imzalı bir dilekçe uzatıyor: sohbet hakkının haftada 10 saate çıkarılması, yasaklı olmayan süreli yayınların verilmesi ve revire çıkışların hızlandırılması. “Tek tek yazmamızı isterseniz 31 dilekçe gelir. Siz bilirsiniz.”',
  sec: [
    { t: 'Kayda al; her talebi mevzuata göre ayrı ayrı cevaplayacağını söyle', min: 3, tip: 'kural', txt: 'Talepler tek tek değerlendirildi. Revir çıkışları için yeni çizelge yapıldı; yayın talebi Yayın Komisyonu’na, sohbet hakkı Müdürlüğe iletildi.', ef: { hukuk: 3, plot: { aclik: -15 }, rel: { m: [6, 6] }, ger: -4 } },
    { t: 'Teslim al, idareye ilet', min: 1, tip: 'kural', txt: 'Dilekçe idareye iletildi. {m.kisa} “Cevabı bekliyoruz” dedi.', ef: { plot: { aclik: -4 }, rel: { m: [2, 2] } } },
    { t: 'Sohbet hakkını haftada 10 saate çıkar', min: 5, tip: 'uzlas', txt: 'Karar blokta alkışla karşılandı. Ortak alan denetimi için ek personel gerekecek.', ef: { pol: { sohbet: '10' }, plot: { aclik: -40 }, gerB: { D: -8 }, rel: { m: [10, 2] } } },
    { t: '“Toplu dilekçe kabul edilmez” deyip geri ver', min: 1, tip: 'sert', txt: 'Dilekçe geri verildi. O akşam D Blok’ta sayımda kimse yerinden kalkmadı.', ef: { plot: { aclik: 12 }, ger: 6, rel: { m: [-10, 0] }, hukuk: -2 } }
  ] },

{ id: 'sayim_reddi', bas: 'Sayıma Çıkmıyorlar', kat: 'Disiplin', ikon: 'alarm', blk: ['D'], cd: 5, w: 2,
  kim: { m: { grup: ['teror'], lider: true } },
  metin: 'Akşam sayımı. D Blok’ta üç odada kimse ayağa kalkmıyor; kapı penceresinden ellerini kaldırıp bekliyorlar. Gerekçe: “Arkadaşımız hücreye konuldu, onu görmeden sayım yok.” Sözcü {m}.',
  sec: [
    { t: 'Sayımı pencereden yap, tutanak tut, disipline sevk et', min: 1, tip: 'kural', txt: 'Sayım pencereden yapıldı, eksik yok. Sayıma katılmayanlar hakkında tutanak düzenlendi.', ef: { disiplin: { m: 'sayim' }, duz: 2, hukuk: 1, ger: 2 } },
    { t: 'Temsilciye hücredeki arkadaşın sağlık kaydını göster', min: 3, tip: 'uzlas', p: function (S, c) { return 0.45 + c.m.guven / 150; },
      ok: { txt: 'Hücredeki hükümlünün sağlık kontrolünün yapıldığını belgeyle gösterdiniz. Sayıma çıktılar.', ef: { ger: -6, rel: { m: [8, 6] }, plot: { aclik: -8 } } },
      no: { txt: 'Bilgiyi yeterli bulmadılar. Eylem gece yarısına kadar sürdü.', ef: { ger: 4, duz: -2 } } },
    { t: 'Müdahale ekibini çağır, odaları zorla aç', min: 2, tip: 'sert', txt: 'Odalara girildi, sayım yapıldı. İki hükümlü ve bir memur hafif yaralandı. Avukatlar ertesi gün kötü muamele iddiasıyla başvurdu.', ef: { duz: 4, ger: 10, hukuk: -6, pm: -3, plot: { aclik: 15 } }, mev: 'TCK 256: Zor kullanma yetkisi orantılı olmalıdır.' }
  ] },

{ id: 'radikal_baski', bas: 'Ortak Alanda Baskı', kat: 'Güvenlik', ikon: 'kisi', blk: ['A'], cd: 6,
  w: function (S) { return S.komplo.radikal.aktif ? 2.5 : 0.5; },
  kim: { m: { grup: ['adli'], kosul: function (m) { return !m.lider; } } },
  metin: '{m} atölyeden döndükten sonra sizinle konuşmak istiyor: “Atölyede D Blok’tan gelen iki kişi bizim çocuklara para teklif ediyor, ‘doğru yola’ davet ediyor. Kabul etmeyenlere ‘kafir’ diyorlar. Ben de korkuyorum.”',
  sec: [
    { t: 'Atölye ve ortak alanlarda terör ve adli hükümlüleri ayır', min: 4, tip: 'kural', txt: 'Atölye vardiyaları gruplara göre ayrıldı. Temas kesildi.', ef: { plot: { radikal: -30 }, hukuk: 1, rel: { m: [8, 2] }, gerB: { A: -3 } } },
    { t: 'Manevi danışmanlık programı başlat', min: 4, tip: 'uzlas', bedel: 15000, txt: 'Diyanet görevlisiyle ortak bir manevi rehberlik programı başladı. Radikal söyleme alternatif bir ses var artık.', ef: { plot: { radikal: -20 }, islah: 2 }, fn: function (S) { if (!S.programlar.some(function (p) { return p.id === 'manevi' && p.blok === 'A'; })) S.programlar.push({ id: 'manevi', blok: 'A', bitis: S.gun + 10, ad: 'Manevi Rehberlik' }); } },
    { t: 'İsimleri al, istihbarat notu yaz', min: 1, tip: 'kural', txt: 'Notunuz güvenlik koordinasyonuna ulaştı. {m.kisa} sizinle konuştuğunun bilinmemesini rica etti.', ef: { bilgi: { radikal: 2 }, istB: { D: 12, A: 8 }, rel: { m: [8, 0] } } },
    { t: '“Sana dokunmazlar, abartma”', min: 1, tip: 'sert', txt: '{m.kisa} bir daha size bir şey anlatmadı. İki hafta sonra D Blok’tan gelenlerle aynı masada görüldü.', ef: { plot: { radikal: 10 }, rel: { m: [-12, 0] } } }
  ] },

{ id: 'kodlu_mektup', bas: 'Satır Aralarında', kat: 'İstihbarat', ikon: 'belge', blk: ['D'], cd: 6,
  w: function (S) { return S.komplo.kodlu.aktif ? 2.5 : 0.6; },
  kim: { m: { grup: ['teror'], cete: 'golge' } },
  metin: '{m} adına gelen mektup yine aynı dua kalıplarıyla başlıyor. Ama bu kez bazı kelimelerin altında silik nokta izleri var. Sayfa numaraları da sıralı değil: 3, 7, 1, 4.',
  sec: [
    { t: 'Mektup okuma komisyonuna sevk et; gerekçeli kararla verme', min: 3, tip: 'kural', txt: 'Komisyon mektubu örgütsel haberleşme içerdiği gerekçesiyle sakıncalı buldu. Karar tebliğ edildi, infaz hakimliğine başvuru yolu gösterildi. Kopyası Başsavcılığa iletildi.', ef: { plot: { kodlu: -30 }, bilgi: { kodlu: 2 }, hukuk: 2, rel: { m: [-6, 4] } }, mev: '5275 s. K. md. 68.' },
    { t: 'Fotokopisini al, mektubu teslim et, yazışmayı izle', min: 4, tip: 'uzlas', txt: 'Mektup teslim edildi; kopyası çözümleme için Başsavcılığa gönderildi. İki hafta içinde “kod sözlüğü” ortaya çıktı.', ef: { bilgi: { kodlu: 2 }, plot: { kodlu: -10 }, istB: { D: 20 } } },
    { t: 'İdareye “şüpheli mektup” notuyla ilet', min: 1, tip: 'kural', txt: 'Notunuz idarede.', ef: { istB: { D: 6 }, plot: { kodlu: -5 } } },
    { t: 'Mektubu imha et', min: 1, tip: 'sert', txt: 'Mektup yok edildi. Karar yok, kayıt yok. Bu bir suç.', ef: { hukuk: -8, sicil: -5, plot: { kodlu: -5 } } }
  ] },

{ id: 'avukat_teror', bas: 'Avukat Görüşünde Örgütsel Mesaj Şüphesi', kat: 'Hukuk', ikon: 'terazi', blk: ['D'], cd: 8, w: 1.5, rmin: 3,
  kim: { m: { grup: ['teror'], lider: true } },
  metin: 'İstihbarat notu: {m}’in avukatı son üç görüşmede not kağıtlarını dışarı çıkarıyor; aynı gün dışarıdaki bir sosyal medya hesabında “talimat” paylaşımları yapılıyor. Görüşme yarın.',
  sec: [
    { t: 'Cumhuriyet savcısı aracılığıyla infaz hakimliğinden tedbir kararı iste', min: 5, tip: 'kural', ep: 1, p: 0.75,
      ok: { txt: 'İnfaz hakimi görüşmeye görevli eşlik etmesine ve belgelerin incelenmesine karar verdi. Örgütsel iletişim hattı kesildi.', ef: { plot: { kodlu: -30, aclik: -5 }, hukuk: 3, sicil: 3, bilgi: { kodlu: 2 } } },
      no: { txt: 'Hakim delilleri yetersiz buldu, talebi reddetti. Ama kayıtlar dosyada.', ef: { hukuk: 1, istB: { D: 8 } } }, mev: '5275 s. K. md. 59: Tedbir ancak savcı talebi ve infaz hakimi kararıyla uygulanabilir.' },
    { t: 'Görüşmeyi “teknik arıza” bahanesiyle ertele', min: 3, tip: 'sert', txt: 'Görüşme ertelendi. Baro ertesi gün açıklama yaptı; konu İzleme Kurulu’nun gündemine girdi.', ef: { hukuk: -8, sicil: -3, rel: { m: [-15, 0] }, gerB: { D: 6 } } },
    { t: 'Görüşme kabininin yakınında görünür bir personel bulundur', min: 3, tip: 'kural', txt: 'Kabinin camında bir memurun silueti var. Görüşme kısa sürdü ve sohbet havadan sudan.', ef: { hukuk: -2, plot: { kodlu: -6 } } },
    { t: 'Hiçbir şey yapma; avukat görüşü dokunulmaz', min: 3, tip: 'uzlas', txt: 'Görüşme olağan şekilde yapıldı.', ef: { plot: { kodlu: 6 } } }
  ] },

{ id: 'izleme_tecrit', bas: 'İzleme Kurulu’na Tecrit Şikayeti', kat: 'Hukuk', ikon: 'terazi', cd: 9, rmin: 2,
  w: function (S) { return S.k.hukuk < 55 ? 3 : 1; },
  metin: 'İl İzleme Kurulu, D ve E Blok’taki bazı hükümlülerin “uzun süreli tecrit” iddiasıyla yaptığı başvuruyu incelemek için yarın sabah kuruma gelecek. Kurul ortak alan çizelgelerini, hücre kayıtlarını ve sağlık dosyalarını görmek istiyor.',
  sec: [
    { t: 'Tüm kayıtları şeffaf biçimde hazırla, kurulun her yere erişimini sağla', min: 3, tip: 'kural', txt: 'Kurul çizelgeleri inceledi, hükümlülerle görüştü. Raporda bazı eksikliklere değinildi ama işbirliği övüldü.', ef: function (S) { return { hukuk: S.k.hukuk >= 55 ? 5 : 2, sicil: S.k.hukuk >= 55 ? 3 : 0, islah: 1 }; }, mev: '4681 s. K.: İzleme kurulları kurumu habersiz ziyaret edebilir; kayıtlara erişim hakları vardır.' },
    { t: 'Ortak alan saatlerini kurul gelmeden geçici olarak artır', min: 4, tip: 'uzlas', txt: 'Kurul ziyaretinde ortak alanlar doluydu. Ama hükümlüler bunun “vitrin” olduğunu anlattı.', ef: { hukuk: -1, gerB: { D: -3, E: -3 } } },
    { t: 'Ziyareti güvenlik gerekçesiyle sınırla', min: 5, tip: 'sert', txt: 'Kurul, D Blok’a erişiminin engellendiğini raporuna yazdı; Bakanlığa bildirildi.', ef: { hukuk: -10, sicil: -5 } }
  ] },

{ id: 'slogan', bas: 'Pencereden Slogan', kat: 'Disiplin', ikon: 'telsiz', blk: ['D'], cd: 4, w: 2,
  kim: { m: { grup: ['teror'] } },
  metin: 'Örgütün “kuruluş yıldönümü”. Gece 22:00’de D Blok pencerelerinden marşlar ve sloganlar yükseliyor. Diğer bloklardan da karşılık veriliyor; A Blok’tan küfürler geliyor.',
  sec: [
    { t: 'Slogan atanları tespit et, tutanak tut', min: 1, tip: 'kural', txt: 'Kamera ve memur gözlemiyle yedi hükümlü tespit edildi. Tutanaklar düzenlendi.', ef: { disiplin: { m: 'saygisizlik' }, duz: 2, ger: 2, istB: { D: 5 } } },
    { t: 'Temsilciyle konuş: “Diğer bloklar tahrik oluyor, sorumluluk sizde”', min: 1, tip: 'uzlas', p: function (S, c) { return 0.4 + c.m.saygi / 150; },
      ok: { txt: 'Yarım saat sonra sesler kesildi.', ef: { ger: -3, rel: { m: [3, 5] } } },
      no: { txt: 'Sloganlar sabaha kadar sürdü; A Blok’ta da gerginlik var.', ef: { ger: 4, gerB: { A: 4 } } } },
    { t: 'Odaların elektriğini kes', min: 4, tip: 'sert', txt: 'Elektrik kesildi; eylem bitti. Sabah avukatlar kötü muamele iddiasıyla infaz hakimliğine başvurdu.', ef: { duz: 3, ger: 6, hukuk: -5 } }
  ] },

/* ===================== TEHLİKELİ / KORUMA ===================== */
{ id: 'firar_ihbar', bas: 'Kurt’un Sessizliği', kat: 'Güvenlik', ikon: 'kilit', blk: ['E'], cd: 6,
  w: function (S) { var p = S.komplo.firar; return p.aktif && p.ilerleme > 40 ? 3.5 : 0; },
  kim: { m: { ad: 'Bayram Ateş' } },
  metin: 'Gece nöbetindeki memur not bırakmış: {m}’in odasından üç gecedir saat 03:00 civarında düzenli bir sürtünme sesi geliyor. Gündüzleri ise hiç olmadığı kadar uysal, revire de sık çıkıyor: “belim ağrıyor” diyor. Bir hastane sevki talebi masanızda.',
  sec: [
    { t: 'Odayı ve tüm eşyalarını detaylı ara, başka odaya al', min: 2, tip: 'sert', ep: 1, txt: 'Pencere demirinin dip kısmında testere izleri ve yatak süngerinin içinde saklı bir testere ağzı bulundu. {m.kisa} yeni bir odaya alındı.', ef: { plot: { firar: -50 }, bilgi: { firar: 2 }, yakalama: 1, disiplin: { m: 'firar' }, rel: { m: [-10, 8] }, sicil: 3, guv: 3 } },
    { t: 'Hastane sevkini ertele; jandarmayla güzergahı ve saati değiştir', min: 3, tip: 'kural', txt: 'Sevk ertelendi. Jandarma, dışarıdaki bir aracın hastane otoparkında iki gündür beklediğini tespit etti.', ef: { plot: { firar: -30 }, bilgi: { firar: 2 }, hukuk: 1, guv: 2 } },
    { t: 'Başka kuruma acil nakil talep et', min: 5, tip: 'kural', txt: 'Yüksek güvenlikli bir kuruma nakil için acil talep yazıldı.', ef: { plot: { firar: -15 } }, fn: function (S, c) { S.talepler.push({ tur: 'nakil', mId: c.m.id, gun: S.gun + 1, p: 0.85 }); } },
    { t: 'Belki gerçekten beli ağrıyordur; sevk normal yapılsın', min: 1, tip: 'uzlas', txt: 'Sevk planlandığı gibi kaldı.', ef: { plot: { firar: 15 } } }
  ] },

{ id: 'saldiri', bas: 'Yemek Dağıtımında Saldırı', kat: 'Güvenlik', ikon: 'alarm', blk: ['E', 'C', 'A'], cd: 5, w: 2,
  kim: { m: { grup: ['tehlikeli', 'organize', 'adli'], tercih: 'Saldırgan', hucreDegil: true }, p: { erkek: true } },
  metin: 'Öğle yemeği dağıtımı. {m}, tepsi uzatan İKM {p}’in bileğini yakalayıp kendine çekti ve plastik tepsiyle yüzüne vurdu. Koridorda düdük sesleri; {p} yerde.',
  sec: [
    { t: 'Müdahale et: kontrollü güçle etkisiz hale getir, kelepçele', min: 1, tip: 'sert', p: function (S, c) { return 0.5 + Math.min(c.kap, 1.2) / 4 + S.tatbikat * 0.05; },
      ok: { txt: 'İki hamlede {m.kisa} yere yatırıldı ve kelepçelendi. Güç orantılı; kamera kaydı temiz. {p} hafif yaralı, revirde.', ef: { saldiri: 1, disiplin: { m: 'saldiri' }, pm: 2, pMoral: 5, duz: 3, hukuk: 1, rel: { m: [-10, 10] }, hucre: { m: 5 } } },
      no: { txt: 'Arbede uzadı; {m.kisa} ikinci bir memuru da yaraladı. Sonunda etkisiz hale getirildi ama {p} hastanelik.', ef: { saldiri: 1, disiplin: { m: 'saldiri' }, pm: -6, pMoral: -15, duz: -3, guv: -3 } } },
    { t: 'Alanı izole et, müdahale ekibini bekle', min: 1, tip: 'kural', txt: 'Koridor kapısı kilitlendi. Ekip geldiğinde {m.kisa} odasına çekilmişti. {p} kaşından dikiş aldı.', ef: { saldiri: 1, disiplin: { m: 'saldiri' }, pm: -2, pMoral: -5, hukuk: 2 } },
    { t: 'Ekiple birlikte “ders ver”', min: 1, tip: 'yoz', txt: 'Odada kamera yok sandınız. Darp raporu ve koridor kamerası her şeyi anlattı. TCK 94 kapsamında hakkınızda soruşturma açıldı.', ef: { saldiri: 1, hukuk: -15, sicil: -18, pm: 3, rel: { m: [-30, 0] } }, mev: 'TCK 94 ve 256: Kötü muamele ve zor kullanma sınırının aşılması.' },
    { t: 'Koridoru kilitle ve konuşarak yatıştır', min: 2, tip: 'uzlas', p: 0.5,
      ok: { txt: 'Sakin sesiniz işe yaradı. {m.kisa} tepsiyi bıraktı ve kendi isteğiyle odasına girdi.', ef: { saldiri: 1, disiplin: { m: 'saldiri' }, rel: { m: [4, 6] }, hukuk: 2 } },
      no: { txt: '{m.kisa} {p}’i bırakmadı; boğazına kırık bir plastik parçası dayadı. Rehine durumu!', ef: { saldiri: 1, kriz: 'rehine' } } }
  ] },

{ id: 'kendine_zarar', bas: 'Jilet', kat: 'Sağlık', ikon: 'saglik', blk: ['E', 'D', 'A'], cd: 5, w: 1.5,
  kim: { m: { grup: ['tehlikeli', 'teror', 'adli'] } },
  metin: '{m} kollarını jiletle kesti; kan odanın zeminine damlıyor. Bağırıyor: “Nakil talebim üç aydır cevapsız! Beni burada çürütüyorsunuz!”',
  sec: [
    { t: 'Önce sağlık: tabibi çağır, kesici aleti al', min: 1, tip: 'kural', txt: 'Yaralar dikildi. Jilet poşetlendi. Psikiyatrik değerlendirme istendi.', ef: { saglik: { m: -10 }, hukuk: 2, rel: { m: [4, 2] }, disiplin: { m: 'yasak' } } },
    { t: 'Nakil talebinin durumunu öğren, ona yazılı bilgi ver', min: 3, tip: 'uzlas', txt: 'Talebin CTE’de beklediği görüldü; yazılı bilgilendirme yapıldı. Sakinleşti.', ef: { saglik: { m: -8 }, rel: { m: [10, 2] }, hukuk: 2, ruh: { m: 15 } } },
    { t: 'Hücreye al: “Kendine zarar vermek disiplin suçu”', min: 2, tip: 'sert', txt: 'Tedavi sonrası hücreye alındı. İki gün sonra bir kez daha kendini yaraladı.', ef: { saglik: { m: -25 }, rel: { m: [-15, 0] }, hukuk: -4, ruh: { m: -20 } } }
  ] },

{ id: 'hastane_sevk', bas: 'Riskli Hastane Sevki', kat: 'Güvenlik', ikon: 'kilit', blk: ['E', 'C'], cd: 6, w: 1.5,
  kim: { m: { grup: ['tehlikeli', 'organize'], kosul: function (m) { return m.risk >= 70; } } },
  metin: '{m} için kardiyoloji randevusu bugün 14:00’te. Jandarma refakat ekibi hazır. Ancak poliklinik koridoru kalabalık ve randevu saati üç gün önceden sistemde görünüyordu.',
  sec: [
    { t: 'Sevk saatini son anda değiştir, kelepçeli ve çift refakatle götür', min: 3, tip: 'kural', txt: 'Muayene sorunsuz tamamlandı. Hastane otoparkında bekleyen şüpheli bir araç jandarmanın dikkatini çekti.', ef: { guv: 2, hukuk: 1, plot: { firar: -10 }, ist: 6 } },
    { t: 'Uzman hekimi kuruma çağır', min: 4, tip: 'kural', bedel: 8000, txt: 'Uzman hekim kuruma geldi. Risk sıfıra yakın ama maliyet arttı.', ef: { guv: 1, plot: { firar: -8 } } },
    { t: 'Sevki iptal et', min: 2, tip: 'sert', txt: 'Sevk iptal edildi. Avukatı sağlık hakkının ihlal edildiğini ileri sürerek başvuru yaptı.', ef: { hukuk: -6, rel: { m: [-10, 0] }, saglik: { m: -10 } } },
    { t: 'Rutin prosedür', min: 1, tip: 'uzlas', p: function (S) { return 0.6 + (S.k.guv - 50) / 100; },
      ok: { txt: 'Sevk olaysız tamamlandı.', ef: {} },
      no: { txt: 'Hastane koridorunda iki kişi refakat ekibinin önünü kesmeye çalıştı. Jandarma müdahale etti; firar girişimi son anda önlendi.', ef: { guv: -4, plot: { firar: 10 }, bilgi: { firar: 2 }, sicil: -2 } } }
  ] },

{ id: 'koruma_hedef', bas: 'Koruma Koğuşuna Not', kat: 'Güvenlik', ikon: 'kalkan', blk: ['K'], cd: 5, w: 2,
  kim: { m: { grup: ['koruma'], tercih: 'Hedefte' } },
  metin: 'K Koğuşu’nun kapı aralığından içeri bir not atılmış: “{m.kisa}, seni bulacağız.” Yemekhaneden K Koğuşu’na giden tepsilerden birinin altına iğne yapıştırılmış.',
  sec: [
    { t: 'Yemek dağıtım zincirini değiştir, K Koğuşu’na ayrı personel ata', min: 2, tip: 'kural', txt: 'Yemekler artık mutfaktan mühürlü kaplarla geliyor. Notun hangi bloktan geldiği kamerayla tespit edildi.', ef: { hukuk: 2, rel: { m: [10, 2] }, ger: -4, istB: { C: 8 } } },
    { t: '{m.kisa} ile görüş, güvende olduğunu göster', min: 1, tip: 'uzlas', txt: '“Dışarıda çok tehdit aldım ama içeride insan çaresiz” dedi. Biraz rahatladı.', ef: { rel: { m: [10, 0] }, ruh: { m: 10 } } },
    { t: 'Can güvenliği gerekçesiyle başka kuruma nakil öner', min: 5, tip: 'kural', txt: 'Nakil talebi yazıldı.', ef: {}, fn: function (S, c) { S.talepler.push({ tur: 'nakil', mId: c.m.id, gun: S.gun + 2, p: 0.9 }); } },
    { t: 'Notu at; tehditler bitmez', min: 1, tip: 'sert', p: 0.6,
      ok: { txt: 'Bir şey olmadı. Şimdilik.', ef: { rel: { m: [-6, 0] } } },
      no: { txt: 'İki gün sonra {m.kisa} revir dönüşü koridorda saldırıya uğradı. Ağır yaralı.', ef: { saglik: { m: -40 }, hukuk: -8, sicil: -5 } } }
  ] },

{ id: 'koruma_talep', bas: '“Beni Buradan Alın”', kat: 'Güvenlik', ikon: 'kalkan', blk: ['A', 'B', 'C'], cd: 6, w: 1.5,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], kosul: function (m) { return !m.lider; } } },
  metin: '{m} gece nöbetinde kapıya yanaştı: “Davamda ifade verdim. Koğuşta bunu öğrendiler. Sabah olmadan beni alın, yoksa…” Gözlerinde gerçek bir korku var.',
  sec: [
    { t: 'Derhal koruma koğuşuna al, gerekçeyi tutanağa geçir', min: 2, tip: 'kural', txt: '{m.kisa} gece yarısı K Koğuşu’na alındı. Sabah eski koğuşunda yatağının altında bir şiş bulundu.', ef: { tasi: { m: 'K' }, ozEkle: { m: 'Hedefte' }, rel: { m: [18, 4] }, hukuk: 3, kac: -3 } },
    { t: 'Sabaha kadar kapısının önünde dur, sabah idareye bildir', min: 1, tip: 'uzlas', txt: 'Gece olaysız geçti. Sabah ilk iş idareye bildirdiniz; konu yarın masada.', ef: { rel: { m: [12, 2] }, sonraki: { id: 'koruma_talep', gun: 1, ayni: true } } },
    { t: '“Herkes böyle der.”', min: 1, tip: 'sert', p: 0.5,
      ok: { txt: 'Gece bir şey olmadı.', ef: { rel: { m: [-10, 0] } } },
      no: { txt: 'Sabah sayımında {m.kisa} yüzü gözü morarmış halde bulundu.', ef: { saglik: { m: -35 }, hukuk: -8, sicil: -4, ger: 4 } } }
  ] },

/* ===================== PERSONEL ===================== */
{ id: 'yorgun_nobet', bas: 'Nöbette Uyuklayan Memur', kat: 'Personel', ikon: 'telsiz', cd: 5,
  w: function (S) { var y = S.personel.filter(function (p) { return !p.ayrildi && p.yor > 65; }).length; return y ? 1.5 + y : 0; },
  kim: { p: { kosul: function (p) { return p.yor > 65; } } },
  metin: 'Gece kamera kayıtlarında İKM {p} kulübede başı önüne düşmüş, yirmi dakika boyunca kıpırdamıyor. Günlerdir üst üste uzun nöbet tutuyor.',
  sec: [
    { t: 'Uyar ama yarın zorunlu izin ver', min: 2, tip: 'uzlas', txt: '{p} mahcup: “Kusura bakmayın amirim, ayakta uyuyorum.” Yarın izinli.', ef: { pMoral: 6, pm: 2 }, fn: function (S, c) { if (c.p) c.p.izinGun = S.gun + 1; } },
    { t: 'Tutanak tut, 657’ye göre disiplin işlemi başlat', min: 2, tip: 'kural', txt: 'Uyarı cezası teklif edildi. Ekip “önce kadroyu düzeltin” diye söyleniyor.', ef: { pMoral: -15, pm: -5, guv: 1 } },
    { t: 'Meslektaşın; sessizce uyandır', min: 1, tip: 'uzlas', txt: 'Omzuna dokundunuz, sıçrayarak uyandı. “Sağ ol kardeşim.” Kimse öğrenmedi.', ef: { pMoral: 4 } },
    { t: 'CTE’den ek kadro talebini hızlandır', min: 5, tip: 'kural', ep: 1, txt: 'Nöbet çizelgeleri ve fazla mesai tablosuyla acil kadro talebi yazıldı.', ef: { pm: 3 }, fn: function (S) { if (!S.talepler.some(function (t) { return t.tur === 'kadro'; })) S.talepler.push({ tur: 'kadro', gun: S.gun + 4, p: 0.8 }); } }
  ] },

{ id: 'cte_egitim', bas: 'Eğitim Merkezi Daveti', kat: 'Personel', ikon: 'kitap', cd: 10, w: 1, rmin: 2,
  metin: 'CTE Eğitim Merkezi’nden yazı: “Riskli mahkum yönetimi ve kriz müzakeresi” konulu üç günlük hizmet içi eğitime kurumunuzdan iki personel davet ediliyor (4769 s. K.).',
  sec: [
    { t: 'En tecrübeli iki memuru gönder', min: 2, tip: 'kural', txt: 'İki memur üç günlüğüne eğitimde. Nöbetler zorlanacak ama dönüşte kriz kapasitesi artacak.', ef: { tatbikat: 1, pm: 2 }, fn: function (S) { S.personel.filter(function (p) { return !p.ayrildi && !(p.egitim > S.gun); }).sort(function (a, b) { return b.deneyim - a.deneyim; }).slice(0, 2).forEach(function (p) { p.egitim = S.gun + 3; p.gorev = null; }); } },
    { t: 'Acemi iki memuru gönder', min: 2, tip: 'uzlas', txt: 'Acemiler eğitime gitti. Dönüşte deneyimleri belirgin artacak.', ef: { pm: 3 }, fn: function (S) { S.personel.filter(function (p) { return !p.ayrildi && !(p.egitim > S.gun); }).sort(function (a, b) { return a.deneyim - b.deneyim; }).slice(0, 2).forEach(function (p) { p.egitim = S.gun + 3; p.gorev = null; p.deneyim += 2; }); } },
    { t: 'Kadro yetersiz; katılım sağlanamayacağını bildir', min: 2, tip: 'sert', txt: 'Eğitim merkezi yazınızı kayda aldı.', ef: { pm: -2 } }
  ] },

{ id: 'personel_cocuk', bas: 'Ateşi Düşmeyen Çocuk', kat: 'Personel', ikon: 'kisi', cd: 8, w: 1.2,
  kim: { p: {} },
  metin: 'İKM {p} vardiya başında telefonla konuşurken ağlamaklı: üç yaşındaki oğlu iki gündür 40 derece ateşle hastanede. Bugün nöbet listesinde.',
  sec: [
    { t: 'Hemen izin ver, nöbeti yeniden düzenle', min: 2, tip: 'uzlas', txt: '{p} hastaneye gitti. Ekip boşluğu omuz omuza kapattı.', ef: { pMoral: 15, pm: 3, personelYor: 2 }, fn: function (S, c) { if (c.p) { c.p.gorev = null; c.p.izinli = true; } } },
    { t: 'İşini sen üstlen: “Git, ben buradayım”', min: 1, tip: 'uzlas', ep: 1, txt: '{p} gözleri dolu ayrıldı. Ekipte bu hareket konuşuldu.', ef: { pMoral: 18, pm: 4 }, fn: function (S, c) { if (c.p) { c.p.gorev = null; c.p.izinli = true; } } },
    { t: 'Mazeret izni dilekçesi versin, nöbet bitince gitsin', min: 2, tip: 'kural', txt: 'Kurallar işledi. {p} nöbeti tamamladı ama aklı başka yerdeydi.', ef: { pMoral: -10, pm: -2 } }
  ] },

{ id: 'amir_catisma', bas: 'Vardiyada Tartışma', kat: 'Personel', ikon: 'telsiz', cd: 8, w: 1, rmin: 2,
  kim: { p: {} },
  metin: 'Sabah devir tesliminde İKM {p} ile gece başmemuru Nuri Çelik arasında sesler yükseldi: “Eksik sayımı bana mı yıkıyorsun?” Ekip ikiye bölünmüş.',
  sec: [
    { t: 'İkisini ayrı ayrı dinle, devir teslim tutanağını incele', min: 2, tip: 'kural', txt: 'Tutanakta bir sayım hatası düzeltilmemiş. Hata giderildi, tartışma yatıştı.', ef: { pm: 3, hukuk: 1 } },
    { t: 'Ortak bir toplantıda ekip ruhunu konuş', min: 2, tip: 'uzlas', txt: 'Çay eşliğinde konuşuldu. Gerginlik azaldı.', ef: { pm: 2, personelMoral: 3 } },
    { t: 'İkisine de uyarı ver', min: 3, tip: 'sert', txt: 'Uyarılar verildi. Kimse memnun değil.', ef: { pm: -3, pMoral: -8 } }
  ] },

/* ===================== KURUM GENELİ ===================== */
{ id: 'deprem', bas: 'Deprem', kat: 'Kriz', ikon: 'deprem', cd: 30, tek: true, w: 0.6, gunMin: 4,
  metin: 'Saat {saat}. Bina sallanıyor: 5,1 büyüklüğünde bir deprem. Koğuşlarda çığlıklar, kapılara yüklenen mahkumlar. A Blok’un dış duvarında bir çatlak; elektrik gitti, jeneratör devreye girmedi.',
  sec: [
    { t: 'Acil durum planını uygula: blok blok kontrollü tahliye', min: 2, tip: 'kural', p: function (S) { return 0.5 + S.tatbikat * 0.1 + (S.k.guv - 50) / 100; },
      ok: { txt: 'Bloklar sırayla havalandırmalara tahliye edildi; jandarma dış çevreyi tuttu. Sayım tamam: firar yok, iki hafif yaralı.', ef: { guv: 3, duz: 4, hukuk: 3, sicil: 4, gerHepsi: -3 } },
      no: { txt: 'Tahliye sırasında A Blok’ta izdiham yaşandı; üç mahkum ve bir memur yaralandı. Sayım iki saat sürdü.', ef: { duz: -4, gerHepsi: 5, pm: -4 } } },
    { t: 'Kapıları açma; deprem geçti, sakinleştir', min: 1, tip: 'sert', txt: 'Artçılar sürerken mahkumlar kilitli odalarda panik içinde kaldı. İzleme Kurulu ve basın konuyu sordu.', ef: { gerHepsi: 8, hukuk: -6, duz: -2 } },
    { t: 'Önce jeneratörü çalıştır, sonra kontrollü tahliye', min: 1, tip: 'uzlas', p: 0.6,
      ok: { txt: 'Elektrik geldi, kameralar açıldı. Tahliye görüntü altında sorunsuz yapıldı.', ef: { guv: 2, duz: 3, gerHepsi: -2 } },
      no: { txt: 'Jeneratör arızalı çıktı; tahliye karanlıkta yapıldı. Olaysız ama korkutucu.', ef: { gerHepsi: 3 } } },
    { t: 'AFAD ile koordinasyonla bina hasar tespiti iste', min: 5, tip: 'kural', bedel: 30000, txt: 'AFAD ekipleri A Blok’ta hasar tespiti yaptı; çatlak yapısal değil. Takviye işleri başladı.', ef: { guv: 2, hukuk: 2, gerHepsi: -2 } }
  ] },

{ id: 'kalorifer', bas: 'Kazan Dairesi Arızası', kat: 'Kurum', ikon: 'ates', cd: 12, w: 1.2,
  metin: 'Kasım ayazı. Kazan dairesinin pompası yandı; bloklarda sıcaklık 12 dereceye düştü. Mahkumlar battaniyelere sarınmış; revire üşüttüğünü söyleyenlerin sırası var.',
  sec: [
    { t: 'Acil onarım ihalesi', min: 5, tip: 'kural', bedel: 45000, txt: 'Pompa aynı gün değiştirildi. Akşam koğuşlar ısındı.', ef: { gerHepsi: -3, hukuk: 1 } },
    { t: 'Ek battaniye dağıt, sıcak çorba ayarla', min: 3, tip: 'uzlas', bedel: 8000, txt: 'Ek battaniyeler dağıtıldı, mutfaktan sıcak çorba çıktı. Gece zor ama geçti.', ef: { gerHepsi: 1 } },
    { t: 'Arızayı idareye bildir, sıra bekle', min: 1, tip: 'kural', txt: 'Arıza kaydı açıldı. Onarım üç gün sürdü; iki koğuşta kapı vurma eylemi yaşandı.', ef: { gerHepsi: 5, hukuk: -2 } }
  ] },

{ id: 'uyuz', bas: 'Uyuz Salgını', kat: 'Sağlık', ikon: 'saglik', w: 0, cd: 20,
  metin: 'Revirde üç günde 27 kaşıntı vakası. Kurum tabibi teşhisi koydu: uyuz. Kalabalık koğuşlarda hızla yayılıyor. İl Sağlık Müdürlüğüne bildirim zorunlu.',
  sec: [
    { t: 'İl Sağlık’a bildir; tüm kurumda eş zamanlı tedavi ve dezenfeksiyon', min: 4, tip: 'kural', bedel: 35000, txt: 'Tüm mahkum ve personele aynı gün tedavi uygulandı, yatak takımları kaynatıldı. Salgın iki haftada söndü.', ef: { hukuk: 3, gerHepsi: -2, sicil: 2 } },
    { t: 'Sadece vaka çıkan koğuşları tedavi et', min: 3, tip: 'uzlas', bedel: 10000, txt: 'Vakalar azaldı ama başka koğuşlarda yenileri çıkıyor.', ef: { gerHepsi: 2, hukuk: -1 } },
    { t: 'Revire yönlendir, vakaları tek tek takip et', min: 1, tip: 'kural', txt: 'Revir önünde kuyruk uzuyor. Basına yansıyan “cezaevinde salgın” haberi Bakanlığın dikkatini çekti.', ef: { gerHepsi: 4, hukuk: -4 } }
  ] },

{ id: 'af', bas: 'Af Söylentisi', kat: 'Kurum', ikon: 'telsiz', cd: 12, w: 1.2,
  metin: 'Sosyal medyada yayılan bir haber koğuşlara ulaştı: “Yeni infaz düzenlemesi Meclis’te, bayramdan önce herkes çıkıyor!” Telefon görüşmelerinde aileler aynı şeyi soruyor. Hiçbir resmi kaynak yok.',
  sec: [
    { t: 'Koğuş temsilcileriyle toplantı yap, resmi bilgiyi paylaş', min: 3, tip: 'kural', txt: 'Resmi Gazete ve Meclis gündemi gösterildi. Hayal kırıklığı var ama güven de var.', ef: { gerHepsi: -2, hukuk: 1 } },
    { t: 'Söylentiyi yalanlama; umut iyidir', min: 1, tip: 'uzlas', txt: 'Birkaç gün koğuşlar sakin. Sonra düzenlemenin olmadığı anlaşılınca öfke patlayacak.', ef: { gerHepsi: -4 }, fn: function (S) { S.planli.push({ id: 'af_hayal', gun: S.gun + 5 }); } },
    { t: 'Söylentiyi yayanları tespit et', min: 2, tip: 'sert', txt: 'Birkaç kişi tespit edildi ama söylenti durmadı.', ef: { gerHepsi: 1, duz: 1 } }
  ] },
{ id: 'af_hayal', ozel: true, bas: 'Hayal Kırıklığı', kat: 'Kurum', ikon: 'alarm',
  metin: '“Af yok” haberi koğuşlara ulaştı. Kapılar vuruluyor; bazı koğuşlarda yemek boykotu konuşuluyor.',
  sec: [
    { t: 'Temsilcilerle konuş, gerçekçi bilgilendirme yap', min: 1, tip: 'uzlas', txt: 'Öfke yavaş yavaş söndü.', ef: { gerB: { A: -2, B: -2 } } },
    { t: 'Eylemcilere tutanak tut', min: 1, tip: 'kural', txt: 'Tutanaklar tutuldu. Gerilim yüksek.', ef: { gerB: { A: 4, B: 4 }, duz: 2 } }
  ] },

{ id: 'basin', bas: 'Haber Sitesinde İddia', kat: 'Kurum', ikon: 'telsiz', cd: 10, rmin: 3,
  w: function (S) { return S.k.hukuk < 55 ? 2 : 0.8; },
  metin: 'Bir haber sitesi “Kuzeykent Cezaevinde Kötü Muamele” başlığıyla isimsiz bir mahkum yakınının iddialarını yayımladı. Bakanlık bilgi notu istiyor; iki gazeteci kapıda.',
  sec: [
    { t: 'Kamera kayıtları ve sağlık raporlarıyla belgeli bilgi notu hazırla', min: 4, tip: 'kural', txt: function (S) { return S.don.cctv ? 'Kamera kayıtları iddiaların dayanaksız olduğunu gösterdi. Bakanlık açıklaması kayıtlara dayandı.' : 'Kayıtlar eksik; bilgi notu inandırıcı ama tartışmalı kaldı.'; }, ef: function (S) { return S.don.cctv ? { hukuk: 3, sicil: 3 } : { hukuk: 1 }; } },
    { t: 'İç soruşturma başlat, Başsavcılığı bilgilendir', min: 4, tip: 'uzlas', txt: 'İddialar ciddiye alındı; soruşturma süreci başladı. Kamuoyu tepkisi yumuşadı.', ef: { hukuk: 4, pm: -2 } },
    { t: 'Gazetecilere kapıda kendin açıklama yap', min: 5, tip: 'sert', txt: 'Açıklamanız ertesi gün manşetteydi; Bakanlık “koordinasyonsuz açıklama” için sizi uyardı.', ef: { sicil: -5, hukuk: -2 }, mev: 'Kurum adına basın açıklamaları Bakanlık ve CTE koordinasyonunda yapılır.' },
    { t: 'Bilgi notunu hazırla, amirine bırak', min: 3, tip: 'kural', txt: 'Not hazırlandı ve iletildi.', ef: { hukuk: 1 } }
  ] },

{ id: 'infaz_hata', bas: 'UYAP’ta Hesaplama Hatası', kat: 'Hukuk', ikon: 'belge', w: 0.8, cd: 10, rmin: 3,
  kim: { m: { grup: ['adli', 'koruma'], kosul: function (m) { return m.statu === 'Hükümlü' && !m.lider; } } },
  metin: '{m}’in infaz hesaplamasında, başka bir dosyadan mahsup edilmesi gereken 11 aylık tutukluluk süresi hesaba katılmamış. Doğru hesaplamaya göre koşullu salıverilme tarihi 9 gün önce dolmuş.',
  sec: [
    { t: 'Derhal Başsavcılık infaz bürosuna yaz, tahliyeyi bugün sağla', min: 3, tip: 'kural', txt: 'İnfaz bürosu hesaplamayı düzeltti; {m.kisa} aynı gün tahliye edildi. Hata tutanağı düzenlendi.', ef: { hukuk: 5, sicil: 3, cikar: { m: 'Koşullu salıverildi' } }, mev: '5275 s. K. md. 107; hukuka aykırı tutulma AY md. 19 ve AİHS md. 5 ihlalidir.' },
    { t: 'Önce hesabı üç kez kontrol et, yarın yaz', min: 3, tip: 'uzlas', txt: 'Hesabınız doğru çıktı. Bir gün kaybedildi; tahliye ertesi gün yapıldı.', ef: { hukuk: 2, cikar: { m: 'Koşullu salıverildi' } } },
    { t: 'Avukatı fark etmedi; dosyayı sıraya koy', min: 3, tip: 'sert', txt: 'Avukat iki hafta sonra fark etti. Hukuka aykırı tutulma nedeniyle tazminat davası açıldı; müfettiş görevlendirildi.', ef: { hukuk: -10, sicil: -8, cikar: { m: 'Koşullu salıverildi (gecikmeli)' } } }
  ] },

{ id: 'infaz_sikayet', ozel: true, bas: 'İnfaz Hakimliğine Şikayet', kat: 'Hukuk', ikon: 'terazi',
  metin: '{m}, reddedilen dilekçesi nedeniyle infaz hakimliğine başvurdu. Hakimlik kurumdan savunma istiyor ve ret kararının gerekçesini soruyor.',
  sec: [
    { t: 'Hatayı kabul et, talebi yerine getir', min: 3, tip: 'kural', txt: 'Hakimlik başvuruyu konusuz kaldığı için karara bağladı.', ef: { hukuk: 2, rel: { m: [8, 2] } } },
    { t: 'Ret kararını savun', min: 3, tip: 'sert', p: 0.25,
      ok: { txt: 'Hakimlik kurumun takdirini yerinde buldu.', ef: { hukuk: 1 } },
      no: { txt: 'Hakimlik şikayeti kabul etti; ret kararı kaldırıldı.', ef: { hukuk: -5, sicil: -2, rel: { m: [-6, 0] } } } },
    { t: 'Savunmayı amirine bırak', min: 1, tip: 'kural', txt: 'Savunma idarece hazırlandı. Hakimlik şikayeti kısmen kabul etti.', ef: { hukuk: -2 } }
  ] },

{ id: 'yangin', bas: 'Battaniye Yakma Eylemi', kat: 'Kriz', ikon: 'ates', blk: ['A', 'B', 'C'], cd: 6,
  w: function () { return SV.ortGer() > 55 ? 2.5 : 0.8; },
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], tercih: 'Saldırgan' } },
  metin: '{blok}’ta bir koğuştan duman yükseliyor. Battaniye ve süngerler yakılmış, kapının önüne yığılmış. İçeride sekiz kişi var; öksürük sesleri geliyor. Elebaşı {m} pencereden bağırıyor: “Nakil istiyoruz!”',
  sec: [
    { t: 'Yangın tüpleri ve maskeyle hemen içeri gir, herkesi tahliye et', min: 1, tip: 'uzlas', p: function (S, c) { return 0.55 + Math.min(c.kap, 1.2) / 5; },
      ok: { txt: 'Ateş söndürüldü, sekiz kişi dumandan etkilenmiş halde revire alındı. Kimse ölmedi.', ef: { duz: 2, hukuk: 2, sicil: 3, disiplin: { m: 'isyan' }, saglik: { m: -15 }, pm: 2 } },
      no: { txt: 'Duman çok yoğundu. İki mahkum ağır dumandan etkilendi, bir memur hastaneye kaldırıldı.', ef: { duz: -3, pm: -5, saglik: { m: -30 }, disiplin: { m: 'isyan' }, hukuk: -2 } } },
    { t: 'İtfaiyeyi çağır, koridoru boşalt, kapıyı dışarıdan soğut', min: 1, tip: 'kural', txt: 'İtfaiye 14 dakikada geldi. Koğuş kurtarıldı ama sekiz kişi dumandan etkilendi.', ef: { duz: 1, hukuk: 1, disiplin: { m: 'isyan' }, saglik: { m: -20 }, butce: -5000 } },
    { t: 'Talepler konuşulmadan kapı açılmaz', min: 2, tip: 'sert', txt: 'Pazarlık sırasında içerideki bir mahkum bayıldı. Sonunda kapı açıldı ama olay soruşturmalık.', ef: { hukuk: -8, sicil: -6, saglik: { m: -25 }, ger: 6 } }
  ] },

{ id: 'tiyatro', bas: 'Kurum Tiyatro Topluluğu', kat: 'Islah', ikon: 'kitap', cd: 10,
  w: function (S) { return S.pol.etkinlik === 'az' ? 0.3 : 1.5; },
  kim: { m: { grup: ['adli', 'tutuklu', 'koruma'], kosul: function (m) { return m.iyiHal >= 45; } } },
  metin: 'Öğretmen Ayşe Kaya’nın kurduğu tiyatro topluluğu bir oyun hazırlamış; başrolde {m}. İlk gösteri spor salonunda olacak. Aileleri davet etmek istiyorlar.',
  sec: [
    { t: 'Aileli gösteriye izin ver, güvenlik planını yap', min: 4, tip: 'uzlas', bedel: 6000, txt: 'Salonda ağlayan anneler, ayakta alkışlayan memurlar. {m.kisa} sahneden inerken titriyordu. Gösteri il basınında olumlu haber oldu.', ef: { islah: 5, gerHepsi: -3, rel: { m: [15, 5] }, sicil: 2, iyiHal: { m: 8 } } },
    { t: 'Sadece kurum içi gösteri', min: 3, tip: 'kural', txt: 'Mahkumlar ve personel izledi. Salon kahkahayla doldu.', ef: { islah: 3, gerHepsi: -2, rel: { m: [8, 3] } } },
    { t: 'Provayı izle, oyunculara iyi şanslar dile', min: 1, tip: 'uzlas', txt: '{m.kisa} sizi görünce repliğini unuttu, sonra güldü.', ef: { rel: { m: [6, 2] }, islah: 1 } }
  ] },

{ id: 'tahliye_veda', bas: 'Tahliye Günü', kat: 'İlişki', ikon: 'anahtar', cd: 7, w: 2,
  kim: { m: { grup: ['adli', 'tutuklu', 'koruma'], guvenMin: 35, kosul: function (m) { return !m.lider; } } },
  metin: '{m}’in tahliye müzekkeresi geldi. Emanet eşyasını alırken durdu: “Size bir şey söylemem lazım, çıkmadan.” Sesini alçalttı.',
  sec: [
    { t: 'Dinle ve uğurla', min: 1, tip: 'uzlas',
      txt: function (S, c) { var p = SV.blokKomplolari(c.m.blok).filter(function (x) { return x.bilgi < 2; })[0]; return (p ? '<p class="soz">' + SV.IPUCU_SOHBET[p.id] + '</p><p>Bilgi tehdit panosuna işlendi.</p>' : '<p class="soz">“Burada insan gibi davranan birkaç kişiden biriydiniz. Unutmayacağım.”</p>') + '<p>{m.kisa} elinizi sıktı ve kapıdan çıktı.</p>'; },
      ef: function (S, c) { var p = SV.blokKomplolari(c.m.blok).filter(function (x) { return x.bilgi < 2; })[0]; var o = { cikar: { m: 'Tahliye edildi' }, islah: 1, pm: 1 }; if (p) { o.bilgi = {}; o.bilgi[p.id] = 2; } return o; } },
    { t: '“Yolun açık olsun, bir daha buralara düşme”', min: 1, tip: 'kural', txt: 'Gülümsedi ve sözünü yuttu. Kapı arkasından kapandı.', ef: { cikar: { m: 'Tahliye edildi' }, islah: 1 } }
  ] },

{ id: 'ihbar', bas: 'Kulağa Fısıldanan', kat: 'İstihbarat', ikon: 'kisi', cd: 4,
  w: function (S) { return S.mahkumlar.some(function (m) { return m.aktif && m.guven >= 50 && !m.lider && SV.kapsamda(m.blok); }) ? 3 : 0; },
  kim: { m: { guvenMin: 50, kosul: function (m) { return !m.lider; } } },
  metin: '{m} sayım sırasında yanınızdan geçerken avucunuza katlanmış bir kağıt bıraktı. Üzerinde tek satır var.',
  sec: [
    { t: 'Notu oku', min: 1, tip: 'kural',
      txt: function (S) { var p = Object.keys(S.komplo).map(function (k) { return S.komplo[k]; }).filter(function (x) { return x.aktif && x.bilgi < 2; }).sort(function (a, b) { return b.ilerleme - a.ilerleme; })[0]; return p ? '<p class="soz">' + SV.IPUCU_SOHBET[p.id] + '</p><p>Bilgi tehdit panosuna işlendi.</p>' : '<p class="soz">“Koğuşta bu hafta mal yok. Rahat olun.”</p>'; },
      ef: function (S) { var p = Object.keys(S.komplo).map(function (k) { return S.komplo[k]; }).filter(function (x) { return x.aktif && x.bilgi < 2; }).sort(function (a, b) { return b.ilerleme - a.ilerleme; })[0]; var o = { ist: 8, rel: { m: [-2, 0] } }; if (p) { o.bilgi = {}; o.bilgi[p.id] = 2; } return o; } },
    { t: 'Kağıdı açmadan yırt: muhbir ilişkisi kurmam', min: 1, tip: 'uzlas', txt: '{m.kisa} şaşırdı. “Peki” dedi. Sizi biraz daha fazla saydı; bilgi de kayboldu.', ef: { rel: { m: [0, 6] } } }
  ] },

{ id: 'yemek', bas: 'Yemekte Zehirlenme Şüphesi', kat: 'Sağlık', ikon: 'saglik', cd: 12, w: 1,
  metin: 'Öğle yemeğinden sonra {blok}’ta 30’a yakın mahkumda mide bulantısı ve ishal. Mahkumlar “yemeğe bir şey kattılar” diye bağırıyor; mutfaktan tavuklu pilav çıkmıştı.',
  sec: [
    { t: 'Numune al, İl Sağlık’a bildir, hastaları revirde takip et', min: 3, tip: 'kural', txt: 'Numunelerde bakteri üremesi tespit edildi; yüklenici firmaya cezai işlem uygulandı. Hastalar iyileşti.', ef: { hukuk: 3, ger: -3 }, mev: 'Yemek numunesi saklanır; besin zehirlenmesi bildirimi zorunludur.' },
    { t: 'Revirde tedavi et, mutfağı denetle', min: 1, tip: 'uzlas', txt: 'Revir yoğun bir gün geçirdi. Kimse ağır değil.', ef: { ger: -1 } },
    { t: 'Panik yaratma, “mide virüsü” de', min: 1, tip: 'sert', txt: 'Ertesi gün vaka sayısı 50’yi geçti. İzleme Kurulu açıklama istedi.', ef: { ger: 5, hukuk: -5 } }
  ] },

/* ===================== ÖZEL (planlı) OLAYLAR ===================== */
{ id: 'iyilik', ozel: true, bas: 'Küçük Bir Rica', kat: 'İlişki', ikon: 'belge',
  metin: '{m} sizi bekliyordu. Elinde zarflanmış bir mektup: “Bunu mektup okuma komisyonuna sokmadan postaya atıversen. Annemin hastalığıyla ilgili, mahrem şeyler. Sana güveniyorum.”',
  sec: [
    { t: 'Kibarca reddet: “Mektuplar komisyondan geçer”', min: 1, tip: 'kural', txt: '{m.kisa} gülümsedi ama gözleri gülmedi. “Haklısın, kuralları sen koymadın.”', ef: { rel: { m: [-4, 8] }, sicil: 1 } },
    { t: 'Mektubu al, komisyona kendin teslim et', min: 1, tip: 'kural', txt: 'Komisyon mektubu açtı: içinde bir telefon numarası ve “perşembe” kelimesi var. Notunuz istihbarata gitti.', ef: { rel: { m: [-10, 6] }, ist: 12, plot: { rusvet: -6, kodlu: -6 } } },
    { t: 'Kabul et; kimse bilmez', min: 1, tip: 'yoz', txt: 'Mektubu postaya attınız. Artık sizden bir şey istemek onlar için daha kolay.', ef: { rel: { m: [12, -12] }, sicil: -4, plot: { rusvet: 10, kodlu: 8 }, kac: 4 } }
  ] },

{ id: 'aclik_basla', ozel: true, bas: 'Açlık Grevi İlanı', kat: 'Kriz', ikon: 'alarm',
  metin: '{m} D Blok’un ortak alanında yazılı bir açıklama okudu: talepleri karşılanana kadar dönüşümsüz açlık grevine başlıyorlar. Sohbet hakkı, yayın serbestisi ve revir çıkışları. Listede 14 imza var.',
  sec: [
    { t: 'Grev ilanını tutanağa geçir, kurum tabibiyle sağlık takibi başlat', min: 1, tip: 'kural', txt: 'Tutanak tutuldu, tabip ilk muayeneleri yaptı. Grevciler su, şeker ve tuz alıyor.', ef: { hukuk: 2 }, fn: function (S, c) { SV.aclikBaslat(c); S.kriz.tibbi = true; } },
    { t: 'Temsilcilerle hemen masaya otur', min: 4, tip: 'uzlas', p: function (S, c) { return 0.35 + (c.m ? c.m.guven / 150 : 0) + (S.k.hukuk - 50) / 150; },
      ok: { txt: 'Uzun bir görüşmeden sonra revir çizelgesi ve yayın talepleri için yazılı takvim verildi. Grev başlamadan sona erdi.', ef: { hukuk: 3, gerB: { D: -8 }, rel: { m: [8, 6] }, sicil: 3 } },
      no: { txt: 'Görüşme sonuçsuz kaldı. Grev başladı.', ef: { gerB: { D: 3 } }, fn: function (S, c) { SV.aclikBaslat(c); } } },
    { t: 'Grev ilanını görmezden gel', min: 1, tip: 'sert', txt: 'Grev başladı. Kimse sağlık takibini planlamadı.', ef: { hukuk: -2 }, fn: function (S, c) { SV.aclikBaslat(c); } }
  ] },

{ id: 'aclik_gun', ozel: true, bas: 'Açlık Grevi · {aclik}. gün', kat: 'Kriz', ikon: 'saglik',
  metin: function (S) {
    var k = S.kriz; if (!k) return 'Grev sona erdi.';
    var dur = k.saglik > 70 ? 'Grevcilerin genel durumu iyi; kilo kayıpları başladı.' : k.saglik > 45 ? 'Baş dönmesi, tansiyon düşüklüğü ve bayılmalar başladı.' : 'Kurum tabibi uyarıyor: bazı grevcilerde kalıcı hasar riski var, B1 vitamini eksikliği belirtileri görülüyor.';
    return 'D Blok’ta ' + k.katilim + ' hükümlünün açlık grevi sürüyor. ' + dur + '<div class="cipler"><span class="cip">Grevci sağlığı ' + Math.round(k.saglik) + '/100</span>' + (k.tibbi ? '<span class="cip iyi">Tıbbi takip var</span>' : '<span class="cip kotu">Tıbbi takip yok</span>') + '</div>';
  },
  sec: [
    { t: 'Tıbbi takibi Malta Bildirgesi’ne uygun yürüt (gönüllülük, bilgilendirme)', min: 1, tip: 'kural', gizle: function (S) { return S.kriz && S.kriz.tibbi; }, txt: 'Kurum tabibi her grevciyle ayrı ayrı görüştü, bilgilendirilmiş onam alındı; günlük takip başladı.', ef: { hukuk: 3 }, fn: function (S) { if (S.kriz) S.kriz.tibbi = true; }, mev: 'Malta Bildirgesi: Hekim grevcinin özerkliğine saygı gösterir; zorla besleme kabul edilemez.' },
    { t: 'Grev temsilcisiyle müzakere et', min: 4, tip: 'uzlas', ep: 1, p: function (S, c) { return 0.25 + (S.kriz ? S.kriz.muz * 0.18 : 0) + (c.m ? c.m.guven / 200 : 0) + (S.k.hukuk - 50) / 200; },
      ok: { txt: 'Revir ve yayın talepleri için yazılı takvim verildi. Grevciler grevi sonlandırdı; ilk çorba saat 18:00’de dağıtıldı.', ef: { hukuk: 3, sicil: 4, gerB: { D: -10 }, rel: { m: [8, 6] } }, fn: function () { SV.aclikBitir('müzakere ile'); } },
      no: { txt: 'Görüşme olumlu geçti ama temsilciler “yazılı karar görmeden olmaz” diyor.', ef: { rel: { m: [4, 2] } }, fn: function (S) { if (S.kriz) S.kriz.muz++; } } },
    { t: 'Sohbet hakkını haftada 10 saate çıkar (hukuka uygun talep)', min: 5, tip: 'uzlas', gizle: function (S) { return S.pol.sohbet === '10'; }, txt: 'Karar duyuruldu. Grev aynı akşam sona erdi.', ef: { pol: { sohbet: '10' }, gerB: { D: -12 }, plot: { radikal: 8 }, sicil: 2 }, fn: function () { SV.aclikBitir('sohbet hakkının genişletilmesiyle'); } },
    { t: 'Grevcilere disiplin soruşturması aç', min: 3, tip: 'sert', txt: 'Soruşturma açıldı. Grev sertleşti; dışarıda destek eylemleri başladı.', ef: { hukuk: -4, gerB: { D: 8 } }, fn: function (S) { if (S.kriz) S.kriz.muz = Math.max(0, S.kriz.muz - 1); } },
    { t: 'Zorla besleme talimatı ver', min: 5, tip: 'sert', gizle: function (S) { return !S.kriz || S.kriz.saglik > 55; }, txt: 'Kurum tabibi talimatı uygulamayı reddetti ve tutanak tuttu. Olay Tabip Odası ve İzleme Kurulu’na yansıdı.', ef: { hukuk: -15, sicil: -10, pm: -4, gerB: { D: 10 } }, mev: 'AİHM, Nevmerzhitsky/Ukrayna: Tıbbi zorunluluk ve usul güvenceleri olmadan zorla besleme kötü muameledir.' },
    { t: 'Bekle; grev kendiliğinden kırılır', min: 1, tip: 'sert', txt: 'Bir gün daha geçti.', ef: { gerB: { D: 2 } } }
  ] },

{ id: 'buyuk_kacak', ozel: true, bas: 'Büyük Paket', kat: 'Yolsuzluk', ikon: 'para',
  metin: 'C Blok’ta bir gecede telefon sayısı ikiye katlandı: koğuşlarda yeni model akıllı telefonlar, şarj aletleri, hatta bir dizüstü bilgisayar dolaşıyor. İçeriden biri büyük bir paketi geçirmiş. {m} keyifli.',
  sec: [
    { t: 'Jandarma ve K9 destekli genel arama talep et', min: 4, tip: 'sert', ep: 1, txt: 'Köpekli aramada 14 telefon, bir dizüstü bilgisayar ve 600 gram madde ele geçirildi.', ef: { kac: -40, yakalama: 1, telefon: 2, ger: 8, guv: 3, sicil: 2 } },
    { t: 'Kamera ve personel giriş kayıtlarını incele: kim taşıdı?', min: 2, tip: 'kural', ep: 1, p: function (S) { return S.don.cctv ? 0.85 : 0.5; },
      ok: { txt: 'Nöbet değişiminde {p}’in çantasıyla X-ray’i atladığı görüldü. Başsavcılığa suç duyurusu yapıldı.', ef: { pSupheli: true, bilgi: { rusvet: 2 }, ist: 15 } },
      no: { txt: 'Kayıtlar yetersiz; kimin taşıdığı belirsiz.', ef: { ist: 5 } } },
    { t: 'Blok genel araması', min: 2, tip: 'sert', ep: 2, txt: 'Aramada sekiz telefon ve madde ele geçirildi.', ef: { kac: -25, yakalama: 1, telefon: 1, ger: 6 } },
    { t: 'Durumu amire rapor et', min: 1, tip: 'kural', txt: 'Rapor iletildi.', ef: { ist: 4 } }
  ] },

{ id: 'radikal_kriz', ozel: true, bas: 'Devşirme', kat: 'Güvenlik', ikon: 'alarm',
  metin: 'A Blok’ta iki genç adli hükümlü, {m}’in “talebesi” olduklarını açıkça söylüyor; koğuşta sigara içenlere, televizyon izleyenlere saldırdılar. Diğer mahkumlar korku içinde.',
  sec: [
    { t: 'İki genci ayrı odalara al; psikososyal servis ve manevi danışmanla çalış', min: 4, tip: 'uzlas', txt: 'Gençler ayrıştırıldı ve bireysel programa alındı. Biri iki hafta sonra ailesiyle görüşmeyi kabul etti.', ef: { gerB: { A: -6 }, islah: 2, hukuk: 2 } },
    { t: '{m.kisa}’i tek kişilik odaya al; temasları kes', min: 4, tip: 'sert', txt: '{m.kisa} E Blok’a alındı. Etkisi kırıldı ama örgüt “zulüm” propagandası yapıyor.', ef: { tasi: { m: 'E' }, gerB: { A: -4, D: 6 }, hukuk: -1 } },
    { t: 'Saldıranlar hakkında tutanak ve disiplin', min: 1, tip: 'kural', txt: 'Tutanaklar tutuldu. Etki kökünden çözülmedi.', ef: { gerB: { A: 2 }, duz: 2 } },
    { t: 'Dini mesele, karışma', min: 1, tip: 'sert', txt: 'Bir hafta sonra A Blok’ta üç koğuş daha “talebe” oldu.', ef: { gerB: { A: 8 }, hukuk: -3, guv: -3 } }
  ] },

{ id: 'kodlu_talimat', ozel: true, bas: 'Dışarıya Ulaşan Talimat', kat: 'İstihbarat', ikon: 'telsiz',
  metin: 'Emniyetten gelen yazı: çökertilen bir hücrede ele geçirilen notlarda {m}’in mektuplarıyla birebir aynı ifadeler ve “içeriden talimat” kaydı var. Kurumun haberleşme denetimi sorgulanıyor.',
  sec: [
    { t: 'Mektup okuma komisyonunun son üç aylık kayıtlarını Başsavcılığa sun', min: 3, tip: 'kural', txt: 'Kayıtlar incelendi. Eksiklikler tespit edildi ama kurumun işbirliği tutanağa geçti.', ef: { hukuk: 1, istB: { D: 15 } } },
    { t: '{m.kisa} için haberleşme tedbiri talep et (infaz hakimliği)', min: 5, tip: 'kural', ep: 1, txt: 'İnfaz hakimi mektup ve telefon görüşmelerine sınırlama getirdi.', ef: { hukuk: 2, sicil: 2, gerB: { D: 3 }, rel: { m: [-10, 4] } } },
    { t: 'Komisyonu “ihmal” gerekçesiyle değiştir', min: 4, tip: 'sert', txt: 'Komisyon üyeleri değiştirildi. Personel huzursuz.', ef: { pm: -4, hukuk: -1 } }
  ] },

{ id: 'firari_yakalandi', ozel: true, bas: 'Firari Yakalandı', kat: 'Güvenlik', ikon: 'kilit',
  metin: 'Jandarma, firari hükümlünün iki ilçe ötede bir bağ evinde yakalandığını bildirdi. Kuruma iade ediliyor. Medyanın gözü üzerinizde.',
  sec: [
    { t: 'Teslim al, sağlık kontrolü yap, tek kişilik odaya yerleştir', min: 1, tip: 'kural', txt: 'İade işlemi tutanakla yapıldı. Firar soruşturması sürüyor.', ef: { guv: 4, sicil: 4, hukuk: 1 },
      fn: function (S) { var m = S.mahkumlar.filter(function (x) { return x.cikis === 'Firar etti'; })[0]; if (m) { m.aktif = true; m.cikis = null; m.blok = 'E'; S.bloklar.E.mevcut++; m.hucre = S.gun + 10; if (m.ozellik.indexOf('Firar Geçmişi') < 0) m.ozellik.push('Firar Geçmişi'); } } }
  ] }
];

/* ===================== KRİZ MASALARI ===================== */
SV.KRIZLER = {
  isyan: {
    bas: 'İSYAN · {blok}',
    giris: '{blok}’ta mahkumlar yatakhanelere barikat kurdu, kamera kablolarını kopardı, sayım yaptırmıyorlar. Koridorda iki memur mahsur kalma riskinde. İçeriden yükselen ses: “Müdür gelsin!”',
    asamalar: [
      { bas: 'İlk dakikalar', sec: [
        { t: 'Personeli geri çek, bloğu dışarıdan izole et', min: 1, tip: 'kural', puan: { can: 2, kontrol: 1, hukuk: 1 }, txt: 'İki memur son anda kapıdan çıkarıldı. Blok dışarıdan kilitlendi.' },
        { t: 'Mevcut ekiple hemen içeri dal', min: 1, tip: 'sert', puan: { can: -2, kontrol: 1, hukuk: -1 }, txt: 'Barikatın önünde ekip geri püskürtüldü; bir memur yaralı.' },
        { t: 'Kapı aralığından elebaşlarıyla konuş', min: 1, tip: 'uzlas', puan: { can: 1, kontrol: 0, hukuk: 1 }, txt: 'Sesinizi duydular. Bağırışlar azaldı, bir isim öne çıktı.' }] },
      { bas: 'Bildirim ve kriz masası', sec: [
        { t: 'Başsavcıyı, jandarmayı ve CTE’yi derhal bilgilendir; kriz masası kur', min: 4, tip: 'kural', puan: { hukuk: 2, kontrol: 1 }, txt: 'Başsavcı yolda; jandarma müdahale timi kurum önünde hazır bekliyor.' },
        { t: 'Önce kendimiz bastıralım, sonra raporlarız', min: 4, tip: 'sert', puan: { hukuk: -3, kontrol: 1 }, txt: 'Kimseye haber verilmedi. Sorumluluk tamamen kurumda.' }] },
      { bas: 'Müzakere', sec: [
        { t: 'Talepleri dinle; hukuka uygun olanlar için yazılı takvim ver', min: 5, tip: 'uzlas', puan: { can: 2, kontrol: 1, hukuk: 1 }, txt: 'Talep listesi: sıcak su, kalabalık koğuşlar, görüş kısıtlamaları. Üçü için takvim verildi.' },
        { t: 'Hiçbir talep konuşulmaz; teslim olun çağrısı', min: 5, tip: 'sert', puan: { kontrol: 1, can: -1 }, txt: 'Çağrı megafonla yapıldı. İçeride yatak süngerleri tutuşturuldu.' },
        { t: 'Su ve elektriği kes, zamanla yıprat', min: 5, tip: 'kural', puan: { kontrol: 1, can: -1, hukuk: -2 }, txt: 'Karanlık ve susuzluk içeridekileri sertleştirdi.' }] },
      { bas: 'Çözüm', sec: [
        { t: 'İkna ile teslim; ardından tek tek arama ve sağlık kontrolü', min: 5, tip: 'uzlas', puan: { can: 2, hukuk: 2 }, txt: 'Mahkumlar gruplar halinde çıktı; her biri doktor kontrolünden geçti.' },
        { t: 'Başsavcı talimatıyla jandarma destekli kontrollü müdahale', min: 5, tip: 'kural', puan: { kontrol: 3, hukuk: 1 }, txt: 'Kalkan hattıyla blok adım adım geri alındı; orantılı güç kullanıldı, her aşama kayıtta.' },
        { t: 'Biber gazı ve copla derhal tahliye', min: 5, tip: 'sert', puan: { kontrol: 2, can: -2, hukuk: -3 }, txt: 'Blok on dakikada boşaltıldı. Koridor kan içinde.' }] }
    ],
    esik: [9, 4],
    sonuc: {
      iyi: { baslik: 'İsyan kansız sona erdi', txt: 'Blok kontrol altına alındı. Ağır yaralı yok, hasar tespiti yapıldı. Elebaşları hakkında disiplin ve adli süreç başladı. Kriz yönetimi CTE raporunda örnek gösterildi.', ef: { duz: 6, guv: 4, sicil: 6, ger: -25, isyan: 1 } },
      orta: { baslik: 'İsyan bastırıldı, bedeli ağır', txt: 'Blok geri alındı; yaralılar var, koğuşlar kullanılamaz durumda. Onarım maliyeti yüksek.', ef: { duz: 2, ger: -12, sicil: -2, butce: -60000, pm: -4, isyan: 1 } },
      kotu: { baslik: 'İsyan kontrolden çıktı', txt: 'Saatler süren arbedede çok sayıda yaralı var; blok tamamen tahrip oldu. Başsavcılık ve müfettişler kurumda. Kriz yönetimi ağır eleştiri aldı.', ef: { duz: -8, guv: -8, sicil: -15, ger: -5, butce: -150000, pm: -8, hukuk: -5, isyan: 1 } }
    }
  },
  rehine: {
    bas: 'REHİNE · {blok}',
    kim: function (m) { return m.ozellik.indexOf('Saldırgan') >= 0; },
    giris: '{m}, revir koridorunda bir sağlık personelini kolundan yakalamış; boğazına keskinleştirilmiş bir diş fırçası dayıyor. “Kimse yaklaşmasın! Nakil istiyorum, basın istiyorum!”',
    asamalar: [
      { bas: 'Temas', sec: [
        { t: 'Mesafeyi koru, sakin sesle konuş, kimseyi yaklaştırma', min: 1, tip: 'uzlas', puan: { can: 3, hukuk: 1 }, txt: 'Göz temasını kesmeden konuşmaya başladınız. Elinin titremesi azaldı.' },
        { t: 'Ani hamleyle silahı al', min: 1, tip: 'sert', puan: { can: -3, kontrol: 2 }, txt: 'Hamle yarım kaldı; rehinenin boynunda bir kesik.' },
        { t: 'Koridoru boşalt, ekibi pozisyona al', min: 2, tip: 'kural', puan: { kontrol: 2, can: 1 }, txt: 'Ekip görünmeyen noktalara yerleşti.' }] },
      { bas: 'Müzakere', sec: [
        { t: 'Müzakereci olarak konuş: zaman kazan, ihtiyaçlarını öğren', min: 3, tip: 'uzlas', puan: { can: 2, kontrol: 1, hukuk: 1 }, txt: 'Asıl derdi annesinin hastalığı ve cevapsız nakil dilekçesi.' },
        { t: 'Taleplerini kabul ediyormuş gibi yap', min: 3, tip: 'sert', puan: { can: 1, kontrol: 1, hukuk: -1 }, txt: 'Bir süre işe yaradı; sonra yalanı sezdi.' },
        { t: 'Ailesini telefonla bağla', min: 4, tip: 'kural', puan: { can: 2, hukuk: 1 }, txt: 'Annesinin sesi koridorda yankılandı. Ağlamaya başladı.' }] },
      { bas: 'Çözüm', sec: [
        { t: 'Teslim olması için güvence ver: yasal haklar, sağlık kontrolü, avukat', min: 4, tip: 'uzlas', puan: { can: 3, hukuk: 2 }, txt: 'Diş fırçasını yere bıraktı ve dizlerinin üstüne çöktü.' },
        { t: 'Taktik müdahale: anı kollayarak etkisiz hale getir', min: 4, tip: 'kural', puan: { kontrol: 3, can: 0 }, txt: 'Ekip tek hamlede girdi.' },
        { t: 'Zor kullanarak hemen bitir', min: 2, tip: 'sert', puan: { kontrol: 2, can: -2, hukuk: -2 }, txt: 'Arbede kısa ama sert oldu.' }] }
    ],
    esik: [8, 4],
    sonuc: {
      iyi: { baslik: 'Rehine sağ salim kurtarıldı', txt: 'Rehine hafif sıyrıklarla kurtuldu. {m} teslim oldu; hakkında TCK 109 ve disiplin süreci başladı. Müzakere kayıtları eğitim materyali yapılacak.', ef: { sicil: 7, pm: 4, duz: 3, disiplin: { m: 'saldiri' }, hukuk: 2 } },
      orta: { baslik: 'Rehine kurtarıldı, yaralı', txt: 'Rehine yaralı olarak kurtarıldı ve hastaneye kaldırıldı. {m} etkisiz hale getirildi.', ef: { sicil: -1, pm: -4, duz: 1, disiplin: { m: 'saldiri' } } },
      kotu: { baslik: 'Ağır yaralanma', txt: 'Müdahale sırasında rehine boynundan ağır yaralandı. Kurtarıldı ama yoğun bakımda. Personel şokta; soruşturma açıldı.', ef: { sicil: -14, pm: -12, duz: -4, guv: -5, disiplin: { m: 'saldiri' } } }
    }
  },
  firar: {
    bas: 'FİRAR GİRİŞİMİ · E Blok', blok: 'E',
    kim: function (m) { return m.grup === 'tehlikeli'; },
    giris: 'Saat 03:12. E Blok kamerasında hareket: {m} pencere demirini kesmiş, çarşaftan halatla dış avluya iniyor. Kule nöbetindeki jandarma henüz fark etmedi.',
    asamalar: [
      { bas: 'Alarm', sec: [
        { t: 'Genel alarmı ver, tüm kapıları kilitle, kuleye telsizle haber ver', min: 1, tip: 'kural', puan: { kontrol: 3, can: 1, hukuk: 1 }, txt: 'Sirenler çaldı; kurum kilitlendi. Kule projektörleri avluyu tarıyor.' },
        { t: 'Tek başına peşinden avluya koş', min: 1, tip: 'sert', puan: { kontrol: 1, can: -2 }, txt: 'Avluya koştunuz; karanlıkta tökezlediniz. Yalnızsınız.' },
        { t: 'Önce başmemuru ara, emir bekle', min: 1, tip: 'uzlas', puan: { kontrol: -1, can: 1 }, txt: 'Telefonda geçen iki dakika uzun bir süre.' }] },
      { bas: 'Dış güvenlik', sec: [
        { t: 'Jandarmadan çevre kordonu ve yol kontrolü talep et', min: 2, tip: 'kural', puan: { kontrol: 3, hukuk: 1 }, txt: 'Jandarma çevre yollarına kontrol noktası kurdu.' },
        { t: 'Kurum personeliyle duvar diplerini tara', min: 1, tip: 'sert', puan: { kontrol: 1, can: -1 }, txt: 'Personel duvar diplerinde el fenerleriyle arıyor.' }] },
      { bas: 'Sayım ve tespit', sec: [
        { t: 'Olağanüstü sayım yap, diğer bloklarda bağlantı ara', min: 2, tip: 'kural', puan: { kontrol: 2, hukuk: 1 }, txt: 'Sayımda başka eksik yok. Odada dışarıdan bir aracın plakası yazılı not bulundu.' },
        { t: 'Firarinin yan oda komşularını derhal sorgula', min: 3, tip: 'sert', puan: { kontrol: 1, hukuk: -1 }, txt: 'Sert sorgu bilgi vermedi ama şikayetlere yol açtı.' },
        { t: 'Başsavcılığa ve CTE’ye derhal bildir', min: 4, tip: 'uzlas', puan: { hukuk: 2, kontrol: 1 }, txt: 'Bildirimler yapıldı; Başsavcı olay yerine geliyor.' }] }
    ],
    esik: [7, 3.5],
    mod: function (S) { return (SV.kapsama('E') - 1) * 3 + (S.don.cctv ? 1 : 0); },
    sonuc: {
      iyi: { baslik: 'Firar önlendi', txt: '{m} dış duvarın dibinde, kule projektörünün altında yakalandı. Yaralanan yok. Kamera kayıtları ve tutanaklar eksiksiz.', ef: { guv: 5, sicil: 6, duz: 3, disiplin: { m: 'firar' } }, fn: function (S, c) { if (c.m) c.m.hucre = S.gun + 10; } },
      orta: { baslik: 'Firar son anda önlendi', txt: '{m} dış duvarı aştı ama 300 metre ötede jandarma kontrol noktasında yakalandı. Hakkında TCK 292 kapsamında işlem yapıldı; nöbet düzeni soruşturulacak.', ef: { guv: -2, sicil: -2, disiplin: { m: 'firar' } } },
      kotu: { baslik: 'Firar etti', txt: '{m} sisin içinde kayboldu. Sabah sayımında E Blok’ta bir eksik olacak. Basın kurumun önünde; Başsavcılık nöbetteki personel hakkında soruşturma başlattı.', ef: { guv: -15, sicil: -18, duz: -6, pm: -6, firar: 1, gerHepsi: 4 },
        fn: function (S, c) { if (c.m) { c.m.aktif = false; c.m.cikis = 'Firar etti'; S.bloklar.E.mevcut--; S.bloklar.E.eksik = 1; } if (Math.random() < 0.65) S.planli.push({ id: 'firari_yakalandi', gun: S.gun + SV.u.RI(2, 5) }); } }
    }
  },
  cete: {
    bas: 'ÇETE HESAPLAŞMASI · C Blok', blok: 'C',
    kim: function (m) { return m.grup === 'organize' && m.lider; },
    giris: 'Havalandırmada bir anda iki grup birbirine girdi: Akrep Çetesi ile Kuzgunoğulları. Şişler, muştalar, kırık sandalye ayakları. İlk yaralı yere düştü bile.',
    asamalar: [
      { bas: 'Müdahale', sec: [
        { t: 'Havalandırma kapılarını kilitle, maskeli müdahale ekibini çağır', min: 1, tip: 'kural', puan: { kontrol: 2, can: 1 }, txt: 'Kapılar kilitlendi; ekip hazırlanıyor. İçeride kavga sürüyor.' },
        { t: 'Düdük ve megafonla dağılma çağrısı yap', min: 1, tip: 'uzlas', puan: { can: 1 }, txt: 'Bazıları geri çekildi; çekirdek grup durmuyor.' },
        { t: 'Ekiple hemen dal', min: 1, tip: 'sert', puan: { kontrol: 2, can: -1 }, txt: 'Ekip içeride; iki memur bıçak darbesinden kıl payı kurtuldu.' }] },
      { bas: 'Yaralılar', sec: [
        { t: 'Önce yaralıları çek; revir ve ambulans koordinasyonu', min: 1, tip: 'uzlas', puan: { can: 3, hukuk: 1 }, txt: 'Üç ağır yaralı ambulanslarla hastaneye yetiştirildi.' },
        { t: 'Önce elebaşlarını ayır', min: 2, tip: 'sert', puan: { kontrol: 2 }, txt: 'Liderler ayrıldı; yaralılar bir süre yerde kaldı.' }] },
      { bas: 'Sonrası', sec: [
        { t: 'Liderlerin ayrı kurumlara nakli için acil talep', min: 5, tip: 'kural', puan: { kontrol: 2, hukuk: 1 }, txt: 'CTE acil nakil talebini değerlendirmeye aldı.' },
        { t: 'Blokta genel arama ve delil tespiti', min: 2, tip: 'uzlas', puan: { kontrol: 2, hukuk: 1 }, txt: 'Olay yerinde dokuz kesici alet bulundu; delil tespiti yapıldı.' },
        { t: 'Bütün bloğa bir ay görüş yasağı', min: 4, tip: 'sert', puan: { kontrol: 1, hukuk: -3 }, txt: 'Toplu yasak tepki çekti.' }] }
    ],
    esik: [7, 3],
    sonuc: {
      iyi: { baslik: 'Hesaplaşma kontrol altına alındı', txt: 'Olay kısa sürede bastırıldı; ağır yaralıların hayati tehlikesi yok. Delil tespiti eksiksiz.', ef: { duz: 4, sicil: 4, ger: -15, kac: -15, yakalama: 1 } },
      orta: { baslik: 'Ağır yaralılar var', txt: 'Olay bastırıldı ama iki mahkum yoğun bakımda. Kurum basında.', ef: { duz: -2, sicil: -3, ger: -8, saldiri: 1 } },
      kotu: { baslik: 'Ölümle sonuçlanan kavga', txt: 'Bir mahkum hastanede hayatını kaybetti. Başsavcılık ve müfettişler kurumda; kamuoyu “cezaevinde çete savaşı” diye konuşuyor.', ef: { duz: -8, sicil: -15, hukuk: -8, ger: -3, olum: 1, pm: -6 } }
    }
  }
};

SV.OLAY_MAP = {};
SV.OLAYLAR.forEach(function (e) { SV.OLAY_MAP[e.id] = e; });
})();
