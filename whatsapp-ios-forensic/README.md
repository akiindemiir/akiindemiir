# WA-iOS Adli Analiz Aracı

iPhone'u (iPhone 17 dahil her model) USB kablosuyla bilgisayara **taktığınızda algılar**, WhatsApp'ın
**ChatStorage.sqlite** veritabanını telefondan doğrudan çeker, MD5 / SHA-1 / SHA-256 değerleriyle bütünlüğünü
güvence altına alır, **canlı ve silinmiş** mesajları (silinmiş sohbetler dahil) çözümler ve **PDF, Word (DOCX),
HTML, CSV, JSON** raporları üretir. WhatsApp Business de desteklenir.

| Parça | Nerede çalışır | Ne yapar |
|---|---|---|
| `wa_forensic` (bu klasör) | Windows / macOS / Linux bilgisayar | iPhone'u USB ile algılama ve edinim, mevcut yedekleri okuma, şifreli yedeği çözme, hash, **silinmiş kayıt kurtarma**, rapor |
| `iphone/index.html` – *Sohbet Delil Dökümü* | iPhone'da Safari / Claude uygulaması | WhatsApp “Sohbeti Dışa Aktar” dosyasını veya ChatStorage.sqlite'ı telefonda açar, hash'ler, PDF / Word / CSV üretir |

---

## 1. Hızlı başlangıç: iPhone'u takın, rapor alın

1. **Windows:** Microsoft Store'dan *Apple Aygıtları* (Apple Devices) ya da iTunes kurun (iPhone sürücüsü bununla
   gelir). Python 3.10+ kurun: <https://www.python.org/downloads/> (**Add python.exe to PATH** işaretli).
   **macOS:** Python 3.10+ kurun; başka bir şey gerekmez. **Linux:** `sudo apt install usbmuxd`.
2. `IPHONE_BEKLE_Windows.bat` (macOS: `IPHONE_BEKLE_Mac.command`) dosyasına çift tıklayın.
   Ya da `BASLAT_…` dosyasını açıp menüde **[1] iPhone'u USB ile bağla**'yı seçin.
3. iPhone'u kabloyla takın ve kilidini açın. Program telefonu algılar:
   ```
   iPhone algılandı (UDID 00008150-…). Bağlantı kuruluyor…
   Telefonda 'Bu bilgisayara güvenilsin mi?' sorusu çıkarsa 'Güven'e dokunup ekran parolanızı girin.
   Bağlandı: Ahmet'in iPhone'u – iPhone 17 (iPhone18,3) – iOS 26.1 (23B85)
   Yedekleme: [##############................]  47.2%
   ```
4. Telefonda **Güven**'e dokunup ekran parolanızı girin. Yedekleme sırasında iPhone parolayı yeniden isteyebilir.
5. Yedek şifreleme açıksa program yedek parolasını sorar. Bitince rapor klasörü otomatik açılır.

`IPHONE_BEKLE` başlatıcısı her cihazdan sonra sıradaki takılan iPhone'u bekler (`--surekli`).

### Nasıl çalışır, ne kadar sürer?

* iOS her uygulamayı kendi korumalı alanına (sandbox) kapatır; WhatsApp'ın dosyalarına USB'den doğrudan dosya
  erişimi yoktur. Jailbreak'siz bir iPhone'da tek meşru yol, iTunes / Finder'ın da kullandığı Apple
  **yedekleme servisidir (mobilebackup2)**. Program bu servisi kendisi başlatır; ayrıca iTunes'ta yedek almanız gerekmez.
* Telefon yedeğin tamamını gönderir, ancak program yalnızca WhatsApp veritabanı dosyalarını ve yedeğin dizin
  dosyalarını diske yazar; geri kalanı yazılmadan atılır. Bu yüzden **süre normal bir iTunes/Finder yedeğiyle
  aynıdır** (telefondaki veri miktarına göre birkaç dakikadan bir saate kadar), **disk kullanımı ise yalnızca
  WhatsApp veritabanı kadardır**. Tam edinim isterseniz `--tam-yedek` kullanın.
* Ticari adli yazılımların (Cellebrite, Magnet, Oxygen vb.) jailbreak'siz cihazda yaptığı “mantıksal edinim” de
  aynı yöntemdir. Telefonun güvenliğini aşan istismar tabanlı edinim bu aracın kapsamı dışındadır.
