/* Sayım Vakti — kurum yaşamı olayları */
(function () {
'use strict';
var SV = window.SV;
function blokPlot(c, v) { var o = {}; SV.blokKomplolari(c.blok).forEach(function (p) { o[p.id] = v; }); return o; }

var YENI = [
/* ===================== GÜVENLİK VE LOJİSTİK ===================== */
{ id: 'drone', bas: 'Gökyüzünden Paket', kat: 'Güvenlik', ikon: 'alarm', blk: ['A', 'B', 'C', 'D'], cd: 6,
  w: function (S) { return S.don.antidrone ? 0.25 : 1.8; },
  metin: 'Saat {saat}. {blok} havalandırmasının üstünde bir vızıltı: siyah bir drone alçalıyor ve tel örgünün dibine bantlı bir paket bırakıyor. Havalandırmadaki mahkumlar pakete doğru koşmaya başladı.',
  sec: [
    { t: 'Havalandırmayı derhal boşalt, paketi ele geçir', min: 1, tip: 'kural', p: function (S, c) { return 0.45 + Math.min(c.kap, 1.2) / 3; },
      ok: { txt: 'Paket mahkumlardan önce alındı: dört telefon, iki şarj aleti ve sentetik madde. Tutanakla muhafazaya alındı.', ef: { yakalama: 1, telefon: 1, kac: -2, guv: 1, sicil: 2 } },
      no: { txt: 'Paket kalabalığın içinde kayboldu. Kimin aldığını gören yok.', ef: { kac: 8, duz: -2 } } },
    { t: 'Jandarmaya bildir: çevrede drone operatörünü aratsın', min: 2, tip: 'kural', txt: 'Jandarma kurumun 800 metre ötesinde bekleyen bir aracı durdurdu; araçta ikinci bir drone ve kumanda vardı. Suç duyurusu yapıldı. Paket ise koğuşa ulaştı.', ef: { guv: 3, hukuk: 1, ist: 10, kac: 4 } },
    { t: 'Anti-drone sistemi kur', min: 5, tip: 'sert', bedel: 200000, gizle: function (S) { return S.don.antidrone; }, txt: 'İhale hızlandırıldı, sistem kuruldu. Kurum hava sahası artık izleniyor.', ef: { guv: 4, kac: 4 }, fn: function (S) { S.don.antidrone = true; } },
    { t: 'Havalandırmadakileri tek tek üst aramasından geçir', min: 1, tip: 'sert', ep: 1, txt: 'Bir saat süren aramada paketin yarısı bulundu; havalandırma saati yanan mahkumlar öfkeli.', ef: { yakalama: 1, kac: 2, ger: 5 } }
  ] },

{ id: 'duvar_paket', bas: 'Duvar Üstünden Atılan Top', kat: 'Güvenlik', ikon: 'alarm', blk: ['A', 'B'], cd: 6, w: function (S) { return S.don.antidrone ? 1.2 : 0.8; },
  metin: 'Spor alanının dış duvarından içeri bir tenis topu fırlatıldı. Top yarıya kadar kesilmiş, içi bantla doldurulmuş. Hemen ardından ikincisi geliyor; dışarıdan bir motosiklet sesi uzaklaşıyor.',
  sec: [
    { t: 'Topları topla, dış güvenliğe plaka için haber ver', min: 1, tip: 'kural', txt: 'İki topun içinden SIM kartlar ve hap çıktı. Jandarma kamera kayıtlarından motosikletin plakasını tespit etti.', ef: { yakalama: 1, kac: -3, guv: 2, ist: 6 } },
    { t: 'Duvar dibine kamera ve gece nöbeti koy', min: 2, tip: 'sert', txt: 'Yeni nöbet noktası kuruldu. Atışlar kesildi ama ekip bir kişi daha eksik çalışıyor.', ef: { guv: 3, pm: -2, personelYor: 2 } },
    { t: 'Topu yerinde bırak, kimin alacağını kameradan izle', min: 2, tip: 'uzlas', p: 0.55,
      ok: { txt: 'Topu almaya gelen mahkum ve onu yönlendiren “abi” kayıtta. Ağın bir halkası ortaya çıktı.', ef: { ist: 18, yakalama: 1, bilgi: { rusvet: 1 } } },
      no: { txt: 'Top kör noktadan alındı. İçindekiler koğuşa girdi.', ef: { kac: 5 } } }
  ] },

{ id: 'anahtar', bas: 'Kayıp Anahtar', kat: 'Güvenlik', ikon: 'anahtar', cd: 15, w: 0.8,
  metin: 'Vardiya devrinde {blok} koridor kapısının yedek anahtarı anahtar panosunda yok. Zimmet defterindeki son imza dün gece nöbetinden. Kimse nerede olduğunu bilmiyor.',
  sec: [
    { t: 'Olağanüstü sayım ve anahtar araması yap', min: 2, tip: 'kural', ep: 1, p: 0.6,
      ok: { txt: 'Anahtar nöbet kulübesindeki dolabın arkasına düşmüş halde bulundu. Olay tutanağa geçti.', ef: { guv: 2, hukuk: 1, pm: -1 } },
      no: { txt: 'Anahtar bulunamadı. Kilitler değiştirilene kadar ek nöbet konuldu.', ef: { guv: -3, pm: -3, personelYor: 3 } } },
    { t: 'Bloğun bütün kilitlerini değiştir', min: 5, tip: 'kural', bedel: 35000, txt: 'Koridor ve oda kilitleri aynı gün değiştirildi; anahtar zimmet defteri yeniden düzenlendi.', ef: { guv: 4, hukuk: 1, altyapi: 2 } },
    { t: 'Gece nöbetindeki memuru sorgula', min: 2, tip: 'sert', p: 0.5,
      ok: { txt: 'Memur anahtarı yanlışlıkla cebinde eve götürdüğünü itiraf etti ve geri getirdi. Uyarı aldı.', ef: { guv: 1, pm: -2 } },
      no: { txt: '“Ben panoya asmıştım” diyor. Ekip “günah keçisi arıyorlar” diye kırgın.', ef: { pm: -5 } } },
    { t: 'Kayda geçirme, sessizce yedeğini çıkart', min: 1, tip: 'yoz', p: 0.5,
      ok: { txt: 'Kimse fark etmedi. Kayıp anahtar hâlâ bir yerde.', ef: { guv: -2, plot: { firar: 8 } } },
      no: { txt: 'Haftalık denetimde zimmet defteri ile pano uyuşmadı. Hakkınızda tutanak tutuldu.', ef: { sicil: -8, guv: -3 } } }
  ] },

{ id: 'kamera_ariza', bas: 'Kör Nokta', kat: 'Güvenlik', ikon: 'kamera', blk: ['A', 'C', 'D', 'E'], cd: 8, w: function (S) { return S.altyapi < 45 ? 2 : 0.9; },
  metin: '{blok} koridorundaki iki kamera gece yarısından beri kayıt almıyor. Teknik servis aradı: parça yok, en erken üç gün sonra.',
  sec: [
    { t: 'Acil parça tedariki ve onarım', min: 5, tip: 'kural', bedel: 25000, txt: 'Parça başka bir kurumdan ödünç alındı; kameralar akşam devreye girdi.', ef: { guv: 2, altyapi: 1 } },
    { t: 'Onarım bitene kadar koridora ek nöbetçi koy', min: 2, tip: 'sert', txt: 'Kör nokta insan gözüyle kapatıldı; ekip yoruluyor.', ef: { guv: 1, pm: -2, personelYor: 3 } },
    { t: 'Kör noktayı sık koğuş turlarıyla kapat', min: 1, tip: 'uzlas', ep: 1, txt: 'Her saat başı tur attınız. Koridorda kimse uzun süre durmadı.', ef: { ist: 6, ger: -1 } },
    { t: 'Bekle; parça gelir', min: 1, tip: 'kural', txt: 'Üç gün boyunca o koridorda ne olduğunu kimse görmedi.', ef: function (S, c) { return { kac: 6, plot: blokPlot(c, 6) }; } }
  ] },

{ id: 'elektrik', bas: 'Karanlık Gece', kat: 'Kurum', ikon: 'alarm', cd: 10, w: function (S) { return S.altyapi < 45 ? 2 : 0.7; },
  metin: 'Saat 22:40. Trafo arızası; kurum karanlığa gömüldü. Jeneratör çalıştı ama yalnızca kontrol merkezine ve revire yetiyor. Koğuşlarda ıslıklar ve bağırışlar.',
  sec: [
    { t: 'Tüm personeli bloklara dağıt, el feneriyle sayım yap', min: 2, tip: 'kural', p: function (S) { return 0.5 + S.tatbikat * 0.1; },
      ok: { txt: 'Sayım el fenerleriyle tamamlandı; elektrik iki saat sonra geldi. Olay yok.', ef: { guv: 2, duz: 3 } },
      no: { txt: 'Karanlıkta iki koğuşta kavga çıktı; sayım ancak sabaha karşı tutturulabildi.', ef: { duz: -3, gerHepsi: 3 } } },
    { t: 'Elektrik dağıtım şirketinden acil müdahale iste', min: 3, tip: 'kural', txt: 'Ekip iki saatte geldi; koğuşlar sabaha kadar gergin kaldı.', ef: { gerHepsi: 1 } },
    { t: 'Jeneratör yükünü bloklara aktar; revir ve kamera kısıtlı kalsın', min: 4, tip: 'sert', p: 0.6,
      ok: { txt: 'Koğuşlar aydınlandı, ortalık sakinleşti.', ef: { gerHepsi: -2 } },
      no: { txt: 'Kameralar kapanınca kontrol merkezi kör kaldı; E Blok’ta pencere demirinden sesler geldi.', ef: { guv: -3, plot: { firar: 8 } } } },
    { t: 'Kapıları kontrol et, sabahı bekle', min: 1, tip: 'uzlas', txt: 'Uzun bir gece. Sabah tesisat daha da yıpranmış.', ef: { gerHepsi: 4, altyapi: -2 } }
  ] },

{ id: 'sayim_uyusmazlik', bas: 'Sayım Tutmuyor', kat: 'Güvenlik', ikon: 'kilit', cd: 10, w: 1,
  metin: 'Akşam sayımı: {blok}’ta bir kişi eksik. Koğuş kapıları kilitli, firar alarmı yok. Telsizde kısa bir sessizlik.',
  sec: [
    { t: 'Kurumu kilitle; sayımı revir ve sevk defterleriyle karşılaştır', min: 2, tip: 'kural', txt: 'Eksik kişi öğleden sonra revire alınmış ama revir defterine işlenmemiş. Kayıt hatası düzeltildi, tutanak tutuldu.', ef: { guv: 2, hukuk: 2, pm: -1 } },
    { t: 'Odaları tek tek ara', min: 1, tip: 'sert', ep: 1, txt: 'Banyo havalandırma boşluğuna saklanmış bir mahkum bulundu: kumar borcundan kaçıyormuş.', ef: { guv: 1, ger: 3, ist: 6 } },
    { t: 'Sayım tutanağını “tam” imzala, sabah bakılır', min: 1, tip: 'yoz', p: 0.7,
      ok: { txt: 'Sabah kişi revirde çıktı. Kimse fark etmedi; ama imzanız gerçeğe aykırı.', ef: { sicil: -3 } },
      no: { txt: 'Sabah sayımında da eksik var! Gece firar ihtimali kurumu ayağa kaldırdı; tutanaktaki imzanız soruşturma konusu.', ef: { sicil: -15, hukuk: -6, guv: -4 } } }
  ], },

{ id: 'camasir', bas: 'Çamaşır Torbası', kat: 'Güvenlik', ikon: 'belge', cd: 8, w: function (S) { return S.isler && S.isler.camasir ? 1.5 : 0.6; },
  metin: 'Çamaşırhanede {blok}’a gidecek torbalardan birinde, katlanmış nevresimlerin arasından şarj aleti ve not kağıtları çıktı. Torbalar her gün bütün bloklar arasında dolaşıyor.',
  sec: [
    { t: 'Torbalara numaralı mühür ve X-ray kontrolü getir', min: 3, tip: 'kural', txt: 'Yeni düzende her torba mühürlü, her mühür kayıtlı. Bloklar arası “posta” zorlaştı.', ef: { kacHepsi: -3, guv: 2, pm: -1 } },
    { t: 'Notları istihbarata ver', min: 1, tip: 'kural', txt: 'Notlarda C Blok’a “perşembe” ve “mavi torba” göndermeleri var.', ef: { ist: 12, bilgi: { rusvet: 1 } } },
    { t: 'Çamaşırhanedeki görevli hükümlüyü değiştir', min: 3, tip: 'sert', txt: 'Görevli değiştirildi; eski görevli koğuşta “kim ispiyonladı” diye soruyor.', ef: { ger: 1 }, fn: function (S) { SV.isAta('camasir', null); } },
    { t: 'Torbayı yerine koy, kimin alacağını izle', min: 2, tip: 'uzlas', p: 0.5,
      ok: { txt: 'Torbayı açan kişi kamerada. Ağın bir halkası daha belli oldu.', ef: { ist: 20, yakalama: 1, bilgi: { rusvet: 2 } } },
      no: { txt: 'Torba başka bir torbayla yer değiştirdi; iz kaybedildi.', ef: { kac: 3 } } }
  ] },

{ id: 'kar', bas: 'Kar Fırtınası', kat: 'Kurum', ikon: 'ay', cd: 12, w: function (S) { return SV.tarih(S.gun).getMonth() === 11 || SV.tarih(S.gun).getMonth() < 2 ? 1.3 : 0.2; },
  metin: 'Gece başlayan kar fırtınası yolları kapattı. Sabah vardiyası kuruma ulaşamıyor; gece ekibi 24 saattir görevde. Bugünkü hastane sevkleri ve duruşma nakilleri belirsiz.',
  sec: [
    { t: 'Gece ekibini nöbette tut; sıcak yemek ve dinlenme odası ayarla', min: 2, tip: 'uzlas', txt: 'Ekip dişini sıktı. Kantinden sıcak çorba ve battaniye geldi.', ef: { personelYor: 8, pm: 2, bugun: { sevkEksi: 2 } } },
    { t: 'Sevkleri ertele, duruşmaları SEGBİS’e çevir; acil vaka için jandarmayla plan yap', min: 3, tip: 'kural', txt: 'Duruşmalar ekrandan yapıldı; acil vakalar için paletli jandarma aracı hazır bekletildi.', ef: { hukuk: 2, bugun: { sevkEksi: 2 } }, fn: function (S) { S.bayrak.sevkGun = S.gun; } },
    { t: 'Mahkumları odalarda tut, havalandırmayı iptal et', min: 2, tip: 'sert', txt: 'Gün kapalı kapılar ardında geçti. Koğuşlarda sıkıntı birikiyor.', ef: { gerHepsi: 3, guv: 1, bugun: { sevkEksi: 2 } } },
    { t: 'Valilik ve AFAD’dan yol açma desteği iste', min: 5, tip: 'kural', txt: 'Öğleden sonra yol açıldı; sabah vardiyası gelebildi.', ef: { bugun: { sevkEksi: 1 }, pm: 2, guv: 1 } }
  ] },

/* ===================== SAĞLIK ===================== */
{ id: 'kalp_krizi', bas: 'Gece Yarısı Göğüs Ağrısı', kat: 'Sağlık', ikon: 'saglik', cd: 8, w: 1.2,
  kim: { m: { kosul: function (m) { return m.yas >= 55 || m.ozellik.indexOf('Kronik Hasta') >= 0 || m.ozellik.indexOf('Yaşlı') >= 0; } } },
  metin: 'Saat 02:15. {m} koğuş kapısını yumrukluyor; göğsünü tutuyor, terden sırılsıklam. Revir kapalı, nöbetçi sağlık personeli yok.',
  sec: [
    { t: '112’yi ara, jandarmaya refakat için haber ver, ilk yardım uygula', min: 1, tip: 'kural', p: function (S) { return 0.75 + (S.don.revir ? 0.12 : 0); },
      ok: { txt: 'Ambulans 18 dakikada geldi; anjiyo yapıldı, {m.kisa} kurtuldu.', ef: { saglik: { m: -20 }, rel: { m: [15, 4] }, hukuk: 2, sicil: 2 } },
      no: { txt: 'Ambulans geldiğinde nabız zayıftı. {m.kisa} yoğun bakımda; hayati tehlikesi sürüyor.', ef: { saglik: { m: -45 }, hukuk: 1 } } },
    { t: 'Sabaha kadar beklesin, revir 08:00’de açılıyor', min: 1, tip: 'sert', p: 0.4,
      ok: { txt: 'Sabah revirdeki EKG’de geçirilmiş kalp krizi bulguları çıktı. Hayatta kaldı ama kalıcı hasar var.', ef: { saglik: { m: -35 }, hukuk: -6, sicil: -5 } },
      no: { txt: '{m.kisa} sabaha karşı hayatını kaybetti. Başsavcılık soruşturma başlattı.', ef: { olum: 1, hukuk: -12, sicil: -15, gerHepsi: 4, cikar: { m: 'Hayatını kaybetti' } } } }
  ], mev: '' },

{ id: 'dogal_olum', bas: 'Sabah Sayımında Uyanmayan', kat: 'Sağlık', ikon: 'kisi', cd: 20, w: 0.5, gunMin: 6,
  kim: { m: { kosul: function (m) { return (m.yas >= 65 || m.ozellik.indexOf('Kronik Hasta') >= 0) && !m.lider && m.saglik < 60; } } },
  metin: '{m} sabah sayımında yatağından kalkmadı. Kurum tabibi ölüm belirtilerini doğruladı; görünürde şiddet izi yok. Koğuş arkadaşları kapıda bekliyor.',
  sec: [
    { t: 'Olay yerini koru; Başsavcılığa bildir, otopsi ve aileye bildirim yap', min: 1, tip: 'kural', txt: 'Cumhuriyet savcısı olay yerini inceledi; otopsi için Adli Tıp’a gönderildi. Aileye sosyal servis aracılığıyla haber verildi, koğuşa psikososyal destek sağlandı.', ef: { hukuk: 3, cikar: { m: 'Hayatını kaybetti (doğal ölüm)' }, ger: -1 }, mev: 'Kurumda her ölüm Başsavcılığa bildirilir; etkili soruşturma yükümlülüğü (AİHS md. 2) olay yerinin korunmasını gerektirir.' },
    { t: 'Cenazeyi hemen morga kaldır, koğuşu temizlet', min: 1, tip: 'sert', txt: 'Olay yeri bozuldu. Otopsi raporu belirsiz kaldı; aile ihmal iddiasıyla suç duyurusunda bulundu.', ef: { hukuk: -8, sicil: -6, cikar: { m: 'Hayatını kaybetti' }, ger: 4 } },
    { t: 'Prosedürden sonra koğuşa anma için izin ver', min: 3, tip: 'uzlas', txt: 'Soruşturma işlemleri bittikten sonra koğuş kendi usulüyle andı. Koğuş idareye teşekkür etti.', ef: { hukuk: 2, cikar: { m: 'Hayatını kaybetti (doğal ölüm)' }, ger: -4, islah: 1 } }
  ] },

{ id: 'ilac_hata', ozel: true, bas: 'İlaç Dağıtımında Karışıklık', kat: 'Sağlık', ikon: 'saglik',
  metin: 'Akşam ilaç dağıtımında koğuştaki bir mahkum kendi ilacı yerine başka birinin psikiyatrik ilacını aldı; sersemlemiş halde. Dağıtımı revir yardımcısı görevli hükümlü {m} yapmış.',
  sec: [
    { t: 'Hastayı revire al; ilaç dağıtımını yalnızca sağlık personeline bağla', min: 2, tip: 'kural', txt: 'Hasta gözleme alındı, durumu düzeldi. İlaçlar artık hemşire tarafından, imza karşılığı dağıtılıyor.', ef: { hukuk: 2 }, fn: function () { SV.isAta('revirY', null); } },
    { t: '{m.kisa}’i görevden al, ilaç dolabını say', min: 3, tip: 'sert', txt: 'Sayımda 40 uyarıcı hap eksik çıktı. Dağıtım hatası değil, kaçırma. Disiplin dosyası açıldı.', ef: { ist: 6, disiplin: { m: 'yasak' }, kac: -3, yakalama: 1 }, fn: function () { SV.isAta('revirY', null); } },
    { t: 'Küçük bir hata; uyar ve geç', min: 1, tip: 'uzlas', txt: 'Mesele kapandı. İlaç dolabı aynı düzende kaldı.', ef: { hukuk: -3, kac: 3 } }
  ] },

{ id: 'infaz_erteleme', bas: 'Yatağa Bağımlı Hükümlü', kat: 'Sağlık', ikon: 'saglik', cd: 12, w: 1,
  kim: { m: { kosul: function (m) { return m.statu === 'Hükümlü' && (m.ozellik.indexOf('Yaşlı') >= 0 || (m.ozellik.indexOf('Kronik Hasta') >= 0 && m.saglik < 50)); } } },
  metin: '{m} artık yataktan kalkamıyor; koğuş arkadaşları ona sırayla bakıyor, banyoya taşıyor. Kurum tabibi dosyaya “kurum koşullarında hayatını tek başına idame ettiremez” notunu düştü.',
  sec: [
    { t: 'Adli Tıp raporu için Başsavcılığa yaz: infazın ertelenmesi', min: 3, tip: 'kural', ep: 1, p: 0.65,
      ok: { txt: 'Adli Tıp Kurumu raporu infazın ertelenmesi yönünde çıktı. {m.kisa} ailesine teslim edildi.', ef: { hukuk: 4, sicil: 2, cikar: { m: 'Hastalık nedeniyle infazı ertelendi' }, islah: 1 } },
      no: { txt: 'Adli Tıp “kurum koşullarında tedavi edilebilir” dedi. Hastane mahkum koğuşunda takip sürecek.', ef: { hukuk: 2, saglik: { m: 5 } } } },
    { t: 'Hastane mahkum koğuşuna sevk et', min: 2, tip: 'kural', txt: 'Hastanedeki mahkum koğuşunda bakımı sürüyor.', ef: { saglik: { m: 10 }, hukuk: 1 } },
    { t: 'Koğuş arkadaşları bakıyor zaten', min: 1, tip: 'sert', txt: 'Bakım yükü koğuşa kaldı. İzleme Kurulu raporunda bu tabloya bir paragraf ayrıldı.', ef: { hukuk: -6, saglik: { m: -15 }, ger: 2 } }
  ] },

{ id: 'grip', bas: 'Grip Salgını', kat: 'Sağlık', ikon: 'saglik', cd: 14, w: function (S) { return S.bayrak.hijyen > S.gun ? 0.3 : 1.1; },
  metin: 'Revir iki günde 60 grip vakası gördü. Personelin dörtte biri raporlu. Bugün bazı nöbet yerleri boş kalacak.',
  sec: [
    { t: 'Hastaları koğuş bazında izole et; İl Sağlık’la maske ve aşı koordinasyonu', min: 4, tip: 'kural', bedel: 10000, txt: 'Salgın bir haftada kontrol altına alındı.', ef: { hukuk: 2, gerHepsi: -1, personelYor: 3 } },
    { t: 'Raporlu personelin yerine izinlileri çağır', min: 2, tip: 'sert', txt: 'Nöbet yerleri dolduruldu ama ekip tükenmek üzere.', ef: { pm: -4, personelYor: 8, guv: 1 } },
    { t: 'Ortak etkinlikleri ve kursları geçici durdur', min: 3, tip: 'kural', txt: 'Bulaş yavaşladı; koğuşlarda can sıkıntısı arttı.', ef: { gerHepsi: 2, islah: -1 } },
    { t: 'Bekle; grip geçer', min: 1, tip: 'uzlas', txt: 'Salgın iki hafta sürdü; personel açığı nöbet çizelgesini altüst etti.', ef: { pm: -3, gerHepsi: 2, personelYor: 5 } }
  ] },

{ id: 'tahtakurusu', bas: 'Tahtakurusu', kat: 'Sağlık', ikon: 'saglik', blk: ['A', 'B', 'C'], cd: 12,
  w: function (S) { return S.bayrak.hijyen > S.gun ? 0.1 : S.altyapi < 50 ? 1.6 : 0.5; },
  metin: '{blok}’ta mahkumların kollarında sıra sıra ısırık izleri. Ranzaların ek yerlerinde kahverengi lekeler: tahtakurusu. Koğuşta kimse uyuyamıyor.',
  sec: [
    { t: 'Bloğu ilaçlat, yatak takımlarını değiştir', min: 3, tip: 'kural', bedel: 15000, txt: 'Blok iki gün içinde ilaçlandı; şilteler değiştirildi.', ef: { ger: -5, hukuk: 2, altyapi: 3 } },
    { t: 'İl Sağlık’a bildir, haşere mücadelesi planı yap', min: 4, tip: 'kural', bedel: 8000, txt: 'Planlı ilaçlama takvimi çıkarıldı; denetimde olumlu not aldı.', ef: { hukuk: 3, ger: -3 } },
    { t: 'Mahkumlara yataklarını havalandırmalarını söyle', min: 1, tip: 'uzlas', txt: 'Yataklar havalandırmaya taşındı; tahtakuruları yerinde.', ef: { ger: 2 } },
    { t: 'Kalabalık koğuşları diğer bloklara dağıt', min: 4, tip: 'sert', txt: 'Haşere diğer bloklara da taşındı.', ef: { gerHepsi: 2, hukuk: -2 } }
  ] },

{ id: 'engelli', bas: 'Tekerlekli Sandalye', kat: 'İlişki', ikon: 'kisi', cd: 15,
  kim: { m: { oz: 'Engelli' } },
  metin: '{m} tekerlekli sandalye kullanıyor ama koğuşu ikinci katta. Banyoya, havalandırmaya ve revire başkalarının sırtında taşınıyor. Bugün merdivende düştü.',
  sec: [
    { t: 'Zemin katta erişilebilir bir odaya al, banyoya tutunma barı taktır', min: 3, tip: 'kural', bedel: 6000, txt: 'Oda değişti, banyo düzenlendi. {m.kisa} ilk kez kendi başına havalandırmaya çıktı.', ef: { hukuk: 3, rel: { m: [12, 4] }, ruh: { m: 15 }, saglik: { m: 5 } }, mev: '5378 s. Engelliler Hakkında Kanun ve BM Engelli Hakları Sözleşmesi md. 14: Özgürlüğünden yoksun bırakılan engelliler için makul düzenleme yapılır.' },
    { t: 'Koğuştan birini refakatçi olarak görevlendir', min: 2, tip: 'uzlas', txt: 'Refakatçi gönüllü çıktı. Ama yük yine bir mahkumun sırtında.', ef: { rel: { m: [6, 2] }, ruh: { m: 6 }, hukuk: -1 } },
    { t: 'Binanın yapısı bu; yapacak bir şey yok', min: 1, tip: 'sert', txt: '{m.kisa} havalandırmaya çıkmayı bıraktı.', ef: { hukuk: -6, ruh: { m: -15 } } }
  ] },

/* ===================== AİLE VE PSİKOLOJİ ===================== */
{ id: 'bosanma', bas: 'Tebligat Zarfı', kat: 'İlişki', ikon: 'belge', cd: 7, w: 1.4,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize', 'koruma'], tercih: 'Aile Bağı Güçlü' } },
  metin: 'Mektup dağıtımında {m}’e bir tebligat zarfı verildi: eşi boşanma davası açmış. Zarfı açtıktan sonra ranzasına oturdu ve kimseyle konuşmuyor.',
  sec: [
    { t: 'Psikososyal servise yönlendir, gece gözlemine al', min: 1, tip: 'kural', txt: 'Psikolog Elif Sezer ile görüştü; gece kamera gözlemi planlandı.', ef: { ruh: { m: 10 }, rel: { m: [6, 1] } } },
    { t: 'Adli yardımla avukat görüşmesi ayarla', min: 3, tip: 'uzlas', txt: 'Baro adli yardım bürosundan bir avukat atandı; çocuklarla görüşme hakkı için dilekçe hazırlandı.', ef: { ruh: { m: 8 }, hukuk: 2, rel: { m: [8, 2] } } },
    { t: 'Herkesin başına geliyor; geçer', min: 1, tip: 'sert', txt: 'Gece boyunca hiç uyumadı. Koğuş arkadaşları “kendine bir şey yapacak” diye endişeli.', ef: { ruh: { m: -15 }, ozEkle: { m: 'İntihar Riski' } } }
  ] },

{ id: 'dogum', bas: 'Bir Bebek Doğdu', kat: 'İlişki', ikon: 'kisi', cd: 8, w: 1.2,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], kosul: function (m) { return m.yas < 45; } } },
  metin: 'Sosyal servisten haber: {m}’in bir oğlu oldu. Koğuşa lokum dağıtmak, ailesini aramak ve bebeğin fotoğrafını almak istiyor.',
  sec: [
    { t: 'Tebrik et; ek telefon talebini idareye ilet', min: 1, tip: 'kural', txt: 'Talebi iletildi. Gülümsemesi koğuşa yayıldı.', ef: { rel: { m: [6, 1] }, ruh: { m: 8 } } },
    { t: 'Ek telefon görüşmesi ver, fotoğrafın mektupla gelmesini sağla', min: 3, tip: 'uzlas', txt: 'Bebeğin ağlamasını telefonda duydu. Fotoğraf iki gün sonra geldi; ranzasının başında.', ef: { ruh: { m: 20 }, rel: { m: [10, 3] }, ger: -2 } },
    { t: 'Kantinden lokum alıp koğuşa dağıtmasına izin ver', min: 2, tip: 'uzlas', txt: 'Koğuşta kısa bir bayram havası.', ef: { ger: -3, rel: { m: [6, 0] } } },
    { t: 'Görüş takvimi belli; bekleyecek', min: 1, tip: 'sert', txt: 'Haberi ancak haftaya görüşte konuşabilecek.', ef: { ruh: { m: -4 } } }
  ] },

