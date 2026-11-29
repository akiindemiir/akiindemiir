import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import '../settings/settings_screen.dart';

/// Türk-İslâm Mirası: büyükler, devletler, eserler, sanatlar ve mimari.
class HeritageScreen extends StatelessWidget {
  const HeritageScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const HeritageScreen());

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<List<HeritageSection>>(
      future: context.read<ContentRepository>().heritage(),
      builder: (context, snap) {
        if (!snap.hasData) return const Scaffold(body: LoadingView());
        final sections = snap.data!;
        return DefaultTabController(
          length: sections.length,
          child: Scaffold(
            appBar: AppBar(
              title: const Text('Türk-İslâm Mirası'),
              flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
              actions: [
                IconButton(
                  tooltip: 'Temalar',
                  icon: const Icon(Icons.palette_outlined),
                  onPressed: () => Navigator.of(context).push(SettingsScreen.route()),
                ),
              ],
              bottom: TabBar(
                isScrollable: true,
                tabAlignment: TabAlignment.start,
                labelColor: context.kc.onHeader,
                unselectedLabelColor: context.kc.onHeader.withValues(alpha: 0.7),
                indicatorColor: context.kc.gold,
                tabs: [for (final s in sections) Tab(text: s.name)],
              ),
            ),
            body: TabBarView(
              children: [
                for (final s in sections)
                  ReadableWidth(
                    child: ListView(
                      padding: const EdgeInsets.all(12),
                      children: [
                        Text(s.description, style: TextStyle(color: context.cs.onSurface.withValues(alpha: 0.75), height: 1.45)),
                        const SizedBox(height: 10),
                        for (final e in s.entries) _EntryCard(entry: e),
                      ],
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _EntryCard extends StatelessWidget {
  const _EntryCard({required this.entry});
  final HeritageEntry entry;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final kc = context.kc;
    return Card(
      margin: const EdgeInsets.only(bottom: 10),
      child: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                CustomPaint(size: const Size(22, 22), painter: _StarPainter(kc.gold)),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(entry.title, style: TextStyle(fontFamily: 'Playfair', fontWeight: FontWeight.w700, fontSize: 18, color: cs.primary)),
                      if (entry.subtitle.isNotEmpty)
                        Text(entry.subtitle, style: TextStyle(fontSize: 12.5, color: kc.gold, fontWeight: FontWeight.w600)),
                    ],
                  ),
                ),
              ],
            ),
            const SizedBox(height: 8),
            Text(entry.body, style: const TextStyle(height: 1.55)),
            if (entry.quote != null) ...[
              const SizedBox(height: 10),
              Container(
                padding: const EdgeInsets.all(10),
                decoration: BoxDecoration(
                  color: kc.ayahHighlight,
                  border: Border(left: BorderSide(color: kc.gold, width: 3)),
                ),
                child: Text(entry.quote!, style: const TextStyle(fontStyle: FontStyle.italic, height: 1.5)),
              ),
            ],
            if (entry.works.isNotEmpty) ...[
              const SizedBox(height: 10),
              Wrap(
                spacing: 6,
                runSpacing: 6,
                children: [for (final w in entry.works) InfoPill(w, icon: Icons.menu_book_outlined)],
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _StarPainter extends CustomPainter {
  _StarPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    canvas.drawPath(star8Path(c, size.width / 2, size.width / 2.6), Paint()..color = color);
  }

  @override
  bool shouldRepaint(covariant _StarPainter oldDelegate) => oldDelegate.color != color;
}