* Telefonun kilidini açmak, “Güven” onayı ve ekran parolası gerekir; yani edinim yalnızca telefonun sahibi ya da
  parolayı bilen yetkili kişi tarafından yapılabilir.

## 2. Telefon Dosya Gezgini

`DOSYA_GEZGINI_Windows.bat` (macOS: `DOSYA_GEZGINI_Mac.command`), menüde **[4]** ya da
`python -m wa_forensic gezgin`. Bilgisayarda tarayıcıda bir dosya gezgini açılır:

* **Bağlı iPhone – medya alanı:** USB üzerinden doğrudan (Apple AFC servisi) fotoğraflar, videolar (DCIM),
  indirilenler ve diğer medya dosyaları.
* **Tam yedek al:** Telefonun tam yedeğini alır ve hemen açar. Mesajlar (SMS/iMessage), kişiler, arama geçmişi,
  notlar, takvim, Safari geçmişi ve uygulama verileri (WhatsApp, Telegram vb.) burada bulunur.
* **Bilgisayardaki yedekler:** iTunes / Finder / Apple Aygıtları yedekleri otomatik bulunur; şifreliler parolayla
  açılır.

**Öne çıkanlar** sekmesi önemli dosyaları (mesajlar, kişiler, arama geçmişi, fotoğraflar, WhatsApp…) tek tıkla
gösterir. **Tüm alanlar ve uygulamalar** sekmesinde her uygulamanın klasörleri gezilebilir, dosya adı ya da yolu
aranabilir. Önizleme: resim, video, ses, metin, plist (okunur biçimde) ve SQLite veritabanı (tablo tablo).

**Delil olarak dışa aktar:** Seçilen dosyalar oturum klasörüne (`WhatsApp_Adli_Raporlar/Dosya_Erisimi_<tarih>/`)
kopyalanır. Her biri delil numarası (D-001…) ve MD5 / SHA-1 / SHA-256 değeri alır; yedekteki ham dosyanın hash'i de
kaydedilir. Görüntüleme ve indirme dahil her işlem hash zincirli `islem_kaydi.jsonl` dosyasına yazılır. Oturum
kapanınca `HASH_LISTESI.txt` oluşur; klasör `python -m wa_forensic dogrula` ile denetlenebilir.

**Sınırlar ve güvenlik:**

* iOS, başka uygulamaların ve sistemin dosyalarına doğrudan erişime izin vermez. Uygulama verileri, Apple'ın
  resmî yedekleme servisi üzerinden gelir. Doğrudan USB erişimi yalnızca medya alanını kapsar. Telefonun
  güvenliğini aşan (jailbreak / istismar) erişim yapılmaz.
* Gezgin yalnızca bu bilgisayardan (`127.0.0.1`) ve oturuma özel rastgele erişim anahtarıyla açılır.
* Telefondan gelen dosyalar tarayıcıda etkin içerik olarak çalıştırılmaz; delil incelemesi tarayıcıya zarar
  veremez.

## 3. Silinen mesajlar ve sohbetler nasıl geri gelir?

Program iki bağımsız yöntem kullanır ve sonuçları birleştirir:

**a) Veritabanı içi kurtarma (oyma).** SQLite silinen kaydı hemen yok etmez. Araç dosya baytlarını doğrudan
okur (delil salt-okunurdur) ve şu alanları tarar:

| Alan | Ne bulunur |
|---|---|
| WAL dosyası – işlenmiş, işlenmemiş ve **önceki nesil** çerçeveler | Silinen/değiştirilen kayıtların eski hâlleri |
| Ana veritabanında WAL ile güncellenmiş sayfaların eski sürümü | Henüz birleştirilmemiş silmeler (satır kimliğiyle) |
| Serbest (freelist) sayfalar | Tamamen boşalan sayfalardaki kayıtlar |
| Sayfa içi ayrılmamış alan ve freeblock'lar | Başlığı ezilmiş kayıt kalıntıları (şema eşleştirmeyle) |

**b) Aynı telefonun önceki yedekleriyle karşılaştırma.** Program bilgisayardaki iTunes/Finder yedeklerini
(arşivlenmiş olanlar dahil) ve kendi önceki edinimlerini tarar, **aynı UDID'li** olanları bulur. Önceki yedekte
olup güncel veritabanında olmayan mesajlar **eksiksiz** geri gelir. Üzerine yazıldığı için oymayla
kurtarılamayan sohbetler de bu yolla gelir. Bu mesajların silinme anı, önceki yedeğin tarihi ile güncel edinim
arasındadır. Başka bir yedeği elle eklemek için `--onceki-yedek <klasör ya da ChatStorage.sqlite>` kullanın.

