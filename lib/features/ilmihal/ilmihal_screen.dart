import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/turkish.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/dua_card.dart';
import '../../widgets/ornaments.dart';
import '../esma/esma_screen.dart';
import '../prayer/prayer_screen.dart';
import '../prayer/qibla_compass_screen.dart';
import '../soru/soru_screen.dart';
import 'namaz_guide_screen.dart';

IconData ilmihalIcon(String name) => switch (name) {
      'iman' => Icons.verified_outlined,
      'islam' => Icons.looks_5_outlined,
      'temizlik' => Icons.water_drop_outlined,
      'namaz' => Icons.mosque_outlined,
      'oruc' => Icons.nightlight_outlined,
      'zekat' => Icons.volunteer_activism_outlined,
      'kurban' => Icons.pets_outlined,
      'hac' => Icons.travel_explore,
      'hayat' => Icons.balance_outlined,
      'cenaze' => Icons.local_florist_outlined,
      _ => Icons.menu_book_outlined,
    };

/// Uygulama içi bağlantıları açar (ilmihal konularındaki “ara” alanı).
void openIlmihalLink(BuildContext context, String link) {
  final nav = Navigator.of(context);
  switch (link) {
    case 'namaz_rehberi':
      nav.push(NamazGuideScreen.route());
    case 'namaz_vakitleri':
      nav.push(PrayerScreen.route());
    case 'esma':
      nav.push(EsmaScreen.route());
    case 'kible':
      nav.push(QiblaCompassScreen.route());
    default:
      nav.push(IlmihalTopicScreen.route(link));
  }
}

String _linkLabel(String link) => switch (link) {
      'namaz_rehberi' => 'Namaz Rehberini aç',
      'namaz_vakitleri' => 'Namaz vakitlerini aç',
      'esma' => "Esmâü'l-Hüsnâ'yı aç",
      'kible' => 'Kıble pusulasını aç',
      _ => 'Adım adım anlatımı aç',
    };

/// İlmihal sekmesi: arama, hızlı erişim ve bölümler.
class IlmihalScreen extends StatefulWidget {
  const IlmihalScreen({super.key});

  @override
  State<IlmihalScreen> createState() => _IlmihalScreenState();
}

