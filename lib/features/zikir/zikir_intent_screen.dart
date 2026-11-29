import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/dua_card.dart';
import '../../widgets/ornaments.dart';
import 'zikirmatik_screen.dart';

/// Bir niyet için hazırlanmış zikir programı: zikirler, adetleri,
/// ilgili ayetler ve tavsiye.
class ZikirIntentScreen extends StatefulWidget {
  const ZikirIntentScreen({super.key, required this.intent});

  final ZikirIntent intent;

  static Route<void> route(ZikirIntent i) => MaterialPageRoute(builder: (_) => ZikirIntentScreen(intent: i));

  @override
  State<ZikirIntentScreen> createState() => _ZikirIntentScreenState();
}

class _ZikirIntentScreenState extends State<ZikirIntentScreen> {
  late Future<List<Zikir>> _zikirs;

  @override
  void initState() {
    super.initState();
    _zikirs = context.read<ContentRepository>().zikirs();
  }

  @override
  Widget build(BuildContext context) {
    final i = widget.intent;
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(
        title: Text(i.name),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
      ),
      body: FutureBuilder<List<Zikir>>(
        future: _zikirs,
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingView();
          final byId = {for (final z in snap.data!) z.id: z};
          final steps = [
            for (final s in i.steps)
              if (byId[s.zikirId] != null) ZikirTarget.fromZikir(byId[s.zikirId]!, count: s.count),
          ];
          return ReadableWidth(
            child: ListView(
              padding: const EdgeInsets.all(14),
              children: [
                Text(i.description, style: const TextStyle(fontSize: 16, height: 1.5)),
                const SizedBox(height: 12),
                FilledButton.icon(
                  onPressed: steps.isEmpty
                      ? null
                      : () => Navigator.of(context).push(ZikirmatikScreen.sequence(i.name, steps)),
                  icon: const Icon(Icons.playlist_play),
                  label: Text('Zikirmatikte sırayla başla (${steps.length} zikir)'),
                ),
                const OrnamentDivider(label: 'Zikirler ve Adetleri'),
                for (var k = 0; k < steps.length; k++)
                  Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.stretch,
                        children: [
                          Row(
                            children: [
                              AyahMedallion(number: k + 1, size: 32),
                              const SizedBox(width: 8),
                              Expanded(
                                child: Text(steps[k].title, style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary, fontSize: 16)),
                              ),
                              InfoPill('${steps[k].count} kez', icon: Icons.repeat),
                            ],
                          ),
                          if (steps[k].arabic.isNotEmpty) ArabicText(steps[k].arabic, family: 'Amiri', scale: 0.85),
                          Text(steps[k].okunus, style: TextStyle(fontStyle: FontStyle.italic, color: cs.primary)),
                          const SizedBox(height: 2),
                          Text(steps[k].meaning, style: const TextStyle(height: 1.45)),
                          if (steps[k].virtue != null) ...[
                            const SizedBox(height: 6),
                            Text(steps[k].virtue!, style: TextStyle(fontSize: 13.5, color: cs.onSurface.withValues(alpha: 0.8))),
                          ],
                          if ((steps[k].source ?? '').isNotEmpty)
                            Padding(
                              padding: const EdgeInsets.only(top: 6),
                              child: Text('Kaynak: ${steps[k].source}', style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.6))),
                            ),
                          Align(
                            alignment: Alignment.centerRight,
                            child: TextButton.icon(
                              onPressed: () => Navigator.of(context).push(ZikirmatikScreen.route(steps[k])),
                              icon: const Icon(Icons.touch_app, size: 18),
                              label: const Text('Yalnız bunu çek'),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                if (i.advice != null) ...[
                  const OrnamentDivider(label: 'Tavsiye'),
                  Text(i.advice!, style: const TextStyle(height: 1.55)),
                ],
                if (i.ayahs.isNotEmpty) ...[
                  const OrnamentDivider(label: 'İlgili Ayetler'),
                  for (final r in i.ayahs)
                    Padding(padding: const EdgeInsets.only(bottom: 8), child: AyahRefCard(reference: r, compact: true)),
                ],
                const SizedBox(height: 12),
                Text(
                  'Not: Esmâü\'l-Hüsnâ zikirlerindeki sayılar ebced hesabına dayanan geleneksel sayılardır; '
                  'sünnette belirli bir sayı bildirilmemiştir. Hadiste sayısı belirtilen zikirlerde kaynak ayrıca gösterilmiştir.',
                  style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.6)),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
