import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../data/content_repository.dart';
import '../../data/models.dart';
import '../../services/diyanet_api.dart';
import '../../widgets/ornaments.dart';

/// Sûrenin başında: adı, nerede/ne zaman/niçin indiği, konuları ve faziletleri.
class SurahIntroCard extends StatefulWidget {
  const SurahIntroCard({super.key, required this.meta, this.onAyahTap});

  final SurahMeta meta;
  final void Function(int ayah)? onAyahTap;

  @override
  State<SurahIntroCard> createState() => _SurahIntroCardState();
}

class _SurahIntroCardState extends State<SurahIntroCard> {
  late Future<SurahIntro?> _intro;
  Future<String?>? _diyanetInfo;
  bool _expanded = true;

  @override
  void initState() {
    super.initState();
    _intro = context.read<ContentRepository>().surahIntro(widget.meta.number);
    final api = context.read<DiyanetApi>();
    if (api.isConfigured) {
      _diyanetInfo = api.surahInfo(widget.meta.number).catchError((_) => null);
    }
  }

  @override
  Widget build(BuildContext context) {
    final m = widget.meta;
    final kc = context.kc;
    final cs = context.cs;
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 4),
      child: Column(
        children: [
          OrnamentBackground(
            borderRadius: BorderRadius.circular(22),
            padding: const EdgeInsets.fromLTRB(18, 18, 18, 16),
            child: Column(
              children: [
                Text(
                  'سُورَةُ ${m.arabicName}',
                  textDirection: TextDirection.rtl,
                  style: TextStyle(fontFamily: 'Amiri', fontSize: 30, color: kc.gold, height: 1.3),
                ),
                Text(
                  m.displayName,
                  style: TextStyle(
                    fontFamily: 'Playfair',
                    fontSize: 24,
                    fontWeight: FontWeight.w700,
                    color: kc.onHeader,
                  ),
                ),
                Text(
                  '“${m.meaning}”',
                  style: TextStyle(color: kc.onHeader.withValues(alpha: 0.85), fontStyle: FontStyle.italic),
                ),
                const SizedBox(height: 12),
                Wrap(
                  alignment: WrapAlignment.center,
                  spacing: 6,
                  runSpacing: 6,
                  children: [
                    _HeaderPill(m.isMeccan ? 'Mekke\'de indi' : 'Medine\'de indi', Icons.place_outlined),
                    _HeaderPill('${m.ayahCount} ayet', Icons.format_list_numbered),
                    _HeaderPill('İniş sırası: ${m.order}', Icons.timeline),
                    _HeaderPill(
                      m.juz.length == 1 ? '${m.juz.first}. cüz' : '${m.juz.first}-${m.juz.last}. cüz',
                      Icons.layers_outlined,
                    ),
                    _HeaderPill('Sayfa ${m.page}', Icons.description_outlined),
                    if (m.sajda.isNotEmpty) _HeaderPill('Secde: ${m.sajda.join(', ')}. ayet', Icons.south),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 10),
          Card(
            child: Theme(
              data: Theme.of(context).copyWith(dividerColor: Colors.transparent),
              child: ExpansionTile(
                initiallyExpanded: _expanded,
                onExpansionChanged: (v) => setState(() => _expanded = v),
                leading: Icon(Icons.info_outline, color: kc.gold),
                title: Text(
                  'Sûre Hakkında',
                  style: TextStyle(fontFamily: 'Playfair', fontWeight: FontWeight.w700, color: cs.primary, fontSize: 17),
                ),
                subtitle: const Text('Nerede, ne zaman ve niçin indi?'),
                childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  FutureBuilder<SurahIntro?>(
                    future: _intro,
                    builder: (context, snap) {
                      if (snap.connectionState != ConnectionState.done) {
                        return const LinearProgressIndicator();
                      }
                      final intro = snap.data;
                      if (intro == null) {
                        return const Text('Bu sûre için tanıtım bilgisi bulunamadı.');
                      }
                      return _IntroBody(intro: intro, meta: m, onAyahTap: widget.onAyahTap);
                    },
                  ),
                  if (_diyanetInfo != null)
                    FutureBuilder<String?>(
                      future: _diyanetInfo,
                      builder: (context, snap) {
                        final info = snap.data;
                        if (info == null || info.isEmpty) return const SizedBox.shrink();
                        return Padding(
                          padding: const EdgeInsets.only(top: 12),
                          child: _Section(
                            title: 'Diyanet İşleri Başkanlığı Sûre Bilgisi',
                            icon: Icons.verified_outlined,
                            child: SelectableText(info, style: const TextStyle(height: 1.55)),
                          ),
                        );
                      },
                    ),
                ],
              ),
            ),
          ),
          if (m.hasSeparateBasmala) ...[
            const SizedBox(height: 14),
            Text(
              'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ',
              textDirection: TextDirection.rtl,
              textAlign: TextAlign.center,
              style: TextStyle(fontFamily: 'Hafs', fontSize: 30, color: kc.arabicText, height: 1.8),
            ),
            Text(
              'Rahmân ve Rahîm olan Allah\'ın adıyla',
              style: TextStyle(color: cs.onSurface.withValues(alpha: 0.6), fontStyle: FontStyle.italic),
            ),
          ] else if (m.number == 9) ...[
            const SizedBox(height: 12),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 8),
              child: Text(
                'Tevbe sûresi besmelesiz başlayan tek sûredir. Hz. Ali\'den gelen bir yoruma göre besmele '
                'emân (güven) ifade eder; bu sûre ise ahdini bozan müşriklere karşı bir ültimatomla başlar.',
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 13, color: cs.onSurface.withValues(alpha: 0.65), fontStyle: FontStyle.italic),
              ),
            ),
          ],
          const SizedBox(height: 6),
        ],
      ),
    );
  }
}

