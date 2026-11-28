import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:scrollable_positioned_list/scrollable_positioned_list.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/user_data.dart';
import '../../data/models.dart';
import '../../data/quran_repository.dart';
import '../../services/audio_service.dart';
import '../../services/diyanet_api.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import 'audio_bar.dart';
import 'ayah_tile.dart';
import 'reader_settings_sheet.dart';
import 'surah_intro_card.dart';

/// Kur'an okuyucu: bir sûreyi ayet ayet Arapça, okunuş, meal ve tefsirle gösterir.
class ReaderScreen extends StatefulWidget {
  const ReaderScreen({super.key, required this.surah, this.initialAyah});

  final int surah;
  final int? initialAyah;

  static Route<void> route(int surah, {int? ayah}) =>
      MaterialPageRoute(builder: (_) => ReaderScreen(surah: surah, initialAyah: ayah));

  @override
  State<ReaderScreen> createState() => _ReaderScreenState();
}

class _ReaderScreenState extends State<ReaderScreen> {
  late int _surah;
  int? _jumpTo;
  List<Ayah>? _ayahs;
  Object? _error;
  String? _loadedMeal;
  String _mealName = '';
  int? _highlight;
  Timer? _highlightTimer;
  Timer? _saveTimer;
  AyahRef? _lastFollowed;
  AudioController? _audio;

  final _scroll = ItemScrollController();
  final _positions = ItemPositionsListener.create();

  static const officialMealId = DiyanetOfficialMeal.id;

  @override
  void initState() {
    super.initState();
    _surah = widget.surah;
    _jumpTo = widget.initialAyah;
    _positions.itemPositions.addListener(_onScroll);
    final settings = context.read<AppSettings>();
    if (settings.keepAwake) WakelockPlus.enable().catchError((_) {});
    _load();
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    final audio = context.read<AudioController>();
    if (_audio != audio) {
      _audio?.removeListener(_onAudio);
      _audio = audio..addListener(_onAudio);
    }
  }

  @override
  void dispose() {
    _audio?.removeListener(_onAudio);
    _positions.itemPositions.removeListener(_onScroll);
    _highlightTimer?.cancel();
    _saveTimer?.cancel();
    WakelockPlus.disable().catchError((_) {});
    super.dispose();
  }

