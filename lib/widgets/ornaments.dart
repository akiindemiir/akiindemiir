import 'dart:math' as math;

import 'package:material_ui/material_ui.dart';

import '../core/app_themes.dart';

/// Türk-İslam süsleme sanatından motifleri tekrar eden desen olarak çizer.
class OrnamentPainter extends CustomPainter {
  OrnamentPainter({
    required this.style,
    required this.color,
    this.tile = 56,
    this.strokeWidth = 1.1,
  });

  final OrnamentStyle style;
  final Color color;
  final double tile;
  final double strokeWidth;

  @override
  void paint(Canvas canvas, Size size) {
    final stroke = Paint()
      ..color = color
      ..style = PaintingStyle.stroke
      ..strokeWidth = strokeWidth
      ..isAntiAlias = true;
    final fill = Paint()
      ..color = color
      ..style = PaintingStyle.fill;
    canvas.save();
    canvas.clipRect(Offset.zero & size);
    final cols = (size.width / tile).ceil() + 2;
    final rows = (size.height / tile).ceil() + 2;
    for (var r = -1; r < rows; r++) {
      for (var c = -1; c < cols; c++) {
        final halfDrop = (style == OrnamentStyle.tulip || style == OrnamentStyle.cintemani) && c.isOdd;
        final center = Offset(
          c * tile + tile / 2,
          r * tile + tile / 2 + (halfDrop ? tile / 2 : 0),
        );
        switch (style) {
          case OrnamentStyle.seljukStar:
            _seljuk(canvas, center, stroke);
          case OrnamentStyle.tulip:
            _tulip(canvas, center, stroke, fill);
          case OrnamentStyle.iznik:
            _iznik(canvas, center, stroke, fill);
          case OrnamentStyle.girih:
            _girih(canvas, center, stroke, r);
          case OrnamentStyle.cintemani:
            _cintemani(canvas, center, stroke, fill);
        }
      }
    }
    canvas.restore();
  }

  /// Sekiz köşeli Selçuklu yıldızı ve aralarını bağlayan örgü.
  void _seljuk(Canvas canvas, Offset c, Paint p) {
    final r = tile * 0.30;
    canvas.drawPath(star8Path(c, r, r * 0.72), p);
    canvas.drawPath(star8Path(c, r * 0.55, r * 0.40), p);
    final h = tile / 2;
    // Yıldızların uçlarından komşu hücrelere uzanan şeritler
    for (var i = 0; i < 4; i++) {
      final a = i * math.pi / 2;
      final from = c + Offset(math.cos(a), math.sin(a)) * r;
      final to = c + Offset(math.cos(a), math.sin(a)) * h;
      canvas.drawLine(from, to, p);
    }
    // Köşelerde küçük baklava
    final corner = c + Offset(h, h);
    final d = tile * 0.09;
    canvas.drawPath(
      Path()
        ..moveTo(corner.dx, corner.dy - d)
        ..lineTo(corner.dx + d, corner.dy)
        ..lineTo(corner.dx, corner.dy + d)
        ..lineTo(corner.dx - d, corner.dy)
        ..close(),
      p,
    );
  }

