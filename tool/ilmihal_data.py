#!/usr/bin/env python3
"""İlmihal, sık sorulan sorular ve namaz rehberi verilerini üretir.

Metinler Diyanet İşleri Başkanlığı'nın İlmihal'i (I: İman ve İbadetler,
II: İslam ve Toplum) çizgisinde, Hanefî mezhebine göre yazılmıştır;
Şâfiî mezhebinin önemli farkları ayrıca belirtilir.

Çıktılar:
  assets/data/ilmihal.json  — bölümler ve konular
  assets/data/sss.json      — sık sorulan sorular
  assets/data/namaz.json    — namaz rehberi (vakitler, rekâtlar, dualar)

Kullanım: python3 tool/ilmihal_data.py
"""
from __future__ import annotations

import json
from pathlib import Path
import re
from textwrap import dedent

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "data"

KAYNAK = "Diyanet İşleri Başkanlığı, İlmihal I–II (Hanefî mezhebine göre)."


_LIST_ITEM = re.compile(r"^\s*([-*]|\d+\.)\s")


def md(text: str) -> str:
    """Kaynak metni düzenler: girintili devam satırlarını bulundukları madde
    işaretine ekler (uygulamadaki sade Markdown görüntüleyici satır satır çalışır)."""
    out: list[str] = []
    in_item = False
    for line in dedent(text).strip().split("\n"):
        if in_item and line.startswith(" ") and line.strip() and not _LIST_ITEM.match(line):
            out[-1] = out[-1].rstrip() + " " + line.strip()
            continue
        in_item = bool(_LIST_ITEM.match(line))
        out.append(line)
    return "\n".join(out)


def konu(id: str, baslik: str, ozet: str, metin: str, *, dualar: list[str] | None = None,
         ayetler: list[str] | None = None, kaynak: str = KAYNAK, ara: str | None = None) -> dict:
    d = {"id": id, "baslik": baslik, "ozet": ozet, "metin": md(metin), "kaynak": kaynak}
    if dualar:
        d["dualar"] = dualar
    if ayetler:
        d["ayetler"] = ayetler
    if ara:
        d["ara"] = ara  # uygulama içi bağlantı (ör. namaz rehberi)
    return d


# ---------------------------------------------------------------------------
# 1. İMAN
# ---------------------------------------------------------------------------
IMAN = {
    "id": "iman",
    "ad": "İman Esasları",
    "ikon": "iman",
    "aciklama": "İmanın tanımı, altı iman esası, Allah'ın sıfatları ve Âmentü",
    "konular": [
        konu("iman_nedir", "İman nedir?",
             "Hz. Peygamber'in Allah'tan getirdiklerini kalben tasdik etmek.",
             """
             İman, sözlükte “güvenmek, tasdik etmek” demektir. Dinde ise Hz. Muhammed'in (s.a.v.) Allah'tan
             getirdiği kesin olarak bilinen esasları kalp ile tasdik etmektir. Hanefî âlimlerine göre imanın
             aslı kalbin tasdikidir; bunu dil ile söylemek (ikrar), dünyada Müslüman muamelesi görmenin şartıdır.

             ## İman ve amel
             - Amel (ibadet ve iyi davranışlar) imanın bir parçası değil, onun meyvesi ve olgunlaşmasıdır.
             - Büyük günah işleyen mümin imandan çıkmaz; tövbe etmesi gerekir.
             - İman ile İslam birbirinden ayrılmaz: İman kalbin teslimiyeti, İslam bu teslimiyetin hayata yansımasıdır.

             ## Taklîdî ve tahkîkî iman
             Delilini bilmeden, çevresinden öğrendiği şekilde inanmaya **taklîdî iman**, inandığı esasları
             delilleriyle bilerek inanmaya **tahkîkî iman** denir. Taklîdî iman geçerlidir; ancak her müminin
             imanını bilgiyle güçlendirmesi tavsiye edilir.
             """,
             ayetler=["2:285", "4:136", "49:14-15"]),
        konu("iman_esaslari", "İmanın altı esası",
             "Allah'a, meleklere, kitaplara, peygamberlere, ahiret gününe, kader ve kazaya iman.",
             """
             Kur'an'da (Bakara 2/285; Nisâ 4/136) ve Cibrîl hadisinde (Müslim, Îmân 1) bildirilen iman esasları altıdır:

             1. **Allah'a iman:** Allah'ın varlığına, birliğine, eşi, benzeri ve ortağı olmadığına; her türlü
                kusurdan uzak ve bütün yetkinlik sıfatlarıyla nitelendiğine inanmak.
             2. **Meleklere iman:** Nurdan yaratılmış, Allah'a isyan etmeyen, verilen görevleri yapan varlıkların
                varlığına inanmak. Dört büyük melek: Cebrâil (vahiy), Mîkâil (tabiat olayları), İsrâfil (Sûr'a
                üfleme), Azrâil (can alma). Ayrıca Kirâmen Kâtibîn, Münker-Nekîr, Hafaza melekleri bildirilmiştir.
             3. **Kitaplara iman:** Allah'ın peygamberlerine kitaplar ve sahifeler indirdiğine inanmak. Dört büyük
                kitap: Tevrat (Hz. Mûsâ), Zebur (Hz. Dâvûd), İncil (Hz. Îsâ) ve Kur'an-ı Kerîm (Hz. Muhammed).
                Kur'an son ilahi kitaptır ve korunmuştur (Hicr 15/9).
             4. **Peygamberlere iman:** Allah'ın insanlara yol göstermek için peygamberler gönderdiğine inanmak.
                Kur'an'da adı geçen 25 peygamber vardır; ilki Hz. Âdem, sonuncusu Hz. Muhammed'dir (Ahzâb 33/40).
                Peygamberlerin sıfatları: sıdk (doğruluk), emanet (güvenilirlik), ismet (günah işlememe),
                fetânet (akıl ve zekâ), tebliğ (vahyi eksiksiz iletme).
             5. **Ahiret gününe iman:** Ölümden sonra dirilişe, hesaba, mizana, sırata, cennet ve cehenneme inanmak.
                Kabir hayatı ahiretin ilk durağıdır.
             6. **Kader ve kazaya iman:** Allah'ın olacak her şeyi ezelî ilmiyle bildiğine ve takdir ettiğine
                (kader), zamanı gelince de yarattığına (kaza) inanmak. İnsan, cüz'î iradesiyle yaptığı
                seçimlerden sorumludur; kader, insanı zorlayan bir güç değildir.
             """,
             dualar=["amentu"], ayetler=["2:285", "4:136", "2:177"]),
        konu("allah_sifatlari", "Allah'ın sıfatları",
             "Zâtî ve sübûtî sıfatlar; Esmâü'l-Hüsnâ.",
             """
             ## Zâtî sıfatlar
             Yalnız Allah'a ait olan, başka hiçbir varlıkta bulunmayan sıfatlardır:
             - **Vücûd:** Allah vardır; varlığı başkasına bağlı değildir.
             - **Kıdem:** Varlığının başlangıcı yoktur.
             - **Bekâ:** Varlığının sonu yoktur.
             - **Vahdâniyyet:** Zâtında, sıfatlarında ve fiillerinde birdir; ortağı yoktur.
             - **Muhâlefetün li'l-havâdis:** Yaratılmışların hiçbirine benzemez (Şûrâ 42/11).
             - **Kıyâm bi-nefsihî:** Varlığı için hiçbir şeye muhtaç değildir.

             ## Sübûtî sıfatlar
             Allah'ın yetkinlik sıfatlarıdır; Mâtürîdî âlimlere göre sekizdir:
             - **Hayat:** Diridir.
             - **İlim:** Olmuş, olacak, gizli, açık her şeyi bilir.
             - **Semi':** Her şeyi işitir.
             - **Basar:** Her şeyi görür.
             - **İrâde:** Dilediğini dilediği gibi yapar.
             - **Kudret:** Her şeye gücü yeter.
             - **Kelâm:** Konuşur; kitaplarını bu sıfatıyla indirmiştir.
             - **Tekvîn:** Yaratır, var eder.

             Allah'ın Kur'an ve sünnette bildirilen güzel isimlerine **Esmâü'l-Hüsnâ** denir
             (A'râf 7/180). Uygulamanın “Esmâü'l-Hüsnâ” bölümünde 99 ismin anlamları yer alır.
             """,
             ayetler=["112:1-4", "42:11", "59:22-24"], ara="esma"),
        konu("kelime_tevhid", "Kelime-i tevhid ve şehadet",
             "İslam'a girişin ve imanın özünü ifade eden cümleler.",
             """
             **Kelime-i tevhid:** “Lâ ilâhe illallâh Muhammedün rasûlullâh.”
             Anlamı: Allah'tan başka ilah yoktur; Muhammed Allah'ın elçisidir.

             **Kelime-i şehadet:** “Eşhedü en lâ ilâhe illallâh ve eşhedü enne Muhammeden abdühû ve rasûlüh.”
             Anlamı: Şahitlik ederim ki Allah'tan başka ilah yoktur; yine şahitlik ederim ki Muhammed
             O'nun kulu ve elçisidir.

             İslam'a girmek isteyen kişi bu cümlenin anlamına inanarak dili ile söyler. Şehadet aynı zamanda
             İslam'ın beş şartının ilkidir; namazdaki Ettehiyyâtü duası da bu şahitlikle sona erer.
             """,
             dualar=["kelime_sehadet"]),
    ],
}

# ---------------------------------------------------------------------------
# 2. İSLAM'IN ŞARTLARI VE TEMEL KAVRAMLAR
# ---------------------------------------------------------------------------
ISLAM = {
    "id": "islam",
    "ad": "İslam'ın Şartları",
    "ikon": "islam",
    "aciklama": "Beş şart ve fıkhın temel hükümleri: farz, vacip, sünnet, haram…",
    "konular": [
        konu("islamin_sartlari", "İslam'ın beş şartı",
             "Şehadet, namaz, oruç, zekât ve hac.",
             """
             Hz. Peygamber “İslam beş temel üzerine kurulmuştur” buyurmuştur (Buhârî, Îmân 1; Müslim, Îmân 19-22):

             1. **Kelime-i şehadet getirmek** — Allah'ın birliğine ve Hz. Muhammed'in peygamberliğine şahitlik.
             2. **Namaz kılmak** — Akıllı ve ergen her Müslümana günde beş vakit farzdır.
             3. **Ramazan orucunu tutmak** — Sağlıklı ve mukim (yolcu olmayan) her Müslümana farzdır.
             4. **Zekât vermek** — Nisap miktarı mala sahip olana yılda bir kez farzdır.
             5. **Hacca gitmek** — Gücü yeten Müslümana ömründe bir defa farzdır.

             Bu ibadetler kişiyi Allah'a yaklaştırır, ahlakını güzelleştirir ve toplumda dayanışmayı güçlendirir.
             """),
        konu("hukumler", "Farz, vacip, sünnet, haram…",
             "Dinî hükümlerin (ef'âl-i mükellefîn) anlamları.",
             """
             Mükellefin (dinen sorumlu olan kişinin) yapıp etmelerine ilişkin hükümler şunlardır:

             - **Farz:** Kesin delille yapılması emredilen iş. İnkâr eden dinden çıkar; özürsüz terk eden büyük
               günah işlemiş olur. Ör. beş vakit namaz, Ramazan orucu. Herkese ayrı ayrı farz olana
               **farz-ı ayn**, bir kısmının yapmasıyla diğerlerinden düşene **farz-ı kifâye** denir (ör. cenaze namazı).
             - **Vacip:** Hanefî mezhebine göre farz kadar kesin olmayan bir delille emredilen iş. Terk eden
               günaha girer; inkâr eden dinden çıkmaz. Ör. vitir namazı, bayram namazları, kurban, fitre.
             - **Sünnet:** Hz. Peygamber'in yaptığı ve tavsiye ettiği işler. Devamlı yaptıklarına **müekked**,
               ara sıra yaptıklarına **gayr-i müekked** sünnet denir.
             - **Müstehap (mendup, âdâb):** Yapılması sevap olan, terki günah olmayan güzel davranışlar.
             - **Mübah:** Yapılıp yapılmaması serbest bırakılan işler.
             - **Mekruh:** Yapılmaması istenen iş. Harama yakın olana **tahrîmen**, helale yakın olana
               **tenzîhen** mekruh denir.
             - **Haram:** Kesin delille yasaklanan iş. Ör. içki, kumar, faiz, zina, yalan, gıybet.
             - **Müfsid:** Başlanmış bir ibadeti bozan iş.

             ## Mükellef kimdir?
             Akıllı ve ergenlik çağına ulaşmış (bâliğ) kişidir. Çocuklar ve akıl hastaları ibadetlerle
             yükümlü değildir; ancak çocuklara ibadetler sevdirilerek öğretilir.
             """),
        konu("mezhepler", "Mezhepler",
             "Hanefî, Şâfiî, Mâlikî ve Hanbelî fıkıh mezhepleri.",
             """
             Mezhep, Kur'an ve sünneti anlama ve yorumlama yöntemi bakımından âlimlerin oluşturduğu ekollerdir.
             Ehl-i sünnetin dört fıkıh mezhebi: **Hanefî** (İmam-ı Âzam Ebû Hanîfe), **Şâfiî** (İmam Şâfiî),
             **Mâlikî** (İmam Mâlik) ve **Hanbelî** (Ahmed b. Hanbel). İnanç alanında ise **Mâtürîdî** ve
             **Eş'arî** ekolleri vardır.

             Türkiye'de Müslümanların büyük çoğunluğu Hanefî, Doğu ve Güneydoğu Anadolu'da önemli bir kesim
             Şâfiîdir. Mezhepler arasındaki farklar ayrıntılarla ilgilidir; temel inanç ve ibadetlerde birlik
             vardır. Bu uygulamadaki hükümler Hanefî mezhebine göredir; önemli Şâfiî farkları ayrıca belirtilmiştir.
             """),
    ],
}

