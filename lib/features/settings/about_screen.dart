import 'package:material_ui/material_ui.dart';

import '../../core/app_themes.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';

/// Kaynaklar, lisanslar ve uygulama hakkında bilgiler.
class AboutScreen extends StatelessWidget {
  const AboutScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const AboutScreen());

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Kaynaklar ve Hakkında'), flexibleSpace: const OrnamentBackground(child: SizedBox.expand())),
      body: ReadableWidth(
        child: ListView(
          padding: const EdgeInsets.all(14),
          children: [
            OrnateHeader(
              title: 'The Kur\'an',
              subtitle: 'Kur\'an-ı Kerîm, meal, tefsir, dualar, zikir, rüya tabiri ve İslâmî bilgi uygulaması.',
              arabic: 'الْقُرْآن',
              icon: Icons.menu_book,
            ),
            const SizedBox(height: 14),
            const SectionCard(
              title: 'Kur\'an Metni ve Mealler',
              icon: Icons.menu_book_outlined,
              child: SimpleMarkdown(
                '''- **Arapça metin:** Medine Kral Fahd Kur'an-ı Kerim Basım Kompleksi (KFGQPC) Hafs rivayeti Uthmani metni ve KFGQPC Hafs yazı tipi. Alternatif yazı tipleri: Amiri Quran ve Scheherazade New (SIL Open Font License).
- **Türkçe okunuş:** Latin harfli Türkçe okunuş (qurandatabase.org).
- **Mealler:** Diyanet İşleri Başkanlığı, Diyanet Vakfı, Elmalılı Hamdi Yazır, Hasan Basri Çantay, Süleyman Ateş ve Ali Fikri Yavuz mealleri (tanzil.net ve fawazahmed0/quran-api derlemeleri).
- **Diyanet'in güncel resmî meali** (isteğe bağlı): Diyanet İşleri Başkanlığı Açık Kaynak Kur'an API.
- **Sayfa, cüz ve secde bilgileri:** Tanzil meta verileri.''',
                selectable: false,
              ),
            ),
            const SizedBox(height: 12),
            const SectionCard(
              title: 'Tefsir ve Sûre Tanıtımları',
              icon: Icons.auto_stories_outlined,
              child: SimpleMarkdown(
                '''- **Ayet tefsiri:** el-Muhtasar fi't-Tefsîr – Tefsir Araştırmaları Merkezi'nin hazırladığı özet tefsirin Türkçe tercümesi (quranenc.com).
- **Sûre tanıtımları:** Klasik tefsirler (Taberî, İbn Kesîr, Kurtubî), Vâhidî'nin Esbâbü'n-nüzûl'ü, Kütüb-i Sitte rivayetleri ve Diyanet'in Kur'an Yolu tefsiri esas alınarak bu uygulama için hazırlanmıştır. Nüzul sıralaması, Diyanet mushaflarının da esas aldığı Mısır (1924) sıralamasıdır.
- **Ayet açıklamaları (yapay zekâ):** Claude Opus 5.5 ile, nüzul sebebi bilinmeyen ayetlerde bunu açıkça belirtecek şekilde üretilir.''',
                selectable: false,
              ),
            ),
            const SizedBox(height: 12),
            const SectionCard(
              title: 'Sesli Kur\'an',
              icon: Icons.headphones_outlined,
              child: SimpleMarkdown(
                '''- **Diyanet İşleri Başkanlığı:** Osman Şahin ve Davut Kaya'nın ayet ayet tilavetleri ile Seyfullah Kartal'ın sesli Türkçe meali (webdosya.diyanet.gov.tr).
- **Diğer kâriler:** EveryAyah.com arşivi (Husarî, Minşâvî, Abdülbâsıt, Afâsî, Sudeys ve diğerleri).
- Ses dosyaları internet üzerinden çalınır.''',
                selectable: false,
              ),
            ),
            const SizedBox(height: 12),
            const SectionCard(
              title: 'İlmihal, Ezan ve Kıble',
              icon: Icons.mosque_outlined,
              child: SimpleMarkdown(
                '''- **İlmihal ve namaz rehberi:** Hanefî mezhebine göre, Diyanet İşleri Başkanlığı'nın İlmihal (I-II) ve Temel Dinî Bilgiler yayınları ile Din İşleri Yüksek Kurulu kararları esas alınarak bu uygulama için hazırlanmıştır.
- **Ezan sesi:** “Beautiful adhan”, Adam-synagda, Wikimedia Commons; kamu malı (CC0). Kayıt, sabah ezanına özgü “es-salâtü hayrun mine'n-nevm” cümlesini içermez.
- **Kıble:** Kâbe'ye büyük daire yönü şehir merkezine göre hesaplanır; manyetik sapma NOAA/BGS Dünya Manyetik Modeli (WMM 2025) ile düzeltilir.
- **Dini Sorular:** Claude Opus 5.5 ile cevaplanır; cevaplar fetva yerine geçmez.''',
                selectable: false,
              ),
            ),
            const SizedBox(height: 12),
            const SectionCard(
              title: 'Hadis, Dua ve Zikirler',
              icon: Icons.format_quote,
              child: SimpleMarkdown(
                '''- Hadisler Buhârî, Müslim, Ebû Dâvûd, Tirmizî, Nesâî, İbn Mâce ve Ahmed b. Hanbel'in eserlerinden derlenmiştir. Buhârî ve Müslim numaraları kaynak verileriyle karşılaştırılarak doğrulanmıştır.
- İmam Nevevî'nin Kırk Hadis'i (Arapça ve Türkçe): fawazahmed0/hadith-api.
- Dualarda kaynak, sıhhat durumu ve varsa Diyanet İşleri Başkanlığı Din İşleri Yüksek Kurulu'nun değerlendirmesi belirtilmiştir. Sünnette sayısı belirtilmeyen zikirlerde bu durum açıkça yazılmıştır.''',
                selectable: false,
              ),
            ),
            const SizedBox(height: 12),
            const SectionCard(
              title: 'Önemli Not',
              icon: Icons.info_outline,
              child: Text(
                'Bu uygulama bir fetva kurumu değildir. Dinî konulardaki sorularınız için Diyanet İşleri Başkanlığı\'nın '
                'Alo Fetva 190 hattına veya müftülüklere başvurabilirsiniz. Yapay zekâ ile üretilen içerikler hata '
                'içerebilir; rüya tabiri kesin bilgi değil, yorumdur.',
                style: TextStyle(height: 1.5),
              ),
            ),
            const SizedBox(height: 12),
            Center(
              child: Text(
                'وَمَا تَوْفِيقِي إِلَّا بِاللّٰهِ',
                textDirection: TextDirection.rtl,
                style: TextStyle(fontFamily: 'Amiri', fontSize: 26, color: context.kc.gold),
              ),
            ),
            const Center(child: Text('Başarım ancak Allah\'ın yardımıyladır. (Hûd 11:88)')),
            const SizedBox(height: 24),
          ],
        ),
      ),
    );
  }
}