{ id: 'aile_gecim', bas: 'Evde Ekmek Yok', kat: 'İlişki', ikon: 'para', cd: 7, w: 1.2,
  kim: { m: { grup: ['adli', 'tutuklu'], kosul: function (m) { return !m.lider; } } },
  metin: '{m} görüşten ağlayarak döndü: eşi kirayı ödeyemiyor, çocuklar okula gidemiyor. “Ben içerideyken onlar sokakta kalacak” diyor.',
  sec: [
    { t: 'Sosyal çalışmacı aileyi Sosyal Yardımlaşma ve Dayanışma Vakfına yönlendirsin', min: 1, tip: 'kural', txt: 'Vakıf, kira yardımı ve çocuklar için eğitim desteği bağladı.', ef: { ruh: { m: 15 }, rel: { m: [10, 2] }, islah: 1 } },
    { t: 'İş yurdunda ücretli çalışmaya al', min: 3, tip: 'uzlas', txt: 'Atölyede işe başladı; ilk haftalığını eşine gönderdi.', ef: { ruh: { m: 12 }, iyiHal: { m: 4 } }, fn: function (S, c) { var bos = SV.ISLER.filter(function (j) { return j.uretim && (!j.don || S.don[j.don]) && !S.isler[j.id]; })[0]; if (bos && c.m) SV.isAta(bos.id, c.m.id); } },
    { t: 'Dışarıdaki sorunlara kurum karışmaz', min: 1, tip: 'sert', txt: 'Çaresizlik, içerideki “iş teklifleri”ne kapı aralar.', ef: function (S, c) { var o = { ruh: { m: -15 }, rel: { m: [-6, 0] } }; o.plot = c.m && c.m.blok === 'A' ? { radikal: 5 } : { rusvet: 4 }; return o; } }
  ] },