# ---------------------------------------------------------------------------
# 3. TEMİZLİK
# ---------------------------------------------------------------------------
TEMIZLIK = {
    "id": "temizlik",
    "ad": "Temizlik",
    "ikon": "temizlik",
    "aciklama": "Abdest, gusül, teyemmüm, mest üzerine mesh, necâsetten temizlik",
    "konular": [
        konu("taharet", "Temizliğin önemi ve necâset",
             "Maddî ve manevî kirden arınma; necâset türleri ve temizlenme yolları.",
             """
             “Temizlik imanın yarısıdır” (Müslim, Tahâret 1). İslam'da temizlik iki türlüdür:
             - **Hadesten tahâret:** Abdestsizlik ve cünüplük gibi hükmî kirden abdest, gusül veya teyemmümle arınmak.
             - **Necâsetten tahâret:** Beden, elbise ve namaz kılınacak yerin maddî pislikten temizlenmesi.

             ## Necâset türleri
             - **Galîz (ağır) necâset:** İnsan idrarı ve dışkısı, akıcı kan, şarap, domuz eti, eti yenmeyen
               hayvanların idrarı ve dışkısı gibi. Avuç içi genişliğinden (yaklaşık bir dirhem) fazlası
               namaza engeldir.
             - **Hafîf necâset:** Eti yenen hayvanların (koyun, sığır vb.) idrarı gibi. Elbisenin veya
               bedenin bir bölümünün dörtte birinden azı namaza engel olmaz.

             ## Temizleme
             Necâset bulaşan yer temiz suyla, pislik ve izi gidinceye kadar yıkanır. Görünmeyen necâset
             için üç kez yıkayıp her defasında sıkmak yeterlidir. Su bulunmazsa sirke gibi temizleyici
             sıvılarla da temizlenebilir.

             ## Sular
             Yağmur, deniz, kaynak, kuyu ve şebeke suyu gibi **mutlak su** ile abdest ve gusül alınır.
             Meyve suyu, gül suyu gibi **mukayyed sular** ve kendisine necâset karışmış su ile abdest alınmaz.
             """),
        konu("abdest_farz", "Abdestin farzları ve sünnetleri",
             "Hanefî mezhebine göre dört farz; Şâfiî'de niyet ve tertip de farzdır.",
             """
             Namaz kılmak, Kâbe'yi tavaf etmek ve Mushaf'a dokunmak için abdest gerekir (Mâide 5/6).

             ## Abdestin farzları (Hanefî: 4)
             1. Yüzü bir kere yıkamak (alnın saç bitiminden çene altına, iki kulak yumuşağı arasına kadar).
             2. Kolları dirseklerle birlikte bir kere yıkamak.
             3. Başın dörtte birini meshetmek (ıslak elle sıvamak).
             4. Ayakları topuklarla birlikte bir kere yıkamak.

             > Şâfiî mezhebinde bunlara ek olarak **niyet** ve **tertip** (sıraya uymak) de farzdır;
             > başın küçük bir bölümünü meshetmek yeterlidir.

             ## Abdestin sünnetleri
             - Niyet etmek ve besmele ile başlamak
             - Elleri bileklere kadar yıkamak
             - Misvak kullanmak veya dişleri fırçalamak
             - Ağza üç kere su vermek (mazmaza) ve buruna üç kere su çekmek (istinşâk)
             - Başın tamamını ve kulakları meshetmek
             - Her organı üçer kere yıkamak
             - Parmak aralarını ve sık sakalı hilâllemek
             - Organları ovmak, ara vermeden (muvâlât) ve sırasına göre (tertip) yıkamak
             - Sağdan başlamak

             ## Abdestin âdâbı ve mekruhları
             Kıbleye karşı ve yüksekçe bir yerde oturmak, suyu israf etmemek, gereksiz konuşmamak âdâbdandır.
             Suyu israf etmek, yüze şiddetle su çarpmak, sünnetleri terk etmek mekruhtur.
             Abdestten sonra kelime-i şehadet getirmek sünnettir (Müslim, Tahâret 17).
             """,
             dualar=["abdest_sonrasi"], ayetler=["5:6"], ara="abdest_adim"),
        konu("abdest_nasil", "Abdest nasıl alınır?",
             "Sünnete uygun abdestin adım adım alınışı.",
             """
             1. **Niyet ve besmele:** “Niyet ettim Allah rızası için abdest almaya” diye niyet edilir,
                “Bismillâhirrahmânirrahîm” denir.
             2. **Eller:** Eller bileklere kadar üç kere yıkanır; yüzük varsa oynatılır.
             3. **Ağız:** Sağ avuçla ağza üç kere su verilip çalkalanır.
             4. **Burun:** Sağ avuçla buruna üç kere su çekilir, sol elle sümkürülür.
             5. **Yüz:** Alından çene altına, kulak yumuşakları arasına kadar üç kere yıkanır.
             6. **Kollar:** Önce sağ, sonra sol kol dirseklerle birlikte üçer kere yıkanır.
             7. **Baş:** Eller ıslatılıp başın tamamı (en az dörtte biri) meshedilir.
             8. **Kulaklar:** Şehadet parmaklarıyla kulakların içi, başparmaklarla arkası meshedilir.
             9. **Boyun:** Ellerin dışıyla ense meshedilir (müstehap).
             10. **Ayaklar:** Önce sağ, sonra sol ayak topuklarla birlikte üçer kere yıkanır;
                 parmak araları sol elin küçük parmağıyla hilâllenir.
             11. Abdestten sonra kelime-i şehadet getirilir.
             """,
             dualar=["abdest_sonrasi"]),
        konu("abdest_bozan", "Abdesti bozan durumlar",
             "Hanefî ve Şâfiî mezheplerine göre abdesti bozan ve bozmayan şeyler.",
             """
             ## Hanefî mezhebine göre abdesti bozanlar
             - Ön ve arka yoldan idrar, dışkı, yel gibi bir şeyin çıkması
             - Vücudun herhangi bir yerinden kan, irin veya sarı suyun çıkıp akması
             - Ağız dolusu kusmak
             - Bayılmak, delirmek, sarhoş olmak
             - Yan yatarak veya bir yere dayanarak uyumak
             - Rükû ve secdesi olan bir namazda, yanındakilerin duyacağı şekilde gülmek (kahkaha);
               bu durumda hem namaz hem abdest bozulur
             - Gusül gerektiren durumlar

             ## Hanefî'ye göre bozmayanlar
             Kadına dokunmak, tükürükte kanın baskın olmaması, ağız dolusu olmayan kusmak, ayakta veya
             namazda uyuklamak, tırnak veya saç kesmek abdesti bozmaz.

             > **Şâfiî farkı:** Şâfiî mezhebinde akraba olmayan karşı cinse (yabancı kadın veya erkeğe)
             > doğrudan dokunmak ve avuç içiyle avret yerine dokunmak abdesti bozar; vücuttan kan
             > akması ve kusmak ise bozmaz.
             """),
        konu("gusul", "Gusül (boy abdesti)",
             "Gusül gerektiren durumlar, farzları ve alınışı.",
             """
             ## Guslü gerektiren durumlar
             - Cünüplük (cinsel ilişki veya uykuda ya da uyanıkken şehvetle meninin gelmesi)
             - Kadınlarda hayız (adet) ve nifas (lohusalık) halinin sona ermesi

             Cuma ve bayram namazları, ihrama girmek ve Arafat'ta bulunmak için gusletmek sünnettir.

             ## Guslün farzları (Hanefî: 3)
             1. Ağza su vermek (mazmaza)
             2. Buruna su vermek (istinşâk)
             3. Bütün bedeni, kuru yer kalmayacak şekilde yıkamak

             > **Şâfiî farkı:** Şâfiî mezhebinde guslün farzı niyet ve bütün bedeni yıkamaktır;
             > ağız ve buruna su vermek sünnettir.

             ## Gusül nasıl alınır?
             1. Niyet edilir: “Niyet ettim Allah rızası için gusül abdesti almaya.” Besmele çekilir.
             2. Eller ve avret yerleri yıkanır, bedende necâset varsa temizlenir.
             3. Namaz abdesti gibi abdest alınır (ayaklar su biriken yerde ise sona bırakılır).
             4. Ağza ve buruna üçer kere bolca su verilir.
             5. Önce başa, sonra sağ omuza, sonra sol omuza üçer kere su dökülür; beden ovulur.
             6. Kuru yer kalmadığından emin olunur; yüzük, küpe delikleri, göbek çukuru ihmal edilmez.

             Cünüp kişi namaz kılamaz, Kâbe'yi tavaf edemez, Mushaf'a dokunamaz ve Kur'an okuyamaz;
             ancak dua ve zikir niyetiyle dua ayetlerini okuyabilir.
             """),
        konu("teyemmum", "Teyemmüm",
             "Su bulunamadığında veya kullanılamadığında toprakla temizlenme.",
             """
             Su bulunmadığında (yaklaşık 2 km uzaklıkta), suyu kullanmak hastalığa yol açacaksa veya
             suya ulaşmak tehlikeliyse abdest ve gusül yerine teyemmüm yapılır (Mâide 5/6).

             ## Teyemmümün farzları
             1. **Niyet**
             2. **İki darp:** Elleri temiz toprağa (taş, kum, kireç gibi toprak cinsinden şeylere) vurup
                önce yüzü, ikinci vuruşta kolları dirseklerle birlikte meshetmek

             ## Nasıl yapılır?
             1. “Niyet ettim Allah rızası için abdest (veya gusül) yerine teyemmüm etmeye” diye niyet edilir.
             2. Eller toprağa vurulup silkelenir ve yüzün tamamı meshedilir.
             3. Eller tekrar toprağa vurulur; sol elle sağ kol, sağ elle sol kol dirseklerle birlikte meshedilir.

             Abdesti bozan her şey teyemmümü de bozar. Su bulunması veya özrün ortadan kalkmasıyla
             teyemmüm geçersiz olur.
             """),
        konu("mest", "Mest ve sargı üzerine mesh",
             "Mest üzerine meshin şartları ve süresi.",
             """
             Abdestli olarak giyilen, ayağın yıkanması gereken yerlerini örten ve onunla yürünebilen mestlerin
             (veya bu nitelikteki ayakkabı ve çorapların) üzerine abdestte ayak yıkamak yerine mesh edilebilir.

             - **Süre:** Mukim (yerleşik) için 24 saat, yolcu için 72 saattir. Süre, mest giyildikten
               sonra abdestin ilk bozulduğu andan başlar.
             - **Nasıl:** Sağ elin ıslak parmakları sağ mestin, sol elin parmakları sol mestin üzerine,
               ayak parmaklarının ucundan bileğe doğru en az üç parmak genişliğinde çekilir.
             - **Bozan durumlar:** Abdesti bozan her şey, mestlerin çıkarılması ve sürenin dolması.
             - Normal ince çoraplar üzerine mesh caiz değildir; kalın ve su geçirmez olması gerekir.

             **Sargı (cebîre):** Yaralı veya kırık bir organdaki sargının üzerine, yıkamak zarar verecekse
             süre sınırı olmadan mesh edilir.
             """),
        konu("ozur", "Özür sahipleri, hayız ve nifas",
             "Sürekli idrar kaçırma, kanama gibi durumlarda abdest; kadınlara özel hâller.",
             """
             ## Özür sahibi
             İdrar kaçırma, sürekli yel çıkması, durmayan kanama gibi bir durum bir namaz vaktinin
             tamamında abdest alıp namaz kılmaya fırsat vermeyecek kadar devam ederse kişi **özür sahibi** olur.
             Özür sahibi her namaz vakti için abdest alır; bu abdestle o vakit içinde dilediği kadar
             farz ve nafile namaz kılar. Vaktin çıkmasıyla abdesti bozulur.

             ## Hayız (adet) ve nifas (lohusalık)
             - Hanefî mezhebine göre hayız süresi en az 3, en çok 10 gündür; nifasın en çok süresi 40 gündür.
             - Bu hâllerde namaz kılınmaz, oruç tutulmaz, Kâbe tavaf edilmez, Kur'an okunmaz ve Mushaf'a dokunulmaz.
             - Kılınmayan namazlar kaza edilmez; tutulamayan Ramazan oruçları daha sonra kaza edilir.
             - Dua, zikir, tesbih, salavat ve dinleme serbesttir.
             """),
    ],
}