> **Pratik öneri:** Kendi telefonunuz için edinimi belirli aralıklarla tekrarlayın. Her yeni edinim, öncekilerle
> otomatik karşılaştırılır; aradaki dönemde silinen sohbetler eksiksiz raporlanır.

Bulunan her kayıt sınıflandırılır:

* **SİLİNMİŞ – KURTARILDI** (oyma) · **ÖNCEKİ YEDEKTE VAR – CİHAZDAN SİLİNMİŞ** (karşılaştırma)
* **ÖNCEKİ SÜRÜM (düzenlenmiş)**: düzenlenen mesajın eski metni
* **HERKESTEN SİLİNEN MESAJIN ASIL İÇERİĞİ**: cihazda “Bu mesaj silindi” görünen mesajın orijinali

Tamamen silinmiş sohbetler “SİLİNMİŞ SOHBET: Ad (+90…)” başlığıyla ayrı bölümde raporlanır. Her kurtarılan
kayıtta kaynağı (ör. `WAL (önceki nesil), çerçeve #12, sayfa 431, ofset 0x2E4` ya da
`Önceki yedek 1 (2026-10-01 10:10:10 UTC), o yedekteki Z_PK 106`) ve SHA-256 değeri yazar.

**Sınırlar:** Hem üzerine yazılmış hem de hiçbir önceki yedekte bulunmayan veri geri getirilemez; hiçbir araç
bunu garanti edemez. iCloud yedeklerine ve WhatsApp'ın kendi (uçtan uca şifreli) iCloud yedeğine erişilmez.
Medya dosyalarının kendisi değil, mesaj kayıtları kurtarılır.

## 4. Adli standartlar

Araç ISO/IEC 27037 (delilin edinimi ve korunması), ISO/IEC 27041 (yöntem doğrulaması), ISO/IEC 27042 (analiz ve
yorum), ACPO ilkeleri ve NIST mobil adli inceleme yönergeleri esas alınarak tasarlanmıştır. Her gerekliliğin
araçtaki karşılığı ve kanıtı **[YONTEM_VE_DOGRULAMA.md](YONTEM_VE_DOGRULAMA.md)** belgesindedir. Özetle:

* **Delil zinciri:** `islem_kaydi.jsonl` hash zinciriyle bağlıdır; bir satırın değiştirilmesi, silinmesi ya da
  sırasının bozulması tespit edilir. Her delil D-001, D-002… numarası ve MD5/SHA-1/SHA-256 değeriyle raporlanır.
* **Sonradan bütünlük denetimi:** `python -m wa_forensic dogrula <rapor klasörü>` (Windows: `DOGRULA_Windows.bat`'a
  klasörü sürükleyin).
* **Yöntem doğrulaması:** `python -m wa_forensic dogrulama`. Başvuru veri setiyle 15 testi çalıştırır; beklenen ve
  gerçekleşen sonuçları, aracın kimliğini ve imza alanını içeren `DOGRULAMA_RAPORU.pdf` üretir.
* **Tekrarlanabilirlik:** Raporda aracın kaynak kodu SHA-256'sı, kütüphane sürümleri ve tüm inceleme parametreleri
  bulunur.
* **Doğru zaman:** Varsayılan `--saat-dilimi Europe/Istanbul`; Türkiye'nin 2016 öncesi yaz/kış saati uygulanır.
  Her mesajda UTC ve ham Apple zamanı da verilir.
* **Anahtar kelime araması:** `--anahtar "iban, kira, toplantı"` ile isabet listesi üretilir; büyük/küçük harf ve
  i/ı/İ/I farkı gözetilmez.
* **Standart dışa aktarım:** `3_rapor/WhatsApp_CASE.jsonld`, CASE/UCO biçiminde. Resmî `case_validate` ile
  CASE 1.4.0 ve 1.5.0'a göre doğrulanmıştır.
* **Rapor:** delil numaraları, sınırlamalar, inceleme parametreleri, araç ve ortam bilgisi, isabet listesi,
  beyan ve imza bölümü, “Sayfa N / Toplam” ve PDF yer imleri.