{ id: 'cocuk_gorus', bas: 'Camın Arkasındaki Çocuk', kat: 'İlişki', ikon: 'kisi', cd: 8, w: 1.2,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], tercih: 'Aile Bağı Güçlü' } },
  metin: 'Kapalı görüşte {m}’in beş yaşındaki kızı camın öbür tarafında. Telefon ahizesine uzanamıyor, ağlıyor. Annesi “Bir kere sarılsın” diye yalvarıyor.',
  sec: [
    { t: 'İyi hal durumuna göre açık görüş için müdürlüğe öner', min: 1, tip: 'kural', txt: 'Önerin dosyaya girdi; bir sonraki açık görüşe yazıldı.', ef: { rel: { m: [8, 2] }, ruh: { m: 10 } } },
    { t: 'Bu sefere mahsus açık görüş salonuna al', min: 3, tip: 'uzlas', p: 0.85,
      ok: { txt: 'Kız babasının boynuna sarıldı ve bırakmadı. Salondaki memurlar başını çevirdi.', ef: { rel: { m: [15, 3] }, ruh: { m: 20 }, ger: -2 } },
      no: { txt: 'Sarılırken çocuğun montunun cebinden küçük bir paket el değiştirdi.', ef: { kac: 4, rel: { m: [6, -4] } } } },
    { t: 'Çocuk dostu görüş odası kur', min: 5, tip: 'uzlas', bedel: 60000, gizle: function (S) { return S.don.cocukGorus; }, txt: 'Oyun köşeli, renkli bir görüş odası açıldı. İlk gün dört çocuk babasıyla yerde oyun oynadı.', ef: { gerHepsi: -2, islah: 2 }, fn: function (S) { S.don.cocukGorus = true; } },
    { t: 'Kurallar belli', min: 1, tip: 'sert', txt: 'Görüş camın arkasında bitti.', ef: { ruh: { m: -10 }, rel: { m: [-8, 0] } } }
  ] },

