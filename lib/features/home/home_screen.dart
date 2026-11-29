import 'dart:async';
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/turkish.dart';
import '../../core/user_data.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../data/quran_repository.dart';
import '../../services/prayer_times.dart';
import '../../services/religious_calendar.dart';
import '../../widgets/common.dart';
import '../../widgets/dua_card.dart';
import '../../widgets/ornaments.dart';
import '../dualar/dualar_screen.dart';
import '../esma/esma_screen.dart';
import '../hadis/hadis_screen.dart';
import '../heritage/heritage_screen.dart';
import '../ilmihal/namaz_guide_screen.dart';
import '../prayer/qibla_compass_screen.dart';
import '../prayer/prayer_screen.dart';
import '../quiz/quiz_home_screen.dart';
import '../quran/reader_screen.dart';
import '../settings/about_screen.dart';
import '../settings/settings_screen.dart';
import '../shell/root_shell.dart';
import '../soru/soru_screen.dart';

/// Ana sayfa: günün ayeti, sahih hadis, peygamber duası, namaz vakti,
/// yaklaşan dinî gün ve keşfet menüsü.
class HomeScreen extends StatefulWidget {
  const HomeScreen({super.key});

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  late Future<_DailyContent> _daily;
  int _shuffle = 0;

  @override
  void initState() {
    super.initState();
    _daily = _load();
  }

  Future<_DailyContent> _load() async {
    final c = context.read<ContentRepository>();
    final r = await Future.wait([c.dailyAyahs(), c.hadiths(), c.prophetDuas(), c.religiousDays(), c.esma()]);
    final ayahs = r[0] as List<DailyAyah>;
    final hadiths = r[1] as List<Hadith>;
    final duas = r[2] as List<ProphetDua>;
    final days = r[3] as List<ReligiousDay>;
    final esma = r[4] as List<EsmaName>;
    final idx = ContentRepository.dayIndex() + _shuffle * 7;
    return _DailyContent(
      ayah: ayahs[idx % ayahs.length],
      hadith: hadiths[(idx * 3) % hadiths.length],
      dua: duas[(idx * 5) % duas.length],
      esma: esma[idx % esma.length],
      upcoming: const ReligiousCalendar().upcoming(days, count: 3),
    );
  }

  void _reshuffle() {
    setState(() {
      _shuffle++;
      _daily = _load();
    });
  }