# ---------------------------------------------------------------------------
# 4. NAMAZ
# ---------------------------------------------------------------------------
NAMAZ = {
    "id": "namaz",
    "ad": "Namaz",
    "ikon": "namaz",
    "aciklama": "Farzları, vacipleri, vakitleri, rekâtları ve adım adım kılınışı",
    "konular": [
        konu("namaz_onemi", "Namazın önemi ve kimlere farz olduğu",
             "Günde beş vakit namaz, akıllı ve ergen her Müslümana farzdır.",
             """
             Namaz, imandan sonra İslam'ın en önemli esasıdır. Kur'an'da “Namazı dosdoğru kılın” emri
             defalarca tekrarlanır (Bakara 2/43, 110). Hz. Peygamber namazı “dinin direği” olarak nitelemiş,
             kıyamet gününde kulun ilk hesaba çekileceği amelin namaz olduğunu bildirmiştir
             (Tirmizî, Salât 188).

             - Günde beş vakit namaz, akıllı ve ergenlik çağına girmiş her Müslümana **farz-ı ayn**dır.
             - Hz. Peygamber çocuklara yedi yaşında namazın öğretilmesini tavsiye etmiştir (Ebû Dâvûd, Salât 26).
             - Hayız ve nifas hâlindeki kadınlar namaz kılmaz ve bu namazları kaza etmez.
             - Hasta olan kişi gücü yettiği şekilde (oturarak, yatarak, işaretle) namazını kılar.
             """,
             ayetler=["2:238", "20:14", "29:45"]),
        konu("namaz_farzlari", "Namazın farzları (12)",
             "Namazdan önceki altı şart ve namazın içindeki altı rükün.",
             """
             ## Namazın dışındaki farzlar (şartlar)
             1. **Hadesten tahâret:** Abdestli olmak; gerekiyorsa gusletmek.
             2. **Necâsetten tahâret:** Beden, elbise ve namaz kılınan yerin temiz olması.
             3. **Setr-i avret:** Örtülmesi gereken yerlerin örtülmesi. Erkekler için göbek ile diz arası;
                kadınlar için yüz, eller ve ayaklar dışında bütün beden.
             4. **İstikbâl-i kıble:** Kıbleye (Kâbe yönüne) dönmek.
             5. **Vakit:** Namazı vaktinde kılmak.
             6. **Niyet:** Hangi namazı kıldığını kalben belirlemek.

             ## Namazın içindeki farzlar (rükünler)
             1. **İftitah tekbiri:** Namaza “Allâhu ekber” diyerek başlamak.
             2. **Kıyam:** Gücü yeten için ayakta durmak.
             3. **Kıraat:** Kur'an'dan bir miktar okumak (Hanefî'ye göre en az bir uzun veya üç kısa ayet).
             4. **Rükû:** Elleri dizlere koyacak kadar eğilmek.
             5. **Sücûd:** Her rekâtta iki kez secde etmek (alın, burun, iki el, iki diz ve ayak parmakları yerde).
             6. **Ka'de-i ahîre:** Son oturuşta Ettehiyyâtü okunacak kadar oturmak.

             Farzlardan biri terk edilirse namaz geçersiz olur ve yeniden kılınması gerekir.
             """,
             ara="namaz_rehberi"),
        konu("namaz_vacipleri", "Namazın vacipleri, sünnetleri ve mekruhları",
             "Vacibin unutulmasında sehiv secdesi yapılır.",
             """
             ## Başlıca vacipler
             - Farz namazların ilk iki rekâtında, vitir ve nafile namazların her rekâtında Fâtiha okumak
             - Fâtiha'dan sonra bir sure veya en az üç kısa ayet okumak (zamm-ı sure)
             - Fâtiha'yı zamm-ı sureden önce okumak
             - Secdede alınla birlikte burnu da yere koymak
             - Ta'dîl-i erkân: Rükû, secde ve aralarındaki doğrulmalarda organlar yatışıncaya kadar durmak
             - Üç ve dört rekâtlı namazlarda ilk oturuş (ka'de-i ûlâ)
             - Oturuşlarda Ettehiyyâtü'yü okumak
             - Namazdan “Esselâmü aleyküm ve rahmetullâh” diyerek çıkmak
             - Vitir namazında Kunut duasını okumak
             - Bayram namazlarında zevâid tekbirlerini almak
             - İmamın sabah, Cuma, bayram, teravih ve vitir (Ramazan'da) ile akşam ve yatsının ilk iki
               rekâtında sesli; öğle ve ikindide gizli okuması

             Vacip unutularak terk edilirse **sehiv secdesi** gerekir; bilerek terk edilirse namaz iade edilir.

             ## Bazı sünnetler
             İftitah tekbirinde elleri kaldırmak, Sübhâneke'yi okumak, Eûzü-Besmele çekmek, rükû ve secdede
             üçer kere tesbih etmek, son oturuşta salavât ve dua okumak, selamda başı sağa ve sola çevirmek.

             ## Mekruhlar
             Elbise veya bedenle oynamak, gözleri yummak, etrafa bakınmak, esnemek, parmakları çıtlatmak,
             tuvalet ihtiyacını sıkıştırarak kılmak, iştahla beklenen yemek hazırken kılmak, insanların
             önünden geçebileceği yerde sütre koymadan kılmak.

             ## Namazı bozanlar
             Konuşmak, yemek-içmek, kahkaha ile gülmek, namaz dışı amel-i kesîr (uzaktan bakanın namazda
             değil sanacağı hareket), göğsü kıbleden çevirmek, abdestin bozulması, farzlardan birinin terk edilmesi.
             """),
        konu("namaz_vakitleri", "Namaz vakitleri ve kerahat vakitleri",
             "Beş vakit namazın başlangıç ve bitişleri; namaz kılınmayan anlar.",
             """
             - **Sabah:** İmsak (tan yerinin ağarması) ile güneşin doğuşu arası.
             - **Öğle:** Güneşin tepe noktasından batıya kaymasıyla başlar; bir cismin gölgesinin, zeval
               anındaki gölgesi hariç kendi boyunun bir katı (Ebû Hanîfe'ye göre iki katı) olmasına kadar sürer.
             - **İkindi:** Öğle vaktinin çıkışından güneşin batışına kadar. Güneşin sararmasından sonraya
               bırakmak mekruhtur.
             - **Akşam:** Güneşin batışından kırmızı (veya beyaz) şafağın kaybolmasına kadar.
             - **Yatsı:** Akşam vaktinin bitişinden imsak vaktine kadar. Vitir namazı yatsıdan sonra kılınır.

             Türkiye'de Diyanet takvimindeki vakitler, astronomik hesaplara güvenlik amacıyla temkin
             süreleri eklenerek belirlenir. Uygulamadaki **Namaz Vakitleri** bölümü bu yöntemi kullanır.

             ## Kerahat vakitleri
             Şu üç vakitte hiçbir namaz kılınmaz, cenaze namazı ve tilavet secdesi de yapılmaz:
             1. Güneş doğarken (doğuştan yaklaşık 45 dakika sonrasına kadar)
             2. Güneş tam tepedeyken (istivâ)
             3. Güneş batarken (o günün ikindi namazı hariç)

             Ayrıca sabah namazından sonra güneş doğuncaya, ikindi namazından sonra güneş batıncaya kadar
             nafile namaz kılınmaz; kaza namazı kılınabilir.
             """,
             ara="namaz_vakitleri"),
        konu("rekatlar", "Beş vakit namazın rekâtları",
             "Günde 40 rekât: farz, vacip ve sünnetler.",
             """
             - **Sabah:** 2 rekât sünnet + 2 rekât farz
             - **Öğle:** 4 rekât ilk sünnet + 4 rekât farz + 2 rekât son sünnet
             - **İkindi:** 4 rekât sünnet (gayr-i müekked) + 4 rekât farz
             - **Akşam:** 3 rekât farz + 2 rekât sünnet
             - **Yatsı:** 4 rekât ilk sünnet (gayr-i müekked) + 4 rekât farz + 2 rekât son sünnet
               + 3 rekât vitir (vacip)
             - **Cuma:** 4 rekât ilk sünnet + 2 rekât farz (cemaatle) + 4 rekât son sünnet

             Günlük toplam 40 rekâttır: 17 rekât farz, 3 rekât vacip (vitir), 20 rekât sünnet.
             Sabah namazının sünneti, sünnetlerin en kuvvetlisidir.
             """,
             ara="namaz_rehberi"),
        konu("namaz_nasil", "Namaz nasıl kılınır?",
             "İki, üç ve dört rekâtlı namazların kılınışı; erkek ve kadın farkları.",
             """
             Namazın adım adım kılınışını, okunacak dualarla birlikte görmek için **Namaz Rehberi**ni açın.
             Rehberde her vaktin her namazı (sünnet, farz, vitir) rekât rekât gösterilir.

             ## Kısaca iki rekâtlı namaz
             1. Kıbleye dönülür, niyet edilir.
             2. “Allâhu ekber” denilerek eller kaldırılır (iftitah tekbiri) ve bağlanır.
             3. Sübhâneke, Eûzü-Besmele, Fâtiha ve bir sure okunur.
             4. Rükûya varılıp üç kez “Sübhâne rabbiye'l-azîm” denir.
             5. “Semiallâhü li men hamideh” diyerek doğrulunur, “Rabbenâ leke'l-hamd” denir.
             6. Secdeye varılıp üç kez “Sübhâne rabbiye'l-a'lâ” denir; oturulup ikinci secde yapılır.
             7. İkinci rekâta kalkılır; Besmele, Fâtiha ve sure okunur; rükû ve secdeler yapılır.
             8. Oturulur; Ettehiyyâtü, Allâhümme salli, Allâhümme bârik, Rabbenâ âtinâ ve Rabbenağfirlî okunur.
             9. Önce sağa, sonra sola “Esselâmü aleyküm ve rahmetullâh” diye selam verilir.

             ## Kadın ve erkek farkları
             - **Tekbir:** Erkekler ellerini kulak hizasına, kadınlar omuz hizasına kaldırır.
             - **El bağlama:** Erkekler göbek altında sağ eli sol elin üzerine koyar; kadınlar göğüs üzerinde bağlar.
             - **Rükû:** Erkekler sırtı ve başı düz tutacak şekilde eğilir; kadınlar biraz daha az eğilir.
             - **Secde:** Erkekler kollarını yanlarından ayırır; kadınlar kollarını yanlarına bitiştirir.
             - **Oturuş:** Erkekler sol ayağı yatırıp üzerine oturur, sağ ayağı dikerler; kadınlar ayaklarını
               sağ taraftan çıkarıp yere otururlar.
             """,
             dualar=["subhaneke", "ettehiyyatu", "salli_barik", "rabbena_atina", "rabbenagfirli"],
             ara="namaz_rehberi"),
        konu("sehiv", "Sehiv secdesi",
             "Namazda yapılan yanılmaları telafi eden secde.",
             """
             Namazda bir vacip unutularak terk edilir, geciktirilir veya bir farz geciktirilirse namazın
             sonunda **sehiv (yanılma) secdesi** yapılır.

             ## Gerektiren durumlar
             - Fâtiha'yı veya zamm-ı sureyi unutmak
             - İlk oturuşu unutup kalkmak (ayağa tamamen kalkıldıysa geri dönülmez)
             - Ettehiyyâtü'yü unutmak
             - Kunut duasını unutmak
             - İmamın sesli okuması gereken yerde gizli, gizli okuması gereken yerde sesli okuması
             - Rekât sayısında şüpheye düşüp düşünürken bir rükün miktarı beklemek

             ## Nasıl yapılır? (Hanefî)
             Son oturuşta yalnız Ettehiyyâtü okunur, sağa selam verilir; “Allâhu ekber” diyerek iki
             secde yapılır. Sonra oturulup Ettehiyyâtü, salavâtlar ve dualar okunarak iki tarafa selam verilir.

             Cemaatle kılınan namazda imamın sehvi için cemaat de imamla birlikte secde eder;
             cemaatin kendi sehvi için secde gerekmez.
             """),
        konu("cemaat", "Cemaatle namaz ve imamet",
             "Cemaatin fazileti, imama uymanın şekli ve mescid âdâbı.",
             """
             Hz. Peygamber cemaatle kılınan namazın tek başına kılınandan yirmi yedi derece daha faziletli
             olduğunu bildirmiştir (Buhârî, Ezân 30; Müslim, Mesâcid 249). Beş vakit farz namazları cemaatle
             kılmak erkekler için müekked sünnettir.

             - İmama uyan kişi “Uydum hazır olan imama” diye niyet eder.
             - Hanefî mezhebine göre imama uyan kişi Fâtiha ve sure okumaz; Sübhâneke'yi okur, rükû,
               secde ve oturuşlardaki zikirleri kendisi yapar.
             - Namazın bir kısmını kaçıran kişiye **mesbûk** denir; imam selam verince kalkıp kaçırdığı
               rekâtları tamamlar.
             - İmamlık için en lâyık olan, namazla ilgili hükümleri en iyi bilen ve Kur'an'ı en güzel okuyandır.

             ## Mescid âdâbı
             Mescide sağ ayakla girilir; girişte iki rekât **tahiyyetü'l-mescid** namazı kılmak sünnettir.
             Sarımsak, soğan gibi rahatsız edici kokularla girilmez; temiz ve güzel giyinilir.
             """),
        konu("cuma", "Cuma namazı",
             "Hür, mukim ve sağlıklı erkeklere farz olan haftalık toplu namaz.",
             """
             Cuma namazı, Cuma günü öğle vaktinde cemaatle kılınan iki rekâtlık farz namazdır
             (Cum'a 62/9). Hür, akıllı, ergen, mukim ve sağlıklı erkeklere farzdır; kadınlar, yolcular ve
             hastalar kılarsa geçerlidir ve o günün öğle namazı yerine geçer.

             ## Kılınışı
             1. **İlk sünnet:** 4 rekât (öğlenin ilk sünneti gibi).
             2. **Hutbe:** İmam minberde hutbe okur; cemaat konuşmadan dinler. Hutbe Cuma'nın şartıdır.
             3. **Farz:** İmamla birlikte 2 rekât (imam kıraati sesli yapar).
             4. **Son sünnet:** 4 rekât.

             Diyanet uygulamasında bunlardan sonra **zuhr-i âhir** (4 rekât) ve **vaktin sünneti**
             (2 rekât) de kılınır; bunlar Cuma'nın şartlarına dair bazı tereddütlerden ötürü ihtiyaten
             kılınan namazlardır.

             Cuma günü gusletmek, güzel kokular sürünmek, temiz elbiseler giymek, Kehf sûresini okumak ve
             çokça salavât getirmek sünnettir.
             """,
             ayetler=["62:9-10"], ara="namaz_rehberi"),
        konu("bayram_namazi", "Bayram namazı",
             "Ramazan ve Kurban bayramlarında kılınan iki rekâtlık vacip namaz.",
             """
             Bayram namazları, Cuma namazı kılmakla yükümlü olanlara **vacip**tir. Güneş doğup kerahat
             vakti çıktıktan sonra cemaatle kılınır; ezan ve kamet yoktur. Hutbe namazdan sonra okunur.

             ## Kılınışı
             1. “Niyet ettim Allah rızası için bayram namazını kılmaya, uydum hazır olan imama” diye niyet edilir.
             2. İftitah tekbiri alınır, eller bağlanır ve Sübhâneke okunur.
             3. **Üç zevâid tekbiri:** İmamla birlikte “Allâhu ekber” diyerek eller kulaklara kaldırılıp
                yanlara salınır; bu iki kez yapılır, üçüncüde eller bağlanır.
             4. İmam Fâtiha ve sure okur; rükû ve secdeler yapılır.
             5. İkinci rekâtta imam Fâtiha ve sureyi okur. Rükûdan önce **üç zevâid tekbiri** daha alınır
                (üçünde de eller yanlara salınır), dördüncü tekbirle rükûya gidilir.
             6. Oturuş ve selam diğer namazlardaki gibidir.

             **Teşrik tekbirleri:** Kurban Bayramı arifesinin sabah namazından bayramın dördüncü günü
             ikindi namazına kadar (23 vakit) her farz namazdan sonra teşrik tekbiri getirmek vaciptir.
             """,
             dualar=["tesrik_tekbiri"], ara="namaz_rehberi"),
        konu("cenaze_namazi", "Cenaze namazı",
             "Rükû ve secdesi olmayan, ayakta dört tekbirle kılınan farz-ı kifâye namaz.",
             """
             Ölen Müslüman için kılınan cenaze namazı **farz-ı kifâye**dir: Bir kısım Müslümanların
             kılmasıyla diğerlerinden sorumluluk düşer.

             ## Farzları
             Dört tekbir ve kıyam (ayakta durmak).

             ## Kılınışı
             1. “Niyet ettim Allah rızası için şu cenaze namazını kılmaya, uydum hazır olan imama” diye niyet
                edilir (cenaze erkekse “şu erkek”, kadınsa “şu kadın” denebilir).
             2. **Birinci tekbir:** Eller kaldırılıp bağlanır; Sübhâneke okunur (“ve celle senâük” ilavesiyle).
             3. **İkinci tekbir:** Eller kaldırılmadan tekbir alınır; Allâhümme salli ve Allâhümme bârik okunur.
             4. **Üçüncü tekbir:** Cenaze duası okunur; bilmeyen Fâtiha'yı dua niyetiyle okuyabilir.
             5. **Dördüncü tekbir:** Sonra önce sağa, sonra sola selam verilir.

             Cenaze namazında rükû, secde ve oturuş yoktur; imam erkeğin başı, kadının orta hizasında durur.
             """,
             dualar=["subhaneke", "salli_barik", "cenaze_duasi"], ara="namaz_rehberi"),
        konu("teravih", "Teravih namazı",
             "Ramazan gecelerinde yatsıdan sonra kılınan 20 rekâtlık müekked sünnet.",
             """
             Teravih, Ramazan ayı boyunca yatsı namazından sonra, vitirden önce kılınan **müekked sünnet**
             bir namazdır. Hanefî mezhebine göre 20 rekâttır; ikişer veya dörder rekâtta bir selam verilir.
             Cemaatle kılınması sünnet-i kifâyedir.

             - Her iki veya dört rekâtın sonunda bir miktar oturup dinlenilir (terâvih “dinlenmeler” demektir);
               bu sırada tesbih, salavât ve dua edilir.
             - Teravihi yatsıdan önce kılmak geçerli değildir; vitirden sonra da kılınabilir.
             - Ramazan'da vitir namazı cemaatle kılınabilir.
             """),
        konu("seferilik", "Yolculukta namaz (seferilik)",
             "Seferî kişi dört rekâtlı farzları iki rekât kılar.",
             """
             Hanefî mezhebine göre yaklaşık **90 km** veya daha uzak bir yere gitmek niyetiyle yerleşim yerinden
             ayrılan kişi seferî (yolcu) olur. Gittiği yerde **15 günden az** kalmaya niyet ederse seferîliği sürer.

             - Seferî kişi öğle, ikindi ve yatsının **farzlarını ikişer rekât** kılar (kasr). Sabah ve akşam
               namazlarıyla vitir değişmez.
             - Sünnetler, imkân varsa kılınır; yolculuğun zorluğunda terk edilebilir.
             - Seferî kişi mukim imama uyarsa namazı imamla birlikte dört rekât kılar.
             - Hanefî mezhebinde iki namazı bir vakitte birleştirmek (cem') yalnız hacda Arafat ve
               Müzdelife'de caizdir.

             > **Şâfiî farkı:** Şâfiî mezhebinde seferîlik mesafesi yaklaşık 80 km'dir; yolculukta öğle
             > ile ikindiyi, akşam ile yatsıyı birleştirerek (cem') kılmak caizdir. Diyanet, zorluk
             > durumlarında bu ruhsattan yararlanılabileceğini belirtir.
             """),
        konu("kaza", "Kaza namazı",
             "Vaktinde kılınamayan farz ve vacip namazların sonradan kılınması.",
             """
             Vaktinde kılınamayan farz namazların ve vitrin kaza edilmesi gerekir. Sünnetler kaza edilmez;
             ancak aynı günün öğle vakti çıkmadan kaza edilen sabah namazı sünnetiyle birlikte kılınır.

             - Kaza namazları kerahat vakitleri dışında her zaman kılınabilir.
             - Niyet: “Niyet ettim Allah rızası için kılamadığım ilk (veya son) öğle namazının farzını kaza etmeye.”
             - Altı vakitten az kaza namazı olan kişi (sâhib-i tertîp), önce kazalarını sonra vakit namazını kılar.
             - Çok sayıda kaza namazı olan kişi, kılmaya fırsat buldukça bunları kaza eder; Hanefî âlimleri
               nafile namazlardan önce kazaların kılınmasını tavsiye etmiştir.
             """),
        konu("tilavet_secdesi", "Tilavet secdesi",
             "Secde ayeti okununca veya dinlenince yapılan secde.",
             """
             Kur'an'da 14 secde ayeti vardır. Bu ayetlerden birini okuyan veya duyan kişiye Hanefî
             mezhebine göre bir secde yapmak **vacip** olur.

             ## Nasıl yapılır?
             Abdestli olarak kıbleye dönülür, niyet edilir ve el kaldırmadan “Allâhu ekber” diyerek secdeye
             varılır; üç kez “Sübhâne rabbiye'l-a'lâ” denir; “Allâhu ekber” diyerek kalkılır. Ayakta başlamak
             ve bitirmek müstehaptır. Teşehhüt ve selam yoktur.

             Namazda secde ayeti okunduğunda ya hemen ayrı bir secde yapılır ya da ayetten hemen sonra
             rükû ve secdeye gidilerek bu secde ile birlikte yerine getirilir.

             Uygulamadaki Kur'an okuyucusu secde ayetlerini işaretler.
             """),
        konu("nafile_namazlar", "Nafile namazlar",
             "Teheccüd, kuşluk, evvâbîn, istihâre, tesbih, tahiyyetü'l-mescid, hâcet namazları.",
             """
             - **Teheccüd:** Gece uyuduktan sonra kalkıp kılınan, 2 ile 12 rekât arası nafile namaz.
               Farzlardan sonra en faziletli namazdır (Müslim, Sıyâm 202).
             - **Kuşluk (duhâ):** Güneşin doğup yükselmesinden öğleye yakın vakte kadar kılınan 2–12 rekât namaz.
             - **Evvâbîn:** Akşam namazından sonra kılınan 6 rekât nafile namaz.
             - **Tahiyyetü'l-mescid:** Mescide girildiğinde oturmadan önce kılınan 2 rekât namaz.
             - **İstihâre:** Bir işin hayırlı olup olmadığı konusunda Allah'tan yardım dilemek için kılınan
               2 rekât namaz ve ardından okunan dua (Buhârî, Teheccüd 25). Rüya görmek şart değildir; kalbin
               yöneldiği tarafa göre karar verilir.
             - **Tesbih namazı:** Her rekâtında 75'er, toplam 300 kez “Sübhânallâhi ve'l-hamdü lillâhi ve lâ
               ilâhe illallâhu vallâhu ekber” denilerek kılınan 4 rekâtlık namaz.
             - **Hâcet namazı:** Bir ihtiyacın giderilmesi için kılınan 2 veya 4 rekât namaz.
             - **Abdest ve yolculuk namazları:** Abdestten sonra ve yolculuğa çıkarken iki rekât kılmak müstehaptır.
             """,
             dualar=["istihare"]),
    ],
}