/* ===================== KOĞUŞ HAYATI ===================== */
{ id: 'derbi', bas: 'Derbi Gecesi', kat: 'Disiplin', ikon: 'alarm', cd: 9, w: function (S) { return SV.haftaGunu(S.gun) === 0 || SV.haftaGunu(S.gun) === 6 ? 2 : 0.7; },
  metin: 'Bu akşam büyük derbi var. A ve B Blok’taki koğuşlar iki takıma bölünmüş; bahisler kantin kartıyla dönüyor. Geçen sezon derbiden sonra iki koğuş birbirine girmişti.',
  sec: [
    { t: 'Maçı spor salonunda personel eşliğinde ortak izleme etkinliğine çevir', min: 3, tip: 'uzlas', bedel: 2000, p: 0.75,
      ok: { txt: 'Salonda iki taraf ayrı tribünlerde bağırdı ama maç bitince el sıkıştılar.', ef: { gerB: { A: -5, B: -5 }, islah: 1, duz: 2 } },
      no: { txt: 'İkinci yarıda bir pozisyon tartışması kavgaya döndü; salon boşaltıldı.', ef: { gerB: { A: 4, B: 4 }, duz: -3 } } },
    { t: 'Bahis yapanları tespit et, kantin kartlarını incele', min: 3, tip: 'kural', txt: 'Bahis defteri ve kart hareketleri bulundu; iki kişi disipline sevk edildi.', ef: { kacHepsi: -1, gerB: { A: 2, B: 2 }, hukuk: 1 } },
    { t: 'Maç saatinde televizyon yayınını kes', min: 4, tip: 'sert', txt: 'Yayın kesilince kapılar vurulmaya başladı; gece uzun sürdü.', ef: { gerB: { A: 7, B: 7 }, hukuk: -2 } },
    { t: 'Normal akşam; nöbeti iki memura çıkar', min: 2, tip: 'kural', txt: 'Maç bitti, kazananlar bağırdı, kaybedenler sustu. Olay yok.', ef: { pm: -1, personelYor: 2, gerB: { A: -1, B: -1 } } }
  ] },

{ id: 'hemseri', bas: 'Memleket Meselesi', kat: 'Disiplin', ikon: 'kisi', blk: ['A', 'B'], cd: 6, w: 1.5,
  kim: { m: { grup: ['adli', 'tutuklu'] }, m2: { ayniBlok: true } },
  metin: '{blok}’ta iki memleket grubu arasında gerginlik: “bizim oraya laf etti” diyen {m}, sabah çay ocağında {m2}’e tokat attı. Akşam “hesaplaşma” konuşuluyor.',
  sec: [
    { t: 'İki grubun büyükleriyle ayrı ayrı konuş', min: 1, tip: 'uzlas', p: function (S, c) { return 0.45 + (c.m.saygi + c.m2.saygi) / 400; },
      ok: { txt: 'Büyükler araya girdi; çay ocağında barış çayı içildi.', ef: { ger: -5, rel: { m: [3, 4], m2: [3, 4] } } },
      no: { txt: 'Konuşma sonuç vermedi. Akşam havalandırma gergin.', ef: { ger: 4 }, fn: function (S, c) { S.planli.push({ id: 'kavga', gun: S.gun + 1, blok: c.blok }); } } },
    { t: 'Tokat için tutanak tut, disipline sevk et', min: 1, tip: 'kural', txt: 'Tutanak tutuldu. Gruplar idarenin hakemliğini kabul etmek zorunda kaldı.', ef: { disiplin: { m: 'kavga' }, ger: 1, duz: 2 } },
    { t: '{m.kisa}’i aynı bloktaki başka bir koğuşa al', min: 2, tip: 'kural', txt: 'Koğuş değişikliği yapıldı; iki grup ayrı koğuşlarda.', ef: { ger: -3, rel: { m: [-4, 2] } } },
    { t: 'Kendi aralarında halletsinler', min: 1, tip: 'sert', txt: 'Hallettiler. Akşam.', ef: { ger: 4 }, fn: function (S, c) { S.planli.push({ id: 'kavga', gun: S.gun + 1, blok: c.blok }); } }
  ] },

{ id: 'temsilci_secim', bas: 'Oda Temsilcisi Seçimi', kat: 'İlişki', ikon: 'kisi', blk: ['A', 'B'], cd: 14, w: 1,
  kim: { m: { grup: ['adli', 'tutuklu'], lider: true }, m2: { ayniBlok: true, kosul: function (m) { return !m.lider && m.iyiHal >= 50; } } },
  metin: '{blok}’ta oda temsilcisi seçimi var. Adaylar koğuşun “büyüğü” {m} ve okumuş, uyumlu {m2}. Temsilci idareyle koğuş arasında konuşan kişi olacak.',
  sec: [
    { t: 'Seçime karışma; sonucu kabul et', min: 1, tip: 'kural', p: 0.65,
      ok: { txt: 'Seçimi {m.kisa} kazandı. Koğuş onun düzeninde; idareyle ilişki onun keyfine bağlı.', ef: { rel: { m: [6, 0] }, duz: 2 } },
      no: { txt: '{m2.kisa} kazandı. {m.kisa} sonucu kabullenmedi ama sessiz kaldı.', ef: { rel: { m2: [6, 2] }, ger: 2, islah: 1 } } },
    { t: '{m2.kisa}’i destekle; onu kütüphane görevine al', min: 3, tip: 'uzlas', txt: '{m2.kisa} kazandı. {m.kisa} bunu unutmayacak.', ef: { rel: { m2: [10, 2], m: [-10, 0] }, ger: 3, islah: 1 }, fn: function (S, c) { if (c.m2) SV.isAta('kutuphane', c.m2.id); } },
    { t: 'Temsilciyi idare belirlesin', min: 4, tip: 'sert', txt: 'Atanan temsilciyi koğuş tanımadı. Koğuşla iletişim koptu.', ef: { hukuk: -2, ger: 4, rel: { m: [-8, 0] } } }
  ] },

{ id: 'caylak', bas: 'Çaylak Usulü', kat: 'İlişki', ikon: 'kisi', blk: ['A', 'B'], cd: 8, w: 1.4,
  kim: { m: { grup: ['adli', 'tutuklu'], kosul: function (m) { return m.lider || m.ozellik.indexOf('Saldırgan') >= 0; } }, m2: { ayniBlok: true, tercih: 'İlk Kez', kosul: function (m) { return !m.lider; } } },
  metin: '{m2} koğuşa geleli bir hafta oldu. Sabah beşte kalkıp herkese çay demliyor, tuvaletleri tek başına temizliyor, yatağı kapının dibinde. “Çaylak usulü” diyorlar; kuralı {m} koymuş.',
  sec: [
    { t: '{m.kisa}’e açıkça söyle: koğuşta herkes eşit', min: 1, tip: 'sert', p: function (S, c) { return 0.4 + c.m.saygi / 150; },
      ok: { txt: '{m.kisa} homurdandı ama temizlik nöbeti ertesi gün listeye bağlandı.', ef: { ger: -2, rel: { m2: [12, 2], m: [0, 5] } } },
      no: { txt: '{m.kisa} “koğuşun adabı bu” dedi. Siz gidince {m2.kisa}’e daha ağır işler verildi.', ef: { ger: 3, ruh: { m2: -10 } } } },
    { t: 'Koğuş temizlik nöbet çizelgesini idare hazırlasın', min: 2, tip: 'kural', txt: 'Çizelge kapıya asıldı; herkesin adı var.', ef: { duz: 3, hukuk: 1, rel: { m: [-4, 0], m2: [8, 0] } } },
    { t: '{m2.kisa}’i başka koğuşa al', min: 2, tip: 'uzlas', txt: 'Yeni koğuşunda ilk gece deliksiz uyudu.', ef: { rel: { m2: [8, 0] }, ruh: { m2: 10 } } },
    { t: 'Koğuş adabı; karışma', min: 1, tip: 'uzlas', txt: '{m2.kisa} her gün biraz daha sessiz.', ef: { ruh: { m2: -15 }, hukuk: -2 } }
  ] },

{ id: 'turnuva', bas: 'Bloklar Arası Futbol Turnuvası', kat: 'Islah', ikon: 'kitap', cd: 14, w: function (S) { return S.pol.etkinlik === 'az' ? 0.2 : S.don.spor ? 1.6 : 0.9; },
  metin: 'Spor öğretmeni bloklar arası bir futbol turnuvası öneriyor: A, B ve K Koğuşu katılabilir. Ödül: kazanan takıma ek görüş ve bir kupa.',
  sec: [
    { t: 'Turnuvayı düzenle; hakemler personelden', min: 3, tip: 'uzlas', bedel: 4000, p: 0.8,
      ok: { txt: 'Final penaltılarla bitti. Kupayı K Koğuşu aldı; tribünde herkes alkışladı.', ef: { gerB: { A: -6, B: -6, K: -3 }, islah: 3, duz: 2 } },
      no: { txt: 'Finalde sert bir faul kavgaya döndü; turnuva iptal edildi.', ef: { gerB: { A: 4, B: 4 } } } },
    { t: 'Sadece blok içi maçlar olsun', min: 2, tip: 'kural', txt: 'Koğuşlar arası maçlar yapıldı. Daha az heyecan, daha az risk.', ef: { gerB: { A: -3, B: -3 }, islah: 1 } },
    { t: 'Güvenlik riski; reddet', min: 2, tip: 'sert', txt: 'Turnuva yapılmadı.', ef: { gerB: { A: 2, B: 2 }, islah: -1 } }
  ] },

