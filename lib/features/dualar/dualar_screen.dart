import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/turkish.dart';
import '../../core/user_data.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/dua_card.dart';
import '../../widgets/ornaments.dart';

/// Dualar kütüphanesi: özel dualar, namaz duaları, Kur'an duaları,
/// peygamberlerin duaları, ilim duaları ve daha fazlası.
class DualarScreen extends StatefulWidget {
  const DualarScreen({super.key, this.initialCategory});

  final String? initialCategory;

  static Route<void> route({String? initialCategory}) =>
      MaterialPageRoute(builder: (_) => DualarScreen(initialCategory: initialCategory));

  @override
  State<DualarScreen> createState() => _DualarScreenState();
}

class _DualarScreenState extends State<DualarScreen> {
  late Future<(List<DuaCategory>, List<ProphetDua>)> _data;
  String _query = '';

  @override
  void initState() {
    super.initState();
    final c = context.read<ContentRepository>();
    _data = Future.wait([c.duaCategories(), c.prophetDuas()])
        .then((r) => (r[0] as List<DuaCategory>, r[1] as List<ProphetDua>));
  }

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<(List<DuaCategory>, List<ProphetDua>)>(
      future: _data,
      builder: (context, snap) {
        if (!snap.hasData) return const Scaffold(body: LoadingView());
        final (cats, prophets) = snap.data!;
        final tabs = <(String, String, IconData)>[
          ('ozel', 'Özel Dualar', iconFor('ozel')),
          ('peygamber', 'Peygamberlerin Duaları', iconFor('peygamber')),
          for (final c in cats.where((c) => c.id != 'ozel')) (c.id, c.name, iconFor(c.icon)),
          ('favori', 'Favorilerim', Icons.favorite_outline),
        ];
        final initial = tabs.indexWhere((t) => t.$1 == widget.initialCategory);
        return DefaultTabController(
          length: tabs.length,
          initialIndex: initial < 0 ? 0 : initial,
          child: Scaffold(
            appBar: AppBar(
              title: const Text('Dualar'),
              flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
              bottom: PreferredSize(
                preferredSize: const Size.fromHeight(108),
                child: Column(
                  children: [
                    Padding(
                      padding: const EdgeInsets.fromLTRB(12, 0, 12, 6),
                      child: TextField(
                        onChanged: (v) => setState(() => _query = v),
                        decoration: InputDecoration(
                          isDense: true,
                          prefixIcon: const Icon(Icons.search),
                          hintText: 'Dua ara (ör. şifa, sınav, borç, Yâsîn)',
                          fillColor: context.cs.surface,
                        ),
                      ),
                    ),
                    TabBar(
                      isScrollable: true,
                      tabAlignment: TabAlignment.start,
                      labelColor: context.kc.onHeader,
                      unselectedLabelColor: context.kc.onHeader.withValues(alpha: 0.7),
                      indicatorColor: context.kc.gold,
                      tabs: [for (final t in tabs) Tab(icon: Icon(t.$3, size: 18), text: t.$2, iconMargin: EdgeInsets.zero)],
                    ),
                  ],
                ),
              ),
            ),
            body: _query.trim().length >= 2
                ? _SearchResults(query: _query, cats: cats, prophets: prophets)
                : TabBarView(
                    children: [
                      for (final t in tabs)
                        switch (t.$1) {
                          'peygamber' => _ProphetList(items: prophets),
                          'favori' => _Favorites(cats: cats, prophets: prophets),
                          _ => _CategoryList(category: cats.firstWhere((c) => c.id == t.$1)),
                        },
                    ],
                  ),
          ),
        );
      },
    );
  }
}

class _CategoryList extends StatelessWidget {
  const _CategoryList({required this.category});
  final DuaCategory category;

  @override
  Widget build(BuildContext context) => ReadableWidth(
        child: ListView(
          padding: const EdgeInsets.all(12),
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 0, 4, 10),
              child: Text(category.description, style: TextStyle(color: context.cs.onSurface.withValues(alpha: 0.75), height: 1.45)),
            ),
            for (var i = 0; i < category.duas.length; i++)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: DuaCard(dua: category.duas[i], initiallyExpanded: i == 0),
              ),
          ],
        ),
      );
}

class _ProphetList extends StatelessWidget {
  const _ProphetList({required this.items});
  final List<ProphetDua> items;

  @override
  Widget build(BuildContext context) => ReadableWidth(
        child: ListView(
          padding: const EdgeInsets.all(12),
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(4, 0, 4, 10),
              child: Text(
                'Kur\'an-ı Kerim\'de ve sahih kaynaklarda nakledilen, peygamberlerin zor anlarda, şükür anlarında ve '
                'yeni başlangıçlarda Rablerine yaptıkları dualar ve hikâyeleri.',
                style: TextStyle(color: context.cs.onSurface.withValues(alpha: 0.75), height: 1.45),
              ),
            ),
            for (var i = 0; i < items.length; i++)
              Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: DuaCard(dua: items[i].dua, prophet: items[i].prophet, initiallyExpanded: i == 0),
              ),
          ],
        ),
      );
}

class _Favorites extends StatelessWidget {
  const _Favorites({required this.cats, required this.prophets});
  final List<DuaCategory> cats;
  final List<ProphetDua> prophets;

  @override
  Widget build(BuildContext context) {
    final favs = context.watch<UserData>().favorites;
    final list = <(DuaText, String?)>[
      for (final c in cats)
        for (final d in c.duas)
          if (favs.contains('dua:${d.id}')) (d, null),
      for (final p in prophets)
        if (favs.contains('dua:${p.dua.id}')) (p.dua, p.prophet),
    ];
    if (list.isEmpty) {
      return const MessageView(
        icon: Icons.favorite_border,
        title: 'Henüz favori dua yok',
        message: 'Duaların yanındaki kalp simgesine dokunarak buraya ekleyebilirsiniz.',
      );
    }
    return ReadableWidth(
      child: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          for (final (d, p) in list)
            Padding(padding: const EdgeInsets.only(bottom: 10), child: DuaCard(dua: d, prophet: p, initiallyExpanded: false)),
        ],
      ),
    );
  }
}

class _SearchResults extends StatelessWidget {
  const _SearchResults({required this.query, required this.cats, required this.prophets});
  final String query;
  final List<DuaCategory> cats;
  final List<ProphetDua> prophets;

  bool _match(DuaText d, String q, [String extra = '']) => foldTr(
        '${d.title} ${d.okunus ?? ''} ${d.meal ?? ''} ${d.virtue ?? ''} ${d.source ?? ''} ${d.context ?? ''} $extra',
      ).contains(q);

  @override
  Widget build(BuildContext context) {
    final q = foldTr(query);
    final results = <(DuaText, String?)>[
      for (final c in cats)
        for (final d in c.duas)
          if (_match(d, q, c.name)) (d, null),
      for (final p in prophets)
        if (_match(p.dua, q, p.prophet)) (p.dua, p.prophet),
    ];
    if (results.isEmpty) return const MessageView(icon: Icons.search_off, title: 'Dua bulunamadı');
    return ReadableWidth(
      child: ListView(
        padding: const EdgeInsets.all(12),
        children: [
          for (final (d, p) in results)
            Padding(padding: const EdgeInsets.only(bottom: 10), child: DuaCard(dua: d, prophet: p, initiallyExpanded: false)),
        ],
      ),
    );
  }
}
