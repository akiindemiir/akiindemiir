import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../data/models.dart';
import '../../data/quran_repository.dart';
import '../../services/ai_service.dart';
import '../../widgets/ai_stream_view.dart';
import '../../widgets/common.dart';
import '../settings/ai_settings_screen.dart';

/// Ayetin iniş sebebini ve açıklamasını yapay zekâ ile gösteren alt sayfa.
Future<void> showAyahAiSheet(BuildContext context, Ayah ayah, String surahName) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      minChildSize: 0.4,
      maxChildSize: 0.95,
      builder: (ctx, controller) => _AyahAiBody(ayah: ayah, surahName: surahName, controller: controller),
    ),
  );
}

class _AyahAiBody extends StatelessWidget {
  const _AyahAiBody({required this.ayah, required this.surahName, required this.controller});

  final Ayah ayah;
  final String surahName;
  final ScrollController controller;

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettings>();
    final ai = context.read<AiService>();
    final quran = context.read<QuranRepository>();
    final meta = quran.surah(ayah.surah);
    return ListView(
      controller: controller,
      padding: const EdgeInsets.fromLTRB(20, 0, 20, 32),
      children: [
        Text(
          '$surahName Sûresi, ${ayah.number}. Ayet',
          style: context.tt.titleLarge?.copyWith(color: context.cs.primary),
        ),
        const SizedBox(height: 4),
        Wrap(
          spacing: 6,
          runSpacing: 6,
          children: [
            InfoPill(meta.isMeccan ? 'Mekkî' : 'Medenî', icon: Icons.place_outlined),
            InfoPill('Nüzul sırası: ${meta.order}', icon: Icons.format_list_numbered),
            InfoPill('Cüz ${ayah.juz}', icon: Icons.layers_outlined),
          ],
        ),
        const SizedBox(height: 12),
        ArabicText(ayah.arabic),
        if ((ayah.meal ?? '').isNotEmpty) ...[
          const SizedBox(height: 8),
          Text(ayah.meal!, style: const TextStyle(height: 1.5)),
        ],
        const Divider(height: 28),
        Row(
          children: [
            Icon(Icons.auto_awesome, color: context.kc.gold, size: 18),
            const SizedBox(width: 6),
            Expanded(
              child: Text(
                'İniş sebebi ve açıklama (Claude Opus 5.5)',
                style: TextStyle(fontWeight: FontWeight.w700, color: context.cs.primary),
              ),
            ),
          ],
        ),
        const SizedBox(height: 12),
        if (!settings.aiConfigured)
          _NotConfigured(onSetup: () => Navigator.of(context).push(AiSettingsScreen.route()))
        else
          AiStreamView(
            shareTitle: '$surahName ${ayah.number}. ayet',
            start: () => ai.explainAyah(
              surah: ayah.surah,
              ayah: ayah.number,
              surahName: surahName,
              arabic: ayah.arabic,
              meal: ayah.meal ?? '',
            ),
            footer: Padding(
              padding: const EdgeInsets.only(top: 12),
              child: Text(
                'Yapay zekâ ile hazırlanan bu açıklama klasik tefsir ve esbâb-ı nüzûl kaynaklarına '
                'dayanmaya çalışır; yine de hata içerebilir. Kesin bilgi için Diyanet\'in "Kur\'an Yolu" '
                'tefsirine ve ilim ehline başvurunuz.',
                style: TextStyle(fontSize: 12, color: context.cs.onSurface.withValues(alpha: 0.6)),
              ),
            ),
          ),
      ],
    );
  }
}

class _NotConfigured extends StatelessWidget {
  const _NotConfigured({required this.onSetup});
  final VoidCallback onSetup;

  @override
  Widget build(BuildContext context) => MessageView(
        icon: Icons.key_outlined,
        title: 'Yapay zekâ henüz ayarlanmadı',
        message: 'Ayetlerin iniş sebebini ve açıklamasını görmek için yapay zekâ sunucusunu '
            'veya kendi Anthropic API anahtarınızı ayarlayın. Sûre başlarındaki tanıtımlar ve '
            'tefsir metinleri internet olmadan da kullanılabilir.',
        action: FilledButton.icon(
          onPressed: onSetup,
          icon: const Icon(Icons.settings),
          label: const Text('Yapay zekâ ayarları'),
        ),
      );
}
