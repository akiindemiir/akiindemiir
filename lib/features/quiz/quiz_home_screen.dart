import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/user_data.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import 'quiz_play_screen.dart';

enum QuizMode {
  classic('Klasik', '10 soru · her soru için 20 saniye', Icons.school_outlined),
  ladder('Seviye Seviye', '15 soru · kolaydan zora · ilk hatada biter · 3 joker', Icons.stairs_outlined),
  rush('Zamana Karşı', '90 saniyede olabildiğince çok doğru', Icons.timer_outlined);

  const QuizMode(this.label, this.description, this.icon);
  final String label;
  final String description;
  final IconData icon;
}

/// Bilgi yarışması ana ekranı: kategori ve mod seçimi, rekorlar.
class QuizHomeScreen extends StatefulWidget {
  const QuizHomeScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const QuizHomeScreen());

  @override
  State<QuizHomeScreen> createState() => _QuizHomeScreenState();
}

class _QuizHomeScreenState extends State<QuizHomeScreen> {
  late Future<(List<QuizCategory>, List<QuizQuestion>)> _data;
  String? _category;
  QuizMode _mode = QuizMode.classic;

  @override
  void initState() {
    super.initState();
    final c = context.read<ContentRepository>();
    _data = Future.wait([c.quizCategories(), c.quizQuestions()])
        .then((r) => (r[0] as List<QuizCategory>, r[1] as List<QuizQuestion>));
  }

  String _key(String? cat, QuizMode m) => '${m.name}:${cat ?? 'karma'}';

  @override
  Widget build(BuildContext context) {
    final user = context.watch<UserData>();
    final stats = user.quizStats;
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Bilgi Yarışması'),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
      ),
      body: FutureBuilder<(List<QuizCategory>, List<QuizQuestion>)>(
        future: _data,
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingView();
          final (cats, questions) = snap.data!;
          int countOf(String? c) => questions.where((q) => c == null || q.category == c).length;
          final accuracy = (stats['answered'] ?? 0) == 0 ? 0 : ((stats['correct'] ?? 0) * 100 / stats['answered']!).round();
          return ReadableWidth(
            child: ListView(
              padding: const EdgeInsets.all(14),
              children: [
                OrnateHeader(
                  title: 'İlmini sına',
                  subtitle: 'Kur\'an, peygamberler, siyer, ibadet, hadis, İslâm ve Türk-İslâm tarihi üzerine '
                      '${questions.length} soru. Her cevaptan sonra kısa bir açıklama ile öğren.',
                  arabic: 'رَبِّ زِدْنِي عِلْمًا',
                  icon: Icons.emoji_events_outlined,
                  bottom: Row(
                    children: [
                      _Stat(label: 'Oyun', value: '${stats['played'] ?? 0}'),
                      _Stat(label: 'Doğru', value: '${stats['correct'] ?? 0}'),
                      _Stat(label: 'Başarı', value: '%$accuracy'),
                    ],
                  ),
                ),
                const OrnamentDivider(label: 'Oyun Modu'),
                for (final m in QuizMode.values)
                  Card(
                    margin: const EdgeInsets.only(bottom: 8),
                    color: _mode == m ? cs.primary.withValues(alpha: 0.08) : null,
                    child: ListTile(
                      leading: Icon(m.icon, color: _mode == m ? context.kc.gold : cs.primary),
                      title: Text(m.label, style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(m.description),
                      trailing: Icon(_mode == m ? Icons.radio_button_checked : Icons.radio_button_off,
                          color: _mode == m ? cs.primary : null),
                      onTap: () => setState(() => _mode = m),
                    ),
                  ),
                const OrnamentDivider(label: 'Kategori'),
                GridView.builder(
                  shrinkWrap: true,
                  physics: const NeverScrollableScrollPhysics(),
                  gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                    maxCrossAxisExtent: 230,
                    mainAxisExtent: 112,
                    crossAxisSpacing: 10,
                    mainAxisSpacing: 10,
                  ),
                  itemCount: cats.length + 1,
                  itemBuilder: (context, i) {
                    final c = i == 0 ? null : cats[i - 1];
                    final selected = _category == c?.id;
                    final best = user.quizBest(_key(c?.id, _mode));
                    return Card(
                      color: selected ? cs.primary.withValues(alpha: 0.10) : null,
                      shape: RoundedRectangleBorder(
                        borderRadius: BorderRadius.circular(18),
                        side: BorderSide(color: selected ? context.kc.gold : context.kc.cardBorder, width: selected ? 2 : 1),
                      ),
                      child: InkWell(
                        borderRadius: BorderRadius.circular(18),
                        onTap: () => setState(() => _category = c?.id),
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Row(
                                children: [
                                  Icon(c == null ? Icons.shuffle : iconFor(c.icon), color: context.kc.gold),
                                  const Spacer(),
                                  if (best > 0) InfoPill('Rekor $best', icon: Icons.emoji_events),
                                ],
                              ),
                              const Spacer(),
                              Text(c?.name ?? 'Karışık', style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary)),
                              Text('${countOf(c?.id)} soru', style: const TextStyle(fontSize: 12)),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
                const SizedBox(height: 16),
                FilledButton.icon(
                  onPressed: () {
                    final pool = questions.where((q) => _category == null || q.category == _category).toList();
                    final catName = _category == null ? 'Karışık' : cats.firstWhere((c) => c.id == _category).name;
                    Navigator.of(context).push(QuizPlayScreen.route(
                      mode: _mode,
                      pool: pool,
                      title: catName,
                      recordKey: _key(_category, _mode),
                    ));
                  },
                  icon: const Icon(Icons.play_arrow),
                  label: const Text('Başla'),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}

class _Stat extends StatelessWidget {
  const _Stat({required this.label, required this.value});
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) => Expanded(
        child: Column(
          children: [
            Text(value, style: TextStyle(fontSize: 22, fontWeight: FontWeight.w800, color: context.kc.gold)),
            Text(label, style: TextStyle(color: context.kc.onHeader.withValues(alpha: 0.85), fontSize: 12.5)),
          ],
        ),
      );
}
