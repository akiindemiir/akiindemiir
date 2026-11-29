import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/user_data.dart';
import '../../data/models.dart';
import '../../data/quran_repository.dart';
import '../../services/audio_service.dart';
import '../../services/tts_service.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import 'ayah_ai_sheet.dart';

/// Okuyucudaki tek bir ayet kartı.
class AyahTile extends StatefulWidget {
  const AyahTile({
    super.key,
    required this.ayah,
    required this.surahName,
    required this.mealName,
    this.highlighted = false,
  });

  final Ayah ayah;
  final String surahName;
  final String mealName;
  final bool highlighted;

  @override
  State<AyahTile> createState() => _AyahTileState();
}

class _AyahTileState extends State<AyahTile> {
  bool _showTefsir = false;
  Future<String>? _tefsir;

  Ayah get a => widget.ayah;

  String _shareText() {
    final b = StringBuffer()
      ..writeln(a.arabic)
      ..writeln();
    if ((a.okunus ?? '').isNotEmpty) b.writeln(a.okunus);
    if ((a.meal ?? '').isNotEmpty) b.writeln('\n"${a.meal}"');
    b.write('\n(${widget.surahName} Sûresi, ${a.number}. ayet)');
    return b.toString();
  }

  @override
  Widget build(BuildContext context) {
    final settings = context.watch<AppSettings>();
    final audio = context.watch<AudioController>();
    final user = context.watch<UserData>();
    final kc = context.kc;
    final cs = context.cs;
    final isPlayingThis = audio.current == a.ref;
    final bookmarked = user.isBookmarked(a.ref);
    final active = isPlayingThis || widget.highlighted;

    return AnimatedContainer(
      duration: const Duration(milliseconds: 300),
      margin: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
      decoration: BoxDecoration(
        color: active ? kc.ayahHighlight : cs.surface,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(color: active ? kc.gold : kc.cardBorder, width: active ? 1.6 : 1),
      ),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 12, 14, 6),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Row(
              children: [
                AyahMedallion(number: a.number, active: isPlayingThis),
                const SizedBox(width: 8),
                if (a.isSajda)
                  Tooltip(
                    message: 'Secde ayeti: Bu ayeti okuyan veya dinleyenin tilâvet secdesi yapması gerekir.',
                    child: InfoPill('Secde ayeti', icon: Icons.south, color: cs.tertiary),
                  ),
                const Spacer(),
                Text(
                  'Cüz ${a.juz} · Sayfa ${a.page}',
                  style: TextStyle(fontSize: 11.5, color: cs.onSurface.withValues(alpha: 0.55)),
                ),
              ],
            ),
            if (settings.showArabic) ...[
              const SizedBox(height: 6),
              ArabicText(a.arabic, ayahNumber: a.number),
            ],
            if (settings.showOkunus && (a.okunus ?? '').isNotEmpty) ...[
              const SizedBox(height: 8),
              Text(
                a.okunus!,
                style: TextStyle(
                  fontStyle: FontStyle.italic,
                  color: cs.primary,
                  height: 1.5,
                  fontSize: 15,
                ),
              ),
            ],
            if (settings.showMeal) ...[
              const SizedBox(height: 10),
              _MealBlock(ayah: a, mealName: widget.mealName),
            ],
            if (_showTefsir) ...[
              const SizedBox(height: 10),
              _TefsirBlock(future: _tefsir!, ayahNo: a.number),
            ],
            const SizedBox(height: 4),
            Wrap(
              alignment: WrapAlignment.spaceBetween,
              children: [
                _Action(
                  icon: isPlayingThis && audio.isPlaying ? Icons.pause_circle : Icons.play_circle_outline,
                  label: 'Dinle',
                  onTap: () {
                    if (isPlayingThis) {
                      audio.toggle();
                    } else {
                      audio.playSurah(a.surah, fromAyah: a.number);
                    }
                  },
                ),
                _Action(
                  icon: _showTefsir ? Icons.expand_less : Icons.auto_stories_outlined,
                  label: 'Tefsir',
                  onTap: () => setState(() {
                    _showTefsir = !_showTefsir;
                    _tefsir ??= context.read<QuranRepository>().tefsirOf(a.ref);
                  }),
                ),
                _Action(
                  icon: Icons.auto_awesome_outlined,
                  label: 'Nüzul & Açıklama',
                  onTap: () => showAyahAiSheet(context, a, widget.surahName),
                ),
                _Action(
                  icon: bookmarked ? Icons.bookmark : Icons.bookmark_border,
                  label: 'İşaretle',
                  color: bookmarked ? kc.gold : null,
                  onTap: () {
                    user.toggleBookmark(a.ref);
                    ScaffoldMessenger.of(context)
                      ..hideCurrentSnackBar()
                      ..showSnackBar(SnackBar(
                        content: Text(bookmarked ? 'Yer imi kaldırıldı' : 'Yer imlerine eklendi'),
                        duration: const Duration(seconds: 1),
                      ));
                  },
                ),
                _Action(
                  icon: Icons.more_horiz,
                  label: 'Diğer',
                  onTap: () => _more(context),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  void _more(BuildContext context) {
    final tts = context.read<TtsService>();
    showModalBottomSheet<void>(
      context: context,
      builder: (ctx) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.copy),
              title: const Text('Ayeti kopyala'),
              onTap: () {
                Navigator.pop(ctx);
                copyText(context, _shareText());
              },
            ),
            ListTile(
              leading: const Icon(Icons.share_outlined),
              title: const Text('Paylaş'),
              onTap: () {
                Navigator.pop(ctx);
                shareText(context, _shareText());
              },
            ),
            ListTile(
              leading: const Icon(Icons.repeat),
              title: const Text('Bu ayeti tekrar tekrar dinle (ezber)'),
              subtitle: const Text('Ayet seçilen tekrar sayısı kadar okunur'),
              onTap: () {
                Navigator.pop(ctx);
                final audio = context.read<AudioController>();
                if (audio.repeat < 3) audio.setRepeat(3);
                audio.playAyah(a.ref);
              },
            ),
            if (context.read<AudioController>().mealAudioAvailable)
              ListTile(
                leading: const Icon(Icons.record_voice_over_outlined),
                title: const Text('Türkçe mealini sesli dinle'),
                subtitle: const Text('Diyanet sesli meal kaydı'),
                onTap: () {
                  Navigator.pop(ctx);
                  context.read<AudioController>().playMealOnce(a.ref);
                },
              ),
            ListTile(
              leading: const Icon(Icons.speaker_notes_outlined),
              title: const Text('Mealini cihaz sesiyle oku'),
              onTap: () {
                Navigator.pop(ctx);
                tts.toggle('meal-${a.ref.key}', a.meal ?? '');
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _MealBlock extends StatelessWidget {
  const _MealBlock({required this.ayah, required this.mealName});

  final Ayah ayah;
  final String mealName;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final grouped = ayah.mealGroupStart;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        if (grouped != null)
          Text(
            'Bu ayetin meali, $grouped. ayetle birlikte verilmiştir:',
            style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.6), fontStyle: FontStyle.italic),
          ),
        SelectableText(
          ayah.meal ?? '',
          style: TextStyle(fontSize: 16, height: 1.55, color: cs.onSurface.withValues(alpha: grouped != null ? 0.7 : 0.95)),
        ),
        const SizedBox(height: 4),
        Text(
          '— $mealName',
          style: TextStyle(fontSize: 11.5, color: cs.onSurface.withValues(alpha: 0.5)),
        ),
      ],
    );
  }
}

class _TefsirBlock extends StatelessWidget {
  const _TefsirBlock({required this.future, required this.ayahNo});

  final Future<String> future;
  final int ayahNo;

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    final cs = context.cs;
    return Container(
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: cs.primary.withValues(alpha: 0.05),
        borderRadius: BorderRadius.circular(12),
        border: Border(left: BorderSide(color: kc.gold, width: 3)),
      ),
      child: FutureBuilder<String>(
        future: future,
        builder: (context, snap) {
          if (!snap.hasData) {
            return const Padding(
              padding: EdgeInsets.all(8),
              child: LinearProgressIndicator(),
            );
          }
          final repo = context.read<QuranRepository>();
          return Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                children: [
                  Icon(Icons.auto_stories, size: 16, color: kc.gold),
                  const SizedBox(width: 6),
                  Expanded(
                    child: Text(
                      'Tefsir · ${repo.tefsirName}',
                      style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary, fontSize: 13),
                    ),
                  ),
                  Consumer<TtsService>(
                    builder: (context, tts, _) {
                      final id = 'tefsir-$ayahNo-${snap.data.hashCode}';
                      final speaking = tts.isSpeaking && tts.currentId == id;
                      return IconButton(
                        visualDensity: VisualDensity.compact,
                        tooltip: speaking ? 'Durdur' : 'Sesli oku',
                        icon: Icon(speaking ? Icons.stop_circle_outlined : Icons.volume_up_outlined, size: 20),
                        onPressed: () => tts.toggle(id, snap.data!),
                      );
                    },
                  ),
                ],
              ),
              const SizedBox(height: 6),
              SelectableText(
                snap.data!.isEmpty ? 'Bu ayet için tefsir bulunamadı.' : snap.data!,
                style: const TextStyle(height: 1.6, fontSize: 15),
              ),
            ],
          );
        },
      ),
    );
  }
}

class _Action extends StatelessWidget {
  const _Action({required this.icon, required this.label, required this.onTap, this.color});

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final Color? color;

  @override
  Widget build(BuildContext context) {
    final c = color ?? context.cs.onSurface.withValues(alpha: 0.7);
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(10),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 8),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(icon, size: 19, color: c),
            const SizedBox(width: 4),
            Text(label, style: TextStyle(fontSize: 12.5, color: c, fontWeight: FontWeight.w600)),
          ],
        ),
      ),
    );
  }
}