{ id: 'sergi', bas: 'El Emeği Sergisi', kat: 'Islah', ikon: 'kitap', cd: 18, w: function (S) { return SV.calisanSayisi() >= 3 ? 1.2 : 0.4; }, rmin: 3,
  metin: 'İş Yurdu atölyelerinde yapılan ahşap oyuncaklar, tespihler ve tablolar birikti. Kaymakamlık, kurum dışında bir satış sergisi açılmasını öneriyor; gelir İş Yurdu’na gidecek.',
  sec: [
    { t: 'Sergiyi aç; satış gelirini İş Yurdu’na aktar', min: 4, tip: 'uzlas', txt: 'Sergi üç gün sürdü; ahşap oyuncakların hepsi satıldı. Atölyede yeni siparişler var.', ef: { butce: 25000, islah: 3, gerHepsi: -1 }, mev: '4301 s. Kanun: Ceza İnfaz Kurumları ile Tutukevleri İş Yurtları Kurumu, hükümlü üretiminin değerlendirilmesini düzenler.' },
    { t: 'Kurum içi sergi; aileler görüş günü görsün', min: 3, tip: 'kural', txt: 'Aileler görüş dönüşü sergiyi gezdi; bir anne oğlunun yaptığı tabloyu fotoğrafladı.', ef: { islah: 2, gerHepsi: -1 } },
    { t: 'Sergiye gerek yok', min: 3, tip: 'sert', txt: 'Ürünler depoda kaldı.', ef: { islah: -1 } }
  ] },

/* ===================== İNANÇ, YABANCI UYRUKLU, ÜNLÜ ===================== */
{ id: 'incil', bas: 'Farklı Bir İnanç', kat: 'Hukuk', ikon: 'kitap', cd: 14, w: 1,
  kim: { m: { grup: ['adli', 'tutuklu', 'koruma'], tercih: 'Yabancı Uyruklu', kosul: function (m) { return !m.lider; } } },
  metin: '{m} Hristiyan olduğunu, İncil ve ayda bir din görevlisi ziyareti istediğini söylüyor. Koğuşta bazıları bunu “propaganda” sayıp homurdanıyor.',
  sec: [
    { t: 'Kitabı Yayın Komisyonu’ndan geçirip ver; din görevlisi ziyaretini planla', min: 3, tip: 'kural', txt: 'Kitap verildi; ziyaret takvimi oluşturuldu. Koğuşa da inanç özgürlüğünün herkes için geçerli olduğu anlatıldı.', ef: { hukuk: 3, rel: { m: [12, 3] }, ger: 1 }, mev: 'AY md. 24 ve AİHS md. 9: Din ve vicdan özgürlüğü hükümlüler için de geçerlidir.' },
    { t: 'Kitabı ver; ziyaret talebini müdürlüğe ilet', min: 1, tip: 'kural', txt: 'Talep yazılı olarak iletildi.', ef: { hukuk: 1, rel: { m: [6, 1] } } },
    { t: 'Koğuşu kızdırmamak için talebi beklet', min: 1, tip: 'sert', txt: 'Talep bekletildi; avukatı infaz hakimliğine başvurdu.', ef: { hukuk: -4, rel: { m: [-10, 0] } } }
  ] },

{ id: 'ibadet', bas: 'Ortak İbadet Talebi', kat: 'Hukuk', ikon: 'kitap', blk: ['A', 'D'], cd: 14, w: 1, rmin: 2,
  metin: '{blok}’tan 40 imzalı dilekçe: cuma namazının ortak alanda, blok bazlı kılınması isteniyor. Güvenlik birimi, ortak alanların örgütlenme için kullanılabileceği uyarısında bulundu.',
  sec: [
    { t: 'Blok bazlı, personel gözetiminde ve din görevlisi eşliğinde izin ver', min: 4, tip: 'kural', txt: 'İlk cuma olaysız geçti; hutbeyi kurum din görevlisi okudu.', ef: function (S, c) { var o = { hukuk: 3, ger: -4, islah: 1 }; if (c.blok === 'D') o.plot = { radikal: -6 }; return o; }, mev: 'AY md. 24; ibadet hakkı kurum güvenliği gözetilerek düzenlenir.' },
    { t: 'Koğuş içinde kılınsın', min: 3, tip: 'sert', txt: 'Talep reddedildi; dilekçeyi verenler kırgın.', ef: { ger: 2, hukuk: -1 } },
    { t: 'Bütün blokları tek salonda bir araya getir', min: 4, tip: 'uzlas', txt: 'Salon doldu. Bazı yüzler cumadan sonra da birbirine yakın durdu.', ef: { ger: -2, plot: { radikal: 12 } } }
  ] },

{ id: 'yabanci', bas: 'Dil Bilmeyen Mahkum', kat: 'Hukuk', ikon: 'belge', cd: 10,
  kim: { m: { oz: 'Yabancı Uyruklu' } },
  metin: '{m} kurum kurallarını anlamıyor; sayımda yerinde durmadığı için iki kez tutanak tutulmuş. Dilekçesini kendi dilinde yazmış. Konsolosluğuna haber verilip verilmediği belli değil.',
  sec: [
    { t: 'Konsolosluğa bildir, tercüman ayarla, hakları kendi dilinde yazılı ver', min: 3, tip: 'kural', ep: 1, txt: 'Konsolosluk ertesi gün temas kurdu; tercümanla yapılan görüşmede sayım kuralları ve hakları anlatıldı.', ef: { hukuk: 4, rel: { m: [15, 4] }, ruh: { m: 10 } }, mev: 'Viyana Konsolosluk İlişkileri Sözleşmesi md. 36: Yabancı tutuklunun konsolosluğuna gecikmeksizin bildirim yapılır ve kişi bu hakkı konusunda bilgilendirilir.' },
    { t: 'Dili bilen bir mahkumu tercüman olarak kullan', min: 1, tip: 'uzlas', txt: 'İş gördü ama mahrem konular başka bir mahkumun ağzından koğuşa yayıldı.', ef: { rel: { m: [6, 0] }, hukuk: -1 } },
    { t: 'Türkçe öğrenene kadar idare etsin', min: 1, tip: 'sert', txt: 'Üçüncü tutanak da tutuldu. Avukatı “savunma hakkının kullanılamadığını” ileri sürdü.', ef: { hukuk: -5, rel: { m: [-10, 0] }, ger: 1 } }
  ] },

{ id: 'unlu', bas: 'Ünlü Bir Mahkum', kat: 'Hukuk', ikon: 'kamera', cd: 25, tek: true, w: 0.7, rmin: 3, gunMin: 5,
  metin: 'Tanınmış bir iş insanı vergi kaçakçılığından kuruma getirildi. Avukatları ilk günden “tek kişilik oda, özel yemek, kendi doktoru” talep ediyor. Kapıda kameralar bekliyor; koğuşlar konuyu çoktan duydu.',
  sec: [
    { t: 'Eşitlik ilkesi: diğerleriyle aynı usulle kabul et ve yerleştir', min: 3, tip: 'kural', txt: 'Herkes gibi aranıp muayene edildi ve B Blok’a yerleştirildi. Koğuşlarda “devlet herkese aynı” diye konuşuluyor.', ef: { hukuk: 3, gerHepsi: -1, sicil: 2 }, mev: '5275 s. K. md. 2: İnfazda eşitlik ilkesi; hiç kimseye ayrıcalık tanınamaz.' },
    { t: 'Güvenliği için koruma koğuşuna al', min: 3, tip: 'uzlas', txt: 'K Koğuşu’na alındı. Gerekçe tutanağa yazıldı.', ef: { hukuk: 1, gerB: { K: 2 } } },
    { t: 'Taleplerini karşıla; sorun çıkmasın', min: 4, tip: 'yoz', txt: 'Ayrıcalık haberi tüm koğuşlara ve ertesi gün gazetelere yayıldı.', ef: { hukuk: -8, gerHepsi: 5, sicil: -4 } },
    { t: 'Kapıdaki basına açıklama yap', min: 5, tip: 'sert', txt: 'Açıklamanız Bakanlıktan “koordinasyonsuz” bulundu.', ef: { sicil: -4, hukuk: -2 } }
  ] },

/* ===================== DIŞ DENETİM VE ZİYARETLER ===================== */
{ id: 'cpt', bas: 'Habersiz Heyet: CPT', kat: 'Hukuk', ikon: 'terazi', cd: 40, tek: true, rmin: 3, gunMin: 8, w: function (S) { return S.k.hukuk < 55 ? 1.4 : 0.6; },
  metin: 'Sabah 07:10. Avrupa Konseyi İşkencenin Önlenmesi Komitesi (CPT) heyeti kapıda. Habersiz ziyaret; hücreleri, sağlık kayıtlarını, kamera görüntülerini görmek ve mahkumlarla tanıksız görüşmek istiyorlar.',
  sec: [
    { t: 'Tüm alanlara ve kayıtlara derhal erişim ver', min: 4, tip: 'kural', txt: function (S) { return S.k.hukuk >= 60 ? 'Heyet raporunda kayıt düzenini ve işbirliğini olumlu buldu; kalabalığa dikkat çekti.' : 'Heyet işbirliğini kaydetti ama hücre koşulları, gecikmiş sağlık sevkleri ve dilekçe birikimi raporda ağır eleştirildi.'; }, ef: function (S) { return S.k.hukuk >= 60 ? { hukuk: 6, sicil: 5 } : { hukuk: 2, sicil: -2 }; }, mev: 'İşkencenin Önlenmesine Dair Avrupa Sözleşmesi: CPT heyetleri kurumlara sınırsız ve habersiz erişim hakkına sahiptir.' },
    { t: 'Bakanlıktan teyit gelene kadar beklet', min: 4, tip: 'sert', txt: 'Heyetin bekletilmesi raporun ilk paragrafı oldu.', ef: { hukuk: -10, sicil: -8 } },
    { t: 'Hücreleri ve revir kayıtlarını hızla düzenlet, sonra al', min: 4, tip: 'yoz', p: 0.4,
      ok: { txt: 'Heyet bir şey fark etmedi. Şimdilik.', ef: { hukuk: 1 } },
      no: { txt: 'Heyet, kayıtlardaki taze mürekkebi ve ıslak boyayı fark etti.', ef: { hukuk: -8, sicil: -6 } } },
    { t: 'Heyeti amirine yönlendir, eşlik et', min: 3, tip: 'kural', txt: 'Heyet Müdürlüğe yönlendirildi; siz kayıtları hazırladınız.', ef: { hukuk: 1 } }
  ] },

{ id: 'tihek', bas: 'Ulusal Önleme Mekanizması', kat: 'Hukuk', ikon: 'terazi', cd: 25, rmin: 2, gunMin: 4, w: 0.8,
  metin: 'Türkiye İnsan Hakları ve Eşitlik Kurumu (TİHEK) ulusal önleme mekanizması ekibi kurumda. Disiplin hücrelerini, kabul işlemlerini ve sağlık sevklerini inceleyecekler.',
  sec: [
    { t: 'Tam erişim sağla, kayıtları eksiksiz sun', min: 3, tip: 'kural', txt: function (S) { return S.kabul.length <= 2 && S.k.hukuk >= 55 ? 'Ekip kabul ve sevk kayıtlarını düzenli buldu.' : 'Ekip kabul biriminde bekleyen dosyalar ve sevk gecikmeleri için tavsiye kararı yazdı.'; }, ef: function (S) { return S.kabul.length <= 2 && S.k.hukuk >= 55 ? { hukuk: 4, sicil: 3 } : { hukuk: 1, sicil: -1 }; }, mev: '6701 s. TİHEK Kanunu: Kurum ulusal önleme mekanizması olarak özgürlüğünden yoksun bırakılanların tutulduğu yerleri habersiz ziyaret edebilir.' },
    { t: 'Disiplin hücrelerini göstermekten kaçın', min: 2, tip: 'sert', txt: 'Ekip bu durumu raporuna yazdı.', ef: { hukuk: -8, sicil: -4 } },
    { t: 'Ekibe eşlik et, sorulara cevap ver', min: 1, tip: 'uzlas', txt: 'Ekip nöbet koşullarınızı da sordu; personel yorgunluğu rapora girdi.', ef: { hukuk: 1, pm: 1 } }
  ] },