# ---------------------------------------------------------------------------
# 5. ORUÇ
# ---------------------------------------------------------------------------
ORUC = {
    "id": "oruc",
    "ad": "Oruç",
    "ikon": "oruc",
    "aciklama": "Ramazan orucu, niyet, bozan şeyler, kaza ve keffaret, fitre, itikâf",
    "konular": [
        konu("oruc_nedir", "Oruç ve kimlere farz olduğu",
             "İmsaktan iftara kadar yemek, içmek ve cinsel ilişkiden uzak durmak.",
             """
             Oruç, imsak vaktinden (tan yerinin ağarması) güneşin batışına kadar ibadet niyetiyle yemek,
             içmek ve cinsel ilişkiden uzak durmaktır. Ramazan orucu hicretin ikinci yılında farz kılınmıştır
             (Bakara 2/183-185).

             Ramazan orucu akıllı, ergen, sağlıklı ve mukim her Müslümana farzdır.

             ## Oruç tutmayabilecekler
             - **Hastalar:** Oruç hastalığını artıracak veya iyileşmeyi geciktirecekse; sonra kaza ederler.
             - **Yolcular:** Seferî olanlar; sonra kaza ederler. Zorluk yoksa tutmaları daha faziletlidir.
             - **Hamile ve emziren kadınlar:** Kendilerine veya çocuğa zarar gelmesinden korkarlarsa; sonra kaza ederler.
             - **Hayız ve nifas hâlindeki kadınlar:** Tutamazlar; sonra kaza ederler.
             - **Yaşlılar ve iyileşme ümidi olmayan hastalar:** Tutamadıkları her gün için **fidye** verirler
               (bir fakiri bir gün doyuracak miktar; Diyanet her yıl tutarını açıklar).
             """,
             ayetler=["2:183-185"]),
        konu("oruc_niyet", "Niyet, sahur ve iftar",
             "Ramazan orucuna niyet vakti; sahurun ve iftarın sünnetleri.",
             """
             ## Niyet
             Niyet, kalben hangi orucun tutulacağını bilmektir. Ramazan orucu, adak ve nafile oruçlar için
             niyet, akşamdan itibaren **ertesi günün “dahve-i kübrâ” vaktine** (imsak ile akşam arasının
             yarısı; yaklaşık öğleden bir saat önce) kadar yapılabilir. Kaza ve keffaret oruçları için ise
             niyetin imsaktan önce yapılması gerekir.

             Örnek niyet: “Niyet ettim Allah rızası için bugünkü Ramazan orucunu tutmaya.”

             ## Sahur
             Sahur yemeği yemek sünnettir: “Sahur yapın; çünkü sahurda bereket vardır” (Buhârî, Savm 20).
             Sahuru imsak vaktine yakın yapmak müstehaptır.

             ## İftar
             Güneşin battığı kesinleşince iftarı geciktirmemek sünnettir (Buhârî, Savm 45). Hurma veya su
             ile iftar etmek ve iftarda dua etmek tavsiye edilmiştir.
             """,
             dualar=["iftar_duasi"]),
        konu("oruc_bozan", "Orucu bozan ve bozmayan şeyler",
             "Kaza gerektirenler, kaza ve keffaret gerektirenler, bozmayanlar.",
             """
             ## Kaza ve keffaret gerektirenler
             Ramazan orucunu, oruçlu olduğunu bilerek ve geçerli bir mazeret olmadan kasten yemek, içmek
             veya cinsel ilişkide bulunmak. Bu durumda hem o gün kaza edilir hem de **keffaret** gerekir:
             Aralıksız 60 gün oruç tutmak; buna gücü yetmeyen 60 fakiri doyurur.

             ## Yalnız kaza gerektirenler (Hanefî)
             - Yanlışlıkla (abdest alırken boğaza su kaçması gibi) bir şey yutmak
             - Ağız dolusu kasten kusmak
             - İmsak vakti girdiği hâlde girmedi sanarak yemek; güneş batmadığı hâlde battı sanarak iftar etmek
             - Unutarak yedikten sonra orucun bozulduğunu sanıp yemeye devam etmek
             - Yenmeyen bir şeyi (taş, toprak gibi) yutmak
             - Burna ilaç damlatmak, makattan lavman veya fitil kullanmak

             ## Orucu bozmayanlar
             - Unutarak yemek ve içmek (Buhârî, Savm 26; hatırlayınca hemen bırakılır)
             - Kendiliğinden kusmak
             - Diş fırçalamak (macun yutulmamak şartıyla), misvak kullanmak
             - Göze damla, kulağa damla damlatmak (Diyanet'in görüşüne göre), göze sürme çekmek
             - Kan vermek, kan aldırmak; damar dışı iğne yaptırmak
             - Gusülü sabaha bırakmak, ihtilam olmak
             - Yıkanmak, yüzmek (su yutulmamak şartıyla)

             > Diyanet, beslenme amacı taşımayan enjeksiyonların orucu bozmadığını; serum ve besleyici
             > iğnelerin ise bozduğunu belirtir. Tereddüt edilen durumlarda Diyanet'in **ALO 190** hattına danışılabilir.

             ## Mekruhlar
             Bir şeyi tadına bakmak veya çiğnemek, gıybet etmek, kötü söz söylemek, oruçlu iken
             ağzında aşırı su ile oynamak, zayıf düşürecek işlere girişmek.
             """),
        konu("nafile_oruc", "Nafile oruçlar ve tutulması yasak günler",
             "Aşure, Şevval, beyaz günler, pazartesi-perşembe; bayram günleri.",
             """
             ## Sünnet ve müstehap oruçlar
             - **Muharrem ayının 9 ve 10. günleri (Aşure):** Önceki bir yılın günahlarına kefarettir (Müslim, Sıyâm 196).
             - **Şevval ayında altı gün:** Ramazan'dan sonra tutulan altı gün oruç, bütün yılı oruçlu geçirmiş
               gibi sevap kazandırır (Müslim, Sıyâm 204).
             - **Arefe günü** (hacda olmayanlar için).
             - **Her ayın 13, 14 ve 15. günleri** (eyyâm-ı bîz).
             - **Pazartesi ve perşembe günleri.**
             - **Dâvûd orucu:** Bir gün tutup bir gün tutmamak.

             ## Tutulması haram olan günler
             Ramazan Bayramı'nın birinci günü ve Kurban Bayramı'nın dört günü.

             ## Mekruh olanlar
             Yalnız Cuma veya yalnız cumartesi gününü oruçla tahsis etmek, aralıksız (iftarsız) oruç
             tutmak ve kadının kocasının izni olmadan nafile oruç tutması.
             """),
        konu("fitre", "Fitre (sadaka-i fıtır)",
             "Ramazan Bayramı'na yetişen ve nisaba sahip olanların verdiği vacip sadaka.",
             """
             Fitre, temel ihtiyaçlarından ve borcundan fazla nisap miktarı mala sahip olan Müslümanın, kendisi
             ve bakmakla yükümlü olduğu küçük çocukları için verdiği **vacip** bir sadakadır. Ramazan
             Bayramı'nın birinci günü tan yeri ağarınca vacip olur; ancak ihtiyaç sahiplerinin bayram
             hazırlığı yapabilmesi için Ramazan içinde verilmesi daha uygundur.

             - Miktarı, bir kişinin bir günlük temel gıda ihtiyacı kadardır. Diyanet İşleri Başkanlığı her yıl
               asgari fitre miktarını Türk lirası olarak açıklar; imkânı olanların hurma, kuru üzüm gibi
               ölçülerle daha fazla vermesi tavsiye edilir.
             - Fitre, zekât verilebilen kişilere verilir.
             - Fitrede **nisap** şartı aranır; ancak malın üzerinden bir yıl geçmesi gerekmez.
             """),
        konu("itikaf", "İtikâf",
             "Ramazan'ın son on gününde mescitte ibadet için kalmak.",
             """
             İtikâf, ibadet niyetiyle belirli bir süre mescitte kalmaktır. Ramazan'ın son on gününde itikâfa
             girmek **sünnet-i müekkede alel-kifâye**dir; Hz. Peygamber vefatına kadar bunu sürdürmüştür
             (Buhârî, İ'tikâf 1).

             - Erkekler cemaatle namaz kılınan bir mescitte, kadınlar evlerinde namaz için ayırdıkları yerde
               itikâf yapabilir (Hanefî).
             - Mutad itikâf oruçla birlikte yapılır; zorunlu ihtiyaçlar (abdest, gusül, Cuma namazı) dışında
               mescitten çıkılmaz.
             - İtikâfta Kur'an okumak, namaz, zikir, dua ve tefekkür ile vakit geçirilir; Kadir gecesi aranır.
             """),
    ],
}

# ---------------------------------------------------------------------------
# 6. ZEKÂT VE SADAKA
# ---------------------------------------------------------------------------
ZEKAT = {
    "id": "zekat",
    "ad": "Zekât ve Sadaka",
    "ikon": "zekat",
    "aciklama": "Nisap, zekâta tabi mallar ve oranlar, kimlere verilir",
    "konular": [
        konu("zekat_nedir", "Zekât kimlere farzdır?",
             "Nisap miktarı mala sahip olan ve üzerinden bir yıl geçen Müslümana.",
             """
             Zekât, belirli bir zenginliğe sahip olan Müslümanın malının bir kısmını, Kur'an'da bildirilen
             kimselere vermesidir. Kur'an'da çoğu zaman namazla birlikte anılır (Bakara 2/43).

             ## Zekâtın farz olmasının şartları
             1. Müslüman, akıllı ve ergen olmak (Hanefî; Şâfiî'ye göre çocuk ve akıl hastasının malından da
                velisi zekât verir)
             2. Temel ihtiyaçlarından (ev, eşya, binek, geçim) ve borçlarından fazla **nisap** miktarı mala sahip olmak
             3. Malın artıcı nitelikte olması (para, altın, gümüş, ticaret malı, hayvan, ürün)
             4. Nisaba ulaşan mal üzerinden kamerî takvime göre **bir yıl** geçmesi (havliyet)

             ## Nisap
             - **Altın:** 80,18 gram altın (Diyanet'in esas aldığı ölçü). Para, döviz ve ticaret malının
               nisabı da buna göre hesaplanır.
             - **Gümüş:** 561 gram.
             - **Hayvanlar:** Koyun-keçide 40, sığırda 30, devede 5 baş.
             """,
             ayetler=["9:60", "2:267", "9:103"]),
        konu("zekat_oran", "Zekâta tabi mallar ve oranlar",
             "Para, altın, ticaret malı için kırkta bir; toprak ürünlerinde öşür.",
             """
             - **Para, altın, gümüş, döviz, alacaklar:** %2,5 (kırkta bir).
             - **Ticaret malları:** Yıl sonundaki piyasa değeri üzerinden %2,5.
             - **Toprak ürünleri (öşür):** Yağmur veya kaynak suyuyla sulanan üründe onda bir (%10),
               emek ve masrafla sulanan üründe yirmide bir (%5). Öşürde nisap ve yıl şartı Ebû Hanîfe'ye göre aranmaz.
             - **Hayvanlar:** Meraya salınan koyun-keçide 40-120 baş için 1 koyun; sığırda 30 baş için
               1 yaşında bir dana gibi belirlenmiş oranlar.
             - **Kira gelirleri, maaş ve kazançlar:** Biriktirilip nisaba ulaşan ve üzerinden bir yıl geçen
               miktar için %2,5. Diyanet, gelir getiren ev, araba gibi mülklerin net gelirinin de bu şekilde
               zekâta tabi olduğunu belirtir.

             Kişinin oturduğu ev, kullandığı araba, ev eşyası, giyim, iş aletleri ve kitapları zekâta tabi değildir.
             Kadınların takı olarak kullandığı altınların zekâtı konusunda Hanefî mezhebine göre zekât gerekir;
             Şâfiî mezhebine göre ölçülü kullanılan takıya zekât düşmez.
             """),
        konu("zekat_kime", "Zekât kimlere verilir?",
             "Tevbe sûresi 60. ayette bildirilen sekiz sınıf.",
             """
             Zekâtın verileceği yerler Kur'an'da sayılmıştır (Tevbe 9/60):
             1. **Fakirler:** Nisap miktarı malı olmayanlar.
             2. **Miskinler:** Hiçbir şeyi olmayan yoksullar.
             3. **Zekât toplayan görevliler** (âmiller).
             4. **Müellefe-i kulûb:** Kalpleri İslam'a ısındırılmak istenenler.
             5. **Kölelerin özgürlüğüne kavuşturulması.**
             6. **Borçlular:** Borcunu ödeyemeyecek durumda olanlar.
             7. **Fî sebîlillah:** Allah yolunda olanlar (ilim öğrenenler, hayır hizmetleri gibi).
             8. **İbn's-sebîl:** Yolda kalmış yolcular.

             ## Zekât verilemeyenler
             - Anne, baba, dede, nine (usul) ve çocuklar, torunlar (fürû)
             - Eşler birbirine
             - Nisap miktarı mala sahip olan zenginler
             - Hanefî mezhebine göre gayrimüslimler (onlara sadaka verilebilir)

             Kardeşler, amca, dayı, hala, teyze ve bunların çocukları ihtiyaç sahibiyse onlara zekât vermek
             hem zekât hem sıla-i rahim sevabı kazandırır.
             """,
             ayetler=["9:60"]),
        konu("sadaka", "Sadaka ve infak",
             "Farz olan zekât dışında yapılan her türlü iyilik.",
             """
             Sadaka, karşılık beklemeden Allah rızası için yapılan her türlü yardımdır. Hz. Peygamber
             “Her iyilik sadakadır” buyurmuştur (Buhârî, Edeb 33). Güler yüz, yoldan bir taşı kaldırmak,
             güzel söz söylemek de sadakadır.

             - **Sadaka-i câriye:** Ölümden sonra da sevabı devam eden hayırlar: kalıcı bir eser, faydalı
               ilim ve hayırlı evlat (Müslim, Vasiyye 14).
             - Sadakayı gizli vermek daha faziletlidir; gösteriş ve başa kakmak sevabı yok eder (Bakara 2/264).
             - Sadaka belayı defeder, malı eksiltmez; bilakis bereketlendirir (Müslim, Birr 69).
             """,
             ayetler=["2:261-264", "2:274"]),
    ],
}

