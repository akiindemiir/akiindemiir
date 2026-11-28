import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/turkish.dart';
import '../../core/user_data.dart';
import '../../data/models.dart';
import '../../data/quran_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import 'reader_screen.dart';
import 'search_screen.dart';

/// Kur'an sekmesi: sûreler, cüzler, yer imleri ve hatim takibi.
class QuranHomeScreen extends StatelessWidget {
  const QuranHomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Kur\'an-ı Kerîm'),
          flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
          actions: [
            IconButton(
              tooltip: 'Ara',
              icon: const Icon(Icons.search),
              onPressed: () => Navigator.of(context).push(SearchScreen.route()),
            ),
          ],
          bottom: TabBar(
            isScrollable: false,
            labelColor: context.kc.onHeader,
            unselectedLabelColor: context.kc.onHeader.withValues(alpha: 0.7),
            indicatorColor: context.kc.gold,
            indicatorWeight: 3,
            tabs: const [
              Tab(text: 'Sûreler'),
              Tab(text: 'Cüzler'),
              Tab(text: 'Yer İmleri'),
              Tab(text: 'Hatim'),
            ],
          ),
        ),
        body: const TabBarView(
          children: [_SurahList(), _JuzList(), _BookmarkList(), _HatimView()],
        ),
      ),
    );
  }
}

class _SurahList extends StatefulWidget {
  const _SurahList();

  @override
  State<_SurahList> createState() => _SurahListState();
}

class _SurahListState extends State<_SurahList> {
  String _query = '';
  bool _byRevelation = false;

  @override
  Widget build(BuildContext context) {
    final quran = context.read<QuranRepository>();
    final user = context.watch<UserData>();
    final q = foldTr(_query);
    var list = quran.surahs.where((s) {
      if (q.isEmpty) return true;
      return foldTr(s.name).contains(q) || foldTr(s.meaning).contains(q) || '${s.number}' == q;
    }).toList();
    if (_byRevelation) list.sort((a, b) => a.order.compareTo(b.order));
    final last = user.lastRead;

    return ReadableWidth(
      child: CustomScrollView(
        slivers: [
          SliverToBoxAdapter(
            child: Padding(
              padding: const EdgeInsets.fromLTRB(12, 12, 12, 4),
              child: Column(
                children: [
                  if (last != null) _ContinueCard(last: last),
                  if (last != null) const SizedBox(height: 10),
                  TextField(
                    decoration: const InputDecoration(
                      prefixIcon: Icon(Icons.search),
                      hintText: 'Sûre adı veya numarası (ör. Yâsîn, 36)',
                      isDense: true,
                    ),
                    onChanged: (v) => setState(() => _query = v),
                  ),
                  const SizedBox(height: 8),
                  Row(
                    children: [
                      ChoiceChip(
                        label: const Text('Mushaf sırası'),
                        selected: !_byRevelation,
                        onSelected: (_) => setState(() => _byRevelation = false),
                      ),
                      const SizedBox(width: 8),
                      ChoiceChip(
                        label: const Text('İniş (nüzul) sırası'),
                        selected: _byRevelation,
                        onSelected: (_) => setState(() => _byRevelation = true),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ),
          SliverList.builder(
            itemCount: list.length,
            itemBuilder: (context, i) => _SurahTile(
              meta: list[i],
              read: user.readSurahs.contains(list[i].number),
              showOrder: _byRevelation,
            ),
          ),
          const SliverToBoxAdapter(child: SizedBox(height: 24)),
        ],
      ),
    );
  }
}

class _ContinueCard extends StatelessWidget {
  const _ContinueCard({required this.last});
  final AyahRef last;

  @override
  Widget build(BuildContext context) {
    final meta = context.read<QuranRepository>().surah(last.surah);
    final kc = context.kc;
    return InkWell(
      borderRadius: BorderRadius.circular(18),
      onTap: () => Navigator.of(context).push(ReaderScreen.route(last.surah, ayah: last.ayah)),
      child: OrnamentBackground(
        borderRadius: BorderRadius.circular(18),
        padding: const EdgeInsets.all(14),
        child: Row(
          children: [
            Icon(Icons.bookmark_added, color: kc.gold),
            const SizedBox(width: 12),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Kaldığın yerden devam et', style: TextStyle(color: kc.onHeader.withValues(alpha: 0.85), fontSize: 12.5)),
                  Text(
                    '${meta.displayName}, ${last.ayah}. ayet',
                    style: TextStyle(color: kc.onHeader, fontWeight: FontWeight.w700, fontSize: 16),
                  ),
                ],
              ),
            ),
            Icon(Icons.arrow_forward_ios, color: kc.onHeader, size: 16),
          ],
        ),
      ),
    );
  }
}

class _SurahTile extends StatelessWidget {
  const _SurahTile({required this.meta, required this.read, required this.showOrder});

  final SurahMeta meta;
  final bool read;
  final bool showOrder;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return ListTile(
      onTap: () => Navigator.of(context).push(ReaderScreen.route(meta.number)),
      leading: AyahMedallion(number: showOrder ? meta.order : meta.number, size: 42),
      title: Row(
        children: [
          Flexible(child: Text(meta.name, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16.5))),
          if (read) ...[const SizedBox(width: 6), Icon(Icons.check_circle, size: 16, color: context.kc.gold)],
        ],
      ),
      subtitle: Text(
        showOrder
            ? '${meta.number}. sûre · ${meta.place} · ${meta.ayahCount} ayet'
            : '${meta.meaning} · ${meta.place} · ${meta.ayahCount} ayet',
        maxLines: 1,
        overflow: TextOverflow.ellipsis,
        style: TextStyle(color: cs.onSurface.withValues(alpha: 0.65)),
      ),
      trailing: Text(
        meta.arabicName,
        textDirection: TextDirection.rtl,
        style: TextStyle(fontFamily: 'Amiri', fontSize: 22, color: cs.primary),
      ),
    );
  }
}

class _JuzList extends StatelessWidget {
  const _JuzList();