  Future<void> _load() async {
    final settings = context.read<AppSettings>();
    final quran = context.read<QuranRepository>();
    final diyanet = context.read<DiyanetApi>();
    final mealId = settings.mealId;
    setState(() {
      _error = null;
      _loadedMeal = mealId;
    });
    try {
      final useOfficial = mealId == officialMealId && diyanet.isConfigured;
      final bundledMeal = mealId == officialMealId ? 'diyanet' : mealId;
      var ayahs = await quran.loadSurah(_surah, mealId: bundledMeal);
      var mealName = quran.mealSource(bundledMeal).name;
      if (useOfficial) {
        try {
          final official = await diyanet.surahMeal(_surah);
          if (official.length == ayahs.length) {
            ayahs = [
              for (var i = 0; i < ayahs.length; i++)
                Ayah(
                  surah: ayahs[i].surah,
                  number: ayahs[i].number,
                  arabic: ayahs[i].arabic,
                  plain: ayahs[i].plain,
                  page: ayahs[i].page,
                  juz: ayahs[i].juz,
                  okunus: ayahs[i].okunus,
                  meal: official[i],
                  isSajda: ayahs[i].isSajda,
                ),
            ];
            mealName = 'Diyanet İşleri Başkanlığı (resmî güncel meal)';
          }
        } catch (_) {
          if (mounted) {
            ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
              content: Text('Diyanet API\'ye ulaşılamadı; uygulamadaki Diyanet meali gösteriliyor.'),
            ));
          }
        }
      }
      if (!mounted) return;
      setState(() {
        _ayahs = ayahs;
        _mealName = mealName;
      });
      final target = _jumpTo;
      if (target != null) {
        _jumpTo = null;
        WidgetsBinding.instance.addPostFrameCallback((_) => _goToAyah(target, animate: false));
      }
    } catch (e) {
      if (mounted) setState(() => _error = e);
    }
  }

  void _changeSurah(int s) {
    if (s < 1 || s > 114) return;
    setState(() {
      _surah = s;
      _ayahs = null;
      _highlight = null;
    });
    _load();
    if (_scroll.isAttached) _scroll.jumpTo(index: 0);
  }

  void _goToAyah(int ayah, {bool animate = true}) {
    if (!_scroll.isAttached) return;
    if (animate) {
      _scroll.scrollTo(index: ayah, duration: const Duration(milliseconds: 450), alignment: 0.06, curve: Curves.easeOutCubic);
    } else {
      _scroll.jumpTo(index: ayah, alignment: 0.06);
    }
    setState(() => _highlight = ayah);
    _highlightTimer?.cancel();
    _highlightTimer = Timer(const Duration(seconds: 3), () {
      if (mounted) setState(() => _highlight = null);
    });
  }

  void _onScroll() {
    final ayahs = _ayahs;
    if (ayahs == null) return;
    final visible = _positions.itemPositions.value
        .where((p) => p.itemTrailingEdge > 0.15 && p.index >= 1 && p.index <= ayahs.length)
        .map((p) => p.index);
    if (visible.isEmpty) return;
    final top = visible.reduce((a, b) => a < b ? a : b);
    _saveTimer?.cancel();
    _saveTimer = Timer(const Duration(milliseconds: 800), () {
      if (!mounted) return;
      final user = context.read<UserData>();
      user.setLastRead(AyahRef(_surah, top));
      if (top == ayahs.length) user.markSurahRead(_surah);
    });
  }

  void _onAudio() {
    final audio = _audio;
    if (audio == null || !mounted) return;
    final cur = audio.current;
    if (cur == null || cur == _lastFollowed) return;
    _lastFollowed = cur;
    final settings = context.read<AppSettings>();
    if (cur.surah != _surah) {
      // Bir sonraki sûreye geçildiyse okuyucuyu da taşı
      if (_ayahs != null && cur.surah == _surah + 1 && cur.ayah == 1) _changeSurah(cur.surah);
      return;
    }
    if (settings.autoScroll && _scroll.isAttached) {
      _scroll.scrollTo(
        index: cur.ayah,
        duration: const Duration(milliseconds: 500),
        alignment: 0.08,
        curve: Curves.easeInOut,
      );
    }
  }

  Future<void> _askJump() async {
    final meta = context.read<QuranRepository>().surah(_surah);
    final controller = TextEditingController();
    final n = await showDialog<int>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Ayete git'),
        content: TextField(
          controller: controller,
          autofocus: true,
          keyboardType: TextInputType.number,
          decoration: InputDecoration(hintText: '1 – ${meta.ayahCount}'),
          onSubmitted: (v) => Navigator.pop(ctx, int.tryParse(v)),
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Vazgeç')),
          FilledButton(onPressed: () => Navigator.pop(ctx, int.tryParse(controller.text)), child: const Text('Git')),
        ],
      ),
    );
    if (n != null && n >= 1 && n <= meta.ayahCount) _goToAyah(n);
  }

  @override
  Widget build(BuildContext context) {
    final quran = context.read<QuranRepository>();
    final meta = quran.surah(_surah);
    final mealId = context.select<AppSettings, String>((s) => s.mealId);
    if (_loadedMeal != null && mealId != _loadedMeal) {
      WidgetsBinding.instance.addPostFrameCallback((_) => _load());
      _loadedMeal = mealId;
    }
    final audio = context.watch<AudioController>();
    final playingHere = audio.isActive && audio.currentSurah == _surah;
    final ayahs = _ayahs;

    return Scaffold(
      appBar: AppBar(
        titleSpacing: 0,
        title: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(meta.displayName),
            Text(
              '${meta.number}. sûre · ${meta.ayahCount} ayet · ${meta.isMeccan ? 'Mekkî' : 'Medenî'}',
              style: TextStyle(fontSize: 12, color: context.kc.onHeader.withValues(alpha: 0.8), fontFamily: null),
            ),
          ],
        ),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
        actions: [
          IconButton(
            tooltip: playingHere && audio.isPlaying ? 'Duraklat' : 'Sûreyi dinle',
            icon: Icon(playingHere && audio.isPlaying ? Icons.pause_circle : Icons.play_circle_fill, size: 30),
            onPressed: () {
              if (playingHere) {
                audio.toggle();
              } else {
                audio.playSurah(_surah);
              }
            },
          ),
          IconButton(
            tooltip: 'Ayete git',
            icon: const Icon(Icons.pin_outlined),
            onPressed: _askJump,
          ),
          IconButton(
            tooltip: 'Görünüm ayarları',
            icon: const Icon(Icons.tune),
            onPressed: () => showReaderSettings(context),
          ),
        ],
      ),
      body: _error != null
          ? MessageView(
              icon: Icons.error_outline,
              title: 'Sûre yüklenemedi',
              message: '$_error',
              action: FilledButton(onPressed: _load, child: const Text('Tekrar dene')),
            )
          : ayahs == null
              ? const LoadingView()
              : ReadableWidth(
                  maxWidth: 900,
                  child: ScrollablePositionedList.builder(
                    itemScrollController: _scroll,
                    itemPositionsListener: _positions,
                    itemCount: ayahs.length + 2,
                    padding: const EdgeInsets.only(bottom: 24),
                    itemBuilder: (context, i) {
                      if (i == 0) {
                        return SurahIntroCard(
                          key: ValueKey('intro-$_surah'),
                          meta: meta,
                          onAyahTap: _goToAyah,
                        );
                      }
                      if (i == ayahs.length + 1) {
                        return _SurahFooter(meta: meta, onNavigate: _changeSurah);
                      }
                      final a = ayahs[i - 1];
                      final juzStarts = i > 1 && ayahs[i - 2].juz != a.juz;
                      return Column(
                        children: [
                          if (juzStarts)
                            Padding(
                              padding: const EdgeInsets.symmetric(horizontal: 24, vertical: 6),
                              child: OrnamentDivider(label: '${a.juz}. Cüz'),
                            ),
                          AyahTile(
                            key: ValueKey('ayah-$_surah-${a.number}-$_mealName'),
                            ayah: a,
                            surahName: meta.name,
                            mealName: _mealName,
                            highlighted: _highlight == a.number,
                          ),
                        ],
                      );
                    },
                  ),
                ),
      bottomNavigationBar: audio.isActive ? const NowPlayingBar(inReader: true) : null,
    );
  }
}

