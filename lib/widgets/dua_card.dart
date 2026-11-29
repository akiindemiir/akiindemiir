import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../core/app_themes.dart';
import '../core/settings.dart';
import '../core/user_data.dart';
import '../data/content_models.dart';
import '../data/models.dart';
import '../data/quran_repository.dart';
import '../features/quran/reader_screen.dart';
import '../features/zikir/zikirmatik_screen.dart';
import '../services/tts_service.dart';
import 'common.dart';

/// Bir ayet aralığının Arapça metni, okunuşu ve meali.
class RangeText {
  const RangeText(this.range, this.ayahs);

  final AyahRange range;
  final List<Ayah> ayahs;

  String get arabic => ayahs.map((a) => a.arabic).join(' ۝ ');
  String get okunus => ayahs.map((a) => a.okunus ?? '').where((s) => s.isNotEmpty).join(' ');

  String get meal {
    final seen = <String>{};
    final parts = <String>[];
    for (final a in ayahs) {
      final m = a.meal ?? '';
      if (m.isNotEmpty && seen.add(m)) parts.add(m);
    }
    return parts.join(' ');
  }
}

/// "2:255" veya "2:285-286" gibi bir referansın metnini yükler.
Future<RangeText?> loadRange(BuildContext context, String ref) async {
  final range = AyahRange.tryParse(ref);
  if (range == null) return null;
  final quran = context.read<QuranRepository>();
  final s = context.read<AppSettings>();
  final mealId = s.mealId == DiyanetOfficialMeal.id ? 'diyanet' : s.mealId;
  if (range.surah < 1 || range.surah > 114) return null;
  final all = await quran.loadSurah(range.surah, mealId: mealId);
  final to = range.to.clamp(1, all.length);
  final from = range.from.clamp(1, to);
  return RangeText(range, all.sublist(from - 1, to));
}

/// Kur'an'dan bir ayet veya ayet aralığını gösteren kart.
class AyahRefCard extends StatefulWidget {
  const AyahRefCard({super.key, required this.reference, this.note, this.compact = false, this.title});

  final String reference;
  final String? note;
  final bool compact;
  final String? title;

  @override
  State<AyahRefCard> createState() => _AyahRefCardState();
}

class _AyahRefCardState extends State<AyahRefCard> {
  late Future<RangeText?> _future;

  @override
  void initState() {
    super.initState();
    _future = loadRange(context, widget.reference);
  }