# ---------------------------------------------------------------------------
# 7. KURBAN, ADAK, AKÎKA
# ---------------------------------------------------------------------------
KURBAN = {
    "id": "kurban",
    "ad": "Kurban ve Adak",
    "ikon": "kurban",
    "aciklama": "Kurbanın hükmü, hayvanlar ve yaşları, kesim vakti, adak, akîka",
    "konular": [
        konu("kurban_hukum", "Kurban kimlere vaciptir?",
             "Hanefî mezhebine göre nisap miktarı mala sahip mukim Müslümanlara.",
             """
             Kurban, Kurban Bayramı günlerinde Allah'a yakınlaşmak niyetiyle belirli şartları taşıyan bir
             hayvanı kesmektir (Kevser 108/2; Hac 22/36-37).

             - **Hanefî mezhebine göre** akıllı, ergen, mukim (yolcu olmayan) ve temel ihtiyaçlarından ile
               borçlarından fazla nisap miktarı mala sahip olan Müslümana **vacip**tir.
             - Malın üzerinden bir yıl geçmesi şart değildir; bayram günlerinde nisaba sahip olmak yeterlidir.
             - **Şâfiî mezhebine göre** kurban müekked sünnettir.
             """,
             ayetler=["108:2", "22:34-37"]),
        konu("kurban_hayvan", "Kurbanlık hayvanlar ve kesim",
             "Hangi hayvanlar, hangi yaşta; kesim vakti ve etin dağıtımı.",
             """
             ## Hayvanlar ve yaşları
             - **Koyun ve keçi:** Bir yaşını doldurmuş olmalı. Altı ayını doldurmuş, bir yaşındakiler kadar
               iri görünen kuzu da kesilebilir. Bir kişi adına kesilir.
             - **Sığır ve manda:** İki yaşını doldurmuş olmalı.
             - **Deve:** Beş yaşını doldurmuş olmalı.
             - Sığır, manda ve deve **yedi kişiye kadar** ortak kesilebilir; ortakların hepsinin ibadet
               niyetiyle katılması gerekir.

             ## Kusurlar
             İki gözü veya bir gözü kör, topallığı belirgin, çok zayıf, kulağının veya kuyruğunun yarıdan
             fazlası kesik, dişlerinin çoğu dökük hayvanlar kurban edilemez.

             ## Kesim vakti
             Bayramın birinci günü bayram namazı kılındıktan sonra başlar, dördüncü günü güneş batmadan önce
             biter (üç gün). En faziletlisi birinci gündür. Geceleyin kesmek mekruhtur.

             ## Kesim ve dağıtım
             Hayvan kıbleye yöneltilir, eziyet etmeden keskin bıçakla, “Bismillâhi Allâhu ekber” denilerek
             kesilir. Mümkünse kişinin kurbanını kendisinin kesmesi veya kesimde hazır bulunması müstehaptır.
             Etin üçte birini yoksullara, üçte birini akraba ve komşulara dağıtmak, üçte birini aile için
             ayırmak tavsiye edilir. Deri ve et kasaba ücret olarak verilemez.
             """),
        konu("adak", "Adak ve akîka",
             "Bir şeyi yerine getirmeyi Allah'a karşı söz vermek; doğum şükrü kurbanı.",
             """
             ## Adak (nezir)
             Adak, kişinin dinen gerekli olmayan bir ibadeti (namaz, oruç, kurban, sadaka) yapmayı Allah'a
             karşı söz vermesidir. “Şu işim olursa bir kurban keseceğim” gibi şarta bağlı adaklar, şart
             gerçekleşince yerine getirilmesi gereken bir borç hâline gelir.

             - Adak kurbanının etinden adakta bulunan kişi, eşi, usul ve fürûu yiyemez; tamamı fakirlere verilir.
             - Günah olan bir şeyi yapmaya adakta bulunulmaz.
             - Yerine getirilemeyecek adak için yemin keffareti gibi keffaret gerekir.

             ## Akîka
             Çocuğun doğumu şükrü olarak kesilen kurbandır; doğumun yedinci günü kesilmesi, çocuğa isim
             verilmesi ve saçlarının ağırlığınca gümüş sadaka verilmesi müstehaptır. Hanefî mezhebine göre
             mübah veya müstehap, Şâfiî mezhebine göre müekked sünnettir.
             """),
        konu("yemin", "Yemin ve keffareti",
             "Bozulan yeminin keffareti; yalan yeminin büyüklüğü.",
             """
             Yemin ancak Allah'ın adı veya sıfatlarıyla yapılır. Gelecekte bir şeyi yapmak veya yapmamak
             üzere edilen yemin bozulursa **keffaret** gerekir (Mâide 5/89):

             1. On fakiri sabah-akşam doyurmak veya giydirmek,
             2. Buna gücü yetmeyen **aralıksız üç gün oruç** tutar.

             Bilerek yalan yere yemin etmek (gamus yemin) büyük günahtır; keffaretle telafi edilmez, tövbe
             ve istiğfar gerekir.
             """,
             ayetler=["5:89"]),
    ],
}

# ---------------------------------------------------------------------------
# 8. HAC VE UMRE
# ---------------------------------------------------------------------------
HAC = {
    "id": "hac",
    "ad": "Hac ve Umre",
    "ikon": "hac",
    "aciklama": "Haccın şartları, farzları, vacipleri, çeşitleri ve umrenin yapılışı",
    "konular": [
        konu("hac_farz", "Hac kimlere farzdır?",
             "Gücü yeten Müslümana ömründe bir defa.",
             """
             Hac, Zilhicce ayının belirli günlerinde Arafat'ta vakfe yapmak ve Kâbe'yi tavaf etmekle yerine
             getirilen bir ibadettir (Âl-i İmrân 3/97). Hicretin dokuzuncu yılında farz kılınmıştır.

             ## Farz olmasının şartları
             Müslüman, akıllı, ergen ve hür olmak; yol ve geçim masraflarına (dönene kadar ailesinin
             ihtiyaçları dahil) gücü yetmek; sağlıklı olmak; yol güvenliğinin bulunması. Kadının yanında
             mahremi veya Diyanet'in belirttiği güvenli bir kafile bulunması.

             ## Haccın farzları
             1. **İhram:** Hac niyetiyle telbiye getirerek ihrama girmek (şart).
             2. **Arafat vakfesi:** Arefe günü zevalden bayram sabahı tan yerinin ağarmasına kadar bir
                süre Arafat'ta bulunmak.
             3. **Ziyaret tavafı:** Bayram günlerinde Kâbe'yi yedi kez tavaf etmek.

             ## Başlıca vacipler
             Müzdelife vakfesi, Safâ ile Merve arasında sa'y, şeytan taşlamak, saçları tıraş ettirmek veya
             kısaltmak, temettu ve kıran haccında kurban kesmek, Mekke dışından gelenler için veda tavafı.
             """,
             dualar=["telbiye"], ayetler=["3:96-97", "2:196-203", "22:27-29"]),
        konu("hac_cesit", "Hac çeşitleri ve yapılışı",
             "İfrad, temettu ve kıran hacları; adım adım hac.",
             """
             ## Hac çeşitleri
             - **İfrad haccı:** Yalnız hac için ihrama girilir.
             - **Temettu haccı:** Hac aylarında önce umre yapılıp ihramdan çıkılır; sonra hac için yeniden
               ihrama girilir. Şükür kurbanı kesmek vaciptir. Türkiye'den gidenlerin çoğu bunu yapar.
             - **Kıran haccı:** Umre ve hac için tek ihramla niyet edilir. Şükür kurbanı vaciptir.

             ## Adım adım (temettu)
             1. Mîkat'ta umre için ihrama girilir; telbiye getirilir.
             2. Mekke'de umre tavafı ve sa'y yapılır; saçlar kısaltılarak ihramdan çıkılır.
             3. Zilhiccenin 8. günü hac için ihrama girilir; Mina'ya geçilir.
             4. 9. gün (arefe) **Arafat vakfesi** yapılır.
             5. Bayram gecesi **Müzdelife**'de vakfe yapılır, taşlar toplanır.
             6. Bayramın 1. günü Akabe cemresine yedi taş atılır, şükür kurbanı kesilir, tıraş olunur
                (ilk tahallül) ve **ziyaret tavafı** ile sa'y yapılır.
             7. Bayramın 2., 3. (ve isteğe bağlı 4.) günleri üç cemreye yedişer taş atılır.
             8. Mekke'den ayrılırken **veda tavafı** yapılır.

             ## İhram yasakları
             Erkeklerin dikişli elbise giymesi ve başını örtmesi, saç-tırnak kesmek, koku sürünmek,
             avlanmak, cinsel ilişki ve tartışma, Harem bölgesinde ağaç kesmek.
             """),
        konu("umre", "Umre nasıl yapılır?",
             "İhram, tavaf, sa'y ve tıraş.",
             """
             Umre, yılın her zamanında yapılabilen, Hanefî mezhebine göre ömürde bir defa yapılması müekked
             sünnet olan bir ibadettir. (Şâfiî mezhebine göre farzdır.)

             1. **İhram:** Mîkat sınırında gusledilir veya abdest alınır, ihram giyilir, iki rekât namaz kılınır;
                “Allah'ım umre yapmak istiyorum, onu bana kolaylaştır ve kabul et” diye niyet edilip telbiye getirilir.
             2. **Tavaf:** Hacerülesved hizasından başlanarak Kâbe sol tarafta kalacak şekilde yedi şavt
                tavaf yapılır; ardından Makâm-ı İbrâhim'in arkasında iki rekât tavaf namazı kılınır.
             3. **Sa'y:** Safâ tepesinden başlanarak Merve'ye dört gidiş, Safâ'ya üç dönüş olmak üzere yedi şavt yapılır.
             4. **Tıraş:** Erkekler saçlarını kazıtır veya kısaltır; kadınlar saçlarının ucundan bir miktar keser.
                Böylece ihramdan çıkılır.
             """,
             dualar=["telbiye"]),
    ],
}

# ---------------------------------------------------------------------------
# 9. GÜNLÜK HAYAT: HELAL-HARAM, AHLAK
# ---------------------------------------------------------------------------
HAYAT = {
    "id": "hayat",
    "ad": "Helal, Haram ve Ahlak",
    "ikon": "hayat",
    "aciklama": "Yiyecek ve içecekler, kazanç, kul hakkı, aile ve toplum ahlakı",
    "konular": [
        konu("yiyecek", "Yiyecek ve içecekler",
             "Haram kılınan yiyecek ve içecekler; kesim ve helal gıda.",
             """
             Temel ilke, temiz ve güzel olan şeylerin helal, pis ve zararlı olanların haram olmasıdır
             (A'râf 7/157).

             ## Haram olanlar
             - Domuz eti ve domuzdan elde edilen ürünler (Bakara 2/173)
             - Leş (usulüne uygun kesilmeden ölen hayvan) ve akıtılmış kan
             - Allah'tan başkası adına kesilen hayvanlar
             - Şarap ve sarhoşluk veren her türlü içki ve uyuşturucu (Mâide 5/90-91)
             - Yırtıcı hayvanlar, pençeli kuşlar, haşereler (Hanefî)

             ## Deniz ürünleri
             Hanefî mezhebine göre denizden yalnızca balık türleri yenir; Şâfiî mezhebine göre denizde
             yaşayan hayvanların hepsi helaldir.

             ## Ehl-i kitabın kestiği
             Ehl-i kitabın (Yahudi ve Hristiyanlar) usulüne uygun kestiği hayvanların eti helaldir (Mâide 5/5).
             Zorunluluk (ölüm tehlikesi) hâlinde haram olan şeyden hayatı kurtaracak kadar yemek caizdir.
             """,
             ayetler=["2:172-173", "5:3", "5:90-91"]),
        konu("kazanc", "Kazanç, faiz ve kul hakkı",
             "Helal kazanç, faiz yasağı, ticarette dürüstlük, kul hakkı.",
             """
             - **Helal kazanç:** Emeğiyle kazanmak övülmüştür: “Hiç kimse kendi elinin emeğinden daha hayırlı
               bir yiyecek yememiştir” (Buhârî, Büyû' 15).
             - **Faiz (ribâ):** Kesin olarak haramdır (Bakara 2/275-279). Borç verilen paraya şart koşulan
               fazlalık faizdir.
             - **Ticarette dürüstlük:** Eksik ölçmek ve tartmak, malın kusurunu gizlemek, karaborsacılık,
               aldatma (gabin ve tağrîr) haramdır.
             - **Rüşvet, hırsızlık, gasp, kumar** haramdır.
             - **Kul hakkı:** Başkasının malına, canına, onuruna verilen zarardır. Allah, kul hakkını hak
               sahibi helal etmedikçe affetmez; tövbenin şartı hakkı sahibine iade etmek veya helallik almaktır.
             """,
             ayetler=["2:275-279", "83:1-3", "4:29"]),
        konu("ahlak", "Dil ve toplum ahlakı",
             "Yalan, gıybet, iftira, kibir; güzel ahlakın önemi.",
             """
             Hz. Peygamber “Ben güzel ahlakı tamamlamak için gönderildim” buyurmuştur (Muvatta', Hüsnü'l-hulk 8).

             ## Kaçınılması gereken davranışlar
             - **Yalan** ve **iftira**
             - **Gıybet:** Bir kimsenin arkasından hoşlanmayacağı şekilde konuşmak (Hucurât 49/12)
             - **Koğuculuk** (söz taşımak), **alay etmek**, **lakap takmak** (Hucurât 49/11)
             - **Su-i zan** ve **tecessüs** (kusur araştırmak)
             - **Kibir, haset, kin**
             - **İsraf** ve **cimrilik**

             ## Teşvik edilen davranışlar
             Doğruluk, emanete riayet, sözünde durmak, merhamet, tevazu, sabır, şükür, affetmek, anne-babaya
             iyilik, akrabayı ziyaret (sıla-i rahim), komşu hakkını gözetmek, selamı yaymak, hastayı ziyaret etmek.
             """,
             ayetler=["49:11-12", "17:23-24", "31:18-19"]),
        konu("aile", "Aile hayatı",
             "Nikâh, eşlerin hakları, anne-baba ve çocuk hakları.",
             """
             - **Nikâh:** İslam'da evlilik bir sözleşme ve ibadettir. Taraflar arasında rıza, iki şahit ve
               mehir gerekir. Türkiye'de dinî nikâhtan önce resmî nikâhın kıyılması, kadının ve çocukların
               haklarının korunması için Diyanet tarafından da tavsiye edilir.
             - **Eşlerin hakları:** Eşler birbirine iyilikle davranmak, sadakat, saygı ve sevgi göstermekle
               yükümlüdür (Nisâ 4/19; Rûm 30/21). Evin geçimi kocanın sorumluluğundadır.
             - **Anne-baba hakkı:** Allah'a ibadetten sonra en çok vurgulanan haktır (İsrâ 17/23-24).
             - **Çocuk hakkı:** Güzel bir isim, iyi bir eğitim ve terbiye, helal rızık ve sevgi.
             - **Boşanma:** Mübah olmakla birlikte Allah katında helallerin en hoş görülmeyenidir (Ebû Dâvûd, Talâk 3).
             """,
             ayetler=["30:21", "4:19", "17:23-24"]),
        konu("tovbe", "Tövbe ve istiğfar",
             "Günahtan dönüş; tövbenin şartları.",
             """
             Tövbe, işlenen günahtan pişmanlık duyup Allah'a yönelmektir. Allah, samimi tövbeleri kabul eder
             (Zümer 39/53).

             ## Tövbenin şartları
             1. Günahı hemen bırakmak
             2. İşlenen günahtan pişmanlık duymak
             3. Bir daha yapmamaya kesin karar vermek
             4. Kul hakkı varsa sahibine ödemek veya helallik almak
             5. Kaçırılan farz ibadetleri kaza etmek

             Hz. Peygamber günde yetmişten fazla istiğfar ettiğini bildirmiştir (Buhârî, Daavât 3).
             Seyyidü'l-istiğfâr duası, istiğfarın en faziletlisidir.
             """,
             dualar=["seyyidul_istigfar"], ayetler=["39:53", "66:8"]),
    ],
}