{ id: 'milletvekili', bas: 'Milletvekili Ziyareti', kat: 'Hukuk', ikon: 'terazi', blk: ['D'], cd: 20, rmin: 3, w: 0.8,
  kim: { m: { grup: ['teror'], lider: true } },
  metin: 'TBMM İnsan Haklarını İnceleme Komisyonu üyesi iki milletvekili, D Blok’ta {m} ile görüşmek için kurumda. Ziyaret izni Bakanlıktan gelmiş.',
  sec: [
    { t: 'Usulüne uygun görüştür; kayıt ve güvenlik prosedürünü uygula', min: 4, tip: 'kural', txt: 'Görüşme kayıt altında, kurallara uygun yapıldı. Milletvekilleri kurumdan ayrılırken kapasite sorununu not ettiler.', ef: { hukuk: 3, gerB: { D: -3 } }, mev: '2934 s. TBMM İnsan Haklarını İnceleme Komisyonu Kanunu: Komisyon üyeleri ceza infaz kurumlarında inceleme yapabilir.' },
    { t: 'Görüşmeyi güvenlik gerekçesiyle kısa tut', min: 4, tip: 'sert', txt: 'Milletvekilleri durumu Meclis kürsüsüne taşıdı.', ef: { hukuk: -2, gerB: { D: 3 }, sicil: -1 } },
    { t: 'Kurumu gezdir; kadro ve kapasite sorununu anlat', min: 5, tip: 'uzlas', txt: 'Milletvekilleri kurumdaki personel açığını soru önergesine dönüştüreceklerini söyledi.', ef: { hukuk: 2, pm: 3 } }
  ] },

{ id: 'baro', bas: 'Baro Heyeti', kat: 'Hukuk', ikon: 'terazi', cd: 18, rmin: 3, w: function (S) { return S.k.hukuk < 55 ? 1.5 : 0.6; },
  metin: 'Baro Cezaevi Komisyonu şikayetlerle geldi: avukat görüş odaları yetersiz, görüşler bir saati bulan beklemelerle başlıyor, bazı evraklar avukatlara geç veriliyor.',
  sec: [
    { t: 'Avukat görüş çizelgesini yenile, ek oda aç', min: 3, tip: 'kural', bedel: 5000, txt: 'İki ek görüş odası açıldı; avukatlar artık randevuyla, beklemeden görüşüyor.', ef: { hukuk: 4, relGrup: { tutuklu: 3 } }, mev: '1136 s. Avukatlık Kanunu ve 5275 s. K. md. 59: Avukatla görüşme hakkı.' },
    { t: 'Heyeti dinle, tutanak tut, CTE’ye ilet', min: 3, tip: 'kural', txt: 'Talepler yazıya döküldü.', ef: { hukuk: 1 } },
    { t: 'Kurum kendi işleyişine karışılmasını istemez', min: 4, tip: 'sert', txt: 'Baro kamuoyu açıklaması yaptı.', ef: { hukuk: -5, sicil: -2 } }
  ] },

{ id: 'aym', bas: 'Anayasa Mahkemesi Kararı', kat: 'Hukuk', ikon: 'terazi', cd: 40, tek: true, rmin: 3, gunMin: 10, w: 0.7,
  metin: 'Anayasa Mahkemesi, kurumdan bir hükümlünün bireysel başvurusunda haberleşme hürriyetinin ihlal edildiğine karar verdi: gerekçesiz bekletilen mektuplar. Kurumdan ihlalin sonuçlarının giderilmesi isteniyor.',
  sec: [
    { t: 'Komisyon kararlarını gerekçeli hale getiren talimat çıkar, personeli eğit', min: 4, tip: 'kural', txt: 'Yeni talimatla her ret kararı gerekçeli ve başvuru yolu gösterilerek yazılıyor.', ef: { hukuk: 6, pm: -1, sicil: 2 }, mev: '6216 s. Kanun md. 50: İhlal kararı üzerine ihlalin ve sonuçlarının ortadan kaldırılması için gereken yapılır.' },
    { t: 'Sadece başvurana mektuplarını teslim et', min: 3, tip: 'uzlas', txt: 'Başvurucu mektuplarını aldı; uygulama değişmedi.', ef: { hukuk: 2 } },
    { t: 'Kararı “tekil olay” say, uygulamayı değiştirme', min: 4, tip: 'sert', txt: 'Aynı konuda yeni başvurular geldi.', ef: { hukuk: -6, sicil: -4 } }
  ] },

{ id: 'savci_ifade', bas: 'Kurumda İfade', kat: 'Hukuk', ikon: 'belge', cd: 8, w: 1.2,
  kim: { m: { grup: ['organize', 'teror', 'adli'] } },
  metin: 'Cumhuriyet savcısı, {m} hakkında yeni bir soruşturmada ifade almak için kuruma geliyor. Avukatı yolda; savcı yarım saat içinde başlamak istiyor.',
  sec: [
    { t: 'Avukat gelene kadar beklenmesini rica et, ifade odasını hazırla', min: 3, tip: 'kural', txt: 'Avukat yirmi dakika sonra geldi; ifade usulüne uygun alındı.', ef: { hukuk: 3 }, mev: 'CMK md. 147: İfade alınırken müdafi yardımından yararlanma hakkı hatırlatılır ve sağlanır.' },
    { t: 'Savcının talebine göre hemen başlat', min: 1, tip: 'uzlas', txt: 'İfade avukatsız başladı; {m.kisa} konuşmayı reddetti, avukatı tutanağa itiraz yazdırdı.', ef: { hukuk: -2, rel: { m: [-4, 0] } } },
    { t: 'Kayıt cihazlı ifade odasını kamera ve tutanakla hazırla', min: 4, tip: 'kural', txt: 'İfade baştan sona kayıt altında alındı.', ef: { hukuk: 2, guv: 1 } }
  ] },

/* ===================== EĞİTİM, TAKVİM ===================== */
{ id: 'osym', bas: 'Kurumda Sınav', kat: 'Islah', ikon: 'kitap', cd: 20, w: function (S) { return S.programlar.some(function (p) { return p.id === 'egitim'; }) ? 1.8 : 0.7; },
  metin: 'ÖSYM, Açık Öğretim Lisesi sınavını pazar günü kurumda yapacak. 46 hükümlü sınava girecek; sınav salonu, gözetmen güvenliği ve soru kitapçıklarının muhafazası kurumun sorumluluğunda.',
  sec: [
    { t: 'Kütüphaneyi sınav salonu yap; kitapçıkları güvenlik protokolüyle karşıla', min: 3, tip: 'kural', txt: 'Sınav sorunsuz yapıldı. Gözetmenler kurumun hazırlığını tutanağa yazdı.', ef: { islah: 3, hukuk: 1, sicil: 1 } },
    { t: 'Sınavı bloklarda ayrı odalarda yap', min: 2, tip: 'uzlas', txt: 'Daha fazla personel, daha az risk.', ef: { islah: 2, pm: -2 } },
    { t: 'Personel yetersiz; sınava girişi sınırla', min: 3, tip: 'sert', txt: '18 hükümlü sınava giremedi.', ef: { islah: -2, hukuk: -2 } }
  ] },

{ id: 'ogretmenler', ozel: true, bas: 'Öğretmenler Günü', kat: 'Islah', ikon: 'kitap',
  metin: 'Bugün 24 Kasım. Okuma-yazma kursundaki öğrenciler Öğretmen Ayşe Kaya için el yapımı bir kart hazırlamış. Kartı 62 yaşındaki bir kursiyer yazdı: hayatında yazdığı ilk cümle.',
  sec: [
    { t: 'Kartı birlikte verin; sınıfa küçük bir kutlama', min: 1, tip: 'uzlas', txt: 'Ayşe Kaya kartı okurken sesi titredi. Sınıfta kurabiye ve çay.', ef: { islah: 2, gerHepsi: -1 } },
    { t: 'Kursiyerlere başarı belgesi ver', min: 3, tip: 'kural', txt: 'On iki kursiyer belgesini aldı; biri hemen ailesine göstermek için mektup yazdı.', ef: { islah: 3 }, fn: function (S) { S.mahkumlar.forEach(function (m) { if (m.aktif && m.blok === 'A' && Math.random() < 0.4) m.iyiHal = Math.min(100, m.iyiHal + 3); }); } },
    { t: 'Mesai; işimize bakalım', min: 1, tip: 'sert', txt: 'Kart masada kaldı.', ef: { islah: -1 } }
  ] },

{ id: 'insan_haklari', ozel: true, bas: 'İnsan Hakları Günü', kat: 'Hukuk', ikon: 'terazi',
  metin: '10 Aralık. İl İzleme Kurulu, İnsan Hakları Günü’nde kurumu ziyaret edip mahkumlarla toplu bir söyleşi yapmak istiyor. D Blok temsilcileri de söz almak istiyor.',
  sec: [
    { t: 'Söyleşiyi düzenle; tüm bloklardan temsilciler katılsın', min: 4, tip: 'uzlas', p: 0.75,
      ok: { txt: 'Söyleşi iki saat sürdü; kurul üyeleri notlarını aldı, temsilciler ilk kez aynı masada oturdu.', ef: { hukuk: 5, islah: 2, gerHepsi: -2 } },
      no: { txt: 'D Blok temsilcisinin konuşması slogana döndü; söyleşi yarıda kesildi.', ef: { gerB: { D: 5 }, hukuk: 2 } } },
    { t: 'Kurul üyeleri blokları gezsin', min: 3, tip: 'kural', txt: 'Kurul üyeleri koğuşları dolaştı.', ef: { hukuk: 2 } },
    { t: 'Güvenlik gerekçesiyle ertele', min: 4, tip: 'sert', txt: 'Ertelenen ziyaret kurul raporuna girdi.', ef: { hukuk: -4 } },
    { t: 'Kurul üyelerine eşlik et', min: 1, tip: 'kural', txt: 'Bloğunuzdaki koğuşları birlikte gezdiniz.', ef: { hukuk: 1 } }
  ] },

