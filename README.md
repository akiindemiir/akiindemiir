# The Kur'an

Kur'an-ı Kerîm'i baştan sona **Arapça metin, Türkçe okunuş, meal ve tefsir** ile
sunan; Hanefî mezhebine göre tam bir **ilmihal**, adım adım **namaz rehberi**,
vakitlerde okunan **ezan**, canlı **kıble pusulası**, **dini sorular** bölümü,
rüya tabiri, hâle göre ayet önerisi, zikir rehberi ve zikirmatik, dualar,
hadisler ve bilgi yarışması içeren, Türk-İslâm sanatından ilham
alan temalara sahip, **Android, iOS, Web, Windows, macOS ve Linux** üzerinde
çalışan bir Flutter uygulaması.

## Özellikler

### Kur'an-ı Kerîm
- **114 sûre, 6236 ayet**, mushaf sırasıyla: Medine Mushafı (KFGQPC Hafs) Arapça
  metni, Türkçe okunuş (transliterasyon), meal ve tefsir.
- **6 meal**: Diyanet İşleri Başkanlığı, Diyanet Vakfı, Elmalılı Hamdi Yazır,
  Hasan Basri Çantay, Süleyman Ateş, Ali Fikri Yavuz. İsteğe bağlı olarak
  Diyanet Açık Kaynak Kur'an API'sinden güncel resmî meal.
- **Tefsir**: el-Muhtasar fi't-Tefsîr (Türkçe).
- **Her sûrenin başında nüzul bilgisi**: nerede, ne zaman, hangi ortamda ve niçin
  indiği; adını nereden aldığı, konuları, sahih kaynaklardaki faziletleri ve
  iniş sebebi bilinen ayetler (ayet aralıklarıyla).
- **Ayet bazında "Nüzul & Açıklama"**: Claude Opus 5.5 ile o ayetin iniş ortamı
  ve anlamı.
- Mushaf veya **iniş (nüzul) sırası** ile sûre listesi, cüzler, yer imleri
  (notlu), hatim takibi, Arapça/okunuş/meal içinde arama, secde ayeti işaretleri.
- Üç Arapça yazı tipi (Hafs, Amiri Quran, Scheherazade) ve ayarlanabilir boyutlar.

### Sesli dinleme
- **Diyanet kaynaklı tilavet**: Osman Şahin ve Davut Kaya (Diyanet'in resmî ses
  dosyaları), Diyanet'in Türkçe meal seslendirmesi (Seyfullah Kartal).
- 17 ünlü kâri daha (Husarî, Minşâvî, Abdülbâsıt, Alafasy, Sudeys vb.).
- Sûreyi baştan sona çalma, ayet takibi ve otomatik kaydırma, Arapça + meal
  art arda okuma, tekrar ve hız ayarı, arka planda çalma.

### İlmihal
- **10 bölüm, 56 konu**: iman esasları, İslam'ın şartları, temizlik (abdest,
  gusül, teyemmüm, mestler üzerine mesh), namaz, oruç, zekât ve fitre, kurban,
  hac ve umre, günlük hayat (helal-haram, adak, yemin, kaza ve fidye), cenaze.
  Hanefî mezhebine göre, Diyanet İlmihali çizgisinde; önemli Şâfiî farkları
  belirtilir. Konular arama, ilgili dualar ve ayetlerle birlikte gelir.
- **Sık sorulanlar**: 40 kısa soru-cevap (abdesti bozan durumlar, sehiv secdesi,
  seferîlik, oruçta ilaç, zekât nisabı…).
- **Namaz rehberi**: sabah, öğle, ikindi, akşam, yatsı (vitir dahil) ve cuma
  namazları ile bayram ve cenaze namazları; her rekât adım adım, duruş
  çizimleri, okunacak duaların Arapçası, okunuşu ve anlamı; erkek/kadın
  farkları. Zamm-ı sûre, gayr-i müekked sünnetlerde Sübhâneke ve salavat,
  vitirde kunut gibi Hanefî kuralları otomatik uygulanır.
- **Ezan**: vakit girince ezan okunur. Android ve iOS'ta önümüzdeki günlerin
  ezanları bildirim olarak kurulur (uygulama kapalıyken de çalar; vakit seçimi,
  tam ezan ya da kısa bildirim sesi). Web ve masaüstünde uygulama açıkken
  çalınır. Bildirime dokununca ezan duası açılır.
- **Kıble pusulası**: telefonun pusulasıyla canlı kıble yönü; manyetik sapma
  her şehir için Dünya Manyetik Modeli (WMM 2025) ile düzeltilir, iPhone'da
  sistemin kalibre edilmiş yön bilgisi kullanılır; kıbleye dönünce titreşim.
