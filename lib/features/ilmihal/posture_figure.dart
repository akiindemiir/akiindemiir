import 'package:material_ui/material_ui.dart';

import '../../core/app_themes.dart';
import '../../data/content_models.dart';

/// Namazdaki duruşu gösteren sade, yandan görünüşlü figür. Kıble sağ taraftadır.
class PostureFigure extends StatelessWidget {
  const PostureFigure({super.key, required this.posture, this.size = 150});

  final Posture posture;
  final double size;

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    final cs = context.cs;
    return Semantics(
      label: postureLabel(posture),
      child: CustomPaint(
        size: Size.square(size),
        painter: _PosturePainter(
          posture: posture,
          figure: cs.primary,
          rug: kc.gold,
          muted: cs.onSurface.withValues(alpha: 0.35),
        ),
      ),
    );
  }
}

String postureLabel(Posture p) => switch (p) {
      Posture.kiyam => 'Kıyam (ayakta duruş)',
      Posture.tekbir => 'Tekbir (eller kaldırılmış)',
      Posture.ruku => 'Rükû',
      Posture.kavme => 'Kavme (rükûdan doğrulma)',
      Posture.secde => 'Secde',
      Posture.celse => 'Celse (iki secde arası oturuş)',
      Posture.kade => 'Ka\'de (oturuş)',
      Posture.selam => 'Selam',
    };

class _PosturePainter extends CustomPainter {
  _PosturePainter({required this.posture, required this.figure, required this.rug, required this.muted});

  final Posture posture;
  final Color figure;
  final Color rug;
  final Color muted;

  @override
  void paint(Canvas canvas, Size size) {
    final s = size.width / 100;
    Offset p(double x, double y) => Offset(x * s, y * s);
    final body = Paint()
      ..color = figure
      ..strokeWidth = 6.5 * s
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;
    final limb = Paint()
      ..color = figure
      ..strokeWidth = 5 * s
      ..strokeCap = StrokeCap.round
      ..strokeJoin = StrokeJoin.round
      ..style = PaintingStyle.stroke;
    final head = Paint()..color = figure;

    // Seccade ve kıble işareti
    final rugPaint = Paint()
      ..color = rug.withValues(alpha: 0.55)
      ..strokeWidth = 3 * s
      ..strokeCap = StrokeCap.round;
    canvas.drawLine(p(12, 93), p(84, 93), rugPaint);
    final kaaba = Paint()..color = muted;
    canvas.drawRect(Rect.fromLTWH(89 * s, 80 * s, 8 * s, 8 * s), kaaba);
    canvas.drawLine(p(89, 82.5), p(97, 82.5), Paint()
      ..color = rug
      ..strokeWidth = 1.4 * s);

    void path(List<Offset> pts, Paint paint) {
      final path = Path()..moveTo(pts.first.dx, pts.first.dy);
      for (final o in pts.skip(1)) {
        path.lineTo(o.dx, o.dy);
      }
      canvas.drawPath(path, paint);
    }

    switch (posture) {
      case Posture.kiyam:
      case Posture.tekbir:
      case Posture.kavme:
        // Bacaklar ve gövde
        path([p(48, 90), p(48, 71), p(48, 52)], body);
        canvas.drawLine(p(48, 90), p(55, 90), limb);
        path([p(48, 52), p(48, 26)], body);
        canvas.drawCircle(p(49, 15), 7.5 * s, head);
        switch (posture) {
          case Posture.tekbir:
            path([p(48, 28), p(57, 24), p(56, 12)], limb);
          case Posture.kavme:
            path([p(48, 28), p(50, 40), p(50, 52)], limb);
          default:
            path([p(48, 28), p(56, 40), p(51, 47)], limb);
        }
      case Posture.ruku:
        path([p(38, 90), p(38, 71), p(38, 52)], body);
        canvas.drawLine(p(38, 90), p(45, 90), limb);
        path([p(38, 52), p(68, 52)], body);
        canvas.drawCircle(p(77, 52), 7 * s, head);
        path([p(64, 54), p(52, 63), p(41, 69)], limb);
      case Posture.secde:
        path([p(26, 90), p(46, 90)], limb); // ayak parmakları ve baldır
        path([p(46, 90), p(40, 68)], body); // uyluk (kalça yukarıda)
        path([p(40, 68), p(66, 80)], body); // gövde
        canvas.drawCircle(p(75, 86), 6.5 * s, head);
        path([p(64, 80), p(62, 90), p(70, 90)], limb);
      case Posture.celse:
      case Posture.kade:
      case Posture.selam:
        path([p(40, 90), p(66, 90)], limb); // baldır (yerde)
        path([p(66, 88), p(42, 76)], body); // uyluk
        path([p(42, 76), p(42, 48)], body); // gövde
        canvas.drawCircle(p(43, 37), 7.5 * s, head);
        path([p(42, 52), p(53, 66), p(63, 78)], limb); // eller dizlerde
        if (posture == Posture.selam) {
          final arrow = Paint()
            ..color = rug
            ..strokeWidth = 2.4 * s
            ..style = PaintingStyle.stroke
            ..strokeCap = StrokeCap.round;
          canvas.drawArc(Rect.fromCircle(center: p(43, 37), radius: 13 * s), -2.6, 1.4, false, arrow);
          canvas.drawArc(Rect.fromCircle(center: p(43, 37), radius: 13 * s), -1.9 + 3.14, 1.4, false, arrow);
        }
    }
  }

  @override
  bool shouldRepaint(_PosturePainter old) =>
      old.posture != posture || old.figure != figure || old.rug != rug || old.muted != muted;
}