# ---------------------------------------------------------------------------
# 10. ÖLÜM VE CENAZE
# ---------------------------------------------------------------------------
CENAZE = {
    "id": "cenaze",
    "ad": "Ölüm ve Cenaze",
    "ikon": "cenaze",
    "aciklama": "Ölüm döşeğindeki kişiye yapılacaklar, gasil, kefen, namaz, defin, taziye",
    "konular": [
        konu("olum", "Ölüm döşeğinde ve vefatın ardından",
             "Telkin, vefat eden kişiye yapılacak ilk işler.",
             """
             - Ölüm döşeğindeki kişinin yanında kelime-i şehadet getirilerek ona hatırlatılır (telkin);
               ısrar edilmez (Müslim, Cenâiz 1).
             - Yâsîn sûresi okunması tavsiye edilmiştir.
             - Vefat edince gözleri kapatılır, çenesi bağlanır, elleri yanlarına uzatılır, üzeri örtülür.
               Yakınlarına haber verilir, borçları varsa ödenmesi için hazırlık yapılır.
             - Cenaze hizmetlerinde acele etmek sünnettir.
             - Musibet anında “İnnâ lillâhi ve innâ ileyhi râciûn” denir (Bakara 2/156).
             """,
             dualar=["musibet"], ayetler=["2:155-157"]),
        konu("gasil", "Cenazenin yıkanması ve kefenlenmesi",
             "Gasil, kefen ve cenazenin taşınması.",
             """
             ## Yıkama (gasil)
             Cenazeyi yıkamak farz-ı kifâyedir. Erkeği erkekler, kadını kadınlar yıkar; eşler birbirini
             yıkayabilir (Hanefî'ye göre kadın kocasını yıkayabilir). Avret yeri örtülür, önce abdest
             aldırılır (ağza ve buruna su verilmeden), sonra sağ ve sol tarafı ılık suyla üçer kez yıkanır.

             ## Kefen
             - **Erkek için sünnet kefen:** Gömlek, izar ve lifâfe (üç parça).
             - **Kadın için sünnet kefen:** Bunlara ek olarak başörtüsü ve göğüs bezi (beş parça).

             ## Cenaze namazı ve defin
             Cenaze namazı kılınır; cenaze omuzlarda taşınarak kabre götürülür. Kabre kıble tarafından
             konulup sağ yanı üzerine kıbleye çevrilir, “Bismillâhi ve alâ milleti rasûlillâh” denir.
             Defnin ardından bir süre kabrin başında durup ölü için dua ve istiğfar etmek sünnettir
             (Ebû Dâvûd, Cenâiz 69).
             """,
             ara="namaz_rehberi"),
        konu("taziye", "Taziye ve kabir ziyareti",
             "Ölü sahiplerini teselli etmek, kabir ziyareti âdâbı.",
             """
             - **Taziye:** Ölü sahiplerine sabır tavsiye edip onları teselli etmek sünnettir. Üç günden sonra
               taziye mekruh görülmüştür (uzakta olanlar hariç). Ölü evine yemek götürmek sünnettir;
               ölü evinin taziyecilere ziyafet vermesi ise uygun görülmemiştir.
             - **Yas:** Ağıt yakmak, üst baş yırtmak, yüksek sesle feryat etmek yasaklanmıştır; gözyaşı
               dökmek ise rahmettir (Buhârî, Cenâiz 32).
             - **Kabir ziyareti:** Ölümü hatırlatması ve ölülere dua edilmesi için sünnettir. Kabristana
               girerken selam verilir, Kur'an okunup dua edilir. Kabirlerden medet ummak, kabirlere bez
               bağlamak gibi davranışlar dinde yeri olmayan uygulamalardır.
             """,
             dualar=["kabir_ziyaret", "olu_icin"]),
    ],
}

BOLUMLER = [IMAN, ISLAM, TEMIZLIK, NAMAZ, ORUC, ZEKAT, KURBAN, HAC, HAYAT, CENAZE]

# ---------------------------------------------------------------------------
# NAMAZ REHBERİ: namazda ve ilmihalde geçen dualar (dualar.json'da olmayanlar)
# ---------------------------------------------------------------------------
def dua(id, baslik, arapca, okunus, meal, kaynak, **ek):
    d = {"id": id, "baslik": baslik, "arapca": arapca, "okunus": okunus, "meal": meal, "kaynak": kaynak}
    d.update(ek)
    return d


NAMAZ_DUALARI = [
    dua("tekbir", "Tekbir", "اللَّهُ أَكْبَرُ", "Allâhu ekber.", "Allah en büyüktür.",
        "Namazın başlangıcı ve her intikal (geçiş) tekbiri."),
    dua("euzu_besmele", "Eûzü – Besmele",
        "أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ ۝ بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
        "Eûzü billâhi mine'ş-şeytâni'r-racîm. Bismillâhirrahmânirrahîm.",
        "Kovulmuş şeytandan Allah'a sığınırım. Rahmân ve Rahîm olan Allah'ın adıyla.",
        "Nahl 16/98; Fâtiha 1/1"),
    dua("besmele", "Besmele", "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ", "Bismillâhirrahmânirrahîm.",
        "Rahmân ve Rahîm olan Allah'ın adıyla.", "Fâtiha 1/1"),
    {"id": "zamm_kevser", "baslik": "Kevser Sûresi (zamm-ı sure örneği)", "ref": "108:1-3",
     "kaynak": "Fâtiha'dan sonra okunabilecek kısa surelerden"},
    {"id": "zamm_ihlas", "baslik": "İhlâs Sûresi (zamm-ı sure örneği)", "ref": "112:1-4",
     "kaynak": "Fâtiha'dan sonra okunabilecek kısa surelerden"},
    {"id": "zamm_asr", "baslik": "Asr Sûresi (zamm-ı sure örneği)", "ref": "103:1-3",
     "kaynak": "Fâtiha'dan sonra okunabilecek kısa surelerden"},
    {"id": "zamm_nasr", "baslik": "Nasr Sûresi (zamm-ı sure örneği)", "ref": "110:1-3",
     "kaynak": "Fâtiha'dan sonra okunabilecek kısa surelerden"},
    dua("ruku_tesbih", "Rükû tesbihi", "سُبْحَانَ رَبِّيَ الْعَظِيمِ", "Sübhâne rabbiye'l-azîm.",
        "Yüce Rabbimi her türlü noksanlıktan tenzih ederim.", "Müslim, Müsâfirîn 203", adet=3),
    dua("kavme", "Rükûdan doğrulurken",
        "سَمِعَ اللَّهُ لِمَنْ حَمِدَهُ ۝ رَبَّنَا لَكَ الْحَمْدُ",
        "Semiallâhü li men hamideh. Rabbenâ leke'l-hamd.",
        "Allah kendisine hamd edeni işitir. Rabbimiz, hamd yalnız sana mahsustur.",
        "Buhârî, Ezân 74; Müslim, Salât 71"),
    dua("secde_tesbih", "Secde tesbihi", "سُبْحَانَ رَبِّيَ الْأَعْلَى", "Sübhâne rabbiye'l-a'lâ.",
        "En yüce olan Rabbimi her türlü noksanlıktan tenzih ederim.", "Müslim, Müsâfirîn 203", adet=3),
    dua("selam", "Selam", "السَّلَامُ عَلَيْكُمْ وَرَحْمَةُ اللَّهِ", "Esselâmü aleyküm ve rahmetullâh.",
        "Allah'ın selamı ve rahmeti üzerinize olsun.",
        "Önce sağa, sonra sola verilir (Ebû Dâvûd, Salât 184)."),
    dua("amentu", "Âmentü",
        "آمَنْتُ بِاللَّهِ وَمَلَائِكَتِهِ وَكُتُبِهِ وَرُسُلِهِ وَالْيَوْمِ الْآخِرِ وَبِالْقَدَرِ خَيْرِهِ وَشَرِّهِ مِنَ اللَّهِ تَعَالَى وَالْبَعْثُ بَعْدَ الْمَوْتِ حَقٌّ أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",
        "Âmentü billâhi ve melâiketihî ve kütübihî ve rusülihî ve'l-yevmi'l-âhiri ve bi'l-kaderi hayrihî ve "
        "şerrihî minallâhi teâlâ ve'l-ba'sü ba'de'l-mevti hakkun. Eşhedü en lâ ilâhe illallâh ve eşhedü enne "
        "Muhammeden abdühû ve rasûlüh.",
        "Allah'a, meleklerine, kitaplarına, peygamberlerine, ahiret gününe, hayır ve şerrin Allah'tan olduğuna "
        "inandım. Öldükten sonra dirilmek haktır. Şahitlik ederim ki Allah'tan başka ilah yoktur ve yine "
        "şahitlik ederim ki Muhammed O'nun kulu ve elçisidir.",
        "İman esaslarını özetleyen geleneksel metin (Bakara 2/285; Müslim, Îmân 1)."),
    dua("kelime_sehadet", "Kelime-i Şehadet",
        "أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ",
        "Eşhedü en lâ ilâhe illallâh ve eşhedü enne Muhammeden abdühû ve rasûlüh.",
        "Şahitlik ederim ki Allah'tan başka ilah yoktur; yine şahitlik ederim ki Muhammed O'nun kulu ve elçisidir.",
        "Buhârî, Îmân 1; Müslim, Îmân 19"),
    dua("abdest_sonrasi", "Abdestten sonra",
        "أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ وَأَشْهَدُ أَنَّ مُحَمَّدًا عَبْدُهُ وَرَسُولُهُ ۝ اللَّهُمَّ اجْعَلْنِي مِنَ التَّوَّابِينَ وَاجْعَلْنِي مِنَ الْمُتَطَهِّرِينَ",
        "Eşhedü en lâ ilâhe illallâhu vahdehû lâ şerîke leh ve eşhedü enne Muhammeden abdühû ve rasûlüh. "
        "Allâhümme'c'alnî mine't-tevvâbîne vec'alnî mine'l-mütetahhirîn.",
        "Şahitlik ederim ki Allah'tan başka ilah yoktur; O tektir, ortağı yoktur. Şahitlik ederim ki Muhammed "
        "O'nun kulu ve elçisidir. Allah'ım! Beni tövbe edenlerden ve temizlenenlerden eyle.",
        "Müslim, Tahâret 17; ikinci cümle Tirmizî, Tahâret 41",
        fazilet="Abdestini güzelce alıp bu şahitliği getiren kişiye cennetin sekiz kapısının açılacağı bildirilmiştir (Müslim, Tahâret 17)."),
    dua("ezan", "Ezan",
        "اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ ۝ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ ۝ أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ ۝ أَشْهَدُ أَنْ لَا إِلَٰهَ إِلَّا اللَّهُ ۝ أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ ۝ أَشْهَدُ أَنَّ مُحَمَّدًا رَسُولُ اللَّهِ ۝ حَيَّ عَلَى الصَّلَاةِ ۝ حَيَّ عَلَى الصَّلَاةِ ۝ حَيَّ عَلَى الْفَلَاحِ ۝ حَيَّ عَلَى الْفَلَاحِ ۝ اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ ۝ لَا إِلَٰهَ إِلَّا اللَّهُ",
        "Allâhu ekber, Allâhu ekber (2 kez). Eşhedü en lâ ilâhe illallâh (2 kez). Eşhedü enne Muhammeden "
        "rasûlullâh (2 kez). Hayye ale's-salâh (2 kez). Hayye ale'l-felâh (2 kez). Allâhu ekber, Allâhu ekber. "
        "Lâ ilâhe illallâh.",
        "Allah en büyüktür. Şahitlik ederim ki Allah'tan başka ilah yoktur. Şahitlik ederim ki Muhammed "
        "Allah'ın elçisidir. Haydi namaza! Haydi kurtuluşa! Allah en büyüktür. Allah'tan başka ilah yoktur.",
        "Ebû Dâvûd, Salât 28; Tirmizî, Salât 25",
        **{"not": "Sabah ezanında “Hayye ale'l-felâh”tan sonra iki kez “es-Salâtü hayrun mine'n-nevm” "
                  "(Namaz uykudan hayırlıdır) eklenir. Ezanı duyan kişi müezzinin söylediklerini tekrar eder; "
                  "“Hayye ale's-salâh” ve “Hayye ale'l-felâh” denildiğinde “Lâ havle velâ kuvvete illâ billâh” der "
                  "(Müslim, Salât 12)."}),
    dua("ezan_duasi", "Ezan duası",
        "اللَّهُمَّ رَبَّ هَٰذِهِ الدَّعْوَةِ التَّامَّةِ وَالصَّلَاةِ الْقَائِمَةِ آتِ مُحَمَّدًا الْوَسِيلَةَ وَالْفَضِيلَةَ وَابْعَثْهُ مَقَامًا مَحْمُودًا الَّذِي وَعَدْتَهُ",
        "Allâhümme rabbe hâzihi'd-da'veti't-tâmmeti ve's-salâti'l-kâimeti âti Muhammedeni'l-vesîlete "
        "ve'l-fadîlete veb'ashü makâmen mahmûdenillezî veadteh.",
        "Allah'ım! Ey bu eksiksiz davetin ve kılınmak üzere olan namazın Rabbi! Muhammed'e vesîleyi ve "
        "fazileti ver; onu vaad ettiğin Makâm-ı Mahmûd'a ulaştır.",
        "Buhârî, Ezân 8",
        fazilet="Ezanı duyduktan sonra bu duayı okuyana kıyamet günü Peygamberimizin şefaatinin vacip olacağı bildirilmiştir (Buhârî, Ezân 8)."),
    dua("tesrik_tekbiri", "Teşrik tekbiri",
        "اللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ لَا إِلَٰهَ إِلَّا اللَّهُ وَاللَّهُ أَكْبَرُ اللَّهُ أَكْبَرُ وَلِلَّهِ الْحَمْدُ",
        "Allâhu ekber, Allâhu ekber. Lâ ilâhe illallâhu vallâhu ekber. Allâhu ekber ve lillâhi'l-hamd.",
        "Allah en büyüktür, Allah en büyüktür. Allah'tan başka ilah yoktur ve Allah en büyüktür. "
        "Allah en büyüktür; hamd Allah'a mahsustur.",
        "Kurban Bayramı arefesinin sabahından bayramın dördüncü günü ikindisine kadar farzlardan sonra okunur."),
    dua("cenaze_duasi", "Cenaze namazı duası",
        "اللَّهُمَّ اغْفِرْ لِحَيِّنَا وَمَيِّتِنَا وَشَاهِدِنَا وَغَائِبِنَا وَصَغِيرِنَا وَكَبِيرِنَا وَذَكَرِنَا وَأُنْثَانَا ۝ اللَّهُمَّ مَنْ أَحْيَيْتَهُ مِنَّا فَأَحْيِهِ عَلَى الْإِسْلَامِ وَمَنْ تَوَفَّيْتَهُ مِنَّا فَتَوَفَّهُ عَلَى الْإِيمَانِ",
        "Allâhümme'ğfir li hayyinâ ve meyyitinâ ve şâhidinâ ve ğâibinâ ve sağîrinâ ve kebîrinâ ve zekerinâ "
        "ve ünsânâ. Allâhümme men ahyeytehû minnâ fe ahyihî ale'l-İslâm, ve men teveffeytehû minnâ fe "
        "teveffehû ale'l-îmân.",
        "Allah'ım! Dirimizi ve ölümüzü, burada bulunanımızı ve bulunmayanımızı, küçüğümüzü ve büyüğümüzü, "
        "erkeğimizi ve kadınımızı bağışla. Allah'ım! Aramızdan yaşattığını İslam üzere yaşat, canını "
        "aldığının canını iman üzere al.",
        "Tirmizî, Cenâiz 38; Ebû Dâvûd, Cenâiz 56"),
    dua("iftar_duasi", "İftar duası",
        "اللَّهُمَّ لَكَ صُمْتُ وَعَلَى رِزْقِكَ أَفْطَرْتُ ۝ ذَهَبَ الظَّمَأُ وَابْتَلَّتِ الْعُرُوقُ وَثَبَتَ الْأَجْرُ إِنْ شَاءَ اللَّهُ",
        "Allâhümme leke sumtü ve alâ rızkıke eftartü. Zehebe'z-zameü vebtelleti'l-urûku ve sebete'l-ecru inşâallâh.",
        "Allah'ım! Senin için oruç tuttum ve senin rızkınla orucumu açtım. Susuzluk gitti, damarlar ıslandı; "
        "Allah dilerse sevap da kesinleşti.",
        "Ebû Dâvûd, Savm 22 (ilk cümle mürsel rivayettir)"),
    dua("telbiye", "Telbiye",
        "لَبَّيْكَ اللَّهُمَّ لَبَّيْكَ ۝ لَبَّيْكَ لَا شَرِيكَ لَكَ لَبَّيْكَ ۝ إِنَّ الْحَمْدَ وَالنِّعْمَةَ لَكَ وَالْمُلْكَ ۝ لَا شَرِيكَ لَكَ",
        "Lebbeyk Allâhümme lebbeyk, lebbeyke lâ şerîke leke lebbeyk, inne'l-hamde ve'n-ni'mete leke ve'l-mülk, lâ şerîke lek.",
        "Buyur Allah'ım, buyur! Emrindeyim, ortağın yoktur, emrindeyim. Hamd sana, nimet senin, mülk de "
        "senindir. Ortağın yoktur.",
        "Buhârî, Hac 26; Müslim, Hac 19"),
]