## 5. “Hash kodunu kırmak” ne demek? (üç ayrı kavram)

1. **Yedekteki 40 karakterlik dosya adı bir şifre değildir.** iOS yedeğinde her dosya
   `SHA1("<alan>-<göreli yol>")` adıyla saklanır. WhatsApp veritabanı için:
   `SHA1("AppDomainGroup-group.net.whatsapp.WhatsApp.shared-ChatStorage.sqlite") = 7c7fba66680ef796b916b067077cc246adacf01d`.
   Kırılacak bir şey yoktur; araç bu eşlemeyi kendisi yapar.
2. **Şifreli yedek parolası.** Telefonda “yedeği şifrele” açıksa yedek, telefonda kayıtlı yedek parolasıyla
   şifrelenir. Araç bunu **sizin bildiğiniz** parolayla çözer (PBKDF2-SHA256 10.000.000 tur → PBKDF2-SHA1 → AES Key
   Unwrap → AES-256-CBC). Parolayı kaba kuvvetle bulmak pratikte imkânsızdır ve araç bunu denemez; unuttuysanız
   bkz. bölüm 9.
3. **Adli bilişimde “hash”, bütünlük kanıtıdır.** Araç delil dosyalarının MD5, SHA-1 ve SHA-256 değerlerini edinim
   anında hesaplar, inceleme sonunda yeniden hesaplayıp değişmediğini doğrular ve rapora yazar.

## 6. Diğer kullanım biçimleri

Çift tıklamayla açılan menü:

```
[1] iPhone'u USB ile bağla – otomatik algıla ve WhatsApp verisini çek (önerilen)
[2] Bilgisayardaki iPhone yedeklerini otomatik bul ve incele (klasör/dosya da sürükleyebilirsiniz)
[3] Sorun tespiti raporu oluştur
[4] Telefon Dosya Gezgini – telefonun ve yedeklerin tüm dosyalarına tarayıcıdan eriş
```

[2] bilgisayarı tarar (iTunes / Apple Aygıtları yedek konumları, Masaüstü, Belgeler, İndirilenler, OneDrive
karşılıkları, önceki raporlar), bulduğu her yedeğin yanında **“WhatsApp veritabanı VAR / YOK”** yazar ve WhatsApp
içeren en yeni yedeği önerir; Enter'a basmanız yeterlidir. Listeden numara seçebilir ya da klasörü/dosyayı
pencereye sürükleyip bırakabilirsiniz. Program verilen
şeyin ne olduğunu kendisi anlar: yedek klasörünün kendisi ya da herhangi bir üst klasörü (ör. `MobileSync\Backup`,
`0_cihaz_yedegi`, önceki bir rapor klasörü), yedeğin .zip arşivi, yedeğin içinden bir dosya (Manifest.db, Info.plist,
40 karakterlik dosya) ya da adı değiştirilmiş olsa bile WhatsApp veritabanı.

USB modunda, süzgeçli edinimde WhatsApp veritabanı bulunamazsa program kendiliğinden bir kez tam yedek alır;
böylece sonuç kesinleşir.

Komut satırı:

```bash
python -m wa_forensic cihaz --case-no 2026/1234 --examiner "Ad Soyad"   # iPhone'u bekle, çek, raporla
python -m wa_forensic cihaz --surekli                                    # her takılan iPhone için tekrarla
python -m wa_forensic cihaz --udid 00008150-…  --tam-yedek               # belirli cihaz, tam edinim
python -m wa_forensic list                                               # bilgisayardaki yedekler
python -m wa_forensic analyze --kaynak "<klasör, .zip ya da dosya>"     # ne verirseniz verin tanınır
python -m wa_forensic analyze --backup "<yedek klasörü>"                 # mevcut yedekten
python -m wa_forensic analyze --db ChatStorage.sqlite                    # dosyadan (-wal yanındaysa alınır)
```

Ortak seçenekler: `--uygulama business`, `--onceki-yedek <yol>` (birden çok), `--onceki-yedek-yok`,
`--chat "Ayşe"`, `--date-from 2026-01-01 --date-to 2026-06-30`, `--anahtar "iban, kira"`,
`--saat-dilimi Europe/Istanbul` (ya da `--utc-offset +03:00`), `--formats pdf,docx,html,csv,json,case`,
`--no-carve`, `--out <klasör>`.

