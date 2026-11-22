# WA-iOS Adli Analiz Aracı

iPhone (iOS 26 / iPhone 17 dahil) yedeğinden WhatsApp **ChatStorage.sqlite** veritabanını adli usullere uygun
biçimde edinir, MD5 / SHA-1 / SHA-256 değerleriyle bütünlüğünü güvence altına alır, **canlı ve silinmiş**
mesajları çözümler ve **PDF, Word (DOCX), HTML, CSV ve JSON** raporları üretir.

İki parçadan oluşur:

| Parça | Nerede çalışır | Ne yapar |
|---|---|---|
| `wa_forensic` (bu klasör) | Windows / macOS / Linux bilgisayar | Yedekten edinim, şifreli yedeği çözme, hash, **silinmiş kayıt kurtarma**, PDF/DOCX/HTML/CSV/JSON rapor |
| `iphone/index.html` – *Sohbet Delil Dökümü* | iPhone'da Safari / Claude uygulaması | WhatsApp “Sohbeti Dışa Aktar” dosyasını veya ChatStorage.sqlite'ı telefonda açar, hash'ler, PDF / Word / CSV üretir |

---

## 1. Önce gerçekler: neden “iPhone'da çalışan bir uygulama” tek başına yetmez?

* iOS her uygulamayı kendi **sandbox**'ına kapatır. App Store'dan ya da yan yükleme ile kurulan hiçbir
  uygulama, WhatsApp'ın `group.net.whatsapp.WhatsApp.shared` kapsayıcısındaki ChatStorage.sqlite dosyasını
  okuyamaz. Jailbreak'siz bir iPhone 17'de (A19, iOS 26) bunu aşmanın tek yolu bir güvenlik açığı istismarıdır;
  bu araç bunu yapmaz ve yapmamalıdır.
* Ticari adli yazılımlar da (Cellebrite, Magnet, Oxygen vb.) ya **yedek tabanlı mantıksal edinim** yapar
  — bu aracın yaptığı — ya da yalnızca kolluk kuvvetlerine satılan istismar tabanlı tam dosya sistemi edinimi.
* Bu nedenle doğru akış: **iPhone → bilgisayara yedek → bu araç → rapor → (isterseniz) iPhone'a PDF**.
  Bilgisayar yoksa telefondan yapılabilecek en iyi şey WhatsApp'ın kendi dışa aktarımını *Sohbet Delil
  Dökümü* sayfasıyla rapora çevirmektir (silinmiş mesajları içermez).

## 2. “Hash kodunu kırmak” ne demek? (üç ayrı kavram)

1. **Yedekteki 40 karakterlik dosya adı bir şifre değildir.** iOS yedeğinde her dosya
   `SHA1("<alan>-<göreli yol>")` adıyla saklanır. WhatsApp veritabanı için bu değer:

   ```
   SHA1("AppDomainGroup-group.net.whatsapp.WhatsApp.shared-ChatStorage.sqlite")
   = 7c7fba66680ef796b916b067077cc246adacf01d
   ```
   Kırılacak bir şey yoktur; araç `Manifest.db` üzerinden bu eşlemeyi otomatik yapar.
2. **Şifreli yedek parolası.** Yedek şifreliyse araç, **sizin bildiğiniz** parola ile Apple'ın anahtar zincirini
   çözer (PBKDF2-SHA256 10.000.000 tur → PBKDF2-SHA1 → AES Key Unwrap → AES-256-CBC). Parolayı
   kaba kuvvetle bulmaya çalışmak pratikte imkânsızdır (tahmin başına on milyon tur) ve araç bunu yapmaz.
   Parolayı unuttuysanız aşağıdaki *Yedek parolasını unuttum* bölümüne bakın.
3. **Adli bilişimde “hash”, bütünlük kanıtıdır.** Araç delil dosyalarının MD5, SHA-1 ve SHA-256 değerlerini
   edinim anında hesaplar, inceleme sonunda yeniden hesaplayıp değişmediğini doğrular ve rapora yazar.
   Mahkemede “bu dosya incelemeden sonra değiştirilmedi” iddiasının dayanağı budur.

## 3. Kurulum

1. Python 3.10+ kurun: <https://www.python.org/downloads/> (Windows'ta **Add python.exe to PATH** işaretli).
2. Bu klasörü bilgisayarınıza indirin.
3. **Windows:** `BASLAT_Windows.bat` dosyasına çift tıklayın.
   **macOS:** `BASLAT_Mac.command` dosyasına çift tıklayın (ilk seferde sağ tık → Aç).
   Başlatıcı gerekli kütüphaneleri (`cryptography`, `reportlab`, `python-docx`) kurar ve aracı açar.

## 4. Adım adım kullanım

### 4.1 iPhone'un yedeğini bilgisayara alın