# Namaz rehberi. Rekâtların adımları uygulamada bu tanımlardan üretilir.
# tur: farz | vacip (vitir) | sunnet_muekked | sunnet_gayrimuekked
def niyet(vakit, kisim):
    return f"Niyet ettim Allah rızası için bugünkü {vakit} namazının {kisim} kılmaya."


VAKITLER = [
    {"id": "sabah", "ad": "Sabah Namazı", "aciklama": "İmsaktan güneşin doğuşuna kadar kılınır. 2 sünnet + 2 farz.",
     "namazlar": [
         {"id": "sabah_sunnet", "ad": "Sünnet", "rekat": 2, "tur": "sunnet_muekked", "niyet": niyet("sabah", "sünnetini")},
         {"id": "sabah_farz", "ad": "Farz", "rekat": 2, "tur": "farz", "cehri": True, "niyet": niyet("sabah", "farzını")},
     ]},
    {"id": "ogle", "ad": "Öğle Namazı", "aciklama": "4 ilk sünnet + 4 farz + 2 son sünnet.",
     "namazlar": [
         {"id": "ogle_ilk_sunnet", "ad": "İlk sünnet", "rekat": 4, "tur": "sunnet_muekked", "niyet": niyet("öğle", "ilk sünnetini")},
         {"id": "ogle_farz", "ad": "Farz", "rekat": 4, "tur": "farz", "niyet": niyet("öğle", "farzını")},
         {"id": "ogle_son_sunnet", "ad": "Son sünnet", "rekat": 2, "tur": "sunnet_muekked", "niyet": niyet("öğle", "son sünnetini")},
     ]},
    {"id": "ikindi", "ad": "İkindi Namazı", "aciklama": "4 sünnet (gayr-i müekked) + 4 farz.",
     "namazlar": [
         {"id": "ikindi_sunnet", "ad": "Sünnet", "rekat": 4, "tur": "sunnet_gayrimuekked", "niyet": niyet("ikindi", "sünnetini")},
         {"id": "ikindi_farz", "ad": "Farz", "rekat": 4, "tur": "farz", "niyet": niyet("ikindi", "farzını")},
     ]},
    {"id": "aksam", "ad": "Akşam Namazı", "aciklama": "3 farz + 2 sünnet.",
     "namazlar": [
         {"id": "aksam_farz", "ad": "Farz", "rekat": 3, "tur": "farz", "cehri": True, "niyet": niyet("akşam", "farzını")},
         {"id": "aksam_sunnet", "ad": "Sünnet", "rekat": 2, "tur": "sunnet_muekked", "niyet": niyet("akşam", "sünnetini")},
     ]},
    {"id": "yatsi", "ad": "Yatsı Namazı", "aciklama": "4 ilk sünnet (gayr-i müekked) + 4 farz + 2 son sünnet + 3 vitir.",
     "namazlar": [
         {"id": "yatsi_ilk_sunnet", "ad": "İlk sünnet", "rekat": 4, "tur": "sunnet_gayrimuekked", "niyet": niyet("yatsı", "ilk sünnetini")},
         {"id": "yatsi_farz", "ad": "Farz", "rekat": 4, "tur": "farz", "cehri": True, "niyet": niyet("yatsı", "farzını")},
         {"id": "yatsi_son_sunnet", "ad": "Son sünnet", "rekat": 2, "tur": "sunnet_muekked", "niyet": niyet("yatsı", "son sünnetini")},
         {"id": "vitir", "ad": "Vitir", "rekat": 3, "tur": "vacip", "niyet": "Niyet ettim Allah rızası için vitir namazını kılmaya."},
     ]},
    {"id": "cuma", "ad": "Cuma Namazı", "aciklama": "4 ilk sünnet + hutbe + 2 farz (cemaatle) + 4 son sünnet.",
     "namazlar": [
         {"id": "cuma_ilk_sunnet", "ad": "İlk sünnet", "rekat": 4, "tur": "sunnet_muekked", "niyet": "Niyet ettim Allah rızası için Cuma namazının ilk sünnetini kılmaya."},
         {"id": "cuma_farz", "ad": "Farz (cemaatle)", "rekat": 2, "tur": "farz", "cehri": True, "cemaat": True,
          "niyet": "Niyet ettim Allah rızası için Cuma namazının farzını kılmaya, uydum hazır olan imama."},
         {"id": "cuma_son_sunnet", "ad": "Son sünnet", "rekat": 4, "tur": "sunnet_muekked", "niyet": "Niyet ettim Allah rızası için Cuma namazının son sünnetini kılmaya."},
     ]},
]

OZEL_NAMAZLAR = [
    {"id": "bayram", "ad": "Bayram Namazı", "aciklama": "İki rekât, cemaatle; her rekâtta üçer zevâid tekbiri.",
     "adimlar": [
         {"durus": "kiyam", "baslik": "Niyet", "metin": "Niyet ettim Allah rızası için bayram namazını kılmaya, uydum hazır olan imama."},
         {"durus": "tekbir", "baslik": "İftitah tekbiri", "metin": "İmamla birlikte “Allâhu ekber” denilerek eller kaldırılır ve bağlanır.", "dualar": ["tekbir"]},
         {"durus": "kiyam", "baslik": "Sübhâneke", "metin": "Sübhâneke okunur.", "dualar": ["subhaneke"]},
         {"durus": "tekbir", "baslik": "Üç zevâid tekbiri", "metin": "İmamla birlikte üç kez “Allâhu ekber” denir. İlk ikisinde eller kulaklara kaldırılıp yanlara salınır; üçüncüde eller bağlanır."},
         {"durus": "kiyam", "baslik": "Kıraat", "metin": "İmam Fâtiha ve bir sure okur; cemaat sessizce dinler."},
         {"durus": "ruku", "baslik": "Rükû", "metin": "Rükûda üç kez tesbih edilir.", "dualar": ["ruku_tesbih"]},
         {"durus": "kavme", "baslik": "Doğrulma", "dualar": ["kavme"]},
         {"durus": "secde", "baslik": "İki secde", "metin": "Secdelerde üçer kez tesbih edilir; aralarında kısa oturulur.", "dualar": ["secde_tesbih"]},
         {"durus": "kiyam", "baslik": "İkinci rekât: kıraat", "metin": "İkinci rekâta kalkılır; imam Fâtiha ve bir sure okur."},
         {"durus": "tekbir", "baslik": "Üç zevâid tekbiri", "metin": "Rükûdan önce imamla birlikte üç kez “Allâhu ekber” denir; üçünde de eller kaldırılıp yanlara salınır. Dördüncü tekbirle eller kaldırılmadan rükûya gidilir."},
         {"durus": "ruku", "baslik": "Rükû", "dualar": ["ruku_tesbih"]},
         {"durus": "kavme", "baslik": "Doğrulma", "dualar": ["kavme"]},
         {"durus": "secde", "baslik": "İki secde", "dualar": ["secde_tesbih"]},
         {"durus": "kade", "baslik": "Son oturuş", "metin": "Ettehiyyâtü, salavâtlar ve dualar okunur.", "dualar": ["ettehiyyatu", "salli_barik", "rabbena_atina", "rabbenagfirli"]},
         {"durus": "selam", "baslik": "Selam", "metin": "Sağa ve sola selam verilir. Ardından imam hutbe okur; dinlemek sünnettir.", "dualar": ["selam"]},
     ]},
    {"id": "cenaze", "ad": "Cenaze Namazı", "aciklama": "Ayakta dört tekbirle kılınır; rükû, secde ve oturuş yoktur.",
     "adimlar": [
         {"durus": "kiyam", "baslik": "Niyet", "metin": "Niyet ettim Allah rızası için şu cenaze namazını kılmaya, uydum hazır olan imama."},
         {"durus": "tekbir", "baslik": "Birinci tekbir", "metin": "Eller kaldırılıp bağlanır. Sübhâneke “ve celle senâük” ilavesiyle okunur.", "dualar": ["subhaneke"]},
         {"durus": "kiyam", "baslik": "İkinci tekbir", "metin": "Eller kaldırılmadan “Allâhu ekber” denir; Allâhümme salli ve Allâhümme bârik okunur.", "dualar": ["salli_barik"]},
         {"durus": "kiyam", "baslik": "Üçüncü tekbir", "metin": "Eller kaldırılmadan “Allâhu ekber” denir; cenaze duası okunur. Bilmeyen Fâtiha'yı dua niyetiyle okuyabilir.", "dualar": ["cenaze_duasi"]},
         {"durus": "kiyam", "baslik": "Dördüncü tekbir", "metin": "Eller kaldırılmadan “Allâhu ekber” denir."},
         {"durus": "selam", "baslik": "Selam", "metin": "Önce sağa, sonra sola selam verilir.", "dualar": ["selam"]},
     ]},
]

# ---------------------------------------------------------------------------
# SIK SORULAN SORULAR (çevrimdışı)
# ---------------------------------------------------------------------------
def sss(soru, cevap, anahtar, konu=None):
    d = {"s": soru, "c": md(cevap), "k": anahtar}
    if konu:
        d["konu"] = konu
    return d