class _IlmihalScreenState extends State<IlmihalScreen> {
  final _search = TextEditingController();
  late final Future<(List<IlmihalSection>, List<FaqItem>)> _data = () async {
    final repo = context.read<ContentRepository>();
    return (await repo.ilmihal(), await repo.faq());
  }();
  String _q = '';

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: FutureBuilder(
        future: _data,
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingView();
          final (sections, faq) = snap.data!;
          return CustomScrollView(
            slivers: [
              SliverAppBar(
                pinned: true,
                title: const Text('İlmihal'),
                flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
              ),
              SliverToBoxAdapter(
                child: ReadableWidth(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
                    child: OrnateHeader(
                      title: 'Dinimi Öğreniyorum',
                      subtitle: 'İman, ibadet ve ahlak bilgileri; Diyanet İlmihali çizgisinde, Hanefî mezhebine göre.',
                      arabic: 'عِلْمُ الْحَالِ',
                      bottom: TextField(
                        controller: _search,
                        onChanged: (v) => setState(() => _q = v),
                        decoration: InputDecoration(
                          hintText: 'Ara: abdest, sehiv secdesi, fitre, kaza…',
                          prefixIcon: const Icon(Icons.search),
                          fillColor: context.cs.surface,
                          suffixIcon: _q.isEmpty
                              ? null
                              : IconButton(
                                  icon: const Icon(Icons.close),
                                  onPressed: () => setState(() {
                                    _search.clear();
                                    _q = '';
                                  }),
                                ),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              if (_q.trim().length >= 2)
                ..._results(sections, faq)
              else ...[
                SliverToBoxAdapter(child: ReadableWidth(child: _QuickActions())),
                SliverToBoxAdapter(
                  child: ReadableWidth(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(12, 8, 12, 4),
                      child: OrnamentDivider(label: 'Bölümler'),
                    ),
                  ),
                ),
                SliverList.builder(
                  itemCount: sections.length,
                  itemBuilder: (context, i) => ReadableWidth(child: _SectionTile(section: sections[i])),
                ),
                const SliverToBoxAdapter(child: SizedBox(height: 24)),
              ],
            ],
          );
        },
      ),
    );
  }

  List<Widget> _results(List<IlmihalSection> sections, List<FaqItem> faq) {
    final q = foldTr(_q);
    final topics = [
      for (final s in sections)
        for (final t in s.topics)
          if (foldTr('${t.title} ${t.summary} ${t.body}').contains(q)) (s, t),
    ];
    final questions = [
      for (final f in faq)
        if (foldTr('${f.question} ${f.keywords.join(' ')} ${f.answer}').contains(q)) f,
    ];
    if (topics.isEmpty && questions.isEmpty) {
      return [
        SliverToBoxAdapter(
          child: MessageView(
            icon: Icons.search_off,
            title: 'Sonuç bulunamadı',
            message: 'Farklı bir kelimeyle arayın ya da sorunuzu Dini Sorular bölümünde sorun.',
            action: FilledButton.icon(
              icon: const Icon(Icons.forum_outlined),
              label: const Text('Dini Sorular'),
              onPressed: () => Navigator.of(context).push(SoruScreen.route(initial: _q)),
            ),
          ),
        ),
      ];
    }
    return [
      SliverToBoxAdapter(
        child: ReadableWidth(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              if (topics.isNotEmpty) Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
                child: Text('Konular (${topics.length})', style: context.tt.titleSmall),
              ),
              for (final (s, t) in topics)
                ListTile(
                  leading: Icon(ilmihalIcon(s.icon), color: context.kc.gold),
                  title: Text(t.title),
                  subtitle: Text('${s.name} · ${t.summary}', maxLines: 2, overflow: TextOverflow.ellipsis),
                  onTap: () => Navigator.of(context).push(IlmihalTopicScreen.route(t.id)),
                ),
              if (questions.isNotEmpty) Padding(
                padding: const EdgeInsets.fromLTRB(16, 14, 16, 4),
                child: Text('Sık sorulanlar (${questions.length})', style: context.tt.titleSmall),
              ),
              for (final f in questions) FaqTile(item: f),
              const SizedBox(height: 24),
            ],
          ),
        ),
      ),
    ];
  }
}