Doğrulama komutları: `python -m wa_forensic dogrula <rapor klasörü>` · `python -m wa_forensic dogrulama`. Parola komut satırında görünmesin diye `--password` yerine
`WA_YEDEK_PAROLA` ortam değişkeni ya da istem kullanın.

## 7. Çıktılar

```
WhatsApp_Adli_Rapor_YYYYAAGG_SSDDss/   (varsayılan: <kullanıcı klasörü>\WhatsApp_Adli_Raporlar)
├── 0_cihaz_yedegi/<UDID>/  telefondan alınan yedek (Manifest.db, Info.plist, WhatsApp dosyaları)
├── 1_delil/                ChatStorage.sqlite, -wal, -shm  (+ onceki_yedek_N/)  – dokunulmamış delil kopyaları
├── 2_calisma/              analiz için çalışma kopyası (delil üzerinde işlem yapılmaz)
├── 3_rapor/
│   ├── WhatsApp_Rapor.pdf      ← iPhone'a AirDrop ile gönderip açabilirsiniz
│   ├── WhatsApp_Rapor.docx
│   ├── WhatsApp_Rapor.html     ← sohbet balonları görünümü
│   ├── WhatsApp_Mesajlar.csv   (Excel uyumlu, ; ayraçlı; UTC ve ham zaman sütunlarıyla)
│   ├── WhatsApp_Rapor.json
│   └── WhatsApp_CASE.jsonld    (CASE/UCO – adli araçlar arası standart)
├── islem_kaydi.jsonl   her işlem UTC zaman damgasıyla; hash zinciriyle bağlı (delil zinciri)
└── HASH_LISTESI.txt    tüm dosyaların SHA-256'sı + işlem kaydının son hash'i + araç kaynak kodu hash'i
```

Raporlar bilerek OneDrive / iCloud ile eşitlenen Masaüstü ve Belgeler dışında, kullanıcı klasöründe tutulur;
delil ve kişisel veriler buluta yüklenmez. Çıktı bulut eşitlemeli bir klasöre yönlendirilirse program uyarır.

Raporda: inceleme bilgileri; cihaz kimliği (model, iOS, seri no, IMEI, telefon no, UDID, Wi-Fi MAC, edinim
yöntemi); delil hash tablosu; yöntem; özet (silinmiş / önceki yedekten / düzenlenmiş / herkesten silinmiş kayıt
sayıları); sohbet listesi; her sohbetin tam dökümü ve işlem kaydı bulunur.

### Sorun giderme

Her işlem, hata dahil, `islem_kaydi.jsonl` dosyasına yazılır. Bir hata olduğunda program pencereyi kapatmaz,
otomatik olarak **`TANI_RAPORU.txt`** hazırlayıp Not Defteri'nde açar (elle: `SORUN_TESPITI_Windows.bat` ya da
menüde [3]). Bu rapor bilgisayardaki tüm iPhone yedeklerini, her birinde WhatsApp veritabanı olup olmadığını,
USB bağlantı durumunu ve son işlem kayıtlarını içerir; mesaj içeriği yoktur, IMEI / seri no / telefon no / MAC
adresleri maskelenir.

* **“ChatStorage.sqlite bu yedekte bulunamadı”**: Kayıttaki *Yedek akışı özeti* satırı, telefonun yedek
  sırasında WhatsApp veritabanını gönderip göndermediğini (`chatstorage_akista_goruldu`) gösterir; *tanı bilgisi*
  satırı yedekteki WhatsApp kayıtlarını ve WhatsApp'ın telefonda kurulu olup olmadığını listeler. Program
  veritabanını hem güncel (paylaşılan grup kapsayıcısı) hem eski (uygulamanın Documents klasörü) konumda arar;
  dizin kaydı eksikse dosya içeriklerini tarar.
* **Yeniden yedek almadan tekrar inceleme:** Menüde **[2]**'yi seçin; programın önceki edinimleri
  (`0_cihaz_yedegi`) de listelenir.
* **Windows'ta iPhone algılanmıyor:** *Apple Aygıtları* ya da iTunes kurulu olmalı; kabloyu değiştirip telefonun
  kilidini açın.

## 8. iPhone'da: *Sohbet Delil Dökümü*