- **Dini Sorular**: Claude Opus 5.5 ile sohbet; Hanefî/Diyanet çizgisinde kısa
  ve kaynaklı cevaplar, ilmihalden ilgili hazır cevaplar. Yapay zekâ kapalıyken
  soru, sık sorulanlarla eşleştirilir.

### Yapay zekâ (Claude Opus 5.5)
- **Rüya Tabiri**: Rüya, Kur'an ve sahih hadislerdeki ilkelere, İbn Sîrîn ve
  Nablusî gibi klasik tabircilerin yaklaşımına göre yorumlanır. Sünnete uygun
  rüya adabı, 90+ sembollük çevrimdışı sözlük ve rüya geçmişi de vardır.
- **Hâlim**: Sıkıntı, üzüntü, korku, sevinç ya da şükür anlatıldığında okunacak
  ayetler, Peygamber Efendimizin duaları ve zikirler. Yapay zekâ kapalıyken de
  23 hâl için hazır içerik ve anahtar kelime eşleştirmesi çalışır.
- **Zikir rehberi**: "Ne için zikir çekmek istiyorsun?" sorusuna göre hangi
  zikrin kaç kez çekileceği kaynaklarıyla gösterilir, ardından doğrudan
  **zikirmatik** ekranına geçilir.

### Zikir ve dualar
- 18 niyete göre hazır zikir programları (namaz tesbihatı, rızık, şifa, tövbe,
  sıkıntı, ilim vb.), 47 zikir ve sıralı zikirmatik.
- Zikirmatik: hedef sayı, titreşim, geri alma, yarıda kalan sayacı sürdürme,
  zikir geçmişi ve toplamlar.
- **80 dua, 11 kategoride**: İsm-i Âzam duaları (Büreyde ve Enes rivayetleri,
  ilgili ayetler), Kenzü'l-Arş, Tefriciye, Münciye, ilim sahibi olmak için
  dualar, sabah-akşam, sıkıntı, şifa, rızık, aile ve diğerleri.
- **28 peygamber duası** (Hz. Âdem, İbrâhim, Yûnus, Mûsâ, Zekeriyyâ...).

### Ana sayfa
- Besmele, miladi ve hicrî tarih, namaz vakti geri sayımı.
- **Günün ayeti**, **günün sahih hadisi**, **peygamberlerin duaları**,
  günün Esmâsı ve yaklaşan mübarek gün ve geceler (kandiller, bayramlar).

### Diğer bölümler
- **Hadisler**: 122 sahih hadis (konu filtresi, favoriler) ve Nevevî'nin
  Kırk Hadis'i.
- **Esmâü'l-Hüsnâ**: 99 isim, anlamları, ebced değerleri ve zikirmatik.
- **Namaz vakitleri**: Türkiye'nin 81 ili ve dünya şehirleri; Diyanet'in
  esas aldığı parametrelerle hesaplama (fecr 18°, işâ 17°, temkin süreleri),
  ezan ayarları, kıble açısı ve Kâbe'ye uzaklık, haftalık tablo.
- **Bilgi yarışması**: 8 kategoride 294 soru; klasik, seviye seviye (jokerli)
  ve zamana karşı modları, her sorudan sonra açıklama, rekorlar.
- **Türk-İslâm mirası**: âlimler, mutasavvıflar, devletler, mimari ve sanatlar.

### Türk-İslâm sentezi temaları
Dokuz tema; her biri kendi süsleme motifiyle (Selçuklu yıldızı, lâle, İznik
çinisi, girih, çintemani): **Osmanlı Sarayı**, **Selçuklu Yıldızı**, **İznik
Çinisi**, **Yeşil Kubbe**, **Yesevî Türkistan**, **Lâle Devri**, **Ahlat
Taşı**, **Seher Vakti** (koyu), **Kâbe Örtüsü** (koyu). Gündüz/gece modu
desteklenir.

## Mimari

```
lib/
  core/        ayarlar, kullanıcı verisi, temalar, Türkçe metin, ebced
  data/        Kur'an deposu, içerik deposu, modeller
  services/    ses, yapay zekâ, namaz vakti, ezan, pusula (heading), dinî takvim,
               Diyanet API, sesli okuma
  features/    ekranlar (home, quran, ilmihal, soru, dream, feelings, zikir,
               dualar, hadis, esma, prayer, quiz, heritage, settings)
  widgets/     süslemeler, dua kartı, ortak bileşenler
assets/
  quran/       Arapça metin, okunuş, 6 meal, tefsir, meta (araçla üretilir)
  data/        sûre tanıtımları, ilmihal, namaz rehberi, dualar, hadisler,
               zikirler, sorular vb.
  audio/       ezan sesi
  ai/          yapay zekâ talimatları ve JSON şemaları (uygulama + sunucu ortak)
  fonts/       Hafs, Amiri, Scheherazade, Noto Sans, Playfair Display
server/        Claude ara sunucusu (Node.js, TypeScript)
tool/          Kur'an verisini ve ilmihali üreten Python betikleri
test/          birim ve veri bütünlüğü testleri
```