* **Windows:** Microsoft Store'dan *Apple Aygıtları* (Apple Devices) ya da iTunes → iPhone'u kabloyla bağlayın →
  “Bu bilgisayara yedekle”. Yedek konumu: `%USERPROFILE%\Apple\MobileSync\Backup\` veya
  `%APPDATA%\Apple Computer\MobileSync\Backup\`.
* **macOS:** Finder → kenar çubuğunda iPhone → “iPhone'unuzdaki tüm verileri bu Mac'e yedekleyin” →
  Şimdi Yedekle. Yedek konumu: `~/Library/Application Support/MobileSync/Backup/`.
  Terminal'e **Tam Disk Erişimi** verin (Sistem Ayarları → Gizlilik ve Güvenlik → Tam Disk Erişimi).
* **Linux:** `libimobiledevice` ile `idevicebackup2 backup --full ~/iPhoneYedek` (iOS 26 için güncel sürüm gerekir).

“Yerel yedeği şifrele” seçeneğini işaretlemeniz adli açıdan önerilir (daha kapsamlı veri), araç her iki türü de okur.

### 4.2 Aracı çalıştırın

Çift tıklamayla açılan etkileşimli modda araç bilgisayardaki yedekleri listeler:

```
[1] Ahmet'in iPhone'u (iPhone18,3, iOS 26.1) – 2026-11-20 10:00:00 UTC – ŞİFRELİ
Yedek numarası (ya da bir klasör / ChatStorage.sqlite yolu): 1
Yedek şifreli. Yedek parolasını girin (ekranda görünmez):
Dosya / soruşturma no (boş bırakılabilir): 2026/1234
İnceleyen kişi (boş bırakılabilir): Av. ...
```

Komut satırı kullanımı:

```bash
python -m wa_forensic list
python -m wa_forensic analyze --backup "<yedek klasörü>" --case-no 2026/1234 --examiner "Ad Soyad"
python -m wa_forensic analyze --db ChatStorage.sqlite          # -wal yanındaysa otomatik alınır
python -m wa_forensic analyze --backup ... --chat "Ayşe" --date-from 2026-01-01 --date-to 2026-06-30
```

Seçenekler: `--formats pdf,docx,html,csv,json`, `--utc-offset +03:00`, `--font <TTF>`, `--no-carve`, `--out <klasör>`.
Parola komut satırında görünmesin diye `--password` yerine `WA_YEDEK_PAROLA` ortam değişkeni ya da istem kullanın.

### 4.3 Çıktılar

```
WhatsApp_Adli_Rapor_YYYYAAGG_SSDDss/
├── 1_delil/            ChatStorage.sqlite, -wal, -shm  (dokunulmamış delil kopyaları)
├── 2_calisma/          analiz için çalışma kopyası (delil üzerinde işlem yapılmaz)
├── 3_rapor/
│   ├── WhatsApp_Rapor.pdf      ← iPhone'a AirDrop ile gönderip açabilirsiniz
│   ├── WhatsApp_Rapor.docx
│   ├── WhatsApp_Rapor.html     ← iPhone'da sohbet balonları görünümü
│   ├── WhatsApp_Mesajlar.csv   (Excel uyumlu, ; ayraçlı)
│   └── WhatsApp_Rapor.json
├── islem_kaydi.jsonl   her işlem UTC zaman damgasıyla (delil zinciri)
└── HASH_LISTESI.txt    tüm çıktı dosyalarının SHA-256 değerleri
```

Raporda: dosya/inceleme bilgileri, cihaz bilgileri (model, iOS, seri no, IMEI, UDID), delil hash tablosu
ve yedekteki dosya kimliği, yöntem açıklaması, sohbet listesi, her sohbetin tam dökümü ve işlem kaydı bulunur.
Kurtarılan mesajlar kırmızı zeminle, **kaynağı** (ör. `WAL (önceki nesil), çerçeve #12, sayfa 431, ofset 0x2E4`)
ve **ham kaydın SHA-256 değeri** ile gösterilir; böylece her bulgu bağımsız olarak doğrulanabilir.

## 5. Silinmiş mesaj kurtarma nasıl çalışır?

Araç SQLite motorunu kullanmadan dosya baytlarını doğrudan okur (delil salt-okunurdur) ve şu alanları tarar:

| Alan | Ne bulunur |
|---|---|
| WAL dosyası – işlenmiş, işlenmemiş ve **önceki nesil** çerçeveler | Silinen/değiştirilen kayıtların eski hâlleri |
| Ana veritabanında WAL ile güncellenmiş sayfaların eski sürümü | Checkpoint öncesi silinen mesajlar (satır kimliğiyle) |
| Serbest (freelist) sayfalar | Tamamen boşalan sayfalardaki kayıtlar |
| Sayfa içi ayrılmamış alan ve freeblock'lar | Başlığı ezilmiş kayıt kalıntıları (şema eşleştirmeyle “oyma”) |

Her aday kayıt; tablo şeması, sütun türleri, Core Data varlık numarası (`Z_ENT`) ve tarih makullüğüyle doğrulanır,
canlı kayıtlarla `Z_PK` / `ZSTANZAID` üzerinden karşılaştırılır ve üç sınıfa ayrılır:

