# Sayım Vakti

Türkiye’de kurgusal bir T tipi kapalı ceza infaz kurumunda geçen, rol tabanlı mobil strateji ve yönetim oyunu. Oyuncu İnfaz ve Koruma Memuru olarak başlar; her 14 günlük görev dönemini başarıyla tamamladıkça Başmemur, İdare Memuru, Kurum 2. Müdürü ve Kurum Müdürü olarak terfi eder. İstenirse doğrudan üst bir rütbeden de başlanabilir.

Kurum, kişi ve örgüt adları kurgusaldır. Kurgu; 5275 sayılı Ceza ve Güvenlik Tedbirlerinin İnfazı Hakkında Kanun, ilgili yönetmelikler ve Adalet Bakanlığı Ceza ve Tevkifevleri Genel Müdürlüğü uygulamaları esas alınarak oyun için sadeleştirilmiştir ve hukuki görüş yerine geçmez.

## Oynamak

- Tarayıcıda `index.html` dosyasını açın. Kurulum gerekmez; ilerleme tarayıcıda otomatik kaydedilir.
- Tek dosyalık sürüm için: `node araclar/paketle.mjs` (çıktı: `sayim-vakti-tek-dosya.html`). Bu dosya telefona gönderilip doğrudan açılabilir.

## Oyun döngüsü

1. **Sabah sayımı**: blok blok mevcut sayılır; gece firar olduysa eksik görünür.
2. **Gündüz**: rütbenize göre günlük Eylem Puanı (EP) harcarsınız. Araya olaylar girer; her olayda rütbenize göre açık ya da kilitli seçenekler vardır. Kilitli seçenekler için “amirine bildir” yolu, amirin karakterine (kuralcı, uzlaşmacı, sert) göre sonuçlanır.
3. **Akşam sayımı**: gece simülasyonu işler (blok gerilimi, kaçak eşya akışı, gizli planlar, personel yorgunluğu, dilekçeler, nüfus hareketi) ve Günlük Vukuat Raporu gelir. Her 7 günde bir denetim yapılır (Başsavcılık, İzleme Kurulu, Adalet Müfettişi, CTE).

## Roller

| Rütbe | EP | Öne çıkan yetki |
|---|---|---|
| İnfaz ve Koruma Memuru | 4 | Tek blokta nöbet, koğuş turu, üst ve oda araması, birebir görüşme |
| İnfaz ve Koruma Başmemuru | 5 | Nöbet çizelgesi, blok genel araması, müdahale tatbikatı, kamera incelemesi |
| İdare Memuru | 5 | Dilekçe masası, disiplin kurulu dosyaları, mektup okuma komisyonu, UYAP, sevk |
| Kurum 2. Müdürü | 6 | Yerleştirme, iyileştirme programları, İdare ve Gözlem Kurulu, personel soruşturması |
| Kurum Müdürü | 6 | Kurum politikaları, yatırım ve bütçe, CTE’den kadro, nakil, kriz masası |

## Suç grupları ve bloklar

- **A Blok** adli hükümlüler, **B Blok** adli tutuklular, **C Blok** örgütlü suçlar, **D Blok** terör suçları, **E Blok** yüksek güvenlik (tehlikeli), **K Koğuşu** koruma altındakiler.
- Kurgusal yapılar: Kuzgunoğulları, Akrep Çetesi, Liman Şebekesi (organize); Kızıl Şafak Cephesi, Kara Sancak, Gölge Yapılanması (terör).

## Strateji katmanı

- **Tehdit panosu**: firar hazırlığı, çeteler arası hesaplaşma, açlık grevi, rüşvet ağı, radikalleştirme ve kodlu haberleşme gizlice ilerler. Blok istihbaratı 40’ı geçince şüphe, 70’i geçince ilerleme görünür. Arama, yerleştirme, nakil, politika ve programlarla kırılır; tamamlanırsa kriz masası açılır.
- **İlişkiler**: her mahkumun size güveni ve saygısı vardır. Güven bilgi getirir, saygı itaat; yalnız güven manipülasyona açıktır.
- **Mini oyunlar**: Disiplin Kurulu (savunma, delil, orantılılık, tebliğ), Dilekçe Masası (kabul, ret, üst makam), Adli Bilişim delil zinciri (CMK 134, hash, imaj, AY 38/6), kriz masaları (isyan, rehine, firar, çete hesaplaşması), açlık grevinde Malta Bildirgesi’ne uygun tıbbi takip.

## Kurumun gündelik işleyişi