Kur'an metni, mealler ve tefsir **uygulamanın içinde** gelir; internet olmadan
okunabilir. Ses dosyaları ve yapay zekâ için internet gerekir.

## Derleme

Gereksinim: Flutter 3.50+ (Dart 3.14+).

```bash
flutter pub get
flutter test                 # birim ve veri bütünlüğü testleri
flutter run                  # bağlı cihazda / emülatörde çalıştır
```

| Platform | Komut | Not |
|---|---|---|
| Android | `flutter build appbundle` veya `flutter build apk` | Android SDK gerekir |
| iOS | `flutter build ipa` | macOS + Xcode gerekir |
| Web | `flutter build web --release --no-web-resources-cdn` | `build/web` herhangi bir statik sunucuda yayınlanabilir |
| Windows | `flutter build windows` | Visual Studio (C++ masaüstü) gerekir |
| macOS | `flutter build macos` | Xcode gerekir |
| Linux | `flutter build linux` | Derleme: `libgtk-3-dev libsecret-1-dev libgstreamer1.0-dev libgstreamer-plugins-base1.0-dev`; ses için çalışma zamanında `gstreamer1.0-plugins-base gstreamer1.0-plugins-good` gerekir |

Yapay zekâ sunucusunun adresi derleme sırasında verilebilir:

```bash
flutter build apk --dart-define=AI_SERVER_URL=https://ai.alanadiniz.com
```

## Web sürümü (GitHub Pages)

Uygulamanın web sürümü https://akiindemiir.github.io/akiindemiir/ adresinde
yayındadır (`gh-pages` dalı). Bu sürümde tüm kâriler ve Diyanet'in sesli meali
doğrudan çalar; yapay zekâ için **Ayarlar › Yapay Zekâ › Kendi Anthropic API
anahtarım** bölümüne anahtar girilir. Anahtar yalnızca tarayıcıda (şifreli
olarak) saklanır ve istekler doğrudan `api.anthropic.com`'a gider.

Güncellemek için:

```bash
flutter build web --release --base-href /akiindemiir/ --no-web-resources-cdn
# build/web içeriğini (.symbols ve .map dosyaları hariç, .nojekyll eklenerek)
# gh-pages dalına commit edip gönderin
```

## Yapay zekâ kurulumu

Uygulamada **Ayarlar › Yapay Zekâ** bölümünden iki yol seçilebilir:

1. **Sunucu (önerilen)**: [`server/`](server/README.md) klasöründeki ara sunucu
   Anthropic API anahtarını güvenle saklar, girdileri doğrular ve hız sınırı
   uygular. Docker ile tek komutla çalışır.
2. **Kendi anahtarım**: Kişisel kullanım için Anthropic API anahtarı girilir;
   anahtar cihazın güvenli deposunda (Keychain/Keystore) saklanır. Linux'ta
   sistem anahtar zinciri her kurulumda bulunmadığından uygulama ayarlarında tutulur.

Model: **Claude Opus 5.5** (`claude-opus-5-5`). Talimatlar ve çıktı şemaları
[`assets/ai/prompts.json`](assets/ai/prompts.json) dosyasında tek kaynaktan
yönetilir; hem uygulama hem sunucu bu dosyayı kullanır.

## Diyanet Açık Kaynak Kur'an API'si (isteğe bağlı)