class _QuickActions extends StatelessWidget {
  @override
  Widget build(BuildContext context) {
    final items = [
      (Icons.accessibility_new, 'Namaz Rehberi', 'Adım adım kılınış', () => Navigator.of(context).push(NamazGuideScreen.route())),
      (Icons.explore_outlined, 'Kıble Pusulası', 'Canlı yön bulma', () => Navigator.of(context).push(QiblaCompassScreen.route())),
      (Icons.campaign_outlined, 'Ezan ve Vakitler', 'Vakitler ve ezan sesi', () => Navigator.of(context).push(PrayerScreen.route())),
      (Icons.forum_outlined, 'Dini Sorular', 'Sorunu sor, cevap al', () => Navigator.of(context).push(SoruScreen.route())),
      (Icons.quiz_outlined, 'Sık Sorulanlar', 'Kısa cevaplar', () => Navigator.of(context).push(FaqScreen.route())),
    ];
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 0),
      child: LayoutBuilder(builder: (context, c) {
        final cols = c.maxWidth > 640 ? 3 : 2;
        final w = (c.maxWidth - (cols - 1) * 10) / cols;
        return Wrap(
          spacing: 10,
          runSpacing: 10,
          children: [
            for (final (icon, title, sub, onTap) in items)
              SizedBox(
                width: w,
                child: Card(
                  margin: EdgeInsets.zero,
                  child: InkWell(
                    borderRadius: BorderRadius.circular(18),
                    onTap: onTap,
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        children: [
                          Icon(icon, color: context.kc.gold, size: 28),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(title, style: TextStyle(fontWeight: FontWeight.w700, color: context.cs.primary)),
                                Text(sub,
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: TextStyle(fontSize: 12, color: context.cs.onSurface.withValues(alpha: 0.65))),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
          ],
        );
      }),
    );
  }
}

class _SectionTile extends StatelessWidget {
  const _SectionTile({required this.section});
  final IlmihalSection section;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return Card(
      margin: const EdgeInsets.fromLTRB(12, 0, 12, 10),
      child: ListTile(
        contentPadding: const EdgeInsets.fromLTRB(16, 8, 12, 8),
        leading: CircleAvatar(
          backgroundColor: cs.primary.withValues(alpha: 0.1),
          child: Icon(ilmihalIcon(section.icon), color: cs.primary),
        ),
        title: Text(section.name, style: const TextStyle(fontWeight: FontWeight.w700)),
        subtitle: Text('${section.description}\n${section.topics.length} konu'),
        isThreeLine: true,
        trailing: const Icon(Icons.chevron_right),
        onTap: () => Navigator.of(context).push(IlmihalSectionScreen.route(section)),
      ),
    );
  }
}

class IlmihalSectionScreen extends StatelessWidget {
  const IlmihalSectionScreen({super.key, required this.section});
  final IlmihalSection section;

