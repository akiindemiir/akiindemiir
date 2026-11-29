import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/turkish.dart';
import '../../core/user_data.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../services/ai_service.dart';
import '../../widgets/ai_stream_view.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import '../settings/ai_settings_screen.dart';

/// Rüya tabiri: Claude Opus 5.5 ile İslâmî tabir ilmine göre yorum,
/// çevrimdışı sembol sözlüğü ve sünnette rüya âdâbı.
class DreamScreen extends StatefulWidget {
  const DreamScreen({super.key});

  @override
  State<DreamScreen> createState() => _DreamScreenState();
}

class _DreamScreenState extends State<DreamScreen> {
  final _dream = TextEditingController();
  String? _time;
  String? _feeling;
  String? _status;
  bool _recurring = false;

  static const _times = ['Gece yarısından önce', 'Seher vakti / sabaha karşı', 'Gündüz uykusunda'];
  static const _feelings = ['Huzurlu', 'Sevinçli', 'Korkmuş', 'Üzgün', 'Şaşkın'];
  static const _statuses = ['Bekâr', 'Evli', 'Öğrenci', 'Hasta / sıkıntıda', 'Yolculukta'];

  @override
  void dispose() {
    _dream.dispose();
    super.dispose();
  }

  String _context() {
    final parts = <String>[
      if (_time != null) 'Rüyayı gördüğü zaman: $_time',
      if (_feeling != null) 'Uyandığındaki hissi: $_feeling',
      if (_status != null) 'Durumu: $_status',
      if (_recurring) 'Bu rüyayı daha önce de tekrar tekrar görmüş.',
    ];
    return parts.join('\n');
  }

  void _interpret() {
    final text = _dream.text.trim();
    if (text.length < 15) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Lütfen rüyanızı biraz daha ayrıntılı anlatın.')),
      );
      return;
    }
    FocusScope.of(context).unfocus();
    final ai = context.read<AiService>();
    final user = context.read<UserData>();
    final ctx = _context();
    Navigator.of(context).push(MaterialPageRoute(
      builder: (_) => _DreamResultScreen(
        dream: text,
        start: () => ai.interpretDream(text, context: ctx),
        onDone: (result) => user.addDream(SavedDream(text, result, DateTime.now())),
      ),
    ));
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettings>();
    final cs = context.cs;
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            pinned: true,
            title: const Text('Rüya Tabiri'),
            flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
            actions: [
              IconButton(
                tooltip: 'Kayıtlı rüyalarım',
                icon: const Icon(Icons.history),
                onPressed: () => Navigator.of(context).push(MaterialPageRoute(builder: (_) => const _DreamHistoryScreen())),
              ),
            ],
          ),
          SliverToBoxAdapter(
            child: ReadableWidth(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const OrnateHeader(
                      title: 'Rüyanı anlat',
                      subtitle: 'Rüyan, Kur\'an ve sahih hadislerdeki ilkeler ile İbn Sîrîn ve Nablusî gibi klasik '
                          'tabircilerin yaklaşımına göre Claude Opus 5.5 tarafından yorumlanır.',
                      arabic: 'الرُّؤْيَا الصَّالِحَةُ',
                      icon: Icons.nightlight_round,
                    ),
                    const SizedBox(height: 14),
                    if (!settings.aiConfigured)
                      Card(
                        color: cs.tertiary.withValues(alpha: 0.08),
                        child: ListTile(
                          leading: const Icon(Icons.key_outlined),
                          title: const Text('Yapay zekâ ayarlanmamış'),
                          subtitle: const Text('Rüya yorumu için sunucu adresini veya kendi API anahtarınızı girin. '
                              'Sembol sözlüğü internetsiz de çalışır.'),
                          onTap: () => Navigator.of(context).push(AiSettingsScreen.route()),
                          trailing: const Icon(Icons.chevron_right),
                        ),
                      ),
                    TextField(
                      controller: _dream,
                      minLines: 5,
                      maxLines: 12,
                      maxLength: 3000,
                      decoration: const InputDecoration(
                        hintText: 'Rüyanda neler gördün? Mekânları, kişileri, renkleri, hislerini ve olayları '
                            'hatırladığın kadar ayrıntılı yaz…',
                        alignLabelWithHint: true,
                      ),
                    ),
                    _ChipGroup(
                      label: 'Ne zaman gördün?',
                      options: _times,
                      value: _time,
                      onChanged: (v) => setState(() => _time = v),
                    ),
                    _ChipGroup(
                      label: 'Uyandığında nasıl hissettin?',
                      options: _feelings,
                      value: _feeling,
                      onChanged: (v) => setState(() => _feeling = v),
                    ),
                    _ChipGroup(
                      label: 'Durumun (isteğe bağlı)',
                      options: _statuses,
                      value: _status,
                      onChanged: (v) => setState(() => _status = v),
                    ),
                    CheckboxListTile(
                      contentPadding: EdgeInsets.zero,
                      value: _recurring,
                      onChanged: (v) => setState(() => _recurring = v ?? false),
                      title: const Text('Bu rüyayı tekrar tekrar görüyorum'),
                    ),
                    const SizedBox(height: 4),
                    FilledButton.icon(
                      onPressed: settings.aiConfigured ? _interpret : () => Navigator.of(context).push(AiSettingsScreen.route()),
                      icon: const Icon(Icons.auto_awesome),
                      label: Text(settings.aiConfigured ? 'Rüyamı yorumla' : 'Yapay zekâyı ayarla'),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      'Rüyanız yalnızca yorum için gönderilir ve cihazınızda saklanır. Rüya tabiri kesin bilgi değil, '
                      'zan ve yorumdur; en doğrusunu Allah bilir.',
                      style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.6)),
                    ),
                    const SizedBox(height: 12),
                    const _DreamAdab(),
                    const SizedBox(height: 12),
                    const _SymbolDictionary(),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _ChipGroup extends StatelessWidget {
  const _ChipGroup({required this.label, required this.options, required this.value, required this.onChanged});

  final String label;
  final List<String> options;
  final String? value;
  final ValueChanged<String?> onChanged;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(top: 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(label, style: context.tt.titleSmall),
            const SizedBox(height: 6),
            Wrap(
              spacing: 6,
              runSpacing: 6,
              children: [
                for (final o in options)
                  ChoiceChip(
                    label: Text(o),
                    selected: value == o,
                    onSelected: (s) => onChanged(s ? o : null),
                  ),
              ],
            ),
          ],
        ),
      );
}