  @override
  Widget build(BuildContext context) {
    final now = DateTime.now();
    final kc = context.kc;
    final hijri = const ReligiousCalendar().hijriLabel(now);
    final wide = MediaQuery.sizeOf(context).width >= 900;
    return Scaffold(
      body: RefreshIndicator(
        onRefresh: () async => _reshuffle(),
        child: CustomScrollView(
          slivers: [
            SliverAppBar(
              pinned: true,
              expandedHeight: 210,
              title: const Text('The Kur\'an'),
              actions: [
                IconButton(
                  tooltip: 'Ayarlar',
                  icon: const Icon(Icons.settings_outlined),
                  onPressed: () => Navigator.of(context).push(SettingsScreen.route()),
                ),
              ],
              flexibleSpace: FlexibleSpaceBar(
                collapseMode: CollapseMode.pin,
                background: OrnamentBackground(
                  child: SafeArea(
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(20, 56, 20, 16),
                      child: Column(
                        mainAxisAlignment: MainAxisAlignment.end,
                        children: [
                          Text(
                            'بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ',
                            textDirection: TextDirection.rtl,
                            style: TextStyle(fontFamily: 'Hafs', fontSize: 28, color: kc.gold, height: 1.6),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            formatTrDate(now),
                            style: TextStyle(color: kc.onHeader, fontWeight: FontWeight.w700, fontSize: 15),
                          ),
                          Text('$hijri (hicrî)', style: TextStyle(color: kc.onHeader.withValues(alpha: 0.8), fontSize: 13)),
                        ],
                      ),
                    ),
                  ),
                ),
              ),
            ),
            SliverToBoxAdapter(
              child: ReadableWidth(
                maxWidth: 1100,
                child: FutureBuilder<_DailyContent>(
                  future: _daily,
                  builder: (context, snap) {
                    final d = snap.data;
                    final left = [
                      const _PrayerCard(),
                      const _ContinueReading(),
                      if (d != null) _DailyAyahCard(daily: d.ayah, onShuffle: _reshuffle),
                      if (d != null) _HadithCard(hadith: d.hadith),
                    ];
                    final right = [
                      if (d != null && d.upcoming.isNotEmpty) _UpcomingCard(days: d.upcoming),
                      if (d != null) _ProphetDuaCard(dua: d.dua),
                      if (d != null) _EsmaCard(name: d.esma),
                      const _ExploreGrid(),
                    ];
                    Widget column(List<Widget> items) => Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [for (final w in items) Padding(padding: const EdgeInsets.only(bottom: 14), child: w)],
                        );
                    return Padding(
                      padding: const EdgeInsets.fromLTRB(14, 14, 14, 24),
                      child: wide
                          ? Row(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Expanded(flex: 3, child: column(left)),
                                const SizedBox(width: 14),
                                Expanded(flex: 2, child: column(right)),
                              ],
                            )
                          : column([...left.take(2), ...right.take(1), ...left.skip(2), ...right.skip(1)]),
                    );
                  },
                ),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DailyContent {
  const _DailyContent({required this.ayah, required this.hadith, required this.dua, required this.esma, required this.upcoming});
  final DailyAyah ayah;
  final Hadith hadith;
  final ProphetDua dua;
  final EsmaName esma;
  final List<UpcomingDay> upcoming;
}

class _DailyAyahCard extends StatelessWidget {
  const _DailyAyahCard({required this.daily, required this.onShuffle});
  final DailyAyah daily;
  final VoidCallback onShuffle;

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              Expanded(child: OrnamentDivider(label: 'Günün Ayeti', padding: EdgeInsets.zero)),
              IconButton(tooltip: 'Başka bir ayet', icon: const Icon(Icons.refresh), onPressed: onShuffle),
            ],
          ),
          const SizedBox(height: 6),
          AyahRefCard(key: ValueKey(daily.ref), reference: daily.ref, title: daily.theme),
        ],
      );
}

class _HadithCard extends StatelessWidget {
  const _HadithCard({required this.hadith});
  final Hadith hadith;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final text = '"${hadith.text}"\n\n${hadith.narrator} – ${hadith.source}';
    return SectionCard(
      title: 'Günün Hadisi',
      icon: Icons.format_quote,
      trailing: InfoPill(hadith.topic),
      onTap: () => Navigator.of(context).push(HadisScreen.route()),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Text(
            'Peygamber Efendimiz (s.a.v.) buyurdu ki:',
            style: TextStyle(fontSize: 13, color: cs.onSurface.withValues(alpha: 0.65)),
          ),
          const SizedBox(height: 6),
          Text(hadith.text, style: const TextStyle(fontSize: 16, height: 1.6)),
          const SizedBox(height: 8),
          Row(
            children: [
              Expanded(
                child: Text(
                  'Râvi: ${hadith.narrator}\nKaynak: ${hadith.source}',
                  style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.6)),
                ),
              ),
              IconButton(
                tooltip: 'Paylaş',
                icon: const Icon(Icons.share_outlined, size: 20),
                onPressed: () => shareText(context, text),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _ProphetDuaCard extends StatelessWidget {
  const _ProphetDuaCard({required this.dua});
  final ProphetDua dua;

  @override
  Widget build(BuildContext context) => Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            children: [
              const Expanded(child: OrnamentDivider(label: 'Peygamberlerin Duası', padding: EdgeInsets.zero)),
              TextButton(
                onPressed: () => Navigator.of(context).push(DualarScreen.route(initialCategory: 'peygamber')),
                child: const Text('Tümü'),
              ),
            ],
          ),
          const SizedBox(height: 6),
          DuaCard(key: ValueKey(dua.dua.id), dua: dua.dua, prophet: dua.prophet),
        ],
      );
}

class _EsmaCard extends StatelessWidget {
  const _EsmaCard({required this.name});
  final EsmaName name;

  @override
  Widget build(BuildContext context) => SectionCard(
        title: 'Günün Esması',
        icon: Icons.brightness_7_outlined,
        onTap: () => Navigator.of(context).push(EsmaScreen.route()),
        child: Row(
          children: [
            Text(
              name.arabic,
              textDirection: TextDirection.rtl,
              style: TextStyle(fontFamily: 'Amiri', fontSize: 34, color: context.kc.gold),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(name.okunus, style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 17)),
                  Text(name.meaning, style: const TextStyle(height: 1.4)),
                ],
              ),
            ),
          ],
        ),
      );
}