  /// Stilize Osmanlı lâlesi.
  void _tulip(Canvas canvas, Offset c, Paint p, Paint f) {
    final s = tile * 0.34;
    final base = c + Offset(0, s * 0.95);
    final top = c + Offset(0, -s * 0.55);
    // Sap
    canvas.drawPath(
      Path()
        ..moveTo(base.dx, base.dy)
        ..quadraticBezierTo(c.dx + s * 0.08, c.dy + s * 0.4, c.dx, c.dy + s * 0.1),
      p,
    );
    // Yapraklar
    canvas.drawPath(
      Path()
        ..moveTo(base.dx, base.dy - s * 0.1)
        ..quadraticBezierTo(c.dx - s * 0.75, c.dy + s * 0.55, c.dx - s * 0.62, c.dy - s * 0.05)
        ..quadraticBezierTo(c.dx - s * 0.35, c.dy + s * 0.45, base.dx, base.dy - s * 0.1),
      p,
    );
    canvas.drawPath(
      Path()
        ..moveTo(base.dx, base.dy - s * 0.2)
        ..quadraticBezierTo(c.dx + s * 0.7, c.dy + s * 0.45, c.dx + s * 0.55, c.dy - s * 0.1)
        ..quadraticBezierTo(c.dx + s * 0.3, c.dy + s * 0.35, base.dx, base.dy - s * 0.2),
      p,
    );
    // Çiçek: orta ve yan taç yapraklar (sivri uçlu Osmanlı lâlesi)
    final cup = c + Offset(0, s * 0.1);
    canvas.drawPath(
      Path()
        ..moveTo(cup.dx, cup.dy)
        ..quadraticBezierTo(cup.dx - s * 0.42, cup.dy - s * 0.2, top.dx - s * 0.12, top.dy - s * 0.25)
        ..quadraticBezierTo(cup.dx - s * 0.05, cup.dy - s * 0.45, top.dx, top.dy - s * 0.38)
        ..quadraticBezierTo(cup.dx + s * 0.05, cup.dy - s * 0.45, top.dx + s * 0.12, top.dy - s * 0.25)
        ..quadraticBezierTo(cup.dx + s * 0.42, cup.dy - s * 0.2, cup.dx, cup.dy)
        ..close(),
      p,
    );
    canvas.drawPath(
      Path()
        ..moveTo(cup.dx - s * 0.06, cup.dy - s * 0.02)
        ..quadraticBezierTo(cup.dx - s * 0.55, cup.dy - s * 0.25, cup.dx - s * 0.36, top.dy - s * 0.12),
      p,
    );
    canvas.drawPath(
      Path()
        ..moveTo(cup.dx + s * 0.06, cup.dy - s * 0.02)
        ..quadraticBezierTo(cup.dx + s * 0.55, cup.dy - s * 0.25, cup.dx + s * 0.36, top.dy - s * 0.12),
      p,
    );
    canvas.drawCircle(c + Offset(tile / 2, 0), tile * 0.025, f);
  }

  /// İznik çinisi rozeti: sekiz yapraklı gül ve aralarda benekler.
  void _iznik(Canvas canvas, Offset c, Paint p, Paint f) {
    final r = tile * 0.30;
    for (var i = 0; i < 8; i++) {
      final a = i * math.pi / 4;
      canvas.save();
      canvas.translate(c.dx, c.dy);
      canvas.rotate(a);
      final petal = Path()
        ..moveTo(0, 0)
        ..quadraticBezierTo(r * 0.38, -r * 0.5, 0, -r)
        ..quadraticBezierTo(-r * 0.38, -r * 0.5, 0, 0);
      canvas.drawPath(petal, p);
      canvas.restore();
    }
    canvas.drawCircle(c, r * 0.22, p);
    canvas.drawCircle(c, r * 0.08, f);
    // Hücre köşesinde dört yapraklı küçük motif
    final k = c + Offset(tile / 2, tile / 2);
    final d = tile * 0.07;
    for (var i = 0; i < 4; i++) {
      final a = i * math.pi / 2 + math.pi / 4;
      canvas.drawCircle(k + Offset(math.cos(a), math.sin(a)) * d, d * 0.5, p);
    }
  }

  /// Altı köşeli yıldızlı girih örgüsü (kaydırmalı altıgen ızgara).
  void _girih(Canvas canvas, Offset c0, Paint p, int row) {
    final c = c0 + Offset(row.isOdd ? tile / 2 : 0, 0);
    final r = tile * 0.33;
    final t1 = Path();
    final t2 = Path();
    for (var i = 0; i < 3; i++) {
      final a1 = -math.pi / 2 + i * 2 * math.pi / 3;
      final a2 = math.pi / 2 + i * 2 * math.pi / 3;
      final p1 = c + Offset(math.cos(a1), math.sin(a1)) * r;
      final p2 = c + Offset(math.cos(a2), math.sin(a2)) * r;
      if (i == 0) {
        t1.moveTo(p1.dx, p1.dy);
        t2.moveTo(p2.dx, p2.dy);
      } else {
        t1.lineTo(p1.dx, p1.dy);
        t2.lineTo(p2.dx, p2.dy);
      }
    }
    t1.close();
    t2.close();
    canvas.drawPath(t1, p);
    canvas.drawPath(t2, p);
    // Altıgen çerçeve
    final hex = Path();
    for (var i = 0; i < 6; i++) {
      final a = i * math.pi / 3;
      final q = c + Offset(math.cos(a), math.sin(a)) * r * 0.58;
      i == 0 ? hex.moveTo(q.dx, q.dy) : hex.lineTo(q.dx, q.dy);
    }
    hex.close();
    canvas.drawPath(hex, p);
    canvas.drawLine(c + Offset(r, 0), c + Offset(tile / 2, 0), p);
  }

