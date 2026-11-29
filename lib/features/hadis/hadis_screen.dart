import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/turkish.dart';
import '../../core/user_data.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';

/// Sahih hadisler ve İmam Nevevî'nin Kırk Hadis'i.
class HadisScreen extends StatelessWidget {
  const HadisScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const HadisScreen());

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 2,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Hadis-i Şerifler'),
          flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
          bottom: TabBar(
            labelColor: context.kc.onHeader,
            unselectedLabelColor: context.kc.onHeader.withValues(alpha: 0.7),
            indicatorColor: context.kc.gold,
            tabs: const [Tab(text: 'Sahih Hadisler'), Tab(text: 'Kırk Hadis (Nevevî)')],
          ),
        ),
        body: const TabBarView(children: [_SahihList(), _FortyList()]),
      ),
    );
  }
}

class _SahihList extends StatefulWidget {
  const _SahihList();

  @override
  State<_SahihList> createState() => _SahihListState();
}

class _SahihListState extends State<_SahihList> {
  late Future<List<Hadith>> _future;
  String? _topic;
  String _q = '';

  @override
  void initState() {
    super.initState();
    _future = context.read<ContentRepository>().hadiths();
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<UserData>();
    return FutureBuilder<List<Hadith>>(
      future: _future,
      builder: (context, snap) {
        if (!snap.hasData) return const LoadingView();
        final all = snap.data!;
        final topics = (all.map((h) => h.topic).toSet().toList()..sort());
        final q = foldTr(_q);
        final list = all.where((h) {
          if (_topic == '★' && !user.isFavorite('hadis:${h.id}')) return false;
          if (_topic != null && _topic != '★' && h.topic != _topic) return false;
          return q.isEmpty || foldTr('${h.text} ${h.narrator} ${h.topic}').contains(q);
        }).toList();
        return ReadableWidth(
          child: ListView(
            padding: const EdgeInsets.all(12),
            children: [
              TextField(
                decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Hadislerde ara', isDense: true),
                onChanged: (v) => setState(() => _q = v),
              ),
              const SizedBox(height: 8),
              SizedBox(
                height: 40,
                child: ListView(
                  scrollDirection: Axis.horizontal,
                  children: [
                    ChoiceChip(label: const Text('Tümü'), selected: _topic == null, onSelected: (_) => setState(() => _topic = null)),
                    const SizedBox(width: 6),
                    ChoiceChip(
                      avatar: const Icon(Icons.favorite, size: 16),
                      label: const Text('Favoriler'),
                      selected: _topic == '★',
                      onSelected: (_) => setState(() => _topic = '★'),
                    ),
                    for (final t in topics)
                      Padding(
                        padding: const EdgeInsets.only(left: 6),
                        child: ChoiceChip(label: Text(t), selected: _topic == t, onSelected: (_) => setState(() => _topic = t)),
                      ),
                  ],
                ),
              ),
              const SizedBox(height: 8),
              Text(
                'Hadisler büyük çoğunluğu Buhârî ve Müslim\'den olmak üzere sahih kaynaklardan derlenmiştir. '
                'Buhârî ve Müslim numaraları, kaynak verileriyle karşılaştırılarak doğrulanmıştır.',
                style: TextStyle(fontSize: 12.5, color: context.cs.onSurface.withValues(alpha: 0.65)),
              ),
              const SizedBox(height: 10),
              for (final h in list) _HadithTile(hadith: h),
              if (list.isEmpty) const MessageView(icon: Icons.search_off, title: 'Hadis bulunamadı'),
            ],
          ),
        );
      },
    );
  }
}

class _HadithTile extends StatelessWidget {
  const _HadithTile({required this.hadith});
  final Hadith hadith;

  @override
  Widget build(BuildContext context) {
    final user = context.watch<UserData>();
    final fav = user.isFavorite('hadis:${hadith.id}');
    final cs = context.cs;
    final share = '"${hadith.text}"\n\n${hadith.narrator} – ${hadith.source}';
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 12, 8, 8),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                InfoPill(hadith.topic),
                const Spacer(),
                IconButton(
                  visualDensity: VisualDensity.compact,
                  icon: Icon(fav ? Icons.favorite : Icons.favorite_border, color: fav ? cs.tertiary : null),
                  onPressed: () => user.toggleFavorite('hadis:${hadith.id}'),
                ),
                IconButton(
                  visualDensity: VisualDensity.compact,
                  icon: const Icon(Icons.share_outlined),
                  onPressed: () => shareText(context, share),
                ),
              ],
            ),
            Padding(
              padding: const EdgeInsets.only(right: 8),
              child: SelectableText(hadith.text, style: const TextStyle(fontSize: 15.5, height: 1.6)),
            ),
            const SizedBox(height: 6),
            Text(
              '${hadith.narrator} · ${hadith.source}',
              style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.6)),
            ),
          ],
        ),
      ),
    );
  }
}

class _FortyList extends StatelessWidget {
  const _FortyList();

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<FortyHadith>>(
      future: context.read<ContentRepository>().fortyHadith(),
      builder: (context, snap) {
        if (!snap.hasData) return const LoadingView();
        final list = snap.data!;
        return ReadableWidth(
          child: ListView(
            padding: const EdgeInsets.all(12),
            children: [
              Text(
                'İmam Nevevî\'nin (ö. 1277) dinin temel esaslarını özetleyen kırk iki hadislik meşhur derlemesi. '
                'Âlimler bu hadisleri "İslâm\'ın üzerinde döndüğü eksenler" olarak nitelemiştir.',
                style: TextStyle(color: context.cs.onSurface.withValues(alpha: 0.75), height: 1.45),
              ),
              const SizedBox(height: 10),
              for (final h in list)
                Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ExpansionTile(
                    leading: AyahMedallion(number: h.number, size: 36),
                    title: Text(h.turkish, maxLines: 2, overflow: TextOverflow.ellipsis),
                    subtitle: Text(h.source, style: TextStyle(color: context.kc.gold, fontSize: 12)),
                    childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 14),
                    expandedCrossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (h.arabic.isNotEmpty) ArabicText(h.arabic, family: 'Amiri', scale: 0.72),
                      const SizedBox(height: 8),
                      SelectableText(h.turkish, style: const TextStyle(height: 1.6)),
                      Align(
                        alignment: Alignment.centerRight,
                        child: TextButton.icon(
                          onPressed: () => shareText(context, '${h.turkish}\n\n(${h.source}; Nevevî, Kırk Hadis ${h.number})'),
                          icon: const Icon(Icons.share_outlined, size: 18),
                          label: const Text('Paylaş'),
                        ),
                      ),
                    ],
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}