  static Route<void> route(IlmihalSection s) => MaterialPageRoute(builder: (_) => IlmihalSectionScreen(section: s));

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(section.name), flexibleSpace: const OrnamentBackground(child: SizedBox.expand())),
      body: ReadableWidth(
        child: ListView(
          padding: const EdgeInsets.all(12),
          children: [
            Text(section.description, style: TextStyle(color: context.cs.onSurface.withValues(alpha: 0.75), height: 1.45)),
            const SizedBox(height: 8),
            for (final (i, t) in section.topics.indexed)
              Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: ListTile(
                  leading: CircleAvatar(radius: 15, child: Text('${i + 1}', style: const TextStyle(fontSize: 13))),
                  title: Text(t.title, style: const TextStyle(fontWeight: FontWeight.w600)),
                  subtitle: Text(t.summary),
                  trailing: const Icon(Icons.chevron_right),
                  onTap: () => Navigator.of(context).push(IlmihalTopicScreen.route(t.id)),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class IlmihalTopicScreen extends StatelessWidget {
  const IlmihalTopicScreen({super.key, required this.topicId});
  final String topicId;

  static Route<void> route(String id) => MaterialPageRoute(builder: (_) => IlmihalTopicScreen(topicId: id));

  @override
  Widget build(BuildContext context) {
    return FutureBuilder(
      future: context.read<ContentRepository>().ilmihalTopic(topicId),
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) return const Scaffold(body: LoadingView());
        final found = snap.data;
        if (found == null) {
          return Scaffold(
            appBar: AppBar(),
            body: const MessageView(icon: Icons.help_outline, title: 'Konu bulunamadı'),
          );
        }
        final (section, t) = found;
        final cs = context.cs;
        return Scaffold(
          appBar: AppBar(
            title: Text(section.name),
            flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
            actions: [
              IconButton(
                tooltip: 'Paylaş',
                icon: const Icon(Icons.share_outlined),
                onPressed: () => shareText(context, '${t.title}\n\n${t.body}\n\nKaynak: ${t.source}', subject: t.title),
              ),
            ],
          ),
          body: ReadableWidth(
            child: ListView(
              padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
              children: [
                Text(t.title,
                    style: TextStyle(fontFamily: 'Playfair', fontSize: 26, fontWeight: FontWeight.w700, color: cs.primary)),
                const SizedBox(height: 6),
                Text(t.summary, style: TextStyle(color: context.kc.gold, fontWeight: FontWeight.w600, height: 1.4)),
                const SizedBox(height: 14),
                SimpleMarkdown(t.body),
                if (t.link != null) ...[
                  const SizedBox(height: 14),
                  FilledButton.tonalIcon(
                    icon: const Icon(Icons.arrow_forward),
                    label: Text(_linkLabel(t.link!)),
                    onPressed: () => openIlmihalLink(context, t.link!),
                  ),
                ],
                if (t.duaIds.isNotEmpty) ...[
                  const SizedBox(height: 20),
                  OrnamentDivider(label: 'Dualar'),
                  const SizedBox(height: 8),
                  for (final id in t.duaIds) DuaById(id: id, expanded: false),
                ],
                if (t.ayahRefs.isNotEmpty) ...[
                  const SizedBox(height: 20),
                  OrnamentDivider(label: 'İlgili ayetler'),
                  const SizedBox(height: 8),
                  for (final r in t.ayahRefs)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: AyahRefCard(reference: r, compact: true),
                    ),
                ],
                const SizedBox(height: 20),
                Text('Kaynak: ${t.source}', style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.6))),
                const SizedBox(height: 12),
                OutlinedButton.icon(
                  icon: const Icon(Icons.forum_outlined),
                  label: const Text('Bu konuda soru sor'),
                  onPressed: () => Navigator.of(context).push(SoruScreen.route(topic: t.title)),
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

/// Sık sorulan sorular.
class FaqScreen extends StatefulWidget {
  const FaqScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const FaqScreen());

  @override
  State<FaqScreen> createState() => _FaqScreenState();
}

class _FaqScreenState extends State<FaqScreen> {
  String _q = '';

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Sık Sorulan Sorular'), flexibleSpace: const OrnamentBackground(child: SizedBox.expand())),
      body: FutureBuilder<List<FaqItem>>(
        future: context.read<ContentRepository>().faq(),
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingView();
          final q = foldTr(_q);
          final list = q.length < 2
              ? snap.data!
              : snap.data!.where((f) => foldTr('${f.question} ${f.keywords.join(' ')} ${f.answer}').contains(q)).toList();
          return ReadableWidth(
            child: ListView(
              padding: const EdgeInsets.all(12),
              children: [
                TextField(
                  onChanged: (v) => setState(() => _q = v),
                  decoration: const InputDecoration(hintText: 'Sorularda ara', prefixIcon: Icon(Icons.search)),
                ),
                const SizedBox(height: 8),
                for (final f in list) FaqTile(item: f),
                const SizedBox(height: 12),
                Card(
                  child: ListTile(
                    leading: Icon(Icons.forum_outlined, color: context.kc.gold),
                    title: const Text('Aradığınızı bulamadınız mı?'),
                    subtitle: const Text('Sorunuzu Dini Sorular bölümünde sorabilirsiniz.'),
                    trailing: const Icon(Icons.chevron_right),
                    onTap: () => Navigator.of(context).push(SoruScreen.route(initial: _q)),
                  ),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class FaqTile extends StatelessWidget {
  const FaqTile({super.key, required this.item});
  final FaqItem item;

  @override
  Widget build(BuildContext context) {
    return Card(
      margin: const EdgeInsets.fromLTRB(4, 0, 4, 8),
      child: ExpansionTile(
        shape: const Border(),
        leading: Icon(Icons.help_outline, color: context.kc.gold),
        title: Text(item.question, style: const TextStyle(fontWeight: FontWeight.w600)),
        childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
        expandedCrossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SimpleMarkdown(item.answer),
          if (item.topicId != null)
            TextButton.icon(
              icon: const Icon(Icons.menu_book_outlined, size: 18),
              label: const Text('Konunun tamamını oku'),
              onPressed: () => Navigator.of(context).push(IlmihalTopicScreen.route(item.topicId!)),
            ),
        ],
      ),
    );
  }
}