  /// Çintemani: üç benek (inci) ve altında iki dalgalı çizgi.
  void _cintemani(Canvas canvas, Offset c, Paint p, Paint f) {
    final r = tile * 0.075;
    final top = c + Offset(0, -tile * 0.16);
    canvas.drawCircle(top + Offset(0, -r * 1.2), r, p);
    canvas.drawCircle(top + Offset(-r * 1.15, r * 0.75), r, p);
    canvas.drawCircle(top + Offset(r * 1.15, r * 0.75), r, p);
    canvas.drawCircle(top + Offset(0, -r * 1.2), r * 0.35, f);
    canvas.drawCircle(top + Offset(-r * 1.15, r * 0.75), r * 0.35, f);
    canvas.drawCircle(top + Offset(r * 1.15, r * 0.75), r * 0.35, f);
    for (var k = 0; k < 2; k++) {
      final y = c.dy + tile * 0.10 + k * tile * 0.11;
      final w = tile * 0.22;
      canvas.drawPath(
        Path()
          ..moveTo(c.dx - w, y)
          ..cubicTo(c.dx - w * 0.5, y - tile * 0.08, c.dx, y + tile * 0.08, c.dx + w * 0.4, y - tile * 0.01)
          ..quadraticBezierTo(c.dx + w * 0.8, y - tile * 0.05, c.dx + w, y - tile * 0.02),
        p,
      );
    }
  }

  @override
  bool shouldRepaint(covariant OrnamentPainter old) =>
      old.style != style || old.color != color || old.tile != tile;
}

/// İki karenin üst üste bindirilmesiyle oluşan sekiz köşeli yıldız (Rub'ül-hizb).
Path star8Path(Offset c, double outer, double inner) {
  final path = Path();
  for (var i = 0; i < 16; i++) {
    final r = i.isEven ? outer : inner;
    final a = -math.pi / 2 + i * math.pi / 8;
    final pt = c + Offset(math.cos(a), math.sin(a)) * r;
    i == 0 ? path.moveTo(pt.dx, pt.dy) : path.lineTo(pt.dx, pt.dy);
  }
  return path..close();
}

/// Temaya uygun süslemeli başlık zemini.
class OrnamentBackground extends StatelessWidget {
  const OrnamentBackground({
    super.key,
    required this.child,
    this.borderRadius,
    this.opacity = 0.13,
    this.tile = 58,
    this.padding = EdgeInsets.zero,
  });

  final Widget child;
  final BorderRadius? borderRadius;
  final double opacity;
  final double tile;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    return ClipRRect(
      borderRadius: borderRadius ?? BorderRadius.zero,
      child: DecoratedBox(
        decoration: BoxDecoration(
          gradient: LinearGradient(
            begin: Alignment.topLeft,
            end: Alignment.bottomRight,
            colors: [kc.headerStart, kc.headerEnd],
          ),
        ),
        child: CustomPaint(
          painter: OrnamentPainter(
            style: kc.ornament,
            color: kc.gold.withValues(alpha: opacity + 0.05),
            tile: tile,
          ),
          child: Padding(padding: padding, child: child),
        ),
      ),
    );
  }
}

/// Ayet numarası madalyonu (sekiz köşeli yıldız içinde rakam).
class AyahMedallion extends StatelessWidget {
  const AyahMedallion({super.key, required this.number, this.size = 38, this.active = false});

  final int number;
  final double size;
  final bool active;

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    final cs = context.cs;
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _MedallionPainter(
          stroke: kc.gold,
          fill: active ? kc.gold : cs.surface,
        ),
        child: Center(
          child: Text(
            '$number',
            style: TextStyle(
              fontSize: number > 99 ? size * 0.28 : size * 0.33,
              fontWeight: FontWeight.w700,
              color: active ? cs.surface : cs.onSurface,
            ),
          ),
        ),
      ),
    );
  }
}

class _MedallionPainter extends CustomPainter {
  _MedallionPainter({required this.stroke, required this.fill});

  final Color stroke;
  final Color fill;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final r = size.shortestSide / 2;
    final path = star8Path(c, r * 0.98, r * 0.80);
    canvas.drawPath(path, Paint()..color = fill);
    canvas.drawPath(
      path,
      Paint()
        ..color = stroke
        ..style = PaintingStyle.stroke
        ..strokeWidth = 1.4,
    );
    canvas.drawCircle(
      c,
      r * 0.64,
      Paint()
        ..color = stroke.withValues(alpha: 0.55)
        ..style = PaintingStyle.stroke
        ..strokeWidth = 0.8,
    );
  }

  @override
  bool shouldRepaint(covariant _MedallionPainter old) => old.stroke != stroke || old.fill != fill;
}