- **Kabul ve sınıflandırma**: her gün yeni kişiler gelir. Üst araması, kurum tabibi muayenesi, hak ve yükümlülükler hakkında bilgilendirme ve gözlem odası adımları tek tek işaretlenir; kişi suç türüne, tutuklu/hükümlü durumuna ve riskine göre bloğuna yerleştirilir. Atlanan muayene sonradan darp iddiası, atlanan arama koğuşa giren kaçak eşya olarak geri döner.
- **Yargılama ve tahliye**: tutukluların duruşma günleri vardır; sonuç tahliye, tutukluluğun devamı ya da mahkumiyet olabilir. Hükümlülerin kalan cezası gün gün azalır, süresi dolan tahliye edilir. Denetimli serbestlik değerlendirmesi kalabalığı azaltır.
- **Revir ve sevk**: revire her gün başvuru düşer. Hafif, ciddi, acil, psikiyatrik vakaları ve temaruzu (hastalık taklidini) ayırt edip revir, planlı hastane sevki, 112, psikiyatri ya da gözlem kararı verilir. Sevk kapasitesi jandarma refakatine bağlıdır.
- **Görüş kapısı**: görüş günlerinde ziyaretçiler kimlik, ziyaretçi listesi, X-ray ve gözlem notlarıyla değerlendirilir; disiplin cezasıyla gelen ziyaret yasakları da burada uygulanır.
- **Görevli hükümlüler**: mutfak, çamaşırhane, kantin, çay ocağı, kütüphane, revir yardımcılığı ve atölyeler. Çalışma iyi hali ve ıslahı artırır, atölyeler gelir getirir; bloklar arası dolaşan görevlere verilen yanlış kişi kurye olur.
- **Ödüllendirme, bina ve vardiya**: takdir belgesi, ek telefon ve görüş; her gün yıpranan bina ve bakım-onarım; 24/48, 12/36 ve 8 saatlik vardiya düzeni.
- **Kurumda bir gün**: 06:30 kalkıştan 23:00 yatışa günlük akış; takvim günleri (24 Kasım Öğretmenler Günü, 10 Aralık İnsan Hakları Günü, Yılbaşı).
- **Yeni olaylar**: drone ve duvar üstünden paket, kayıp anahtar, kamera kör noktası, elektrik kesintisi, sayım uyuşmazlığı, çamaşır torbasıyla taşıma, kar fırtınası; kalp krizi, doğal ölüm, infazın ertelenmesi, grip ve tahtakurusu, engelli mahkum; boşanma tebligatı, doğum, ailenin geçim derdi, camın arkasındaki çocuk; derbi gecesi, memleket kavgası, oda temsilcisi seçimi, çaylak usulü, turnuva, el emeği sergisi; farklı inanç ve ortak ibadet, yabancı uyruklu mahkum, ünlü mahkum; CPT, TİHEK, milletvekili, baro ve Anayasa Mahkemesi kararı; kurumda ifade, ÖSYM sınavı, toplu nakil, kantin zammı; tayin talebi, aday memurlar, hayat kurtaran memur, 24 saatlik nöbet tartışması; koğuştan canlı yayın ve idare bilgisayarına takılan USB.

## Gündem (Kasım 2026)

Oyun, 29 Kasım 2026 itibarıyla derlenen gerçek haberleri kaynak bağlantılarıyla gösterir ve bazılarını oyun olaylarına bağlar. Olayların kendisi kurgudur ve “Gündemden” işaretiyle gösterilir; gerçek kişiler oyunda karakter olarak yer almaz.

- Cezaevi nüfusu ve doluluk (CTE, 2 Kasım 2026: 437.889 kişi, 72.131 tutuklu, yaklaşık %144 doluluk). Kurgusal kurum yaklaşık %119 dolulukla başlar.
- 13. Yargı Paketi beklentisi ve af söylentileri; 12. Yargı Paketi (7589 sayılı Kanun) infaz indirimi içermeden yasalaştı.
- 7595 sayılı Kanun: erteleme MGK kararına ve başvuruya bağlı; terör bloğunda başvuru dilekçeleri.
- 7593 sayılı Kanun: “adli süreçteki çocuk”, çocuk kapalı ceza infaz kurumu; kabulde 18 yaş altı tespit ve sevk; 1 Aralık 2026’da yürürlüğe giren bıçak hükmü.
- Hasta mahpuslar ve Adli Tıp raporları; kamera arşivine yetkisiz erişim ve mahremiyet; infaz ve koruma memurlarının özlük hakları ve 2026 alımı; kağıda emdirilmiş uyuşturucu; drone ile kaçakçılık; 11 yeni cezaevi projesi; denetimli serbestlik verileri.
- Görüntülü görüşme altyapısı ve telefon hakkı (5275 md. 66, Yönetmelik md. 74).

Haber kaynakları ve özetler `js/gundem.js` dosyasındadır. Resmî metinler için Resmî Gazete ve CTE esas alınmalıdır.

## Dosya yapısı

- `index.html`, `style.css`: kabuk ve görsel kimlik
- `js/veri.js`: roller, gruplar, kişiler, dilekçe ve disiplin verisi, mevzuat rehberi, hedefler
- `js/motor.js`: simülasyon, eylemler, Türkçe ek motoru, kayıt
- `js/yasam.js`: kabul, yargılama ve tahliye, revir, görüş kapısı, görevli hükümlüler, ödül, bina, takvim
- `js/olaylar.js`, `js/olaylar2.js`: olaylar ve kriz masaları
- `js/gundem.js`: gerçek haber derlemesi, gündem olayları, güncel mevzuat
- `js/arayuz.js`: ekranlar, sekmeler, mini oyunlar
- `araclar/paketle.mjs`: tek dosya paketleyici
