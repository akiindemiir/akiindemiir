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

## Dosya yapısı

- `index.html`, `style.css`: kabuk ve görsel kimlik
- `js/veri.js`: roller, gruplar, kişiler, dilekçe ve disiplin verisi, mevzuat rehberi, hedefler
- `js/motor.js`: simülasyon, eylemler, Türkçe ek motoru, kayıt
- `js/olaylar.js`: olaylar ve kriz masaları
- `js/arayuz.js`: ekranlar, sekmeler, mini oyunlar
- `araclar/paketle.mjs`: tek dosya paketleyici