/// Mushaflardaki gibi ayet sonu işareti: süslü yıldız içinde Arapça rakam.
class AyahEndMarker extends StatelessWidget {
  const AyahEndMarker({super.key, required this.number, this.size = 28});

  final int number;
  final double size;

  static String _arabicDigits(int n) {
    const d = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
    return n.toString().split('').map((c) => d[int.parse(c)]).join();
  }

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    return SizedBox(
      width: size,
      height: size,
      child: CustomPaint(
        painter: _MedallionPainter(stroke: kc.gold, fill: Colors.transparent),
        child: Center(
          child: Text(
            _arabicDigits(number),
            textScaler: TextScaler.noScaling,
            style: TextStyle(
              fontFamily: 'Amiri',
              fontSize: size * (number > 99 ? 0.36 : 0.44),
              height: 1.0,
              color: kc.arabicText,
            ),
          ),
        ),
      ),
    );
  }
}

/// İki yanında ince çizgiler, ortasında baklava süslü bölüm başlığı.
class OrnamentDivider extends StatelessWidget {
  const OrnamentDivider({super.key, this.label, this.padding = const EdgeInsets.symmetric(vertical: 8)});

  final String? label;
  final EdgeInsets padding;

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    final line = Expanded(child: Container(height: 1, color: kc.gold.withValues(alpha: 0.5)));
    return Padding(
      padding: padding,
      child: Row(
        children: [
          line,
          const SizedBox(width: 8),
          CustomPaint(size: const Size(14, 14), painter: _DiamondPainter(kc.gold)),
          if (label != null) ...[
            const SizedBox(width: 8),
            Text(
              label!,
              style: TextStyle(
                fontFamily: 'Playfair',
                fontWeight: FontWeight.w700,
                fontSize: 15,
                color: context.cs.primary,
              ),
            ),
            const SizedBox(width: 8),
            CustomPaint(size: const Size(14, 14), painter: _DiamondPainter(kc.gold)),
          ],
          const SizedBox(width: 8),
          line,
        ],
      ),
    );
  }
}

class _DiamondPainter extends CustomPainter {
  _DiamondPainter(this.color);
  final Color color;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    canvas.drawPath(star8Path(c, size.width / 2, size.width / 3.2), Paint()..color = color);
  }

  @override
  bool shouldRepaint(covariant _DiamondPainter old) => old.color != color;
}

/// Tema önizlemesi için küçük kart.
class ThemePreview extends StatelessWidget {
  const ThemePreview({super.key, required this.spec, required this.selected, this.onTap});

  final ThemeSpec spec;
  final bool selected;
  final VoidCallback? onTap;

  @override
  Widget build(BuildContext context) {
    final fg = spec.dark ? spec.primary : Colors.white;
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(18),
          border: Border.all(
            color: selected ? spec.secondary : Colors.black12,
            width: selected ? 3 : 1,
          ),
          color: spec.background,
        ),
        clipBehavior: Clip.antiAlias,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Expanded(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: LinearGradient(
                    colors: spec.dark
                        ? [spec.surface, spec.background]
                        : [spec.primary, Color.lerp(spec.primary, Colors.black, 0.25)!],
                  ),
                ),
                child: CustomPaint(
                  painter: OrnamentPainter(
                    style: spec.ornament,
                    color: (spec.dark ? spec.primary : spec.secondary).withValues(alpha: 0.45),
                    tile: 34,
                  ),
                  child: Center(
                    child: Text(
                      'بِسْمِ اللّٰهِ',
                      textDirection: TextDirection.rtl,
                      style: TextStyle(fontFamily: 'Amiri', fontSize: 22, color: fg),
                    ),
                  ),
                ),
              ),
            ),
            Padding(
              padding: const EdgeInsets.fromLTRB(10, 8, 10, 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Expanded(
                        child: Text(
                          spec.name,
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontWeight: FontWeight.w700,
                            color: spec.dark ? spec.primary : spec.primary,
                          ),
                        ),
                      ),
                      if (selected) Icon(Icons.check_circle, size: 18, color: spec.secondary),
                    ],
                  ),
                  Text(
                    spec.subtitle,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 12,
                      color: spec.dark ? Colors.white70 : Colors.black54,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