SSS = [
    sss("Abdestli iken kadına (veya erkeğe) dokunmak abdesti bozar mı?",
        "Hanefî mezhebine göre bozmaz. Şâfiî mezhebine göre akraba olmayan karşı cinsin tenine doğrudan "
        "dokunmak abdesti bozar.", ["abdest", "dokunmak", "kadın", "bozar"], "abdest_bozan"),
    sss("Vücudumdan kan çıkarsa abdestim bozulur mu?",
        "Hanefî mezhebine göre kan çıkıp yarasının etrafına akarsa abdest bozulur; sadece görünüp akmazsa "
        "bozulmaz. Şâfiî mezhebine göre kan çıkması abdesti bozmaz.", ["kan", "abdest", "yara"], "abdest_bozan"),
    sss("Ojeli veya kalıcı makyajlı tırnakla abdest olur mu?",
        "Suyun tırnağa ulaşmasına engel olan oje ile alınan abdest ve gusül geçerli değildir; abdest almadan "
        "önce çıkarılması gerekir. Kına ise su geçirmeyen bir tabaka oluşturmadığı için engel değildir.",
        ["oje", "tırnak", "makyaj", "abdest"], "abdest_farz"),
    sss("Çorap üzerine mesh edilebilir mi?",
        "Normal ince çoraplar üzerine mesh caiz değildir. Ayağı örten, su geçirmeyen ve onunla bir süre "
        "yürünebilecek kalınlıktaki mest veya çorapların üzerine mesh edilebilir.", ["çorap", "mesh", "mest"], "mest"),
    sss("Abdest alırken konuşmak abdesti bozar mı?",
        "Bozmaz; ancak gereksiz konuşmamak abdestin âdâbındandır.", ["konuşmak", "abdest"], "abdest_farz"),
    sss("Namazda kaç rekât kıldığımı unuttum, ne yapmalıyım?",
        "İlk defa şüpheye düşen kişi namazı yeniden kılar. Sık sık şüpheye düşen kişi ise galip zannına göre "
        "hareket eder; galip zannı yoksa az olan rekât sayısını esas alır ve her rekâtın sonunda oturur. "
        "Sonunda sehiv secdesi yapar.", ["rekât", "unuttum", "şüphe", "sehiv"], "sehiv"),
    sss("İlk oturuşu unutup kalktım, ne yapmalıyım?",
        "Tam olarak ayağa kalkmadıysanız geri oturursunuz. Ayağa kalktıysanız oturuşa dönmez, namaza devam "
        "eder ve sonunda sehiv secdesi yaparsınız.", ["ilk oturuş", "unuttum", "kalktım", "sehiv"], "sehiv"),
    sss("Namazı oturarak kılabilir miyim?",
        "Ayakta durmaya gücü yetmeyen veya ayakta durmakla hastalığı artacak olan kişi farz namazları oturarak "
        "kılar; rükû ve secdeyi yapamıyorsa işaretle yapar. Nafile namazları sağlıklı kişi de oturarak "
        "kılabilir, ancak sevabı yarıdır.", ["oturarak", "sandalye", "hasta", "namaz"], "namaz_onemi"),
    sss("Kaza namazı nasıl kılınır?",
        "Kaza namazı, vakit namazı gibi kılınır; yalnız niyet farklıdır: “Niyet ettim Allah rızası için "
        "kılamadığım ilk (veya son) öğle namazının farzını kaza etmeye.” Sadece farzlar ve vitir kaza edilir.",
        ["kaza", "namaz", "niyet"], "kaza"),
    sss("Vitir namazı vacip mi, sünnet mi?",
        "Hanefî mezhebine göre vitir namazı vaciptir ve kaza edilir. Şâfiî mezhebine göre müekked sünnettir; "
        "bir, üç veya daha fazla tek rekât olarak kılınabilir.", ["vitir", "vacip"], "namaz_vacipleri"),
    sss("Cuma namazı kadınlara farz mı?",
        "Cuma namazı kadınlara farz değildir; kadınlar o günün öğle namazını kılar. Camiye gidip Cuma namazını "
        "kılarlarsa geçerlidir ve öğle namazı yerine geçer.", ["cuma", "kadın"], "cuma"),
    sss("Yolculukta namazlar nasıl kılınır?",
        "Hanefî mezhebine göre yaklaşık 90 km ve üzeri yolculuğa çıkan kişi öğle, ikindi ve yatsının farzlarını "
        "iki rekât kılar. Sabah, akşam ve vitir değişmez. Gidilen yerde 15 günden az kalınacaksa seferîlik sürer.",
        ["yolculuk", "seferi", "sefer", "kısaltma"], "seferilik"),
    sss("Namaz kılarken üzerime necaset bulaştığını fark ettim, ne yapmalıyım?",
        "Necaset, galîz türden ve avuç içi genişliğinden fazla ise namaz geçerli değildir; temizlenip namaz "
        "yeniden kılınır. Daha azı namaza engel olmasa da temizlenmesi gerekir.", ["necaset", "pislik", "elbise"], "taharet"),
    sss("Sabah namazına kalkamadım; sünnetini de kılayım mı?",
        "Aynı günün öğle vaktinden önce kaza edilirse sabah namazı sünnetiyle birlikte kılınır. Öğleden sonra "
        "kaza edilirse yalnız farzı kaza edilir.", ["sabah", "sünnet", "kaza", "uyuyakaldım"], "kaza"),
    sss("Oruçluyken unutarak yiyip içersem orucum bozulur mu?",
        "Bozulmaz. Oruçlu olduğunu hatırladığı anda bırakır ve orucuna devam eder (Buhârî, Savm 26).",
        ["unutarak", "yemek", "oruç"], "oruc_bozan"),
    sss("Oruçluyken diş fırçalamak orucu bozar mı?",
        "Macun veya su yutulmadıkça orucu bozmaz. Ancak boğaza kaçma ihtimali yüzünden dikkatli olmak gerekir; "
        "misvak kullanmak ise sünnettir.", ["diş", "fırça", "macun", "oruç"], "oruc_bozan"),
    sss("Oruçluyken iğne yaptırmak veya kan vermek orucu bozar mı?",
        "Diyanet'e göre beslenme amacı taşımayan iğneler (ağrı kesici, antibiyotik, aşı vb.) ve kan vermek-"
        "aldırmak orucu bozmaz. Besleyici serum ve iğneler orucu bozar.", ["iğne", "kan", "serum", "oruç"], "oruc_bozan"),
    sss("Oruçluyken göz veya kulak damlası kullanılabilir mi?",
        "Diyanet İşleri Başkanlığı Din İşleri Yüksek Kurulu'na göre göz damlası orucu bozmaz. Kulak zarı sağlam "
        "olan kişinin kulağa damlattığı ilacın da orucu bozmadığı belirtilmiştir.", ["göz", "kulak", "damla", "oruç"], "oruc_bozan"),
    sss("Ramazan orucunu tutamayan hasta veya yaşlı ne yapmalı?",
        "İyileşme ümidi olan hasta, iyileşince kaza eder. Yaşlılık veya iyileşme ümidi olmayan hastalık "
        "nedeniyle tutamayan kişi, her gün için bir fidye verir.", ["hasta", "yaşlı", "fidye", "oruç"], "oruc_nedir"),
    sss("Sahur yapmadan oruç tutulur mu?",
        "Tutulur; sahur orucun şartı değil, sünnetidir. Ancak sahurda bereket olduğu için ihmal edilmemelidir.",
        ["sahur", "oruç"], "oruc_niyet"),
    sss("Orucun niyeti ne zamana kadar yapılabilir?",
        "Ramazan orucu, adak ve nafile oruçlar için niyet akşamdan ertesi günün öğle vaktine yaklaşık bir saat "
        "kalana kadar (dahve-i kübrâ) yapılabilir. Kaza ve keffaret oruçlarında imsaktan önce niyet şarttır.",
        ["niyet", "oruç"], "oruc_niyet"),
    sss("Zekâtın nisabı ne kadardır?",
        "Diyanet'in esas aldığı ölçüye göre 80,18 gram altın veya bunun değerinde para ve ticaret malıdır. "
        "Temel ihtiyaçlar ve borçlar düşüldükten sonra bu miktara sahip olan ve üzerinden bir yıl geçen kişi "
        "%2,5 oranında zekât verir.", ["nisap", "zekât", "altın"], "zekat_nedir"),
    sss("Kardeşime zekât verebilir miyim?",
        "Evet; ihtiyaç sahibi kardeşe, amca, dayı, hala, teyze ve onların çocuklarına zekât verilebilir. Anne-"
        "baba, dede-nine, çocuk-torun ve eşe zekât verilemez.", ["kardeş", "akraba", "zekât"], "zekat_kime"),
    sss("Takı olarak kullanılan altına zekât düşer mi?",
        "Hanefî mezhebine göre takı olarak kullanılan altın ve gümüş de zekâta tabidir. Şâfiî mezhebine göre "
        "ölçülü miktarda kullanılan takıya zekât düşmez.", ["takı", "altın", "zekât", "bilezik"], "zekat_oran"),
    sss("Fitre ne zaman verilir ve ne kadardır?",
        "Fitre Ramazan Bayramı sabahı vacip olur; ancak ihtiyaç sahiplerinin bayram hazırlığı yapabilmesi için "
        "Ramazan içinde verilmesi tavsiye edilir. Asgari miktarı her yıl Diyanet İşleri Başkanlığı tarafından açıklanır.",
        ["fitre", "sadaka-i fıtır"], "fitre"),
    sss("Kurban kimlere vaciptir?",
        "Hanefî mezhebine göre bayram günlerinde temel ihtiyaçlarından ve borçlarından fazla nisap miktarı "
        "mala sahip olan, mukim, akıllı ve ergen Müslümanlara vaciptir.", ["kurban", "vacip"], "kurban_hukum"),
    sss("Büyükbaş kurbana kaç kişi ortak olabilir?",
        "Sığır, manda ve deveye yedi kişiye kadar ortak olunabilir. Ortakların hepsinin ibadet niyetiyle katılması gerekir.",
        ["ortak", "hisse", "büyükbaş", "kurban"], "kurban_hayvan"),
    sss("Kurban eti nasıl dağıtılır?",
        "Etin üçte birini fakirlere, üçte birini akraba ve komşulara dağıtmak, üçte birini aile için ayırmak "
        "tavsiye edilir. Adak kurbanının ise tamamı fakirlere verilir.", ["kurban eti", "dağıtım"], "kurban_hayvan"),
    sss("Adet hâlinde Kur'an okunur mu?",
        "Hayız ve nifas hâlindeki kadın Kur'an okuyamaz ve Mushaf'a dokunamaz; ancak dua ve zikir niyetiyle dua "
        "ayetlerini okuyabilir, dinleyebilir, tesbih ve salavat getirebilir.", ["adet", "hayız", "kuran", "okumak"], "ozur"),
    sss("Cünüp iken ne yapılamaz?",
        "Namaz kılınamaz, Kâbe tavaf edilemez, Mushaf'a dokunulamaz ve Kur'an okunamaz; mescide girilmez. "
        "Gusül en kısa zamanda alınmalıdır; namaz vaktini geçirecek kadar geciktirmek günahtır.", ["cünüp", "gusül"], "gusul"),
    sss("Gusülde ağza ve buruna su vermeyi unuttum, guslüm geçerli mi?",
        "Hanefî mezhebine göre ağza ve buruna su vermek guslün farzıdır; unutulduysa yalnızca bunlar yapılarak "
        "gusül tamamlanır. Bu arada kılınan namazlar iade edilir. Şâfiî mezhebine göre bunlar sünnettir.",
        ["gusül", "ağız", "burun", "unuttum"], "gusul"),
    sss("Kıble yönünü bilmiyorsam nasıl namaz kılarım?",
        "Kıble yönünü sorabileceği kimse ve araç yoksa, kişi araştırıp kanaatine göre bir yöne dönerek kılar; "
        "namazı geçerlidir. Uygulamadaki kıble pusulası ile yönünüzü bulabilirsiniz.", ["kıble", "yön", "pusula"], "namaz_farzlari"),
    sss("Kerahat vaktinde namaz kılınır mı?",
        "Güneş doğarken, tam tepedeyken ve batarken hiçbir namaz kılınmaz. Yalnız o günün ikindi namazı, "
        "güneş batarken de kılınabilir.", ["kerahat", "vakit"], "namaz_vakitleri"),
    sss("Teravih namazı kaç rekâttır?",
        "Hanefî mezhebine göre 20 rekâttır ve müekked sünnettir. İkişer veya dörder rekâtta bir selam verilir.",
        ["teravih", "rekât"], "teravih"),
    sss("Tesbih namazı nasıl kılınır?",
        "Dört rekâttır. Her rekâtta Fâtiha ve sureden sonra 15, rükûda 10, doğrulunca 10, secdelerde ve "
        "aralarında 10'ar, ikinci secdeden sonra 10 kez “Sübhânallâhi ve'l-hamdü lillâhi ve lâ ilâhe "
        "illallâhu vallâhu ekber” denir; her rekâtta 75, toplam 300 tesbih olur.", ["tesbih namazı"], "nafile_namazlar"),
    sss("İstihare nasıl yapılır? Rüya görmek şart mı?",
        "Yatsıdan sonra iki rekât namaz kılınıp istihare duası okunur. Rüya görmek şart değildir; kalbin "
        "huzurla yöneldiği tarafa göre karar verilir. İstihare, danışma ile birlikte yapılmalıdır.",
        ["istihare", "rüya"], "nafile_namazlar"),
    sss("Faiz neden haramdır? Kredi kartı kullanmak caiz mi?",
        "Faiz Kur'an'da kesin olarak haram kılınmıştır (Bakara 2/275-279). Kredi kartını, borcu faiz "
        "işletilmeden zamanında ödenecek şekilde kullanmak caizdir; gecikme faizine düşmemek gerekir.",
        ["faiz", "kredi", "kart"], "kazanc"),
    sss("Kabir ziyaretinde ne yapılır?",
        "Kabristana girerken selam verilir, ölüler için Kur'an okunur, dua ve istiğfar edilir. Kabirlerden "
        "medet ummak, mum yakmak, bez bağlamak dinde yeri olmayan uygulamalardır.", ["kabir", "ziyaret"], "taziye"),
    sss("Ezan okunurken ne yapılır?",
        "Ezanı duyan kişi konuşmayı bırakıp müezzinin söylediklerini tekrar eder; “Hayye ale's-salâh” ve "
        "“Hayye ale'l-felâh” denildiğinde “Lâ havle velâ kuvvete illâ billâh” der. Ezan bitince salavât getirip "
        "ezan duasını okur.", ["ezan", "dua"], "namaz_vakitleri"),
    sss("Dinî bir konuda kesin bilgi için kime danışmalıyım?",
        "Bu uygulamadaki bilgiler genel ilmihal bilgileridir. Özel durumunuzla ilgili kesin hüküm için "
        "Diyanet İşleri Başkanlığı'nın ALO 190 hattını arayabilir, il ve ilçe müftülüklerine başvurabilir veya "
        "Din İşleri Yüksek Kurulu'nun yayınlarına bakabilirsiniz.", ["fetva", "danışmak", "alo 190", "müftülük"]),
]


# ---------------------------------------------------------------------------
# Yazma ve denetim
# ---------------------------------------------------------------------------
def main() -> int:
    dualar_json = json.loads((OUT / "dualar.json").read_text(encoding="utf-8"))
    cats = dualar_json if isinstance(dualar_json, list) else dualar_json.get("kategoriler", [])
    known = {d["id"] for c in cats for d in c["dualar"]}
    known |= {d["id"] for d in NAMAZ_DUALARI}
    meta = json.loads((ROOT / "assets" / "quran" / "meta.json").read_text(encoding="utf-8"))
    counts = {s["n"]: s["ayahs"] for s in meta["surahs"]}

    def check_ref(ref: str, where: str) -> None:
        s, rng = ref.split(":")
        a, _, b = rng.partition("-")
        n = counts[int(s)]
        assert 1 <= int(a) <= n and (not b or int(a) <= int(b) <= n), f"{where}: geçersiz ayet {ref}"

    topic_ids = set()
    for b in BOLUMLER:
        for k in b["konular"]:
            assert k["id"] not in topic_ids, f"tekrarlanan konu {k['id']}"
            topic_ids.add(k["id"])
            for d in k.get("dualar", []):
                assert d in known, f"{k['id']}: bilinmeyen dua {d}"
            for r in k.get("ayetler", []):
                check_ref(r, k["id"])
    for q in SSS:
        assert q.get("konu") is None or q["konu"] in topic_ids, f"SSS: bilinmeyen konu {q.get('konu')}"
    for v in VAKITLER:
        for nm in v["namazlar"]:
            assert nm["tur"] in {"farz", "vacip", "sunnet_muekked", "sunnet_gayrimuekked"}
    for oz in OZEL_NAMAZLAR:
        for ad in oz["adimlar"]:
            for d in ad.get("dualar", []):
                assert d in known, f"{oz['id']}: bilinmeyen dua {d}"

    def dump(name, obj):
        (OUT / name).write_text(json.dumps(obj, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")

    dump("ilmihal.json", {"kaynak": KAYNAK, "bolumler": BOLUMLER})
    dump("sss.json", SSS)
    dump("namaz.json", {"dualar": NAMAZ_DUALARI, "vakitler": VAKITLER, "ozel": OZEL_NAMAZLAR})
    n_konu = sum(len(b["konular"]) for b in BOLUMLER)
    print(f"İlmihal: {len(BOLUMLER)} bölüm, {n_konu} konu; SSS: {len(SSS)}; namaz duaları: {len(NAMAZ_DUALARI)}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
