# El Buse’yi Kurtarma

Erciyes Dağı’nda geçen, telefon için tasarlanmış **3 boyutlu** bir hayatta kalma ve kurtarma oyunu.

Dağcı **Buse**, kuzey sırtında 3.750 metrede mahsur kalmıştır: bileği burkulmuş, termosu bitmiş, telsizinin pili azalmaktadır. Kurtarma timinden **Akın**, 2.200 metredeki Tekir’den yola çıkar ve fırtına bastırmadan Buse’ye ulaşmak zorundadır.

## Oyunda neler var

| Tehlike | Nasıl çalışır | Nasıl atlatılır |
| --- | --- | --- |
| **Ayılar** | Kayalık yamaçtaki inlerinde uyurlar. Turuncu çemberin içine girersen ya da hızlı yürürsen uyanırlar. Kırmızı bir hücum çizgisi çizip saldırırlar. | Yavaş yürü (parmağını az kaydır), hücum çizgisinden yana kaç, kayaya çarpmasını sağla (sersemler), azık at ya da fişek yak. |
| **Kurtlar** | Sürüyle gelir, etrafını sarar. Saldırmadan önce çömelir ve kısa bir hamle yapar; ısırık çantandan malzeme düşürebilir. | Çömeldiği an yana kaç, kamp ateşine yaklaş, fişek yak. Sürü bir süre sonra ilgisini kaybeder. |
| **Çığ** | Çığ koridorunda gürültüyle başlar. Ekranda kırmızı bir alan belirir, birkaç saniye sonra kar duvarı iner. | Kırmızı alandan çık ya da yeşil işaretli büyük kayanın alt (gölge) tarafına sığın. Yakalanırsan kar altında kalırsın. |
| **Saplanma** | Derin karda yavaşlarsın, mavi halka dolarsa saplanırsın. | Hızlı hızlı dokunarak çık. Kazman varsa çok daha çabuk çıkarsın. |
| **Malzeme kaybı** | Ayı çantanı yırtar, kurt çeker, yarığa düşen ya da çığ altında kalan malzeme kaybolur, tipide rüzgâr çantandan bir şey kapar. | Saçılan malzemeyi topla, rüzgârın uçurduğunun peşinden koş. Eksik krampon ve kazma ikmal sandıklarından tamamlanır. |
| **Üşüme ve donma** | Yükseldikçe ve rüzgâr arttıkça vücut ısın düşer. 35 °C altında titrersin, 32 °C altında donma başlar ve canın azalır. | Termostan çay iç, kamp ateşlerinde ısın, hareket etmeye devam et. |
| **Açlık** | Tokluk zamanla düşer, üşüdükçe daha hızlı düşer. Sıfırlanınca yavaşlarsın ve canın azalır. | Azık ye (Kayseri pastırması). |
| **Buzul yarıkları ve buz** | Yarığa düşmek can ve malzeme kaybettirir. Kar köprüleri bir kez üzerinden geçince çöker. Kramponsuz buzda kayarsın. | Yarıkların açık ucundan dolaş, buz alanlarından uzak dur. |
| **Tipi** | Buzul sırtında görüş azalır, sert rüzgâr seni yana savurur. | Krampon rüzgârın etkisini azaltır. |

Buse’nin durumu her saniye kötüleşir; telsizden ara ara sesini duyarsın. Kamplarda dinlenmek canını yeniler ama zaman kaybettirir. Bayılırsan son kamptan devam edebilirsin, bunun bedeli Buse’nin durumundan %12’dir.

Oyun Three.js ile 3D çizilir: kamera Akın’ı arkadan ve yukarıdan izler, arazi zirveye doğru yükselir, koridorun iki yanında kayalık sırtlar yükselir. Kurtarma ekibinin turuncu montlu Akın’ı, Buse, kurtlar, ayılar, ardıçlar, kamp çadırları ve helikopter düşük poligonlu modellerdir; güneş gölgeleri, kamp ateşi ve fişek ışıkları, tipide sis ve Buse’nin durumu kötüleştikçe çöken alacakaranlık vardır. Cihazda WebGL yoksa oyun aynı kurallarla 2D kuşbakışı görünüme geçer.