  @override
  Widget build(BuildContext context) {
    final quran = context.read<QuranRepository>();
    final cs = context.cs;
    return Card(
      child: FutureBuilder<RangeText?>(
        future: _future,
        builder: (context, snap) {
          final rt = snap.data;
          if (snap.connectionState != ConnectionState.done) {
            return const Padding(padding: EdgeInsets.all(24), child: LinearProgressIndicator());
          }
          if (rt == null) return const SizedBox.shrink();
          final meta = quran.surah(rt.range.surah);
          final label = '${meta.name} Sûresi, ${rt.range.isSingle ? '${rt.range.from}.' : '${rt.range.from}-${rt.range.to}.'} ayet';
          return InkWell(
            borderRadius: BorderRadius.circular(18),
            onTap: () => Navigator.of(context).push(ReaderScreen.route(rt.range.surah, ayah: rt.range.from)),
            child: Padding(
              padding: const EdgeInsets.fromLTRB(16, 14, 16, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Row(
                    children: [
                      Icon(Icons.menu_book, size: 16, color: context.kc.gold),
                      const SizedBox(width: 6),
                      Expanded(
                        child: Text(
                          widget.title ?? label,
                          style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary),
                        ),
                      ),
                      IconButton(
                        visualDensity: VisualDensity.compact,
                        tooltip: 'Paylaş',
                        icon: const Icon(Icons.share_outlined, size: 19),
                        onPressed: () => shareText(context, '${rt.arabic}\n\n"${rt.meal}"\n\n($label)'),
                      ),
                    ],
                  ),
                  if (widget.note != null && widget.note!.isNotEmpty)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 6),
                      child: Text(widget.note!, style: TextStyle(fontStyle: FontStyle.italic, color: cs.onSurface.withValues(alpha: 0.7))),
                    ),
                  ArabicText(
                    rt.arabic,
                    scale: widget.compact ? 0.8 : 0.9,
                  ),
                  const SizedBox(height: 6),
                  Text(rt.meal, style: const TextStyle(height: 1.55, fontSize: 15.5)),
                  if (widget.title != null)
                    Padding(
                      padding: const EdgeInsets.only(top: 6),
                      child: Text(label, style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.55))),
                    ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }
}

/// Bir duayı Arapça, okunuş, meal, kaynak ve fazileti ile gösteren kart.
class DuaCard extends StatefulWidget {
  const DuaCard({super.key, required this.dua, this.initiallyExpanded = true, this.prophet});

  final DuaText dua;
  final bool initiallyExpanded;
  final String? prophet;

  @override
  State<DuaCard> createState() => _DuaCardState();
}

class _DuaCardState extends State<DuaCard> {
  Future<RangeText?>? _range;
  late bool _expanded = widget.initiallyExpanded;

  DuaText get d => widget.dua;

  @override
  void initState() {
    super.initState();
    if (d.ref != null) _range = loadRange(context, d.ref!);
  }

  String _plain(RangeText? rt) {
    final arabic = d.arabic ?? rt?.arabic ?? '';
    final okunus = (d.ref != null && d.arabic == null ? rt?.okunus : d.okunus) ?? d.okunus ?? '';
    final meal = (d.ref != null && d.arabic == null ? rt?.meal : d.meal) ?? d.meal ?? '';
    return [d.title, arabic, okunus, if (meal.isNotEmpty) '"$meal"', if (d.source != null) '(${d.source})']
        .where((s) => s.isNotEmpty)
        .join('\n\n');
  }

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final kc = context.kc;
    final user = context.watch<UserData>();
    final fav = user.isFavorite('dua:${d.id}');
    return Card(
      clipBehavior: Clip.antiAlias,
      child: FutureBuilder<RangeText?>(
        future: _range,
        builder: (context, snap) {
          final rt = snap.data;
          final fromQuran = d.ref != null && d.arabic == null;
          final arabic = d.arabic ?? rt?.arabic;
          final okunus = fromQuran ? (rt?.okunus ?? d.okunus) : d.okunus;
          final meal = fromQuran ? (rt?.meal ?? d.meal) : d.meal;
          return Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              InkWell(
                onTap: () => setState(() => _expanded = !_expanded),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(16, 12, 8, 8),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            if (widget.prophet != null)
                              Text(widget.prophet!, style: TextStyle(color: kc.gold, fontWeight: FontWeight.w700, fontSize: 12.5)),
                            Text(
                              d.title,
                              style: TextStyle(fontWeight: FontWeight.w700, fontSize: 16.5, color: cs.primary),
                            ),
                          ],
                        ),
                      ),
                      if (d.count != null) InfoPill('${d.count} kez', icon: Icons.repeat),
                      IconButton(
                        tooltip: fav ? 'Favorilerden çıkar' : 'Favorilere ekle',
                        icon: Icon(fav ? Icons.favorite : Icons.favorite_border, color: fav ? cs.tertiary : null),
                        onPressed: () => user.toggleFavorite('dua:${d.id}'),
                      ),
                      Icon(_expanded ? Icons.expand_less : Icons.expand_more),
                    ],
                  ),
                ),
              ),
              if (_expanded)
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      if (d.context != null) ...[
                        Text(d.context!, style: TextStyle(height: 1.5, color: cs.onSurface.withValues(alpha: 0.8))),
                        const SizedBox(height: 8),
                      ],
                      if (arabic != null && arabic.isNotEmpty)
                        Container(
                          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                          decoration: BoxDecoration(
                            color: kc.ayahHighlight.withValues(alpha: 0.5),
                            borderRadius: BorderRadius.circular(14),
                          ),
                          child: ArabicText(arabic, family: fromQuran ? null : 'Amiri', scale: 0.92),
                        )
                      else if (d.ref != null && snap.connectionState != ConnectionState.done)
                        const LinearProgressIndicator(),
                      if ((okunus ?? '').isNotEmpty) ...[
                        const SizedBox(height: 10),
                        _Label('Okunuşu'),
                        SelectableText(okunus!, style: TextStyle(fontStyle: FontStyle.italic, color: cs.primary, height: 1.55)),
                      ],
                      if ((meal ?? '').isNotEmpty) ...[
                        const SizedBox(height: 10),
                        _Label('Anlamı'),
                        SelectableText(meal!, style: const TextStyle(height: 1.55)),
                      ],
                      if (d.virtue != null) ...[
                        const SizedBox(height: 10),
                        _Label('Fazileti'),
                        Text(d.virtue!, style: const TextStyle(height: 1.5)),
                      ],
                      if (d.note != null) ...[
                        const SizedBox(height: 10),
                        Container(
                          padding: const EdgeInsets.all(10),
                          decoration: BoxDecoration(
                            color: cs.primary.withValues(alpha: 0.06),
                            borderRadius: BorderRadius.circular(10),
                          ),
                          child: Row(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Icon(Icons.info_outline, size: 18, color: kc.gold),
                              const SizedBox(width: 8),
                              Expanded(child: Text(d.note!, style: const TextStyle(fontSize: 13.5, height: 1.45))),
                            ],
                          ),
                        ),
                      ],
                      if (d.source != null) ...[
                        const SizedBox(height: 8),
                        Text('Kaynak: ${d.source}', style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.6))),
                      ],
                      const SizedBox(height: 4),
                      Wrap(
                        spacing: 4,
                        children: [
                          TextButton.icon(
                            onPressed: () => copyText(context, _plain(rt)),
                            icon: const Icon(Icons.copy, size: 18),
                            label: const Text('Kopyala'),
                          ),
                          TextButton.icon(
                            onPressed: () => shareText(context, _plain(rt)),
                            icon: const Icon(Icons.share_outlined, size: 18),
                            label: const Text('Paylaş'),
                          ),
                          if ((meal ?? '').isNotEmpty)
                            Consumer<TtsService>(
                              builder: (context, tts, _) {
                                final id = 'dua-${d.id}';
                                final speaking = tts.isSpeaking && tts.currentId == id;
                                return TextButton.icon(
                                  onPressed: () => tts.toggle(id, meal!),
                                  icon: Icon(speaking ? Icons.stop : Icons.volume_up_outlined, size: 18),
                                  label: Text(speaking ? 'Durdur' : 'Anlamını dinle'),
                                );
                              },
                            ),
                          if (d.ref != null)
                            TextButton.icon(
                              onPressed: () {
                                final r = AyahRange.tryParse(d.ref!);
                                if (r != null) Navigator.of(context).push(ReaderScreen.route(r.surah, ayah: r.from));
                              },
                              icon: const Icon(Icons.menu_book_outlined, size: 18),
                              label: const Text('Mushafta aç'),
                            ),
                          if (d.count != null)
                            TextButton.icon(
                              onPressed: () => Navigator.of(context).push(ZikirmatikScreen.route(
                                ZikirTarget.custom(
                                  id: 'dua:${d.id}',
                                  title: d.title,
                                  arabic: arabic ?? '',
                                  okunus: okunus ?? '',
                                  meaning: meal ?? '',
                                  count: d.count!,
                                ),
                              )),
                              icon: const Icon(Icons.touch_app_outlined, size: 18),
                              label: const Text('Zikirmatik'),
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
            ],
          );
        },
      ),
    );
  }
}

class _Label extends StatelessWidget {
  const _Label(this.text);
  final String text;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.only(bottom: 2),
        child: Text(
          text.toUpperCase(),
          style: TextStyle(fontSize: 11, letterSpacing: 1.1, fontWeight: FontWeight.w700, color: context.kc.gold),
        ),
      );
}