/// Sünnette rüya âdâbı.
class _DreamAdab extends StatelessWidget {
  const _DreamAdab();

  @override
  Widget build(BuildContext context) {
    return SectionCard(
      title: 'Sünnette Rüya Âdâbı',
      icon: Icons.menu_book_outlined,
      child: const SimpleMarkdown(
        '''Peygamber Efendimiz (s.a.v.) rüyaları üçe ayırmıştır: **Allah'tan bir müjde** olan sâlih rüya, **şeytanın korkutması** ve **kişinin kendi iç konuşması** (Müslim, Rü'yâ 6).

**Güzel bir rüya görünce:**
- Allah'a hamdet; bu rüya Allah'tandır.
- Yalnızca sevdiğin ve güvendiğin kimselere anlat (Buhârî, Ta'bîr 3; Müslim, Rü'yâ 3).

**Hoşa gitmeyen bir rüya görünce:**
- Eûzü besmele çekerek Allah'a sığın.
- Sol tarafına üç kez hafifçe tükürür gibi yap.
- Yattığın taraftan diğer tarafa dön.
- Kimseye anlatma; o rüya sana zarar vermez.
- Kalkıp namaz kıl (Buhârî, Ta'bîr 46; Müslim, Rü'yâ 1-5).

> "Sâdık rüya, nübüvvetin kırk altı cüzünden bir cüzdür." (Buhârî, Ta'bîr 2; Müslim, Rü'yâ 6)

Peygamberler dışındakilerin rüyası dinî hüküm kaynağı olmaz; rüya ile helal haram kılınmaz.''',
        selectable: false,
      ),
    );
  }
}

/// Çevrimdışı rüya sembolleri sözlüğü.
class _SymbolDictionary extends StatefulWidget {
  const _SymbolDictionary();

  @override
  State<_SymbolDictionary> createState() => _SymbolDictionaryState();
}

class _SymbolDictionaryState extends State<_SymbolDictionary> {
  late Future<List<DreamSymbol>> _symbols;
  String _q = '';
  String? _cat;

