import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';
import 'package:wakelock_plus/wakelock_plus.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/user_data.dart';
import '../../data/content_models.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';

/// Zikirmatikte sayılacak tek bir zikir.
class ZikirTarget {
  const ZikirTarget({
    required this.id,
    required this.title,
    required this.arabic,
    required this.okunus,
    required this.meaning,
    required this.count,
    this.source,
    this.virtue,
  });

  final String id;
  final String title;
  final String arabic;
  final String okunus;
  final String meaning;
  final int count;
  final String? source;
  final String? virtue;

  factory ZikirTarget.fromZikir(Zikir z, {int? count}) => ZikirTarget(
        id: z.id,
        title: z.name,
        arabic: z.arabic,
        okunus: z.okunus,
        meaning: z.meaning,
        count: count ?? z.count,
        source: z.source,
        virtue: z.virtue,
      );

  factory ZikirTarget.custom({
    required String id,
    required String title,
    required String arabic,
    required String okunus,
    required String meaning,
    required int count,
    String? source,
  }) =>
      ZikirTarget(
        id: id,
        title: title,
        arabic: arabic,
        okunus: okunus,
        meaning: meaning,
        count: count,
        source: source,
      );

  static const free = ZikirTarget(
    id: 'serbest',
    title: 'Serbest Zikir',
    arabic: '',
    okunus: 'Dilediğiniz zikri çekin',
    meaning: '',
    count: 33,
  );

  ZikirTarget withCount(int c) => ZikirTarget(
        id: id,
        title: title,
        arabic: arabic,
        okunus: okunus,
        meaning: meaning,
        count: c,
        source: source,
        virtue: virtue,
      );
}

/// Dijital tesbih: dokundukça sayar, hedefe ulaşınca titreşir ve
/// sıralı zikirlerde bir sonrakine geçer.
class ZikirmatikScreen extends StatefulWidget {
  const ZikirmatikScreen({super.key, required this.steps, this.sequenceTitle});

  final List<ZikirTarget> steps;
  final String? sequenceTitle;

  static Route<void> route(ZikirTarget t) =>
      MaterialPageRoute(builder: (_) => ZikirmatikScreen(steps: [t]));

  static Route<void> sequence(String title, List<ZikirTarget> steps) =>
      MaterialPageRoute(builder: (_) => ZikirmatikScreen(steps: steps, sequenceTitle: title));

  @override
  State<ZikirmatikScreen> createState() => _ZikirmatikScreenState();
}

class _ZikirmatikScreenState extends State<ZikirmatikScreen> with SingleTickerProviderStateMixin {
  late final List<ZikirTarget> _steps = List.of(widget.steps);
  int _index = 0;
  int _count = 0;
  final List<int> _done = [];
  bool _completedAll = false;
  late final AnimationController _pulse =
      AnimationController(vsync: this, duration: const Duration(milliseconds: 140));
  final FocusNode _focus = FocusNode();
  Timer? _advanceTimer;

  late final UserData _user;

  ZikirTarget get _t => _steps[_index];

  @override
  void initState() {
    super.initState();
    _user = context.read<UserData>();
    WakelockPlus.enable().catchError((_) {});
    final saved = _user.activeCounters[_t.id];
    if (saved != null && saved > 0 && saved < _t.count && _steps.length == 1) _count = saved;
  }

  @override
  void dispose() {
    _advanceTimer?.cancel();
    _saveSession();
    _pulse.dispose();
    _focus.dispose();
    WakelockPlus.disable().catchError((_) {});
    super.dispose();
  }

  /// Ekrandan çıkılırken yarım kalan zikri saklar. Tekli zikirde sayaç
  /// kaldığı yerden devam eder; sıralı zikirde yapılan kısım kaydedilir.
  void _saveSession() {
    if (_count <= 0 || _count >= _t.count || _completedAll) return;
    if (_steps.length == 1) {
      _user.saveActiveCounter(_t.id, _count);
    } else {
      _recordPartial();
    }
  }

  void _recordPartial() {
    if (_count <= 0) return;
    _user.addZikirSession(ZikirSession(
      zikirId: _t.id,
      title: _t.title,
      count: _count,
      target: _t.count,
      date: DateTime.now(),
    ));
  }