{ id: 'yilbasi', ozel: true, bas: 'Yılbaşı Gecesi', kat: 'Kurum', ikon: 'ay',
  metin: '31 Aralık. Koğuşlarda yılbaşı hazırlığı: kantinden alınan meyve suları günlerdir mayalanıyor, birileri kek için mutfaktan şeker istedi. Gece yarısı tüm bloklarda geri sayım yapılacak.',
  sec: [
    { t: 'Koğuşları önceden ara; kaçak alkolü topla, kek ve meyveye izin ver', min: 2, tip: 'kural', ep: 1, txt: 'Altı şişe mayalanmış meyve suyu döküldü. Kekler serbest; gece neşeli ama ayık geçti.', ef: { kacHepsi: -4, yakalama: 1, gerHepsi: -1 } },
    { t: 'Gece yarısı kısa bir müzik yayınıyla yeni yılı kutla', min: 4, tip: 'uzlas', txt: 'Hoparlörlerden eski bir şarkı yükseldi; koğuşlardan alkış geldi.', ef: { gerHepsi: -4, islah: 1 } },
    { t: 'Gece nöbetini iki katına çıkar', min: 2, tip: 'sert', txt: 'Gece sakin geçti; ekip yorgun.', ef: { pm: -3, personelYor: 5, guv: 2 } },
    { t: 'Her zamanki gece', min: 1, tip: 'uzlas', p: 0.5, ok: { txt: 'Geri sayım, ıslıklar, sessizlik.', ef: {} }, no: { txt: 'Gece yarısı A Blok’ta alkollü iki mahkum kavga etti.', ef: { gerHepsi: 3 } } }
  ] },

/* ===================== KURUM DIŞI ===================== */
{ id: 'toplu_nakil', bas: 'Toplu Nakil', kat: 'Kurum', ikon: 'belge', cd: 30, tek: true, rmin: 2, gunMin: 6, w: 0.6,
  metin: 'CTE’den acil yazı: sel nedeniyle tahliye edilen komşu ildeki kurumdan 36 hükümlü ve tutuklu bu gece kurumunuza nakledilecek. Kapasite zaten aşılmış durumda.',
  sec: [
    { t: 'Kabul birimini gece mesaisine al; gelenleri sınıflandırarak yerleştir', min: 3, tip: 'kural', txt: 'Gece boyunca 36 kişi arandı, muayene edildi, kayda alındı. Altı dosya ayrıca değerlendirilecek.', ef: { kabulEkle: 4, mevcutB: { A: 14, B: 12, C: 4, D: 4, E: 2 }, hukuk: 2, pm: -3 } },
    { t: 'Yer yatağı ve geçici koğuş düzeni kur', min: 2, tip: 'uzlas', txt: 'Koridorlara yer yatakları serildi. Kalabalık, sıcak su ve tuvalet sırası büyüdü.', ef: { kabulEkle: 4, mevcutB: { A: 14, B: 12, C: 4, D: 4, E: 2 }, gerHepsi: 3, altyapi: -3 } },
    { t: 'Kapasite gerekçesiyle itiraz yaz', min: 5, tip: 'sert', p: 0.3,
      ok: { txt: 'CTE nakli başka bir kuruma yönlendirdi.', ef: {} },
      no: { txt: 'İtiraz reddedildi; nakil gece yapıldı ve hazırlıksız yakalandınız.', ef: { kabulEkle: 4, mevcutB: { A: 14, B: 12, C: 4, D: 4, E: 2 }, gerHepsi: 5, sicil: -2 } } }
  ] },

{ id: 'kantin_zam', bas: 'Kantin Zammı', kat: 'Kurum', ikon: 'para', cd: 14, w: 0.9,
  metin: 'Yüklenici firma, enflasyon gerekçesiyle kantin fiyatlarına %30 zam yaptı. Sigara ve çay fiyatları koğuşlarda tek konu. Ailelerin yatırdığı para artık iki hafta yetmiyor.',
  sec: [
    { t: 'Sözleşmeyi incele; temel ürünlerde zam sınırı için firmayla görüş', min: 4, tip: 'kural', p: 0.6,
      ok: { txt: 'Ekmek, çay ve temizlik ürünlerinde zam geri çekildi.', ef: { gerHepsi: -3, hukuk: 1 } },
      no: { txt: 'Firma sözleşmedeki fiyat farkı maddesini gösterdi.', ef: { gerHepsi: 1 } } },
    { t: 'Temel ürünleri sübvanse et', min: 5, tip: 'uzlas', txt: 'Temel ürünler eski fiyatından satılıyor; fark bütçeden.', ef: { pol: { kantin: 'ucuz' }, gerHepsi: -4 } },
    { t: 'Piyasa koşulları', min: 1, tip: 'sert', txt: 'Koğuşlarda homurtu büyüyor.', ef: { gerHepsi: 3 }, fn: function (S) { S.planli.push({ id: 'kapi_vurma', gun: S.gun + 2 }); } }
  ] },

/* ===================== PERSONEL ===================== */
{ id: 'tayin', bas: 'Tayin Talebi', kat: 'Personel', ikon: 'ekip', cd: 14, w: 0.8,
  kim: { p: { kosul: function (p) { return p.deneyim >= 8; } } },
  metin: 'İKM {p}, eşinin başka bir ile atanması nedeniyle tayin istiyor. Ekibin en tecrübelilerinden; giderse nöbet çizelgesi zayıflayacak.',
  sec: [
    { t: 'Eş durumu gerekçesiyle olumlu görüş yaz', min: 4, tip: 'uzlas', txt: 'Tayin onaylandı. Ekip vedalaştı; giden memur “burayı unutmam” dedi.', ef: { pTayin: true, pm: 3, personelMoral: 2 }, mev: 'Eş durumu mazereti, kamu görevlilerinin yer değiştirmesinde gözetilir.' },
    { t: 'Yerine personel gelene kadar ertelenmesini iste', min: 4, tip: 'kural', txt: 'Talep askıya alındı. Memur kırgın ama görevde.', ef: { pMoral: -10, pm: -1 } },
    { t: 'Olumsuz görüşle gönder', min: 4, tip: 'sert', txt: 'Talep reddedildi; ekipte huzursuzluk.', ef: { pMoral: -20, pm: -4 } },
    { t: 'Dinle; dilekçesini amirlere ilet', min: 1, tip: 'uzlas', txt: 'Dilekçe iletildi.', ef: { pMoral: 4 } }
  ] },

{ id: 'aday_memur', bas: 'Aday Memurlar Geldi', kat: 'Personel', ikon: 'ekip', cd: 30, tek: true, rmin: 2, gunMin: 6, w: 0.8,
  metin: 'CTE Eğitim Merkezi’nden temel eğitimini bitiren iki aday İKM kurumunuza atandı. İkisi de 23 yaşında; ilk görev yerleri burası.',
  sec: [
    { t: 'Tecrübeli birer memurun yanına usta-çırak olarak ver', min: 2, tip: 'kural', txt: 'Adaylar ilk hafta ustalarının gölgesi oldu.', ef: { personelEkle: 2, pm: 2 }, mev: '4769 s. Kanun: Aday memurlar eğitim merkezlerinde temel eğitimden geçer; kurumda uyum eğitimi sürer.' },
    { t: 'Doğrudan zor bloklara ver; işi orada öğrensinler', min: 2, tip: 'sert', txt: 'Adaylardan biri ilk gün E Blok’ta tükürük yedi; ertesi gün rapor aldı.', ef: { personelEkle: 2, pm: -1, guv: -1 } },
    { t: 'Önce kabul ve görüş birimlerinde çalıştır', min: 3, tip: 'uzlas', txt: 'Adaylar kuralları kabul masasında öğrendi.', ef: { personelEkle: 2, hukuk: 1 } }
  ] },

{ id: 'takdir', bas: 'Hayat Kurtaran Memur', kat: 'Personel', ikon: 'ekip', cd: 14, w: 0.9,
  kim: { p: {} },
  metin: 'Dün gece İKM {p}, banyoda bayılan bir mahkuma ambulans gelene kadar kalp masajı yaptı. Mahkum yaşıyor. Koğuş, memura teşekkür için bir kart yazmış.',
  sec: [
    { t: 'Başarı belgesi için teklif yaz', min: 4, tip: 'kural', txt: 'Belge teklifi onaylandı; tören brifingde yapıldı.', ef: { pMoral: 20, pm: 5, personelMoral: 3 }, mev: '657 s. DMK: Üstün gayret gösteren memurlara başarı belgesi verilebilir.' },
    { t: 'Vardiya brifinginde ekip önünde teşekkür et', min: 2, tip: 'uzlas', txt: 'Ekip alkışladı; {p} kızardı.', ef: { pMoral: 12, pm: 3 } },
    { t: 'Kartı ilet, tebrik et', min: 1, tip: 'uzlas', txt: 'Kartı birlikte okudunuz.', ef: { pMoral: 8 } }
  ] },

{ id: 'vardiya_tartisma', bas: 'Yirmi Dört Saat', kat: 'Personel', ikon: 'ekip', cd: 14, rmin: 2,
  w: function (S) { return S.pol.vardiya === '24' && S.k.pm < 55 ? 2 : 0.3; },
  metin: 'Vardiyadan 18 memurun imzaladığı dilekçe: 24/48 nöbet sisteminde art arda iki nöbete kalan bir arkadaşlarının eve dönerken direksiyonda uyuyup kaza yaptığı yazıyor. 12 saatlik vardiyaya geçilmesini istiyorlar.',
  sec: [
    { t: 'Vardiya düzenini 12/36’ya çevir', min: 5, tip: 'uzlas', txt: 'Yeni düzen ertesi hafta başladı. Nöbetteki kişi sayısı azaldı ama yüzler dinç.', ef: { pol: { vardiya: '12' }, pm: 6 } },
    { t: 'Fazla mesaiyi azaltmak için CTE’den kadro iste', min: 5, tip: 'kural', txt: 'Kadro talebi yazıldı.', ef: { pm: 2 }, fn: function (S) { if (!S.talepler.some(function (t) { return t.tur === 'kadro'; })) S.talepler.push({ tur: 'kadro', gun: S.gun + 5, p: 0.75 }); } },
    { t: 'Art arda nöbeti çizelgede yasakla', min: 2, tip: 'kural', txt: 'Kimse art arda iki nöbete yazılmayacak; bazı yerler boş kalacak.', ef: { pm: 3, guv: -1 } },
    { t: 'Sistem herkes için aynı', min: 2, tip: 'sert', txt: 'Dilekçe dosyaya kaldırıldı. Ekip sessizce küstü.', ef: { pm: -6 } }
  ] },