  @override
  Widget build(BuildContext context) {
    final quran = context.read<QuranRepository>();
    return ReadableWidth(
      child: GridView.builder(
        padding: const EdgeInsets.all(12),
        gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
          maxCrossAxisExtent: 260,
          mainAxisExtent: 96,
          crossAxisSpacing: 10,
          mainAxisSpacing: 10,
        ),
        itemCount: quran.juzs.length,
        itemBuilder: (context, i) {
          final j = quran.juzs[i];
          final s1 = quran.surah(j.start.surah);
          final s2 = quran.surah(j.end.surah);
          return Card(
            child: InkWell(
              borderRadius: BorderRadius.circular(18),
              onTap: () => Navigator.of(context).push(ReaderScreen.route(j.start.surah, ayah: j.start.ayah)),
              child: Padding(
                padding: const EdgeInsets.all(12),
                child: Row(
                  children: [
                    AyahMedallion(number: j.number, size: 44),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text('${j.number}. Cüz', style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                          const SizedBox(height: 2),
                          Text(
                            '${s1.name} ${j.start.ayah} – ${s2.name} ${j.end.ayah}',
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontSize: 12.5, color: context.cs.onSurface.withValues(alpha: 0.65)),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ),
          );
        },
      ),
    );
  }
}

class _BookmarkList extends StatelessWidget {
  const _BookmarkList();

  @override
  Widget build(BuildContext context) {
    final user = context.watch<UserData>();
    final quran = context.read<QuranRepository>();
    final mealId = context.select<AppSettings, String>((s) => s.mealId == 'diyanet_resmi' ? 'diyanet' : s.mealId);
    final items = user.bookmarks;
    if (items.isEmpty) {
      return const MessageView(
        icon: Icons.bookmark_border,
        title: 'Henüz yer imi yok',
        message: 'Okurken bir ayetin altındaki "İşaretle" düğmesine dokunarak buraya ekleyebilirsiniz.',
      );
    }
    return ReadableWidth(
      child: ListView.separated(
        padding: const EdgeInsets.all(12),
        itemCount: items.length,
        separatorBuilder: (_, _) => const SizedBox(height: 8),
        itemBuilder: (context, i) {
          final b = items[i];
          final meta = quran.surah(b.ref.surah);
          return Card(
            child: InkWell(
              borderRadius: BorderRadius.circular(18),
              onTap: () => Navigator.of(context).push(ReaderScreen.route(b.ref.surah, ayah: b.ref.ayah)),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: FutureBuilder<Ayah>(
                  future: quran.ayah(b.ref, mealId: mealId),
                  builder: (context, snap) {
                    final a = snap.data;
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Row(
                          children: [
                            Icon(Icons.bookmark, color: context.kc.gold, size: 18),
                            const SizedBox(width: 6),
                            Expanded(
                              child: Text(
                                '${meta.name} ${b.ref.surah}:${b.ref.ayah}',
                                style: TextStyle(fontWeight: FontWeight.w700, color: context.cs.primary),
                              ),
                            ),
                            Text(formatTrDate(b.createdAt, weekday: false), style: const TextStyle(fontSize: 12)),
                            IconButton(
                              visualDensity: VisualDensity.compact,
                              icon: const Icon(Icons.edit_note),
                              tooltip: 'Not ekle',
                              onPressed: () => _editNote(context, b),
                            ),
                            IconButton(
                              visualDensity: VisualDensity.compact,
                              icon: const Icon(Icons.delete_outline),
                              tooltip: 'Kaldır',
                              onPressed: () => user.toggleBookmark(b.ref),
                            ),
                          ],
                        ),
                        if (a != null) ...[
                          ArabicText(a.arabic, scale: 0.8),
                          Text(a.meal ?? '', maxLines: 3, overflow: TextOverflow.ellipsis),
                        ],
                        if (b.note.isNotEmpty) ...[
                          const SizedBox(height: 6),
                          Text('Not: ${b.note}', style: const TextStyle(fontStyle: FontStyle.italic)),
                        ],
                      ],
                    );
                  },
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  Future<void> _editNote(BuildContext context, Bookmark b) async {
    final c = TextEditingController(text: b.note);
    final result = await showDialog<String>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Ayet notu'),
        content: TextField(controller: c, maxLines: 4, autofocus: true),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Vazgeç')),
          FilledButton(onPressed: () => Navigator.pop(ctx, c.text), child: const Text('Kaydet')),
        ],
      ),
    );
    if (result != null && context.mounted) context.read<UserData>().setBookmarkNote(b.ref, result.trim());
  }
}

class _HatimView extends StatelessWidget {
  const _HatimView();

  @override
  Widget build(BuildContext context) {
    final user = context.watch<UserData>();
    final quran = context.read<QuranRepository>();
    final read = user.readSurahs;
    final readAyahs = read.fold<int>(0, (sum, s) => sum + quran.surah(s).ayahCount);
    final progress = readAyahs / 6236;
    final cs = context.cs;
    return ReadableWidth(
      child: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                children: [
                  Text('Hatim Takibi', style: context.tt.titleLarge?.copyWith(color: cs.primary)),
                  const SizedBox(height: 12),
                  SizedBox(
                    width: 140,
                    height: 140,
                    child: Stack(
                      fit: StackFit.expand,
                      children: [
                        CircularProgressIndicator(
                          value: progress,
                          strokeWidth: 10,
                          color: context.kc.gold,
                          backgroundColor: cs.primary.withValues(alpha: 0.1),
                        ),
                        Center(
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Text('%${(progress * 100).toStringAsFixed(1)}',
                                  style: const TextStyle(fontSize: 26, fontWeight: FontWeight.w800)),
                              Text('${read.length}/114 sûre', style: const TextStyle(fontSize: 12)),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 12),
                  Text(
                    '$readAyahs / 6236 ayet okundu',
                    style: TextStyle(color: cs.onSurface.withValues(alpha: 0.7)),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Bir sûrenin sonuna kadar okuduğunuzda otomatik işaretlenir. Aşağıdan elle de '
                    'işaretleyebilirsiniz. Peygamber Efendimiz (s.a.v.) Abdullah b. Amr\'a "Kur\'an\'ı bir ayda hatmet" '
                    'buyurmuştur (Buhârî, Fezâilü\'l-Kur\'ân 34).',
                    textAlign: TextAlign.center,
                    style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.65)),
                  ),
                  if (read.isNotEmpty)
                    TextButton.icon(
                      onPressed: () async {
                        final ok = await showDialog<bool>(
                          context: context,
                          builder: (ctx) => AlertDialog(
                            title: const Text('Yeni hatme başla'),
                            content: const Text('Okundu işaretlerinin tamamı silinecek. Emin misiniz?'),
                            actions: [
                              TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Vazgeç')),
                              FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Sıfırla')),
                            ],
                          ),
                        );
                        if (ok == true) user.resetHatim();
                      },
                      icon: const Icon(Icons.restart_alt),
                      label: const Text('Yeni hatme başla'),
                    ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 6,
            runSpacing: 6,
            children: [
              for (final s in quran.surahs)
                FilterChip(
                  label: Text('${s.number}. ${s.name}'),
                  selected: read.contains(s.number),
                  onSelected: (v) => user.markSurahRead(s.number, read: v),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
