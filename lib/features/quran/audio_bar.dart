import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../data/quran_repository.dart';
import '../../services/audio_service.dart';
import 'reader_screen.dart';

/// Ekranın altında görünen "şimdi okunuyor" çubuğu.
class NowPlayingBar extends StatelessWidget {
  const NowPlayingBar({super.key, this.inReader = false});

  final bool inReader;

  @override
  Widget build(BuildContext context) {
    final audio = context.watch<AudioController>();
    final quran = context.read<QuranRepository>();
    final kc = context.kc;
    final cs = context.cs;
    final s = audio.currentSurah;
    if (s == null) return const SizedBox.shrink();
    final meta = quran.surah(s);
    final cur = audio.current;
    final label = audio.isPlayingBasmala
        ? '${meta.name} · Besmele'
        : '${meta.name} $s:${cur?.ayah ?? ''}${audio.isPlayingMeal ? ' · Türkçe meal' : ''}';

    return Material(
      color: cs.surfaceContainerHigh,
      child: SafeArea(
        top: false,
        bottom: inReader,
        child: InkWell(
          onTap: inReader
              ? () => showAudioSettings(context)
              : () => Navigator.of(context).push(ReaderScreen.route(s, ayah: cur?.ayah)),
          child: Container(
            decoration: BoxDecoration(border: Border(top: BorderSide(color: kc.cardBorder))),
            padding: const EdgeInsets.fromLTRB(12, 6, 4, 6),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                if (audio.error != null)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 4),
                    child: Text(audio.error!, style: TextStyle(color: cs.error, fontSize: 12)),
                  ),
                Row(
                  children: [
                    Icon(Icons.graphic_eq, color: kc.gold),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(label, style: const TextStyle(fontWeight: FontWeight.w700), maxLines: 1, overflow: TextOverflow.ellipsis),
                          Text(
                            audio.isPlayingMeal ? turkishMealVoice.name : audio.reciter.name,
                            style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.65)),
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                          ),
                        ],
                      ),
                    ),
                    IconButton(onPressed: audio.previous, icon: const Icon(Icons.skip_previous), tooltip: 'Önceki ayet'),
                    audio.isLoading
                        ? const SizedBox(
                            width: 40,
                            height: 40,
                            child: Padding(padding: EdgeInsets.all(10), child: CircularProgressIndicator(strokeWidth: 2.4)),
                          )
                        : IconButton.filled(
                            onPressed: audio.toggle,
                            icon: Icon(audio.isPlaying ? Icons.pause : Icons.play_arrow),
                            tooltip: audio.isPlaying ? 'Duraklat' : 'Devam et',
                          ),
                    IconButton(onPressed: audio.next, icon: const Icon(Icons.skip_next), tooltip: 'Sonraki ayet'),
                    IconButton(
                      onPressed: () => showAudioSettings(context),
                      icon: const Icon(Icons.tune),
                      tooltip: 'Ses ayarları',
                    ),
                    IconButton(onPressed: audio.stop, icon: const Icon(Icons.close), tooltip: 'Kapat'),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

/// Kâri, okuma modu, tekrar ve hız ayarları.
Future<void> showAudioSettings(BuildContext context) {
  return showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    useSafeArea: true,
    builder: (ctx) => DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.75,
      maxChildSize: 0.95,
      builder: (ctx, controller) => _AudioSettingsBody(controller: controller),
    ),
  );
}

class _AudioSettingsBody extends StatelessWidget {
  const _AudioSettingsBody({required this.controller});
  final ScrollController controller;

  @override
  Widget build(BuildContext context) {
    final audio = context.watch<AudioController>();
    final settings = context.watch<AppSettings>();
    final cs = context.cs;
    final groups = <String, List<Reciter>>{};
    for (final r in audio.availableReciters) {
      groups.putIfAbsent(r.group, () => []).add(r);
    }
    return ListView(
      controller: controller,
      padding: const EdgeInsets.fromLTRB(16, 0, 16, 24),
      children: [
        Text('Dinleme Ayarları', style: context.tt.titleLarge?.copyWith(color: cs.primary)),
        const SizedBox(height: 12),
        if (audio.usesPack)
          Card(
            margin: EdgeInsets.zero,
            color: cs.primary.withValues(alpha: 0.07),
            child: const Padding(
              padding: EdgeInsets.all(12),
              child: Text(
                'Bu sayfada Diyanet İşleri Başkanlığı\'nın Osman Şahin tilaveti sayfayla birlikte gelir. '
                'Diğer kâriler ve Diyanet\'in sesli Türkçe meali telefon ve masaüstü uygulamasında dinlenebilir; '
                'burada her ayetin meali "Diğer › Mealini cihaz sesiyle oku" ile dinlenebilir.',
                style: TextStyle(height: 1.45),
              ),
            ),
          )
        else ...[
          Text('Okuma şekli', style: context.tt.titleSmall),
          const SizedBox(height: 6),
          SegmentedButton<PlayMode>(
            segments: [
              for (final m in PlayMode.values) ButtonSegment(value: m, label: Text(m.label, textAlign: TextAlign.center)),
            ],
            selected: {audio.mode},
            showSelectedIcon: false,
            onSelectionChanged: (v) => audio.setMode(v.first),
          ),
          const SizedBox(height: 4),
          Text(
            'Türkçe sesli meal, Diyanet İşleri Başkanlığı\'nın ayet ayet kaydıdır (Seyfullah Kartal).',
            style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.6)),
          ),
        ],
        const SizedBox(height: 16),
        Row(
          children: [
            Expanded(child: Text('Her ayeti tekrarla (ezber)', style: context.tt.titleSmall)),
            DropdownButton<int>(
              value: audio.repeat,
              items: [for (final n in [1, 2, 3, 5, 7, 10]) DropdownMenuItem(value: n, child: Text('$n kez'))],
              onChanged: (v) => audio.setRepeat(v ?? 1),
            ),
          ],
        ),
        Row(
          children: [
            Expanded(child: Text('Okuma hızı', style: context.tt.titleSmall)),
            DropdownButton<double>(
              value: audio.speed,
              items: [
                for (final v in [0.75, 0.9, 1.0, 1.1, 1.25, 1.5]) DropdownMenuItem(value: v, child: Text('${v}x')),
              ],
              onChanged: (v) => audio.setSpeed(v ?? 1),
            ),
          ],
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Sûre bitince sonraki sûreye geç'),
          value: !audio.stopAtSurahEnd,
          onChanged: (v) => audio.setStopAtSurahEnd(!v),
        ),
        SwitchListTile(
          contentPadding: EdgeInsets.zero,
          title: const Text('Okunan ayeti otomatik takip et'),
          value: settings.autoScroll,
          onChanged: (v) => settings.autoScroll = v,
        ),
        const Divider(height: 24),
        for (final entry in groups.entries) ...[
          Padding(
            padding: const EdgeInsets.only(top: 8, bottom: 4),
            child: Text(entry.key, style: TextStyle(fontWeight: FontWeight.w700, color: context.kc.gold)),
          ),
          for (final r in entry.value)
            ListTile(
              contentPadding: EdgeInsets.zero,
              leading: Icon(
                r.id == audio.reciter.id ? Icons.radio_button_checked : Icons.radio_button_off,
                color: r.id == audio.reciter.id ? cs.primary : null,
              ),
              title: Text(r.name),
              subtitle: Text(r.description),
              onTap: () {
                audio.setReciter(r);
                settings.reciterId = r.id;
              },
            ),
        ],
      ],
    );
  }
}