/* ===================== DİJİTAL ===================== */
{ id: 'canli_yayin', bas: 'Koğuştan Canlı Yayın', kat: 'İstihbarat', ikon: 'telefon', cd: 15, w: 1, gunMin: 3,
  kim: { m: { grup: ['adli', 'tutuklu', 'organize'], tercih: 'Teknoloji Meraklısı' } },
  metin: 'Sosyal medyada bir video yayılıyor: bir mahkum koğuşta canlı yayın açmış, kameraya “burası tatil köyü” diyerek sigara ve telefon gösteriyor. 400 bin izlenme. Bakanlık bir saat içinde bilgi bekliyor. Kontrol merkezi sesin {m}’e benzediğini söylüyor.',
  sec: [
    { t: 'E-delil tespiti: videoyu indir, hash al, tespit tutanağı düzenle; sonra odayı ara', min: 2, tip: 'kural', ep: 1, p: 0.7,
      ok: { txt: 'Video SHA-256 ile mühürlendi, yayın sayfasının zaman damgalı tespiti alındı. Görüntüdeki pencere demiri ve battaniye deseni {blok}’taki odayı gösterdi; telefon ele geçirildi.', ef: { yakalama: 1, telefon: 1, hukuk: 3, sicil: 3, disiplin: { m: 'yasak' } } },
      no: { txt: 'Tespit yapıldı ama arama öncesi telefon başka koğuşa geçirildi. Delil arşivde güvende.', ef: { hukuk: 2, ist: 10 } } },
    { t: 'İçerik kaldırma ve kullanıcı bilgisi için Başsavcılığa başvur', min: 4, tip: 'kural', txt: '5651 sayılı Kanun kapsamında içerik kaldırma talep edildi; kullanıcı verisi için adli yardımlaşma süreci uzun sürecek.', ef: { hukuk: 2 } },
    { t: 'Hemen koğuşu bas', min: 1, tip: 'sert', ep: 1, p: 0.5,
      ok: { txt: 'Telefon yastığın içinde çıktı.', ef: { yakalama: 1, telefon: 1, ger: 3 } },
      no: { txt: 'Baskında telefon yok. Video da yayından kalkınca elinizde kanıt kalmadı.', ef: { hukuk: -2, ger: 3 } } },
    { t: 'Videonun sahte olduğunu açıkla', min: 5, tip: 'yoz', txt: 'Ertesi gün aynı koğuştan ikinci video geldi.', ef: { sicil: -8, hukuk: -6 } }
  ], },

{ id: 'usb', bas: 'İdare Bilgisayarında USB', kat: 'İstihbarat', ikon: 'telefon', cd: 30, tek: true, rmin: 3, w: 0.7,
  kim: { p: {} },
  metin: 'İdare bürosundaki UYAP bilgisayarında virüs uyarısı: İKM {p} evde dizi izlemek için kişisel USB belleğini takmış. Antivirüs şüpheli bir dosyayı karantinaya aldı; ağ trafiğinde dışarıya bağlantı denemeleri var.',
  sec: [
    { t: 'Bilgisayarı ağdan ayır, kapatmadan RAM imajı al, Bakanlık Bilgi İşlem’e bildir', min: 3, tip: 'kural', ep: 1, txt: 'Bilgi işlem uzmanları canlı bellek imajında bir uzaktan erişim yazılımı buldu; bağlantı UYAP’a ulaşmadan kesildi. Olay kişisel veri ihlali değerlendirmesi için kayda geçti.', ef: { hukuk: 3, guv: 2 }, mev: '6698 s. KVKK md. 12: Veri sorumlusu kişisel verilerin güvenliğini sağlar. Olay müdahalesinde önce izolasyon ve uçucu verinin (RAM) korunması gelir.' },
    { t: 'Bilgisayarı kapat, formatla, işe devam', min: 1, tip: 'sert', txt: 'Format atıldı; saldırının kaynağı ve verilerin sızıp sızmadığı artık tespit edilemez.', ef: { hukuk: -3, guv: -2 } },
    { t: '{p} hakkında disiplin işlemi başlat', min: 4, tip: 'kural', txt: 'Uyarı cezası teklif edildi; bütün personele bilgi güvenliği eğitimi planlandı.', ef: { pMoral: -10, hukuk: 1 } },
    { t: 'Uyar; bir daha yapmasın', min: 2, tip: 'uzlas', txt: 'Uyarıldı. Bilgisayar olduğu gibi çalışmaya devam etti.', ef: { pMoral: 2, guv: -1 } }
  ] },

/* ===================== ÖZEL (sistemlerden gelen) ===================== */
{ id: 'mutfak_bicak', ozel: true, bas: 'Mutfakta Eksik Bıçak', kat: 'Güvenlik', ikon: 'kilit',
  metin: 'Akşam bıçak sayımında zincirli mutfak bıçaklarından biri eksik. Bugün mutfakta çalışan görevli hükümlü {m}.',
  sec: [
    { t: 'Mutfağı ve görevlileri ara, blokları kilitle', min: 2, tip: 'kural', ep: 1, p: 0.6,
      ok: { txt: 'Bıçak çöp konteynerinin dibinde poşete sarılı bulundu. {m.kisa} hakkında disiplin dosyası açıldı.', ef: { yakalama: 1, disiplin: { m: 'yasak' }, guv: 2, rel: { m: [-8, 4] } } },
      no: { txt: 'Bıçak bulunamadı. Bütün bloklarda arama planlandı.', ef: { guv: -4, gerHepsi: 2, kacHepsi: 2 } } },
    { t: '{m.kisa}’i mutfak görevinden al', min: 3, tip: 'sert', txt: 'Görev değişti. Bıçak hâlâ kayıp.', ef: { rel: { m: [-6, 0] }, guv: -1 }, fn: function () { SV.isAta('mutfak', null); } },
    { t: 'Zincir ve sayım düzenini sıkılaştır, kamerayı mutfağa çevir', min: 3, tip: 'kural', txt: 'Bıçaklar artık tezgaha kilitli; her vardiya sonunda imzalı sayım.', ef: { guv: 1, hukuk: 1 } },
    { t: 'Telsizle başmemura bildir', min: 1, tip: 'kural', txt: 'Bildirildi; arama başladı.', ef: { guv: -1 } }
  ] },

{ id: 'darp_iddiasi', ozel: true, bas: 'Kabulde Darp İzi', kat: 'Hukuk', ikon: 'terazi',
  metin: '{m}’in avukatı, müvekkilinin vücudundaki morluklar için suç duyurusunda bulundu: “Cezaevinde dövüldü.” Kabulde sağlık muayenesi yapılmadığı için morlukların kuruma girişten önce mi sonra mı oluştuğu belgelenemiyor.',
  sec: [
    { t: 'Kamera kayıtlarını ve nöbet çizelgelerini Başsavcılığa sun', min: 3, tip: 'kural', txt: function (S) { return S.don.cctv ? 'Kayıtlar, morlukların kuruma girişte zaten var olduğunu gösterdi. Ama kabul raporu eksikliği yine de not edildi.' : 'Kamera kayıtları yetersiz; iddia ne doğrulanabildi ne çürütülebildi.'; }, ef: function (S) { return S.don.cctv ? { hukuk: 1 } : { hukuk: -4 }; }, mev: 'Kabulde yapılan sağlık muayenesi hem hükümlüyü hem kurumu korur; kötü muamele iddiaları etkili biçimde soruşturulmalıdır (AİHS md. 3).' },
    { t: 'Adli Tıp muayenesi talep et', min: 2, tip: 'kural', txt: 'Adli Tıp yaraların 3-5 günlük olduğunu tespit etti; kurum öncesine işaret ediyor ama kabul raporu olmadığı için soru işareti kaldı.', ef: { hukuk: -1 } },
    { t: 'İddiayı reddeden açıklama yap', min: 4, tip: 'sert', txt: 'Açıklama kanıtsız bulundu; kurumun güvenilirliği zedelendi.', ef: { hukuk: -6, sicil: -3 } }
  ] },

{ id: 'durusma_sonuc', ozel: true, bas: 'Duruşma Dönüşü', kat: 'Hukuk', ikon: 'terazi',
  metin: function (S, c) {
    var m = c.m; if (!m) return '';
    if (m.sonDurusma === 'tahliye') return '{m} SEGBİS odasından çıkar çıkmaz bağırdı: “Tahliye!” Mahkeme adli kontrol şartıyla tahliyesine karar verdi; müzekkere UYAP’a düştü, işlemler yapıldı.';
    if (m.sonDurusma === 'devam') return '{m} duruşmadan döndü: tutukluluğun devamına karar verilmiş, bir sonraki duruşma ' + Math.max(1, m.durusmaGun - S.gun) + ' gün sonra. Yüzü kül gibi.';
    return '{m} duruşmada hüküm giydi: ' + m.ceza + ' hapis. Artık hükümlü; eşyalarını toplayıp ' + S.bloklar[m.blok].ad + '’a geçti. Koğuşa girerken kimseyle göz göze gelmedi.';
  },
  sec: [
    { t: 'Kapıya kadar uğurla, emanetini eksiksiz teslim et', min: 1, tip: 'kural', gizle: function (S, c) { return !c.m || c.m.sonDurusma !== 'tahliye'; }, txt: 'Kapıda ailesi bekliyordu. Döndü, el salladı.', ef: { islah: 0.5 } },
    { t: 'Psikososyal servise yönlendir, gözleme al', min: 1, tip: 'kural', gizle: function (S, c) { return !c.m || c.m.sonDurusma === 'tahliye'; }, txt: 'Psikolog görüştü; risk değerlendirmesi yapıldı.', ef: { ruh: { m: 12 }, rel: { m: [5, 1] }, ozSil: { m: 'İntihar Riski' } } },
    { t: 'İstinaf hakkını hatırlat, avukatıyla görüşme ayarla', min: 3, tip: 'uzlas', gizle: function (S, c) { return !c.m || c.m.sonDurusma === 'tahliye'; }, txt: 'Avukatıyla görüştü; istinaf dilekçesi hazırlanıyor. Biraz umut var.', ef: { ruh: { m: 10 }, hukuk: 1, rel: { m: [6, 2] } } },
    { t: 'Alışacak', min: 1, tip: 'sert', gizle: function (S, c) { return !c.m || c.m.sonDurusma === 'tahliye'; }, txt: 'Koğuşta ranzasına uzandı, kimseyle konuşmadı.', ef: { ruh: { m: -6 } } }
  ] },

{ id: 'tahliye_gunu', ozel: true, bas: 'Kapıdan Çıkış', kat: 'İlişki', ikon: 'anahtar',
  metin: '{m}’in cezası bugün bitiyor. Emanet eşyası hazır; dışarıda kimsenin beklemediği söyleniyor. Kalacak bir yeri yok.',
  sec: [
    { t: 'Tahliye öncesi sosyal servis: barınma, İŞKUR ve koruma kurulu yönlendirmesi', min: 1, tip: 'uzlas', txt: 'Barınma için belediye yurdu ayarlandı; İŞKUR’a kaydı yapıldı. Kapıdan çıkarken cebinde bir adres ve bir telefon numarası vardı.', ef: { cikar: { m: 'Cezası bitti, tahliye edildi' }, islah: 2 }, mev: '5402 s. Denetimli Serbestlik Hizmetleri Kanunu kapsamında koruma kurulları, salıverilenlere barınma, iş ve sosyal destek sağlar.' },
    { t: 'İşlemleri tamamla, uğurla', min: 1, tip: 'kural', txt: 'İmzalar atıldı, kapı açıldı.', ef: { cikar: { m: 'Cezası bitti, tahliye edildi' }, islah: 0.5 } },
    { t: 'Kapıya kadar götür', min: 1, tip: 'sert', txt: 'Kapı arkasından kapandı. Dışarıda yağmur başlamıştı.', ef: { cikar: { m: 'Cezası bitti, tahliye edildi' } } }
  ] }
];

YENI.forEach(function (e) { SV.OLAYLAR.push(e); SV.OLAY_MAP[e.id] = e; });
})();
