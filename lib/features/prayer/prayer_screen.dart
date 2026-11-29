import 'dart:async';
import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/turkish.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../services/prayer_times.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import 'ezan_widgets.dart';
import 'qibla_compass_screen.dart';

/// Namaz vakitleri (Diyanet hesap yöntemi), ezan ayarları ve kıble yönü.
class PrayerScreen extends StatefulWidget {
  const PrayerScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const PrayerScreen());

  @override
  State<PrayerScreen> createState() => _PrayerScreenState();
}

class _PrayerScreenState extends State<PrayerScreen> {
  late Future<List<City>> _cities;
  Timer? _timer;

  @override
  void initState() {
    super.initState();
    _cities = context.read<ContentRepository>().cities();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (mounted) setState(() {});
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _pickCity(List<City> cities) async {
    final picked = await showModalBottomSheet<City>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (ctx) => _CityPicker(cities: cities),
    );
    if (picked != null && mounted) context.read<AppSettings>().cityId = picked.id;
  }

  @override
  Widget build(BuildContext context) {
    final cityId = context.select<AppSettings, String?>((s) => s.cityId);
    return Scaffold(
      appBar: AppBar(
        title: const Text('Namaz Vakitleri'),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
      ),
      body: FutureBuilder<List<City>>(
        future: _cities,
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingView();
          final cities = snap.data!;
          final city = cities.where((c) => c.id == cityId).firstOrNull;
          if (city == null) {
            return MessageView(
              icon: Icons.location_city,
              title: 'Şehrinizi seçin',
              message: 'Türkiye\'nin 81 ili ve dünyadan seçili şehirler için vakitler Diyanet\'in esas aldığı '
                  'yöntemle hesaplanır.',
              action: FilledButton.icon(
                onPressed: () => _pickCity(cities),
                icon: const Icon(Icons.search),
                label: const Text('Şehir seç'),
              ),
            );
          }
          return _CityTimes(city: city, onChange: () => _pickCity(cities));
        },
      ),
    );
  }
}

class _CityTimes extends StatelessWidget {
  const _CityTimes({required this.city, required this.onChange});
  final City city;
  final VoidCallback onChange;