[acikkaynakkuran.diyanet.gov.tr](https://acikkaynakkuran.diyanet.gov.tr/developers)
adresinden alınan erişim anahtarı **Ayarlar › Diyanet Açık Kaynak Kur'an API** alanına girilirse
okuyucuda "Diyanet (resmî, çevrimiçi)" meali ve sûre bilgileri kullanılabilir.

## Veriyi yeniden üretmek

```bash
python3 tool/build_quran_data.py
```

Betik kaynak verileri `tool/.cache/` klasörüne indirir, Arapça metindeki
tenvin-elif kaymalarını düzeltir, birlikte verilmiş mealleri gruplar, ayet
sonlarındaki noktalamayı tamamlar ve `assets/quran/` altına yazar.

İlmihal, sık sorulanlar ve namaz rehberi `tool/ilmihal_data.py` içinde yazılıdır;
betik dua kimliklerini ve ayet referanslarını denetleyip `assets/data/ilmihal.json`,
`sss.json` ve `namaz.json` dosyalarını üretir:

```bash
python3 tool/ilmihal_data.py
```

## Ezan bildirimleri (Android/iOS)

- Ezan sesi `android/app/src/main/res/raw/ezan.mp3` ve iOS için 30 saniyelik
  `ios/Runner/ezan_kisa.caf` olarak uygulamaya gömülüdür (iOS bildirim seslerini
  30 saniyeyle sınırlar).
- Android 13+ bildirim izni, Android 12+ için "Alarmlar ve hatırlatıcılar" izni
  uygulama içinden istenir; izin verilmezse ezan birkaç dakika gecikebilir.
- Ezanlar Android'de 14, iOS'ta 11 gün için kurulur (iOS en fazla 64 bekleyen
  bildirime izin verir); uygulama her açılışta ve şehir/ayar değişince yeniden kurar.

## claude.ai sayfası için tilavet paketi

claude.ai'de yayınlanan sayfa dış sitelerden ses çalamadığı için Diyanet'in
Osman Şahin tilaveti sayfanın dosya deposuna yüklenir. Paket şöyle üretilir:

```bash
python3 tool/fetch_audio.py assets/quran/meta.json raw/          # 6348 MP3, ~840 MB
python3 tool/pack_audio.py assets/quran/meta.json raw/ pack/ 48 15
```

Sonuç ~15 dakikalık 122 AAC parçası (yaklaşık 30 saat, 667 MB) ve her ayetin
parça içindeki zaman aralığını tutan `index.local.json` dosyasıdır. Parçalar
yüklendikten sonra dosya adları depo adresleriyle değiştirilip
`audio/index.json` olarak sayfayla yayınlanır; uygulama bu dosyayı bulursa
tilaveti buradan çalar.

## Kaynaklar

- **Arapça metin, okunuş, mealler**: [fawazahmed0/quran-api](https://github.com/fawazahmed0/quran-api)
  (KFGQPC Hafs, Diyanet İşleri, Diyanet Vakfı, Elmalılı, Çantay, Ateş, Yavuz).
- **Tefsir**: el-Muhtasar fi't-Tefsîr Türkçe tercümesi
  ([spa5k/tafsir_api](https://github.com/spa5k/tafsir_api), quranenc.com).
- **Ses**: Diyanet İşleri Başkanlığı (webdosya.diyanet.gov.tr) ve
  [EveryAyah](https://everyayah.com).
- **Hadis doğrulaması**: [fawazahmed0/hadith-api](https://github.com/fawazahmed0/hadith-api)
  (Buhârî, Müslim ve Nevevî'nin Kırk Hadis'i).
- **Diyanet Açık Kaynak Kur'an API'si**: [acikkaynakkuran.diyanet.gov.tr](https://acikkaynakkuran.diyanet.gov.tr/developers).
- **Ezan sesi**: "Beautiful adhan", Adam-synagda,
  [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Beautiful_adhan.ogg), kamu malı (CC0).
  Kayıt, sabah ezanına özgü "es-salâtü hayrun mine'n-nevm" cümlesini içermez.
- **Manyetik sapma**: NOAA/BGS Dünya Manyetik Modeli WMM 2025.
- **İlmihal**: Diyanet İşleri Başkanlığı İlmihal I-II, Temel Dinî Bilgiler ve
  Din İşleri Yüksek Kurulu kararları esas alınarak hazırlanmıştır.
- Sûre tanıtımları, dualar, zikirler, sorular ve diğer içerikler; Kur'an,
  Kütüb-i Sitte ve Diyanet yayınları (Kur'an Yolu Tefsiri, İlmihal, DİA)
  esas alınarak hazırlanmıştır. Hadislerin kaynak numaraları yukarıdaki
  veri setleriyle karşılaştırılmıştır.
- **Yazı tipleri**: KFGQPC Uthmanic Hafs, Amiri ve Amiri Quran (SIL OFL),
  Scheherazade New (SIL OFL), Noto Sans (SIL OFL), Playfair Display (SIL OFL).

## Önemli notlar

- Yapay zekâ yorumları bilgilendirme amaçlıdır; fetva yerine geçmez. Rüya
  tabirleri kesinlik ifade etmez.
- Namaz vakitleri astronomik olarak hesaplanır; Diyanet'in yayımladığı takvimle
  birkaç dakikalık farklar olabilir. Kesin vakitler için Diyanet'in resmî
  takvimine bakınız.
- Kenzü'l-Arş duasının yaygın uzun metni sahih bir kaynağa dayanmadığından
  uygulamada yalnızca doğrulanabilen tevhid bölümü, Diyanet İşleri Başkanlığı
  Din İşleri Yüksek Kurulu'nun değerlendirmesine dair notla birlikte verilmiştir.
- Kriz durumlarında **112 Acil Çağrı Merkezi**'ni arayın.