/// Diyanet API'den gelen güncel resmî meal için özel kimlik.
abstract final class DiyanetOfficialMeal {
  static const id = 'diyanet_resmi';
}

class _SurahFooter extends StatelessWidget {
  const _SurahFooter({required this.meta, required this.onNavigate});

  final SurahMeta meta;
  final void Function(int) onNavigate;

  @override
  Widget build(BuildContext context) {
    final quran = context.read<QuranRepository>();
    final user = context.watch<UserData>();
    final read = user.readSurahs.contains(meta.number);
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 8),
      child: Column(
        children: [
          const OrnamentDivider(label: 'صَدَقَ اللّٰهُ الْعَظِيمُ'),
          const SizedBox(height: 4),
          Text(
            'Sadakallâhü\'l-azîm — Yüce Allah doğru söylemiştir.',
            textAlign: TextAlign.center,
            style: TextStyle(fontStyle: FontStyle.italic, color: context.cs.onSurface.withValues(alpha: 0.65)),
          ),
          const SizedBox(height: 14),
          FilledButton.tonalIcon(
            onPressed: () => user.markSurahRead(meta.number, read: !read),
            icon: Icon(read ? Icons.check_circle : Icons.check_circle_outline),
            label: Text(read ? 'Hatim takibinde okundu olarak işaretli' : 'Okudum olarak işaretle (hatim)'),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              if (meta.number > 1)
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => onNavigate(meta.number - 1),
                    icon: const Icon(Icons.chevron_left),
                    label: Text(quran.surah(meta.number - 1).name, overflow: TextOverflow.ellipsis),
                  ),
                ),
              if (meta.number > 1 && meta.number < 114) const SizedBox(width: 12),
              if (meta.number < 114)
                Expanded(
                  child: FilledButton.icon(
                    onPressed: () => onNavigate(meta.number + 1),
                    icon: const Icon(Icons.chevron_right),
                    label: Text(quran.surah(meta.number + 1).name, overflow: TextOverflow.ellipsis),
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