class _UpcomingCard extends StatelessWidget {
  const _UpcomingCard({required this.days});
  final List<UpcomingDay> days;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return SectionCard(
      title: 'Yaklaşan Mübarek Günler',
      icon: Icons.event_available_outlined,
      child: Column(
        children: [
          for (final u in days)
            Padding(
              padding: const EdgeInsets.only(bottom: 8),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Container(
                    width: 54,
                    padding: const EdgeInsets.symmetric(vertical: 6),
                    decoration: BoxDecoration(
                      color: cs.primary.withValues(alpha: 0.10),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Column(
                      children: [
                        Text('${u.daysLeft}', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 18, color: cs.primary)),
                        Text(u.daysLeft == 0 ? 'bugün' : 'gün', style: const TextStyle(fontSize: 11)),
                      ],
                    ),
                  ),
                  const SizedBox(width: 10),
                  Expanded(
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(u.day.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                        Text(
                          '${formatTrDate(u.date)}${u.day.eveOf || u.day.hijriDay == 0 ? ' (akşamı)' : ''}',
                          style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.65)),
                        ),
                        Text(u.day.description, style: const TextStyle(fontSize: 13, height: 1.35)),
                      ],
                    ),
                  ),
                ],
              ),
            ),
          Text(
            'Tarihler hicrî takvim hesabıyla belirlenmiştir; Diyanet takvimiyle bir gün fark olabilir.',
            style: TextStyle(fontSize: 11.5, color: cs.onSurface.withValues(alpha: 0.55)),
          ),
        ],
      ),
    );
  }
}

class _ContinueReading extends StatelessWidget {
  const _ContinueReading();

  @override
  Widget build(BuildContext context) {
    final last = context.watch<UserData>().lastRead;
    final quran = context.read<QuranRepository>();
    final kc = context.kc;
    if (last == null) {
      return Card(
        child: ListTile(
          leading: Icon(Icons.menu_book, color: kc.gold),
          title: const Text('Kur\'an-ı Kerîm\'i okumaya başla'),
          subtitle: const Text('Fâtiha sûresinden başlayarak Arapça, okunuş, meal ve tefsir'),
          trailing: const Icon(Icons.chevron_right),
          onTap: () => Navigator.of(context).push(ReaderScreen.route(1)),
        ),
      );
    }
    final meta = quran.surah(last.surah);
    final progress = (meta.globalStart + last.ayah - 1) / 6236;
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => Navigator.of(context).push(ReaderScreen.route(last.surah, ayah: last.ayah)),
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Row(
            children: [
              SizedBox(
                width: 48,
                height: 48,
                child: CircularProgressIndicator(value: progress, color: kc.gold, strokeWidth: 5),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('Kaldığın yerden devam et', style: TextStyle(fontSize: 12.5)),
                    Text('${meta.displayName}, ${last.ayah}. ayet',
                        style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 16)),
                    Text('Kur\'an\'ın %${(progress * 100).toStringAsFixed(1)}\'i',
                        style: TextStyle(fontSize: 12, color: context.cs.onSurface.withValues(alpha: 0.6))),
                  ],
                ),
              ),
              const Icon(Icons.play_arrow_rounded, size: 32),
            ],
          ),
        ),
      ),
    );
  }
}

/// Sıradaki namaz vakti ve geri sayım.
class _PrayerCard extends StatefulWidget {
  const _PrayerCard();

  @override
  State<_PrayerCard> createState() => _PrayerCardState();
}

class _PrayerCardState extends State<_PrayerCard> {
  Timer? _timer;
  late Future<List<City>> _cities;

  @override
  void initState() {
    super.initState();
    _cities = context.read<ContentRepository>().cities();
    _timer = Timer.periodic(const Duration(seconds: 30), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final cityId = context.select<AppSettings, String?>((s) => s.cityId);
    final kc = context.kc;
    return FutureBuilder<List<City>>(
      future: _cities,
      builder: (context, snap) {
        final city = snap.data?.where((c) => c.id == cityId).firstOrNull;
        if (city == null) {
          return Card(
            child: ListTile(
              leading: Icon(Icons.access_time, color: kc.gold),
              title: const Text('Namaz vakitleri'),
              subtitle: const Text('Şehrini seç; vakitler ve kıble yönü gösterilsin'),
              trailing: const Icon(Icons.chevron_right),
              onTap: () => Navigator.of(context).push(PrayerScreen.route()),
            ),
          );
        }
        const calc = PrayerCalculator();
        final next = calc.next(city);
        final now = PrayerCalculator.cityNow(city);
        final today = calc.compute(city, DateTime.utc(now.year, now.month, now.day));
        return InkWell(
          borderRadius: BorderRadius.circular(18),
          onTap: () => Navigator.of(context).push(PrayerScreen.route()),
          child: OrnamentBackground(
            borderRadius: BorderRadius.circular(18),
            padding: const EdgeInsets.all(14),
            opacity: 0.08,
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Icon(Icons.location_on_outlined, size: 18, color: kc.gold),
                    const SizedBox(width: 4),
                    Text(city.name, style: TextStyle(color: kc.onHeader, fontWeight: FontWeight.w700)),
                    const Spacer(),
                    if (next != null)
                      Text(
                        '${next.$1} vaktine ${formatDuration(next.$3)}',
                        style: TextStyle(color: kc.gold, fontWeight: FontWeight.w700),
                      ),
                  ],
                ),
                const SizedBox(height: 10),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    for (final (name, t) in today.entries)
                      Flexible(
                        child: Column(
                          children: [
                            Text(
                              name,
                              style: TextStyle(
                                fontSize: 11.5,
                                color: next?.$1 == name ? kc.gold : kc.onHeader.withValues(alpha: 0.8),
                                fontWeight: next?.$1 == name ? FontWeight.w800 : FontWeight.w500,
                              ),
                            ),
                            Text(
                              formatHm(t),
                              style: TextStyle(
                                fontSize: 15,
                                color: next?.$1 == name ? kc.gold : kc.onHeader,
                                fontWeight: FontWeight.w700,
                              ),
                            ),
                          ],
                        ),
                      ),
                  ],
                ),
              ],
            ),
          ),
        );
      },
    );
  }
}

