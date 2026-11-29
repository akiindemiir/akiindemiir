# Yöntem ve Doğrulama Belgesi – WA-iOS Adli Analiz Aracı v2.1

Bu belge aracın hangi adli bilişim standart ve ilkelerine göre tasarlandığını, her gerekliliğin araçta hangi
mekanizmayla karşılandığını ve bunun hangi testle kanıtlandığını gösterir. Bir uzman mütalaası ya da bilirkişi
raporunun “kullanılan yazılım ve yöntem” bölümüne dayanak olarak kullanılabilir.

> **Kapsam notu.** Araç bir yazılımdır; ISO/IEC 17025 akreditasyonu yazılıma değil laboratuvara verilir. Bu araç
> sertifikalı ya da akredite **değildir**. Sağladığı şey; laboratuvarın ya da uzmanın kendi yöntem doğrulamasını
> yapabilmesi için gereken başvuru veri setini, ölçülebilir kabul ölçütlerini ve imzalanabilir doğrulama raporunu
> (`python -m wa_forensic dogrulama`) üretmektir.

## 1. Standart ve ilkelerle eşleştirme

| Gereklilik | Kaynak | Araçtaki karşılığı | Kanıt (test) |
|---|---|---|---|
| Delile dokunmama; analiz kopya üzerinde | ACPO İlke 1; ISO/IEC 27037 §5.4 | Delil salt-okunur bayt düzeyinde okunur; SQLite yalnızca `2_calisma` kopyasında açılır; kaynak dosyalar başta ve sonda hash'lenir | V07, `test_evidence_untouched` |
| Bütünlük: hash ile güvence | ISO/IEC 27037 §7.1.3; CMK m.134 | Her delil için MD5, SHA-1, SHA-256; edinimde ve inceleme sonunda yeniden doğrulama; `HASH_LISTESI.txt` | V01, V09 |
| Denetlenebilirlik (auditability) | ISO/IEC 27037 §5.3.2; ACPO İlke 3 | `islem_kaydi.jsonl`: her işlem UTC zamanıyla; **hash zinciri** (her kayıt öncekinin SHA-256'sını içerir); son hash ve kayıt sayısı hash listesine yazılır; `dogrula` komutu | V08, `test_custody_log_detects_edit_delete_reorder`, `test_dogrula_intact_modified_truncated` |
| Tekrarlanabilirlik (repeatability) | ISO/IEC 27037 §5.3.3 | Deterministik sıralama ve sınıflandırma; CASE kimlikleri girdiden türetilir (UUIDv5) | V11 |
| Yeniden üretilebilirlik (reproducibility) | ISO/IEC 27037 §5.3.4 | Raporda aracın kaynak kodu SHA-256'sı, kütüphane sürümleri ve tüm inceleme parametreleri; başvuru veri seti araçla birlikte gelir | `test_evidence_numbers_and_tool_identity` |
| Gerekçelendirilebilirlik (justifiability) | ISO/IEC 27037 §5.3.5 | Raporda “Yöntem” ve “Sınırlamalar” bölümleri; her kurtarılan kayıtta konum ve kayıt SHA-256'sı | rapor içeriği |
| Delil tanımlama / numaralandırma | ISO/IEC 27037 §7.1.1 | Her delil dosyasına D-001… numarası; CASE'de `ProvenanceRecord` | `test_evidence_numbers_and_tool_identity` |
| Yöntem doğrulaması | ISO/IEC 27041 | `dogrulama` komutu: 15 test, beklenen/gerçekleşen, kabul ölçütleri, PDF + JSON + hash listesi | `test_method_validation_passes` |
| Analiz ve yorum | ISO/IEC 27042 | Kurtarılan kayıtlar dört ayrı sınıfta; her biri kaynağıyla; yorum sınırları açıkça yazılı | V04, V13 |
| Mobil cihaz edinimi | NIST SP 800-101r1 | Mantıksal edinim (Apple mobilebackup2); eşleştirme kullanıcı onayıyla; cihaz kimliği (model, iOS, seri no, IMEI, UDID) kayda geçer | `test_device.py` |
| Araç testi | NIST CFTT ilkeleri | Bilinen girdiyle ölçülebilir sonuç: duyarlılık (recall) ve kesinlik (precision) | V15 |
| Doğru zaman | ISO/IEC 27037 §7.1.2 (bağlam) | IANA saat dilimi (varsayılan Europe/Istanbul; Türkiye'nin 2016 öncesi yaz/kış saati uygulanır); her mesajda UTC ve ham Apple zamanı | V02, `test_iana_timezone_handles_turkish_dst_history` |
| Araçlar arası veri değişimi | CASE/UCO (caseontology.org) | `WhatsApp_CASE.jsonld` | V10, `test_case_uco_export`; ayrıca resmî `case_validate` ile doğrulandı (bkz. §4) |
| Kişisel veri ve gizlilik | KVKK; ISO/IEC 27037 §6.8 | Parola hiçbir dosyaya yazılmaz; raporlar bulut eşitlemeli klasörlere yazılmaz (uyarı); tanı raporunda IMEI/seri no maskelenir | `test_password_never_written`, `test_report_masks_identifiers` |
| Sorumlu kişi ve beyan | ACPO İlke 4; CMK m.67/6, HMK m.293 | Raporda “Beyan ve imza” bölümü (inceleyen, unvan, tarih, imza) | rapor içeriği |

### Telefon Dosya Gezgini

| Gereklilik | Araçtaki karşılığı | Kanıt (test) |
|---|---|---|
| Delile dokunmama | Yedekler salt-okunur açılır (SQLite `immutable`); şifreli dosyalar yalnızca oturumun `2_calisma` klasörüne çözülür; cihaza yalnızca okuma işlemleri (AFC listeleme/okuma) gönderilir | `test_previews_and_content`, `test_device_media_area` |
| Denetlenebilirlik | Yedek açma (dizin dosyalarının SHA-256'sıyla), cihaz bağlantısı, her önizleme, indirme ve dışa aktarım hash zincirli işlem kaydına yazılır | `test_zz_export_and_integrity` |
| Bütünlük | Dışa aktarılan her dosya kopya öncesi ve sonrası hash'lenip karşılaştırılır; delil no + MD5/SHA-1/SHA-256 + yedekteki ham dosya SHA-256; oturum klasörü `dogrula` ile denetlenir | `test_zz_export_and_integrity`, `test_full_backup_job_then_browse` |
| Erişim güvenliği | Yalnızca 127.0.0.1; oturuma özel 256 bit erişim anahtarı; Host başlığı denetimi; telefondan gelen içerik `sandbox` politikasıyla, etkin içerik olarak çalıştırılmadan sunulur | `test_security` |
| Gizlilik | Yedek parolası hiçbir dosyaya ve kayda yazılmaz | `test_zz_export_and_integrity` |

## 2. Delil zinciri mekanizması

1. **Edinim.** USB modunda cihaz kimliği okunur ve kayda geçer. Yedek akışından alınan dosyalar ve yedeğin dizin
   dosyaları (`Manifest.db`, `Manifest.plist`, `Info.plist`, `Status.plist`) hash'lenir.
2. **Çıkarma.** ChatStorage.sqlite (ve varsa `-wal`, `-shm`) yedekten çıkarılır. Hem yedekteki ham (gerekirse şifreli)
   dosyanın hem de çıkarılan dosyanın SHA-256'sı kaydedilir. Yedekteki dosya kimliği (SHA-1 ad), alan ve göreli yol
   rapora yazılır.
3. **İşlem kaydı.** Her işlem `sira`, `zaman_utc`, `onceki_hash`, `kayit_hash` alanlarıyla yazılır.
   `kayit_hash = SHA-256(kaydın kendisi, onceki_hash dahil, kayit_hash hariç; anahtarlar sıralı JSON)`. İlk kaydın
   `onceki_hash` değeri 64 sıfırdır.
4. **Kapanış.** İnceleme sonunda her delil yeniden hash'lenir. `HASH_LISTESI.txt`; klasördeki tüm dosyaların
   SHA-256'sını, işlem kaydının kayıt sayısını ve son hash'ini, aracın kaynak kodu hash'ini içerir.
5. **Sonradan doğrulama.** `python -m wa_forensic dogrula <rapor klasörü>` her dosyayı listeyle, işlem kaydını
   zincirle ve zinciri listedeki son hash'le karşılaştırır. Değiştirilmiş, eksik ya da sonradan eklenmiş dosyaları ve
   sondan kesilmiş kayıtları bildirir.

## 3. Kurtarılan kayıtların değerlendirilmesi

| Etiket | Kaynak | Güvenilirlik ve yorum |
|---|---|---|
| ÖNCEKİ YEDEKTE VAR – CİHAZDAN SİLİNMİŞ | Aynı cihazın (UDID) önceki yedeğindeki canlı kayıt | Kayıt eksiksizdir. Silinme anı, önceki yedek tarihi ile güncel edinim arasındadır. |
| SİLİNMİŞ – KURTARILDI | WAL çerçevesi, serbest sayfa, ayrılmamış alan (oyma) | Şema, Core Data varlık numarası ve tarih makullüğüyle doğrulanmıştır. Kısmi olabilir; silinme zamanı belirlenemez. |
| ÖNCEKİ SÜRÜM (düzenlenmiş) | Aynı Z_PK / ZSTANZAID'nin farklı metinli eski sürümü | Mesajın düzenlendiğini gösterir; düzenleme zamanı belirlenemez. |
| HERKESTEN SİLİNEN MESAJIN ASIL İÇERİĞİ | Canlı kaydı “bu mesaj silindi” yer tutucusu olan mesajın eski sürümü | Gönderenin mesajı herkesten sildiğini ve asıl içeriği gösterir. |

## 4. Doğrulama prosedürü

```bash
python -m wa_forensic dogrulama            # yöntem doğrulaması → WA_Dogrulama_<tarih>/DOGRULAMA_RAPORU.pdf
python -m unittest discover -s tests       # 49 otomatik test
python -m wa_forensic dogrula <klasör>     # bir rapor klasörünün sonradan bütünlük denetimi
```

**Kabul ölçütleri** (`dogrulama`): 15 testin tamamı GEÇTİ olmalıdır. Bunlar arasında kurtarma duyarlılığı %95 ve
üzeri, kesinlik %100 (canlı kaydın yanlışlıkla “kurtarılmış” sayılmaması) yer alır. Geliştirme ortamında ölçülen
değerler: duyarlılık %100 (300/300), kesinlik %100; ayrıca 150.000 mesajlık veritabanında 3.500 silinmiş mesajın
3.499'u, sıfır yanlış pozitifle kurtarılmıştır.

**Ne zaman tekrarlanır:** aracın her yeni sürümünde, Python ya da kütüphane sürümü değiştiğinde ve incelemenin
yapılacağı bilgisayarda ilk kullanımdan önce. Doğrulama raporu imzalanarak laboratuvar kayıtlarında saklanmalıdır.

**CASE/UCO uygunluğu:** Örnek çıktı resmî doğrulayıcıyla denetlenmiştir:
`case_validate --allow-info --built-version case-1.4.0` ve `case-1.5.0` → *Conforms: True*. Kalan bilgi düzeyi
notlar, UCO 1.4'ün `hashMethod` için önerdiği `xsd:string` geçişine ilişkindir. Değerler (`MD5`, `SHA1`, `SHA256`)
HashNameVocab sözlüğündeki yazımla aynıdır.

## 5. Bilinen sınırlamalar

* Edinim mantıksaldır: yalnızca iOS'un yedeğe dahil ettiği veriler incelenir; dosya sisteminin ayrılmamış alanı ve
  yedek dışı veriler kapsam dışındadır. iCloud yedekleri ve WhatsApp'ın uçtan uca şifreli iCloud yedeği okunmaz.
* Üzerine yazılmış, `VACUUM` ile sıkıştırılmış ya da güvenli silinmiş SQLite alanları oymayla kurtarılamaz; bu
  durumda yalnızca önceki yedekle karşılaştırma sonuç verir.
* Mesaj zamanları cihaz saatine dayanır. Kişi adları WhatsApp profil/sohbet adlarıdır ve tek başına kimlik tespiti
  değildir.
* Medya dosyalarının içeriği incelenmez; mesaj kayıtlarındaki medya bilgileri raporlanır.
* Doğrulama sentetik başvuru veri setiyle yapılır. Gerçek cihaz verisindeki bütün varyasyonları kapsadığı
  varsayılmamalıdır; WhatsApp'ın şema değişiklikleri yeniden doğrulama gerektirebilir.

## 6. Hukuki çerçeve

* Kendi cihazı ve verisi üzerinde inceleme hukuka uygundur. Başkasının cihazına ya da mesajlarına rıza veya yetkili
  makam kararı olmadan erişmek suç oluşturabilir: TCK m.132–136 ve m.243–245.
* Hukuka aykırı elde edilen deliller yargılamada kullanılamaz: Anayasa m.38/6, CMK m.206/2-a ve m.217/2, HMK m.189/2.
* Ceza soruşturmasında cihaz incelemesi CMK m.134'teki usule tabidir: kopya alınması, hash ve kopyanın verilmesi.
  Rapor bir uzman mütalaasına (CMK m.67/6, HMK m.293) dayanak olabilir; mahkemenin atadığı bilirkişi incelemesinin
  yerine geçmez.
* Kişisel verilerin işlenmesinde 6698 sayılı KVKK'ya uyulmalıdır.