  void _haptic(bool strong) {
    if (!context.read<AppSettings>().haptics) return;
    if (strong) {
      HapticFeedback.heavyImpact();
    } else {
      HapticFeedback.selectionClick();
    }
  }

  void _increment() {
    if (_completedAll) return;
    _advanceTimer?.cancel();
    setState(() => _count++);
    _pulse.forward(from: 0);
    final reached = _count == _t.count;
    _haptic(reached || _count % 33 == 0);
    if (_steps.length == 1) context.read<UserData>().saveActiveCounter(_t.id, _count);
    if (reached) _onTargetReached();
  }

  void _onTargetReached() {
    final user = context.read<UserData>();
    user.addZikirSession(ZikirSession(
      zikirId: _t.id,
      title: _t.title,
      count: _count,
      target: _t.count,
      date: DateTime.now(),
    ));
    user.saveActiveCounter(_t.id, 0);
    if (_index < _steps.length - 1) {
      ScaffoldMessenger.of(context)
        ..hideCurrentSnackBar()
        ..showSnackBar(SnackBar(
          content: Text('${_t.title} tamamlandı. Sıradaki: ${_steps[_index + 1].title}'),
          duration: const Duration(seconds: 2),
        ));
      _advanceTimer = Timer(const Duration(milliseconds: 1200), () {
        if (!mounted) return;
        setState(() {
          _done.add(_count);
          _index++;
          _count = 0;
        });
      });
    } else {
      setState(() {
        _done.add(_count);
        _completedAll = true;
      });
      _showCompleted();
    }
  }