class _ExploreGrid extends StatelessWidget {
  const _ExploreGrid();

  @override
  Widget build(BuildContext context) {
    final items = <(IconData, String, String, VoidCallback)>[
      (Icons.self_improvement, 'Namaz Rehberi', 'Adım adım, rekât rekât',
          () => Navigator.of(context).push(NamazGuideScreen.route())),
      (Icons.forum_outlined, 'Dini Sorular', 'İlmihal sorularına cevap', () => Navigator.of(context).push(SoruScreen.route())),
      (Icons.explore_outlined, 'Kıble Pusulası', 'Canlı pusula ile kıble', () => Navigator.of(context).push(QiblaCompassScreen.route())),
      (Icons.front_hand_outlined, 'Dualar', 'İsm-i Âzam, Kenzü\'l-Arş, ilim duaları…',
          () => Navigator.of(context).push(DualarScreen.route())),
      (Icons.quiz_outlined, 'Bilgi Yarışması', '8 kategori, 290+ soru', () => Navigator.of(context).push(QuizHomeScreen.route())),
      (Icons.brightness_7_outlined, 'Esmâü\'l-Hüsnâ', 'Allah\'ın 99 güzel ismi', () => Navigator.of(context).push(EsmaScreen.route())),
      (Icons.format_quote, 'Hadisler', 'Sahih hadisler ve Kırk Hadis', () => Navigator.of(context).push(HadisScreen.route())),
      (Icons.access_time, 'Namaz Vakitleri', 'Vakitler ve ezan', () => Navigator.of(context).push(PrayerScreen.route())),
      (Icons.castle_outlined, 'Türk-İslâm Mirası', 'Büyükler, devletler, sanatlar', () => Navigator.of(context).push(HeritageScreen.route())),
      (Icons.nightlight_outlined, 'Rüya Tabiri', 'Opus 5.5 ile İslâmî yorum', () => RootShell.of(context)?.goTo(3)),
      (Icons.info_outline, 'Kaynaklar', 'Veriler, izinler, hakkında', () => Navigator.of(context).push(AboutScreen.route())),
    ];
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const OrnamentDivider(label: 'Keşfet'),
        LayoutBuilder(
          builder: (context, c) {
            final cols = math.max(2, (c.maxWidth / 190).floor());
            return GridView.count(
              shrinkWrap: true,
              physics: const NeverScrollableScrollPhysics(),
              crossAxisCount: cols,
              mainAxisSpacing: 10,
              crossAxisSpacing: 10,
              childAspectRatio: 1.45,
              children: [
                for (final (icon, title, sub, onTap) in items)
                  Card(
                    child: InkWell(
                      borderRadius: BorderRadius.circular(18),
                      onTap: onTap,
                      child: Padding(
                        padding: const EdgeInsets.all(12),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Icon(icon, color: context.kc.gold, size: 26),
                            const Spacer(),
                            Text(title, style: TextStyle(fontWeight: FontWeight.w700, color: context.cs.primary)),
                            Text(
                              sub,
                              maxLines: 2,
                              overflow: TextOverflow.ellipsis,
                              style: TextStyle(fontSize: 11.5, color: context.cs.onSurface.withValues(alpha: 0.65)),
                            ),
                          ],
                        ),
                      ),
                    ),
                  ),
              ],
            );
          },
        ),
      ],
    );
  }
}