  @override
  void initState() {
    super.initState();
    _symbols = context.read<ContentRepository>().dreamSymbols();
  }

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return SectionCard(
      title: 'Rüya Sembolleri Sözlüğü',
      icon: Icons.auto_stories_outlined,
      child: FutureBuilder<List<DreamSymbol>>(
        future: _symbols,
        builder: (context, snap) {
          if (!snap.hasData) return const LinearProgressIndicator();
          final all = snap.data!;
          final cats = all.map((s) => s.category).toSet().toList();
          final q = foldTr(_q);
          final list = all.where((s) {
            if (_cat != null && s.category != _cat) return false;
            if (q.isEmpty) return true;
            return foldTr(s.symbol).contains(q) || foldTr(s.meaning).contains(q);
          }).toList();
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Klasik tabirnâmelerde sembollere verilen anlamlar; rüyayı görenin hâline göre değişebilir.',
                style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.65)),
              ),
              const SizedBox(height: 8),
              TextField(
                decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Sembol ara (ör. su, yılan, altın)', isDense: true),
                onChanged: (v) => setState(() => _q = v),
              ),
              const SizedBox(height: 8),
              SingleChildScrollView(
                scrollDirection: Axis.horizontal,
                child: Row(
                  children: [
                    ChoiceChip(label: const Text('Tümü'), selected: _cat == null, onSelected: (_) => setState(() => _cat = null)),
                    for (final c in cats)
                      Padding(
                        padding: const EdgeInsets.only(left: 6),
                        child: ChoiceChip(label: Text(c), selected: _cat == c, onSelected: (_) => setState(() => _cat = c)),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 4),
              for (final s in list.take(_q.isEmpty && _cat == null ? 12 : 200))
                ExpansionTile(
                  tilePadding: EdgeInsets.zero,
                  title: Text(s.symbol, style: const TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text(s.category, style: TextStyle(fontSize: 12, color: context.kc.gold)),
                  childrenPadding: const EdgeInsets.only(bottom: 10),
                  expandedAlignment: Alignment.centerLeft,
                  children: [Text(s.meaning, style: const TextStyle(height: 1.5))],
                ),
              if (_q.isEmpty && _cat == null && list.length > 12)
                Text('… ve ${list.length - 12} sembol daha. Aramak veya kategori seçmek için yukarıyı kullanın.',
                    style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.6))),
            ],
          );
        },
      ),
    );
  }
}

class _DreamResultScreen extends StatelessWidget {
  const _DreamResultScreen({required this.dream, required this.start, required this.onDone});

  final String dream;
  final Stream<String> Function() start;
  final void Function(String) onDone;

  @override
  Widget build(BuildContext context) => Scaffold(
        appBar: AppBar(title: const Text('Rüya Yorumu')),
        body: ReadableWidth(
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(14),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('Rüyanız', style: TextStyle(fontWeight: FontWeight.w700, color: context.kc.gold)),
                      const SizedBox(height: 4),
                      Text(dream, style: const TextStyle(fontStyle: FontStyle.italic, height: 1.5)),
                    ],
                  ),
                ),
              ),
              const SizedBox(height: 12),
              AiStreamView(start: start, onDone: onDone, shareTitle: 'Rüya yorumu'),
            ],
          ),
        ),
      );
}

class _DreamHistoryScreen extends StatelessWidget {
  const _DreamHistoryScreen();

  @override
  Widget build(BuildContext context) {
    final user = context.watch<UserData>();
    return Scaffold(
      appBar: AppBar(title: const Text('Kayıtlı Rüyalarım')),
      body: user.dreams.isEmpty
          ? const MessageView(icon: Icons.nightlight_outlined, title: 'Henüz kayıtlı rüya yok')
          : ReadableWidth(
              child: ListView.separated(
                padding: const EdgeInsets.all(14),
                itemCount: user.dreams.length,
                separatorBuilder: (_, _) => const SizedBox(height: 8),
                itemBuilder: (context, i) {
                  final d = user.dreams[i];
                  return Card(
                    child: ExpansionTile(
                      title: Text(d.dream, maxLines: 2, overflow: TextOverflow.ellipsis),
                      subtitle: Text(formatTrDate(d.date)),
                      childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                      children: [
                        SimpleMarkdown(d.interpretation),
                        Align(
                          alignment: Alignment.centerRight,
                          child: TextButton.icon(
                            onPressed: () => user.removeDream(d),
                            icon: const Icon(Icons.delete_outline),
                            label: const Text('Sil'),
                          ),
                        ),
                      ],
                    ),
                  );
                },
              ),
            ),
    );
  }
}