Dört bölge vardır: **Ardıç Eteği**, **Kayalık Yamaç**, **Çığ Koridoru** ve **Buzul Sırtı**. Harita her oyunda yeniden üretilir; zorluk Kolay, Normal ve Zor olarak seçilebilir.

## Kontroller

**Telefon**
- Ekranın boş bir yerine parmağını koyup kaydır: Akın o yöne yürür. Az kaydırırsan yavaş ve sessiz yürür.
- Sağ alttaki dört düğme: Azık, Termos, Fişek, İlk yardım.
- Saplandığında ya da kar altında kaldığında ekrana hızlı hızlı dokun.

**Klavye**
- Ok tuşları veya WASD: yürü, Shift: yavaş yürü
- 1–4: malzemeler, Boşluk: kurtulmak için çabala, P veya Esc: mola

## Çalıştırma

Kurulum ya da derleme gerekmez; oyun düz HTML, CSS ve JavaScript modüllerinden oluşur. Three.js depoda `vendor/` klasöründe hazır bulunur, internet bağlantısı gerektirmez. ES modülleri `file://` üzerinden açılmadığı için basit bir yerel sunucu yeterlidir:

```bash
python3 -m http.server 8000
# tarayıcıda: http://localhost:8000
```

Telefonda denemek için bilgisayarla aynı ağdaysan `http://<bilgisayarın-ip-adresi>:8000` adresini aç.

**GitHub Pages ile yayınlama:** Depo ayarlarında *Pages* bölümünden bu dalı ve kök klasörü seçmen yeterlidir. HTTPS üzerinden açıldığında oyun bir PWA olarak ana ekrana eklenebilir ve `sw.js` sayesinde çevrimdışı da oynanır.

## Proje yapısı

```
index.html            Sayfa iskeleti, HUD ve menü ekranları
css/style.css         Arayüz tasarımı (telefon dikey ekranı esas)
js/main.js            Başlatma, oyun döngüsü, düğme bağlantıları
js/game.js            Oyun mantığı: hareket, hayatta kalma, kurt/ayı yapay zekâsı, çığ, tipi, sonuçlar
js/world.js           Harita üretimi (kayalar, ağaçlar, yarıklar, kamplar, inler, sürüler)
js/render3d.js        3D görünüm (Three.js): arazi, modeller, ışık, gölge, sis, efektler, menüdeki Erciyes
js/render.js          2D yedek görünüm (WebGL olmayan cihazlar için)
js/hud.js             Gösterge paneli, telsiz, bildirimler, sonuç ekranları
js/input.js           Yüzer joystick ve klavye
js/audio.js           Web Audio ile üretilen sesler (ses dosyası yok)
js/icons.js           Malzeme simgeleri
js/config.js          Ölçüler, bölgeler, zorluk ayarları
js/story.js           Telsiz konuşmaları ve ipuçları
manifest.webmanifest  PWA tanımı
sw.js                 Çevrimdışı önbellek
vendor/               Three.js r160 (MIT lisansı: vendor/THREE-LICENSE.txt)
```

Hata ayıklama için tarayıcı konsolunda `window.__ebk` oyun nesnesine erişilebilir.

## Hukuki not

- Oyundaki tüm görseller ve 3D modeller kodla üretilir, tüm sesler Web Audio ile üretilir; üçüncü kişilere ait görsel, model, ses ya da yazı tipi dosyası depoda yer almaz. Depodaki tek üçüncü taraf kod Three.js kütüphanesidir; MIT lisansıyla ve lisans metniyle birlikte (`vendor/THREE-LICENSE.txt`) dağıtılır. Yazı tipleri (Big Shoulders Display, Barlow, Barlow Condensed) SIL Open Font License kapsamında Google Fonts’tan yüklenir; bağlantı yoksa sistem yazı tiplerine düşülür.
- Herhangi bir resmî kurumun adı, logosu veya amblemi kullanılmamıştır; “Merkez” ve “kurtarma timi” kurgusal ve genel ifadelerdir. Erciyes ve Tekir yalnızca coğrafi yer adı olarak geçer.
- Oyun kişisel veri toplamaz ve hiçbir sunucuya veri göndermez. Tarayıcının yerel deposunda yalnızca zorluk seçimi, ses tercihi ve en iyi süre tutulur.