`iphone/index.html` telefonda Safari'de (ya da Claude uygulamasında) açılan bir sayfadır; dosyalar cihazdan çıkmaz.
WhatsApp → sohbet → kişi/grup adı → **Sohbeti Dışa Aktar** → **Dosyalar'a Kaydet**; sayfada **Dosya seç** ile
açın, **PDF / Word / CSV** indirin. Sayfa ayrıca ChatStorage.sqlite'ı (adı değişmiş olsa bile), şifresiz iPhone
yedeğinin ya da rapor klasörünün .zip arşivini ve yedekteki 40 karakterlik dosyayı da açar; şifreli yedekler
yalnızca bilgisayar programıyla açılır. Dışa aktarım yalnızca o an görünen mesajları içerir (silinmişleri içermez).

## 9. Yedek parolasını unuttum

iPhone'da **Ayarlar → Genel → Aktar veya Sıfırla → Sıfırla → Tüm Ayarları Sıfırla**. Veriler silinmez; Wi-Fi
parolaları, duvar kâğıdı gibi ayarlarla birlikte **yedek şifreleme parolası** kalkar. Ardından programı yeniden
çalıştırın. (Bu yol yalnızca telefonun ekran parolasını bilen kişi için mümkündür.)

## 10. Hukuki çerçeve (özet)

* **Kendi cihazınız ve kendi verileriniz** üzerinde inceleme hukuka uygundur.
* Başkasının cihazına ya da mesajlarına rızası veya yetkili makam kararı olmadan erişmek; TCK m.243 (bilişim
  sistemine girme), m.244, m.132 (haberleşmenin gizliliğini ihlal), m.134 (özel hayatın gizliliğini ihlal) ve
  m.136 (verileri hukuka aykırı ele geçirme) kapsamında suç oluşturabilir. Bir telefonun parolasını bilmek, sahibinin
  verilerine erişme yetkisi vermez.
* Hukuka aykırı elde edilen deliller yargılamada kullanılamaz: Anayasa m.38/6, CMK m.206/2-a ve m.217/2,
  HMK m.189/2. Ceza soruşturmasında cihaz incelemesi CMK m.134'teki usule tabidir.
* Rapor bir **uzman mütalaası** (CMK m.67/6, HMK m.293) ekine dayanak olabilir; bilirkişi incelemesinin yerine
  geçmez. `0_cihaz_yedegi/`, `1_delil/` ve `HASH_LISTESI.txt`'yi değiştirmeden saklayın.
* Kişisel verilerin işlenmesinde 6698 sayılı KVKK'ya uyun.

## 11. Test

```bash
python -m unittest discover -s tests      # 49 otomatik test
python -m wa_forensic dogrulama           # imzalanabilir yöntem doğrulama raporu
```

Gerçek kişisel veri kullanılmaz. `tests/make_fixtures.py` sentetik ChatStorage.sqlite ve iOS yedekleri üretir.
`tests/test_real_world.py` gerçek cihazlarda görülebilecek düzenleri sınar: eski konumdaki veritabanı
(şifreli/şifresiz), dizin kaydı olmayan veritabanının içerik taramasıyla bulunması, içeriği eksik yedeğin tanısı,
farklı cihaz-tarafı dosya adı biçimleri ve telefonun WhatsApp verisini hiç göndermemesi.
`tests/test_device.py` gerçek iPhone yerine, kullanılan pymobiledevice3 arayüzlerini taklit eden bir cihazla
USB akışını sınar: telefonun geç takılması, “Güven” onayının beklenmesi, yedeklemede parola istenmesi ve
WhatsApp dışı dosyaların diske yazılmaması. Senaryoda silmeler iz bırakmadan (secure_delete + VACUUM)
yapıldığından oyma hiçbir şey bulamaz; silinen sohbetin 12 mesajının tamamı önceki yedekle karşılaştırmayla
geri gelir. Ayrıca 150.000 mesajlık sentetik veritabanında 3.500 silinmiş mesajın 3.499'u, sıfır yanlış
pozitifle oymayla kurtarılmıştır.

> USB bağlantısı, eşleştirme ve yedekleme Windows 11 üzerinde gerçek bir iPhone 15 (iOS 27.2.1) ile çalıştı.
> Sorun yaşarsanız `islem_kaydi.jsonl` dosyasını ve ekrandaki hata mesajını paylaşın.

## Lisans notu

`iphone/DejaVuSans-tr.ttf`, DejaVu Sans yazı tipinin alt kümesidir (Bitstream Vera / DejaVu lisansı,
`iphone/DejaVu-LICENSE.txt`).
