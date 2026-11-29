import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/services.dart' show HapticFeedback;
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../services/heading/compass_math.dart';
import '../../services/heading/heading_service.dart';
import '../../services/prayer_times.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import 'prayer_screen.dart';

/// Canlı kıble pusulası. Seçili şehrin konumuna göre kıble açısını hesaplar,
/// telefonun pusulasıyla kıble yönünü gösterir.
class QiblaCompassScreen extends StatefulWidget {
  const QiblaCompassScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const QiblaCompassScreen());

  @override
  State<QiblaCompassScreen> createState() => _QiblaCompassScreenState();
}

class _QiblaCompassScreenState extends State<QiblaCompassScreen> {
  final HeadingSource _source = HeadingSource.create();
  late final Future<List<City>> _cities = context.read<ContentRepository>().cities();
  StreamSubscription<CompassReading>? _sub;
  CompassReading? _reading;
  bool _waiting = false;
  bool _noSensor = false;
  bool _aligned = false;
  Timer? _timeout;

  @override
  void initState() {
    super.initState();
    if (_source.supported && !_source.needsPermission) _start();
  }

  @override
  void dispose() {
    _timeout?.cancel();
    _sub?.cancel();
    super.dispose();
  }

  Future<void> _start() async {
    if (_source.needsPermission && !await _source.requestPermission()) {
      if (mounted) setState(() => _noSensor = true);
      return;
    }
    setState(() {
      _waiting = true;
      _noSensor = false;
    });
    _sub?.cancel();
    _sub = _source.watch().listen(
      (r) {
        _timeout?.cancel();
        if (mounted) {
          setState(() {
            _reading = r;
            _waiting = false;
          });
        }
      },
      onError: (_) {
        if (mounted) setState(() => _noSensor = true);
      },
    );
    _timeout = Timer(const Duration(seconds: 4), () {
      if (mounted && _reading == null) {
        setState(() {
          _noSensor = true;
          _waiting = false;
        });
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final cityId = context.select<AppSettings, String?>((s) => s.cityId);
    return Scaffold(
      appBar: AppBar(title: const Text('Kıble Pusulası'), flexibleSpace: const OrnamentBackground(child: SizedBox.expand())),
      body: FutureBuilder<List<City>>(
        future: _cities,
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingView();
          final city = snap.data!.where((c) => c.id == cityId).firstOrNull;
          if (city == null) {
            return MessageView(
              icon: Icons.location_city,
              title: 'Önce şehrinizi seçin',
              message: 'Kıble açısı bulunduğunuz yere göre hesaplanır.',
              action: FilledButton(
                onPressed: () => Navigator.of(context).push(PrayerScreen.route()),
                child: const Text('Şehir seç'),
              ),
            );
          }
          return _body(context, city);
        },
      ),
    );
  }

  Widget _body(BuildContext context, City city) {
    final cs = context.cs;
    final kc = context.kc;
    final qibla = PrayerCalculator.qibla(city.lat, city.lng);
    final distance = PrayerCalculator.distanceToKaaba(city.lat, city.lng);
    final r = _reading;
    final heading = r == null ? null : normalizeDeg(r.isTrue ? r.heading : r.heading + city.declination);
    final diff = heading == null ? null : angleDiff(heading, qibla);
    final aligned = diff != null && diff.abs() <= 3;
    if (aligned && !_aligned) HapticFeedback.mediumImpact();
    _aligned = aligned;

    return ReadableWidth(
      child: ListView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 32),
        children: [
          Text(city.name, textAlign: TextAlign.center, style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary, fontSize: 18)),
          Text(
            'Kıble: kuzeyden ${qibla.toStringAsFixed(1)}° · Kâbe\'ye ${distance.toStringAsFixed(0)} km',
            textAlign: TextAlign.center,
            style: TextStyle(color: cs.onSurface.withValues(alpha: 0.7)),
          ),
          const SizedBox(height: 16),
          Center(
            child: SizedBox.square(
              dimension: math.min(MediaQuery.sizeOf(context).width - 48, 340),
              child: CustomPaint(
                painter: _CompassPainter(
                  heading: heading ?? 0,
                  qibla: qibla,
                  live: heading != null,
                  aligned: aligned,
                  ring: cs.onSurface.withValues(alpha: 0.75),
                  accent: kc.gold,
                  primary: cs.primary,
                  good: Colors.green.shade600,
                ),
              ),
            ),
          ),
          const SizedBox(height: 16),
          if (heading != null) ...[
            Text(
              aligned
                  ? 'Kıbleye dönüksünüz'
                  : diff! > 0
                      ? 'Sağa ${diff.abs().toStringAsFixed(0)}° dönün'
                      : 'Sola ${diff.abs().toStringAsFixed(0)}° dönün',
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w800,
                color: aligned ? Colors.green.shade600 : cs.primary,
              ),
            ),
            Text(
              'Telefonunuzu yere paralel tutun; üst kenar baktığınız yönü gösterir.'
              '${r!.isTrue ? '' : ' Manyetik sapma (${city.declination.toStringAsFixed(1)}°) düzeltildi.'}',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: cs.onSurface.withValues(alpha: 0.65)),
            ),
          ] else if (_waiting)
            const Center(child: Text('Pusula bekleniyor…'))
          else if (_source.supported && !_noSensor && _source.needsPermission)
            Center(
              child: FilledButton.icon(
                icon: const Icon(Icons.explore),
                label: const Text('Pusulayı başlat'),
                onPressed: _start,
              ),
            )
          else
            _StaticHelp(qibla: qibla),
          const SizedBox(height: 18),
          SectionCard(
            title: 'Doğru sonuç için',
            icon: Icons.tips_and_updates_outlined,
            child: const Text(
              '• Telefonu havada birkaç kez “8” çizer gibi hareket ettirerek pusulayı kalibre edin.\n'
              '• Mıknatıslı kılıf, hoparlör, bilgisayar ve demir eşyalardan uzak durun.\n'
              '• Bina içinde sapma olabilir; mümkünse güneşe göre veya caminin mihrabına göre kontrol edin.\n'
              '• Kıble açısı seçtiğiniz şehrin merkezine göre hesaplanır; aynı şehir içinde fark ihmal edilebilir.',
              style: TextStyle(height: 1.5),
            ),
          ),
        ],
      ),
    );
  }
}