  @override
  Widget build(BuildContext context) {
    const calc = PrayerCalculator();
    final now = PrayerCalculator.cityNow(city);
    final today = calc.compute(city, DateTime.utc(now.year, now.month, now.day));
    final next = calc.next(city);
    final kc = context.kc;
    final cs = context.cs;
    final qibla = PrayerCalculator.qibla(city.lat, city.lng);
    final dist = PrayerCalculator.distanceToKaaba(city.lat, city.lng);
    return ReadableWidth(
      child: ListView(
        padding: const EdgeInsets.all(14),
        children: [
          OrnamentBackground(
            borderRadius: BorderRadius.circular(22),
            padding: const EdgeInsets.all(18),
            child: Column(
              children: [
                InkWell(
                  onTap: onChange,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.location_on, color: kc.gold),
                      const SizedBox(width: 4),
                      Text('${city.name}${city.country != 'Türkiye' ? ', ${city.country}' : ''}',
                          style: TextStyle(color: kc.onHeader, fontSize: 18, fontWeight: FontWeight.w700)),
                      const SizedBox(width: 4),
                      Icon(Icons.edit, size: 16, color: kc.onHeader.withValues(alpha: 0.7)),
                    ],
                  ),
                ),
                const SizedBox(height: 6),
                Text(formatTrDate(now), style: TextStyle(color: kc.onHeader.withValues(alpha: 0.85))),
                if (next != null) ...[
                  const SizedBox(height: 12),
                  Text('${next.$1} vaktine kalan', style: TextStyle(color: kc.onHeader.withValues(alpha: 0.85))),
                  Text(
                    '${twoDigits(next.$3.inHours)}:${twoDigits(next.$3.inMinutes.remainder(60))}:${twoDigits(next.$3.inSeconds.remainder(60))}',
                    style: TextStyle(color: kc.gold, fontSize: 40, fontWeight: FontWeight.w800, fontFeatures: const [FontFeature.tabularFigures()]),
                  ),
                ],
              ],
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Column(
              children: [
                for (final (name, t) in today.entries)
                  ListTile(
                    leading: Icon(_icon(name), color: next?.$1 == name ? kc.gold : cs.primary),
                    title: Text(name, style: TextStyle(fontWeight: next?.$1 == name ? FontWeight.w800 : FontWeight.w500)),
                    trailing: Text(
                      formatHm(t),
                      style: TextStyle(fontSize: 18, fontWeight: FontWeight.w700, color: next?.$1 == name ? kc.gold : null),
                    ),
                    tileColor: next?.$1 == name ? kc.ayahHighlight : null,
                  ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          const EzanSettingsCard(),
          const SizedBox(height: 12),
          SectionCard(
            title: 'Kıble Yönü',
            icon: Icons.explore_outlined,
            trailing: FilledButton.tonalIcon(
              icon: const Icon(Icons.navigation_outlined, size: 18),
              label: const Text('Pusula'),
              onPressed: () => Navigator.of(context).push(QiblaCompassScreen.route()),
            ),
            onTap: () => Navigator.of(context).push(QiblaCompassScreen.route()),
            child: Row(
              children: [
                SizedBox(width: 140, height: 140, child: CustomPaint(painter: _QiblaPainter(qibla, kc.gold, cs.primary, cs.onSurface))),
                const SizedBox(width: 16),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('${qibla.toStringAsFixed(1)}°', style: const TextStyle(fontSize: 28, fontWeight: FontWeight.w800)),
                      const Text('Kuzeyden saat yönünde'),
                      const SizedBox(height: 8),
                      Text('Kâbe\'ye uzaklık: ${dist.toStringAsFixed(0)} km', style: TextStyle(color: cs.onSurface.withValues(alpha: 0.7))),
                      const SizedBox(height: 6),
                      Text(
                        'Canlı kıble pusulası için “Pusula”ya dokunun.',
                        style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.65)),
                      ),
                    ],
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 12),
          SectionCard(
            title: 'Haftalık Vakitler',
            icon: Icons.calendar_month_outlined,
            child: SingleChildScrollView(
              scrollDirection: Axis.horizontal,
              child: DataTable(
                columnSpacing: 16,
                headingTextStyle: TextStyle(fontWeight: FontWeight.w700, color: cs.primary),
                columns: const [
                  DataColumn(label: Text('Tarih')),
                  DataColumn(label: Text('İmsak')),
                  DataColumn(label: Text('Güneş')),
                  DataColumn(label: Text('Öğle')),
                  DataColumn(label: Text('İkindi')),
                  DataColumn(label: Text('Akşam')),
                  DataColumn(label: Text('Yatsı')),
                ],
                rows: [
                  for (var i = 0; i < 7; i++)
                    () {
                      final d = DateTime.utc(now.year, now.month, now.day).add(Duration(days: i));
                      final p = calc.compute(city, d);
                      return DataRow(cells: [
                        DataCell(Text('${d.day} ${trMonths[d.month - 1].substring(0, 3)}')),
                        for (final (_, t) in p.entries) DataCell(Text(formatHm(t))),
                      ]);
                    }(),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          Text(
            'Vakitler; fecr 18°, işâ 17°, ikindi için asr-ı evvel ve Diyanet temkin süreleri (güneş −7, öğle +5, '
            'ikindi +4, akşam +7 dk) esas alınarak astronomik olarak hesaplanır. Diyanet İşleri Başkanlığı\'nın '
            'yayımladığı imsakiyelerle bir iki dakikalık farklar olabilir; resmî vakitler için awqatsalah.diyanet.gov.tr '
            'adresini kontrol ediniz.',
            style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.6)),
          ),
        ],
      ),
    );
  }

  IconData _icon(String name) => switch (name) {
        'İmsak' => Icons.nights_stay_outlined,
        'Güneş' => Icons.wb_twilight,
        'Öğle' => Icons.wb_sunny_outlined,
        'İkindi' => Icons.light_mode_outlined,
        'Akşam' => Icons.wb_twilight_outlined,
        _ => Icons.bedtime_outlined,
      };
}

class _QiblaPainter extends CustomPainter {
  _QiblaPainter(this.angle, this.gold, this.primary, this.text);
  final double angle;
  final Color gold;
  final Color primary;
  final Color text;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final r = size.shortestSide / 2 - 4;
    canvas.drawCircle(c, r, Paint()
      ..color = primary.withValues(alpha: 0.08));
    canvas.drawCircle(c, r, Paint()
      ..color = gold
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2);
    for (var i = 0; i < 360; i += 30) {
      final a = (i - 90) * math.pi / 180;
      canvas.drawLine(c + Offset(math.cos(a), math.sin(a)) * (r - 8), c + Offset(math.cos(a), math.sin(a)) * r, Paint()
        ..color = text.withValues(alpha: 0.4)
        ..strokeWidth = 1.5);
    }
    final tp = TextPainter(
      text: TextSpan(text: 'K', style: TextStyle(color: text, fontWeight: FontWeight.w800, fontSize: 13)),
      textDirection: TextDirection.ltr,
    )..layout();
    tp.paint(canvas, c + Offset(-tp.width / 2, -r + 10));
    final a = (angle - 90) * math.pi / 180;
    final tip = c + Offset(math.cos(a), math.sin(a)) * (r - 14);
    canvas.drawLine(c, tip, Paint()
      ..color = gold
      ..strokeWidth = 4
      ..strokeCap = StrokeCap.round);
    // Kâbe simgesi
    final kaaba = Rect.fromCenter(center: tip, width: 16, height: 16);
    canvas.drawRect(kaaba, Paint()..color = const Color(0xFF111111));
    canvas.drawRect(Rect.fromLTWH(kaaba.left, kaaba.top + 4, kaaba.width, 3), Paint()..color = gold);
    canvas.drawCircle(c, 5, Paint()..color = gold);
  }

  @override
  bool shouldRepaint(covariant _QiblaPainter old) => old.angle != angle || old.gold != gold;
}

class _CityPicker extends StatefulWidget {
  const _CityPicker({required this.cities});
  final List<City> cities;

  @override
  State<_CityPicker> createState() => _CityPickerState();
}

class _CityPickerState extends State<_CityPicker> {
  String _q = '';

  @override
  Widget build(BuildContext context) {
    final q = foldTr(_q);
    final list = widget.cities.where((c) => q.isEmpty || foldTr('${c.name} ${c.country}').contains(q)).toList();
    return DraggableScrollableSheet(
      expand: false,
      initialChildSize: 0.85,
      builder: (ctx, controller) => Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 0, 16, 8),
            child: TextField(
              autofocus: true,
              decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'Şehir ara'),
              onChanged: (v) => setState(() => _q = v),
            ),
          ),
          Expanded(
            child: ListView.builder(
              controller: controller,
              itemCount: list.length,
              itemBuilder: (context, i) => ListTile(
                title: Text(list[i].name),
                subtitle: Text(list[i].country),
                onTap: () => Navigator.pop(context, list[i]),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