* **SİLİNMİŞ – KURTARILDI**: canlı veritabanında karşılığı yok.
* **ÖNCEKİ SÜRÜM (düzenlenmiş)**: mesaj sonradan düzenlenmiş; eski metin kurtarıldı.
* **HERKESTEN SİLİNEN MESAJIN ASIL İÇERİĞİ**: cihazda “Bu mesaj silindi” yer tutucusu olan mesajın orijinal metni.

Silinmiş sohbet oturumları da (ör. tamamen silinen bir kişi sohbeti) kurtarılıp “SİLİNMİŞ SOHBET” başlığıyla raporlanır.

**Sınırlar:** Üzerine yazılmış, `VACUUM` ile sıkıştırılmış ya da güvenli silme ile sıfırlanmış alan geri
getirilemez; hiçbir araç bunu garanti edemez. Kurtarılan kayıt kısmi olabilir (raporda “kısmi kayıt” olarak işaretlenir).
Medya dosyalarının kendisi değil, mesaj kayıtları kurtarılır.

## 6. iPhone'da: *Sohbet Delil Dökümü*

`iphone/index.html` telefonda Safari'de (ya da Claude uygulamasında) açılan bir sayfadır; dosyalar cihazdan çıkmaz.

1. WhatsApp → sohbet → kişi/grup adına dokun → **Sohbeti Dışa Aktar** → Medya Olmadan → **Dosyalar'a Kaydet**.
2. Sayfada **Dosya seç** → kaydedilen .zip. (Bilgisayardaki aracın çıkardığı `1_delil/ChatStorage.sqlite` ve
   `-wal` dosyasını da seçebilirsiniz.)
3. Dosyanın SHA-256 / SHA-1 değeri anında hesaplanır; sohbetleri seçip **PDF**, **Word** veya **CSV** indirin.

Dışa aktarım yalnızca o an görünen mesajları içerir ve kullanıcı tarafından düzenlenebilir bir metin
dosyasıdır; delil değeri ChatStorage.sqlite tabanlı incelemeden düşüktür.

## 7. Yedek parolasını unuttum

Kaba kuvvet yerine Apple'ın resmî yolu: iPhone'da **Ayarlar → Genel → Aktar veya Sıfırla → Sıfırla →
Tüm Ayarları Sıfırla**. Bu işlem verileri silmez; Wi-Fi parolaları, duvar kâğıdı, ekran düzeni gibi ayarları ve
**yedek şifreleme parolasını** kaldırır. Ardından yeni bir parola ile yeniden şifreli yedek alın.
(Bu yol yalnızca cihazın sahibi ve ekran kodunu bilen kişi için mümkündür.)

## 8. Hukuki çerçeve (özet)

* **Kendi cihazınız ve kendi verileriniz** üzerinde inceleme hukuka uygundur.
* Başkasının cihazına ya da mesajlarına rızası veya yetkili makam kararı olmadan erişmek; TCK m.243 (bilişim
  sistemine girme), m.244 (verileri bozma/değiştirme), m.132 (haberleşmenin gizliliğini ihlal), m.134 (özel
  hayatın gizliliğini ihlal) ve m.136 (verileri hukuka aykırı ele geçirme) kapsamında suç oluşturabilir.
* Hukuka aykırı elde edilen deliller yargılamada kullanılamaz: Anayasa m.38/6, CMK m.206/2-a ve m.217/2,
  HMK m.189/2. Ceza soruşturmasında bilgisayar/kütük incelemesi CMK m.134'teki usule tabidir (yedek alma, hash,
  kopyanın verilmesi).
* Bu aracın ürettiği rapor bir **uzman mütalaası** (CMK m.67/6, HMK m.293) ekine dayanak olabilir; mahkemenin
  atadığı bilirkişi incelemesinin yerine geçmez. Delil dosyalarını (`1_delil/`) ve `HASH_LISTESI.txt`'yi
  değiştirmeden saklayın.
* Kişisel verilerin işlenmesinde 6698 sayılı KVKK'ya uyun; raporları güvenli ortamda tutun.

## 9. Test

```bash
python -m unittest discover -s tests
```

Testler gerçek kişisel veri kullanmaz: `tests/make_fixtures.py` sentetik bir ChatStorage.sqlite (silinmiş, düzenlenmiş
ve herkesten silinmiş mesajlarla), şifresiz ve şifreli sentetik iOS yedekleri üretir; aracın tümünü kurtardığını,
canlı mesajları yanlışlıkla “kurtarılmış” saymadığını ve delil dosyalarını değiştirmediğini doğrular.
150.000 mesajlık sentetik bir veritabanında 3.500 silinmiş mesajın 3.499'u, sıfır yanlış pozitifle kurtarılmıştır.

## Lisans notu

`iphone/DejaVuSans-tr.ttf`, DejaVu Sans yazı tipinin alt kümesidir (Bitstream Vera / DejaVu lisansı,
`iphone/DejaVu-LICENSE.txt`).