  void _showCompleted() {
    showDialog<void>(
      context: context,
      builder: (ctx) => AlertDialog(
        icon: Icon(Icons.verified, color: context.kc.gold, size: 40),
        title: const Text('Allah kabul etsin'),
        content: Text(
          widget.sequenceTitle != null
              ? '"${widget.sequenceTitle}" zikirlerini tamamladınız.\n\nZikirden sonra dilediğiniz duayı yapabilirsiniz; '
                  'dua, salavat ile başlayıp salavat ile bitirilir.'
              : '${_t.title} zikrini ${_t.count} kez tamamladınız.',
          textAlign: TextAlign.center,
        ),
        actions: [
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              setState(() {
                _index = 0;
                _count = 0;
                _done.clear();
                _completedAll = false;
              });
            },
            child: const Text('Yeniden başla'),
          ),
          FilledButton(
            onPressed: () {
              Navigator.pop(ctx);
              Navigator.pop(context);
            },
            child: const Text('Bitir'),
          ),
        ],
      ),
    );
  }

  void _undo() {
    if (_count > 0) setState(() => _count--);
  }

  Future<void> _reset() async {
    if (_count == 0) return;
    final ok = await showDialog<bool>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Sayacı sıfırla'),
        content: Text('$_count sayılık zikir kaydedilip sayaç sıfırlansın mı?'),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Vazgeç')),
          FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Sıfırla')),
        ],
      ),
    );
    if (ok == true && mounted) {
      _recordPartial();
      _user.saveActiveCounter(_t.id, 0);
      setState(() => _count = 0);
    }
  }

  Future<void> _changeTarget() async {
    final controller = TextEditingController(text: '${_t.count}');
    final v = await showDialog<int>(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Hedef sayı'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: [
                for (final n in [33, 99, 100, 300, 500, 1000])
                  ActionChip(label: Text('$n'), onPressed: () => Navigator.pop(ctx, n)),
              ],
            ),
            const SizedBox(height: 12),
            TextField(
              controller: controller,
              keyboardType: TextInputType.number,
              decoration: const InputDecoration(labelText: 'Özel sayı'),
            ),
          ],
        ),
        actions: [
          TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('Vazgeç')),
          FilledButton(onPressed: () => Navigator.pop(ctx, int.tryParse(controller.text)), child: const Text('Tamam')),
        ],
      ),
    );
    if (v != null && v > 0 && v <= 100000) {
      setState(() => _steps[_index] = _t.withCount(v));
    }
  }

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    final cs = context.cs;
    final user = context.watch<UserData>();
    final progress = (_count / _t.count).clamp(0.0, 1.0);
    // Hedefe ulaşılınca sayım kaydedilir; o ana kadar ekrandaki sayım da
    // toplama dahil gösterilir.
    final pending = (!_completedAll && _count < _t.count) ? _count : 0;
    final total = user.zikirTotal(_t.id) + pending;

    return Scaffold(
      appBar: AppBar(
        title: Text(widget.sequenceTitle ?? 'Zikirmatik'),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
        actions: [
          IconButton(tooltip: 'Hedefi değiştir', icon: const Icon(Icons.flag_outlined), onPressed: _changeTarget),
          IconButton(tooltip: 'Sıfırla', icon: const Icon(Icons.restart_alt), onPressed: _reset),
          IconButton(
            tooltip: context.watch<AppSettings>().haptics ? 'Titreşimi kapat' : 'Titreşimi aç',
            icon: Icon(context.watch<AppSettings>().haptics ? Icons.vibration : Icons.phone_android),
            onPressed: () {
              final s = context.read<AppSettings>();
              s.haptics = !s.haptics;
            },
          ),
        ],
      ),
      body: KeyboardListener(
        focusNode: _focus,
        autofocus: true,
        onKeyEvent: (e) {
          if (e is KeyDownEvent &&
              (e.logicalKey == LogicalKeyboardKey.space || e.logicalKey == LogicalKeyboardKey.enter)) {
            _increment();
          }
        },
        child: SafeArea(
          child: ReadableWidth(
            maxWidth: 640,
            child: Column(
              children: [
                if (_steps.length > 1)
                  SizedBox(
                    height: 52,
                    child: ListView.separated(
                      scrollDirection: Axis.horizontal,
                      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                      itemCount: _steps.length,
                      separatorBuilder: (_, _) => const SizedBox(width: 6),
                      itemBuilder: (context, i) {
                        final done = i < _done.length;
                        final current = i == _index && !_completedAll;
                        return Chip(
                          avatar: Icon(
                            done ? Icons.check_circle : (current ? Icons.radio_button_checked : Icons.radio_button_off),
                            size: 18,
                            color: done ? kc.gold : (current ? cs.primary : null),
                          ),
                          label: Text('${_steps[i].title} · ${_steps[i].count}'),
                          backgroundColor: current ? cs.primary.withValues(alpha: 0.10) : null,
                        );
                      },
                    ),
                  ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(20, 8, 20, 0),
                  child: Column(
                    children: [
                      Text(_t.title, style: context.tt.titleLarge?.copyWith(color: cs.primary)),
                      if (_t.arabic.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: ArabicText(_t.arabic, family: 'Amiri', textAlign: TextAlign.center, scale: 0.95),
                        ),
                      if (_t.okunus.isNotEmpty)
                        Text(
                          _t.okunus,
                          textAlign: TextAlign.center,
                          style: TextStyle(fontStyle: FontStyle.italic, color: cs.primary, height: 1.4),
                        ),
                      if (_t.meaning.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text(
                            _t.meaning,
                            textAlign: TextAlign.center,
                            maxLines: 3,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontSize: 13.5, color: cs.onSurface.withValues(alpha: 0.7)),
                          ),
                        ),
                    ],
                  ),
                ),
                Expanded(
                  child: LayoutBuilder(
                    builder: (context, c) {
                      final size = math.min(c.maxWidth - 48, c.maxHeight - 24).clamp(180.0, 360.0);
                      return GestureDetector(
                        behavior: HitTestBehavior.opaque,
                        onTap: _increment,
                        child: Center(
                          child: Semantics(
                            button: true,
                            label: 'Zikir sayacı: $_count / ${_t.count}. Saymak için dokunun.',
                            child: ScaleTransition(
                              scale: Tween(begin: 1.0, end: 0.96).animate(
                                CurvedAnimation(parent: _pulse, curve: Curves.easeOut, reverseCurve: Curves.easeIn),
                              ),
                              child: SizedBox(
                                width: size,
                                height: size,
                                child: CustomPaint(
                                  painter: _CounterPainter(
                                    progress: progress,
                                    ring: kc.gold,
                                    track: cs.primary.withValues(alpha: 0.10),
                                    fill: cs.primary,
                                    ornament: kc.ornament,
                                  ),
                                  child: Center(
                                    child: Column(
                                      mainAxisSize: MainAxisSize.min,
                                      children: [
                                        Text(
                                          '$_count',
                                          style: TextStyle(
                                            fontSize: size * 0.27,
                                            fontWeight: FontWeight.w800,
                                            color: cs.onPrimary,
                                            height: 1,
                                          ),
                                        ),
                                        const SizedBox(height: 6),
                                        Text(
                                          '/ ${_t.count}',
                                          style: TextStyle(fontSize: size * 0.07, color: cs.onPrimary.withValues(alpha: 0.85)),
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          'dokun',
                                          style: TextStyle(fontSize: 12, color: cs.onPrimary.withValues(alpha: 0.6), letterSpacing: 2),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                              ),
                            ),
                          ),
                        ),
                      );
                    },
                  ),
                ),
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 0, 16, 16),
                  child: Column(
                    children: [
                      Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        children: [
                          OutlinedButton.icon(onPressed: _undo, icon: const Icon(Icons.remove), label: const Text('Geri al')),
                          const SizedBox(width: 12),
                          FilledButton.icon(
                            onPressed: _increment,
                            icon: const Icon(Icons.add),
                            label: const Text('Say'),
                          ),
                        ],
                      ),
                      const SizedBox(height: 8),
                      Text(
                        'Bu zikirde toplam: $total · Tüm zikirler: ${user.zikirGrandTotal + pending}',
                        style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.6)),
                      ),
                      if (_t.source != null && _t.source!.isNotEmpty)
                        Padding(
                          padding: const EdgeInsets.only(top: 4),
                          child: Text(
                            'Kaynak: ${_t.source}',
                            textAlign: TextAlign.center,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: TextStyle(fontSize: 11.5, color: cs.onSurface.withValues(alpha: 0.5)),
                          ),
                        ),
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _CounterPainter extends CustomPainter {
  _CounterPainter({
    required this.progress,
    required this.ring,
    required this.track,
    required this.fill,
    required this.ornament,
  });

  final double progress;
  final Color ring;
  final Color track;
  final Color fill;
  final OrnamentStyle ornament;

  @override
  void paint(Canvas canvas, Size size) {
    final c = size.center(Offset.zero);
    final r = size.shortestSide / 2;
    // Dış iz ve ilerleme halkası
    final trackPaint = Paint()
      ..color = track
      ..style = PaintingStyle.stroke
      ..strokeWidth = r * 0.07;
    canvas.drawCircle(c, r * 0.93, trackPaint);
    final arc = Paint()
      ..color = ring
      ..style = PaintingStyle.stroke
      ..strokeCap = StrokeCap.round
      ..strokeWidth = r * 0.07;
    canvas.drawArc(Rect.fromCircle(center: c, radius: r * 0.93), -math.pi / 2, 2 * math.pi * progress, false, arc);
    // Tesbih taneleri (33 nokta)
    for (var i = 0; i < 33; i++) {
      final a = -math.pi / 2 + i * 2 * math.pi / 33;
      final lit = i < (progress * 33).round();
      canvas.drawCircle(
        c + Offset(math.cos(a), math.sin(a)) * r * 0.80,
        r * 0.022,
        Paint()..color = lit ? ring : track,
      );
    }
    // İç madalyon
    final inner = star8Path(c, r * 0.70, r * 0.62);
    canvas.drawPath(inner, Paint()..color = fill);
    canvas.save();
    canvas.clipPath(inner);
    OrnamentPainter(style: ornament, color: ring.withValues(alpha: 0.18), tile: r * 0.34)
        .paint(canvas, size);
    canvas.restore();
    canvas.drawPath(
      inner,
      Paint()
        ..color = ring
        ..style = PaintingStyle.stroke
        ..strokeWidth = 2,
    );
  }

  @override
  bool shouldRepaint(covariant _CounterPainter old) =>
      old.progress != progress || old.ring != ring || old.fill != fill;
}