class _IntroBody extends StatelessWidget {
  const _IntroBody({required this.intro, required this.meta, this.onAyahTap});

  final SurahIntro intro;
  final SurahMeta meta;
  final void Function(int ayah)? onAyahTap;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (intro.nameNote != null)
          _Section(
            title: 'Adı',
            icon: Icons.label_outline,
            child: Text(intro.nameNote!, style: const TextStyle(height: 1.55)),
          ),
        _Section(
          title: 'Genel Tanıtım',
          icon: Icons.menu_book_outlined,
          child: Text(intro.summary, style: const TextStyle(height: 1.55)),
        ),
        _Section(
          title: 'İnişi (Nüzul)',
          icon: Icons.history_edu,
          child: Text(intro.nuzul, style: const TextStyle(height: 1.55)),
        ),
        if (intro.topics.isNotEmpty)
          _Section(
            title: 'Başlıca Konuları',
            icon: Icons.list_alt,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                for (final t in intro.topics)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Row(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Padding(
                          padding: const EdgeInsets.only(top: 7, right: 8),
                          child: Icon(Icons.circle, size: 6, color: context.kc.gold),
                        ),
                        Expanded(child: Text(t, style: const TextStyle(height: 1.45))),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        if (intro.notableAyahs.isNotEmpty)
          _Section(
            title: 'Öne Çıkan Ayetler ve İniş Sebepleri',
            icon: Icons.auto_awesome_outlined,
            child: Column(
              children: [
                for (final n in intro.notableAyahs)
                  InkWell(
                    borderRadius: BorderRadius.circular(10),
                    onTap: onAyahTap == null
                        ? null
                        : () {
                            final first = int.tryParse(n.range.split('-').first.trim());
                            if (first != null && first >= 1 && first <= meta.ayahCount) onAyahTap!(first);
                          },
                    child: Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                            margin: const EdgeInsets.only(right: 10, top: 1),
                            decoration: BoxDecoration(
                              color: cs.primary.withValues(alpha: 0.1),
                              borderRadius: BorderRadius.circular(8),
                            ),
                            child: Text(
                              n.range,
                              style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary, fontSize: 12.5),
                            ),
                          ),
                          Expanded(child: Text(n.note, style: const TextStyle(height: 1.5))),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        if (intro.virtues != null)
          _Section(
            title: 'Fazileti',
            icon: Icons.star_outline,
            child: Text(intro.virtues!, style: const TextStyle(height: 1.55)),
          ),
      ],
    );
  }
}

class _Section extends StatelessWidget {
  const _Section({required this.title, required this.icon, required this.child});

  final String title;
  final IconData icon;
  final Widget child;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                Icon(icon, size: 17, color: context.kc.gold),
                const SizedBox(width: 6),
                Text(title, style: TextStyle(fontWeight: FontWeight.w700, color: context.cs.primary)),
              ],
            ),
            const SizedBox(height: 6),
            child,
          ],
        ),
      );
}

class _HeaderPill extends StatelessWidget {
  const _HeaderPill(this.label, this.icon);
  final String label;
  final IconData icon;

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: kc.onHeader.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(20),
        border: Border.all(color: kc.gold.withValues(alpha: 0.6)),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(icon, size: 13, color: kc.gold),
          const SizedBox(width: 4),
          Text(label, style: TextStyle(color: kc.onHeader, fontSize: 12, fontWeight: FontWeight.w600)),
        ],
      ),
    );
  }
}