class _StaticHelp extends StatelessWidget {
  const _StaticHelp({required this.qibla});
  final double qibla;

  @override
  Widget build(BuildContext context) => Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Text(
            'Bu cihazda pusula bulunamadı veya izin verilmedi. Telefonunuzun veya bir pusulanın kuzeyini bularak, '
            'kuzeyden saat yönünde ${qibla.toStringAsFixed(0)}° dönün; kıble o yöndedir. Yukarıdaki çizimde kuzey '
            'yukarıda, kıble altın renkli okla gösterilmiştir.',
            style: const TextStyle(height: 1.5),
          ),
        ),
      );
}

class _CompassPainter extends CustomPainter {
  _CompassPainter({
    required this.heading,
    required this.qibla,
    required this.live,
    required this.aligned,
    required this.ring,
    required this.accent,
    required this.primary,
    required this.good,
  });

  final double heading;
  final double qibla;
  final bool live;
  final bool aligned;
  final Color ring;
  final Color accent;
  final Color primary;
  final Color good;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final radius = size.width / 2 - 8;
    // Sabit üst işaret: telefonun baktığı yön
    final marker = Path()
      ..moveTo(c.dx, c.dy - radius - 6)
      ..lineTo(c.dx - 10, c.dy - radius + 12)
      ..lineTo(c.dx + 10, c.dy - radius + 12)
      ..close();
    canvas.drawPath(marker, Paint()..color = aligned ? good : primary);

    canvas.save();
    canvas.translate(c.dx, c.dy);
    canvas.rotate(-heading * math.pi / 180);

    canvas.drawCircle(Offset.zero, radius, Paint()
      ..style = PaintingStyle.stroke
      ..strokeWidth = 2
      ..color = ring.withValues(alpha: 0.4));
    if (aligned) {
      canvas.drawCircle(Offset.zero, radius - 4, Paint()
        ..style = PaintingStyle.stroke
        ..strokeWidth = 6
        ..color = good.withValues(alpha: 0.35));
    }
    // Dereceler
    for (var d = 0; d < 360; d += 5) {
      final major = d % 30 == 0;
      final a = d * math.pi / 180;
      final p1 = Offset(math.sin(a), -math.cos(a)) * (radius - (major ? 16 : 9));
      final p2 = Offset(math.sin(a), -math.cos(a)) * (radius - 2);
      canvas.drawLine(p1, p2, Paint()
        ..color = ring.withValues(alpha: major ? 0.8 : 0.35)
        ..strokeWidth = major ? 2 : 1);
    }
    // Ana yönler
    const labels = {'K': 0, 'D': 90, 'G': 180, 'B': 270};
    for (final e in labels.entries) {
      final a = e.value * math.pi / 180;
      final pos = Offset(math.sin(a), -math.cos(a)) * (radius - 34);
      final tp = TextPainter(
        text: TextSpan(
          text: e.key,
          style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800, color: e.key == 'K' ? primary : ring),
        ),
        textDirection: TextDirection.ltr,
      )..layout();
      canvas.save();
      canvas.translate(pos.dx, pos.dy);
      canvas.rotate(heading * math.pi / 180); // yazılar dik kalsın
      tp.paint(canvas, Offset(-tp.width / 2, -tp.height / 2));
      canvas.restore();
    }
    // Kıble oku ve Kâbe
    final qa = qibla * math.pi / 180;
    final dir = Offset(math.sin(qa), -math.cos(qa));
    final tip = dir * (radius - 50);
    canvas.drawLine(Offset.zero, tip, Paint()
      ..color = accent
      ..strokeWidth = 5
      ..strokeCap = StrokeCap.round);
    canvas.drawCircle(Offset.zero, 7, Paint()..color = accent);
    final kaabaCenter = dir * (radius - 50 + 18);
    canvas.save();
    canvas.translate(kaabaCenter.dx, kaabaCenter.dy);
    canvas.rotate(heading * math.pi / 180);
    final rect = Rect.fromCenter(center: Offset.zero, width: 24, height: 24);
    canvas.drawRRect(RRect.fromRectAndRadius(rect, const Radius.circular(3)), Paint()..color = const Color(0xFF1C1C1C));
    canvas.drawLine(const Offset(-12, -5), const Offset(12, -5), Paint()
      ..color = const Color(0xFFD4AF37)
      ..strokeWidth = 3);
    canvas.restore();
    canvas.restore();

    if (!live) {
      final tp = TextPainter(
        text: TextSpan(text: 'Kuzey yukarıda', style: TextStyle(fontSize: 12, color: ring.withValues(alpha: 0.7))),
        textDirection: TextDirection.ltr,
      )..layout();
      tp.paint(canvas, Offset(c.dx - tp.width / 2, c.dy + 14));
    }
  }

  @override
  bool shouldRepaint(_CompassPainter old) =>
      old.heading != heading || old.qibla != qibla || old.live != live || old.aligned != aligned || old.ring != ring;
}
