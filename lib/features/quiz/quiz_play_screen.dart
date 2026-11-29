import 'dart:async';
import 'dart:math' as math;

import 'package:flutter/services.dart';
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/user_data.dart';
import '../../data/content_models.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import 'quiz_home_screen.dart';

class _PlayQuestion {
  _PlayQuestion(this.q, this.choices, this.correct);
  final QuizQuestion q;
  final List<String> choices;
  final int correct;
  int? picked;
  bool timedOut = false;
  final Set<int> hidden = {};

  bool get isCorrect => picked == correct;
}

/// Bir yarışma turu.
class QuizPlayScreen extends StatefulWidget {
  const QuizPlayScreen({
    super.key,
    required this.mode,
    required this.pool,
    required this.title,
    required this.recordKey,
  });

  final QuizMode mode;
  final List<QuizQuestion> pool;
  final String title;
  final String recordKey;

  static Route<void> route({
    required QuizMode mode,
    required List<QuizQuestion> pool,
    required String title,
    required String recordKey,
  }) =>
      MaterialPageRoute(
        builder: (_) => QuizPlayScreen(mode: mode, pool: pool, title: title, recordKey: recordKey),
      );

  @override
  State<QuizPlayScreen> createState() => _QuizPlayScreenState();
}

class _QuizPlayScreenState extends State<QuizPlayScreen> {
  final _rnd = math.Random();
  late List<QuizQuestion> _bag;
  final List<_PlayQuestion> _played = [];
  late _PlayQuestion _current;
  int _score = 0;
  int _streak = 0;
  Timer? _timer;
  int _secondsLeft = 0;
  bool _answered = false;
  bool _finished = false;

  // Jokerler (Seviye Seviye modunda)
  bool _jokerHalf = true;
  bool _jokerTime = true;
  bool _jokerPass = true;

  static const _classicCount = 10;
  static const _ladderCount = 15;
  static const _perQuestion = 20;
  static const _rushTotal = 90;

  @override
  void initState() {
    super.initState();
    _bag = List.of(widget.pool)..shuffle(_rnd);
    if (widget.mode == QuizMode.ladder) {
      // Kolaydan zora sırala
      _bag.sort((a, b) => a.level.compareTo(b.level));
      final easy = _bag.where((q) => q.level == 1).toList()..shuffle(_rnd);
      final mid = _bag.where((q) => q.level == 2).toList()..shuffle(_rnd);
      final hard = _bag.where((q) => q.level == 3).toList()..shuffle(_rnd);
      _bag = [...easy.take(5), ...mid.take(5), ...hard.take(5)];
      if (_bag.length < _ladderCount) {
        final rest = widget.pool.where((q) => !_bag.contains(q)).toList()..shuffle(_rnd);
        _bag.addAll(rest.take(_ladderCount - _bag.length));
      }
    }
    if (widget.mode == QuizMode.rush) _secondsLeft = _rushTotal;
    _next();
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  int get _limit => switch (widget.mode) {
        QuizMode.classic => math.min(_classicCount, widget.pool.length),
        QuizMode.ladder => math.min(_ladderCount, _bag.length),
        QuizMode.rush => widget.pool.length,
      };

  void _next() {
    if (_played.length >= _limit || _bag.isEmpty) {
      _finish();
      return;
    }
    final q = _bag.removeAt(0);
    final order = List<int>.generate(q.choices.length, (i) => i)..shuffle(_rnd);
    _current = _PlayQuestion(q, [for (final i in order) q.choices[i]], order.indexOf(q.answer));
    _played.add(_current);
    _answered = false;
    if (widget.mode != QuizMode.rush) {
      _secondsLeft = _perQuestion;
    }
    _startTimer();
    setState(() {});
  }

  void _startTimer() {
    _timer?.cancel();
    _timer = Timer.periodic(const Duration(seconds: 1), (_) {
      if (!mounted) return;
      setState(() => _secondsLeft--);
      if (_secondsLeft <= 0) {
        _timer?.cancel();
        if (widget.mode == QuizMode.rush) {
          if (!_answered) _played.remove(_current);
          _finish();
        } else if (!_answered) {
          _current.timedOut = true;
          _answer(null);
        }
      }
    });
  }

  void _answer(int? i) {
    if (_answered) return;
    _answered = true;
    _current.picked = i;
    final correct = i == _current.correct;
    if (context.read<AppSettings>().haptics) {
      correct ? HapticFeedback.lightImpact() : HapticFeedback.heavyImpact();
    }
    if (correct) {
      _streak++;
      final base = 10 * _current.q.level;
      final bonus = widget.mode == QuizMode.rush ? 0 : (_secondsLeft / 2).floor();
      _score += base + bonus + (_streak >= 3 ? 5 : 0);
    } else {
      _streak = 0;
    }
    if (widget.mode != QuizMode.rush) _timer?.cancel();
    setState(() {});
    if (widget.mode == QuizMode.rush) {
      Future.delayed(const Duration(milliseconds: 650), () {
        if (mounted && !_finished) _next();
      });
    } else if (widget.mode == QuizMode.ladder && !correct) {
      Future.delayed(const Duration(milliseconds: 400), () {
        if (mounted) setState(() {});
      });
    }
  }

  void _finish() {
    if (_finished) return;
    _timer?.cancel();
    _finished = true;
    final answered = _played.where((p) => p.picked != null || p.timedOut).length;
    final correct = _played.where((p) => p.isCorrect).length;
    final record = context.read<UserData>().recordQuiz(widget.recordKey, _score, correct: correct, answered: answered);
    setState(() {});
    if (record && _score > 0) {
      WidgetsBinding.instance.addPostFrameCallback((_) {
        if (!mounted) return;
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('Tebrikler! Yeni rekor: $_score puan')));
      });
    }
  }

  void _useHalf() {
    if (!_jokerHalf || _answered) return;
    final wrong = [for (var i = 0; i < _current.choices.length; i++) if (i != _current.correct) i]..shuffle(_rnd);
    setState(() {
      _current.hidden.addAll(wrong.take(2));
      _jokerHalf = false;
    });
  }

  void _useTime() {
    if (!_jokerTime || _answered) return;
    setState(() {
      _secondsLeft += 20;
      _jokerTime = false;
    });
  }

  void _usePass() {
    if (!_jokerPass || _answered) return;
    _timer?.cancel();
    setState(() {
      _played.remove(_current);
      _jokerPass = false;
    });
    // Aynı zorlukta yeni bir soru getir
    final sameLevel = widget.pool.where((q) => q.level == _current.q.level && !_played.any((p) => p.q == q) && q != _current.q).toList()
      ..shuffle(_rnd);
    if (sameLevel.isNotEmpty) _bag.insert(0, sameLevel.first);
    _next();
  }

  @override
  Widget build(BuildContext context) {
    if (_finished) return _ResultView(played: _played, score: _score, title: widget.title, mode: widget.mode, recordKey: widget.recordKey);
    final cs = context.cs;
    final kc = context.kc;
    final q = _current;
    final total = widget.mode == QuizMode.rush ? null : _limit;
    final timeFrac = widget.mode == QuizMode.rush ? _secondsLeft / _rushTotal : _secondsLeft / _perQuestion;
    final ladderLost = widget.mode == QuizMode.ladder && _answered && !q.isCorrect;
    final levelLabel = switch (q.q.level) { 1 => 'Kolay', 2 => 'Orta', _ => 'Zor' };

    return Scaffold(
      appBar: AppBar(
        title: Text('${widget.mode.label} · ${widget.title}'),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
      ),
      body: SafeArea(
        child: ReadableWidth(
          maxWidth: 720,
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Row(
                children: [
                  if (total != null) Text('Soru ${_played.length}/$total', style: const TextStyle(fontWeight: FontWeight.w700)),
                  if (total == null) Text('${_played.where((p) => p.isCorrect).length} doğru', style: const TextStyle(fontWeight: FontWeight.w700)),
                  const SizedBox(width: 8),
                  InfoPill(levelLabel),
                  const Spacer(),
                  Icon(Icons.stars, color: kc.gold, size: 20),
                  const SizedBox(width: 4),
                  Text('$_score', style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 18)),
                ],
              ),
              const SizedBox(height: 10),
              ClipRRect(
                borderRadius: BorderRadius.circular(8),
                child: LinearProgressIndicator(
                  value: timeFrac.clamp(0.0, 1.0),
                  minHeight: 8,
                  color: _secondsLeft <= 5 ? cs.error : kc.gold,
                  backgroundColor: cs.primary.withValues(alpha: 0.1),
                ),
              ),
              Align(
                alignment: Alignment.centerRight,
                child: Text('$_secondsLeft sn', style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.6))),
              ),
              const SizedBox(height: 8),
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(20),
                  child: Text(q.q.question, style: const TextStyle(fontSize: 19, height: 1.45, fontWeight: FontWeight.w600)),
                ),
              ),
              const SizedBox(height: 12),
              for (var i = 0; i < q.choices.length; i++)
                if (!q.hidden.contains(i))
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: _ChoiceButton(
                      label: '${String.fromCharCode(65 + i)}) ${q.choices[i]}',
                      state: !_answered
                          ? _ChoiceState.idle
                          : i == q.correct
                              ? _ChoiceState.correct
                              : i == q.picked
                                  ? _ChoiceState.wrong
                                  : _ChoiceState.dim,
                      onTap: () => _answer(i),
                    ),
                  ),
              if (widget.mode == QuizMode.ladder && !_answered)
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    _JokerButton(icon: Icons.filter_2, label: 'Yarı yarıya', enabled: _jokerHalf, onTap: _useHalf),
                    _JokerButton(icon: Icons.more_time, label: '+20 sn', enabled: _jokerTime, onTap: _useTime),
                    _JokerButton(icon: Icons.skip_next, label: 'Pas', enabled: _jokerPass, onTap: _usePass),
                  ],
                ),
              if (_answered && widget.mode != QuizMode.rush) ...[
                const SizedBox(height: 4),
                Card(
                  color: (q.isCorrect ? Colors.green : cs.error).withValues(alpha: 0.08),
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          q.isCorrect
                              ? 'Doğru! Mâşâallah.'
                              : q.timedOut
                                  ? 'Süre doldu. Doğru cevap: ${q.choices[q.correct]}'
                                  : 'Yanlış. Doğru cevap: ${q.choices[q.correct]}',
                          style: TextStyle(fontWeight: FontWeight.w700, color: q.isCorrect ? Colors.green.shade700 : cs.error),
                        ),
                        if ((q.q.explanation ?? '').isNotEmpty) ...[
                          const SizedBox(height: 6),
                          Text(q.q.explanation!, style: const TextStyle(height: 1.5)),
                        ],
                      ],
                    ),
                  ),
                ),
                const SizedBox(height: 8),
                FilledButton.icon(
                  onPressed: ladderLost ? _finish : _next,
                  icon: Icon(ladderLost || _played.length >= _limit ? Icons.flag : Icons.arrow_forward),
                  label: Text(ladderLost
                      ? 'Sonucu gör'
                      : _played.length >= _limit
                          ? 'Bitir'
                          : 'Sonraki soru'),
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

enum _ChoiceState { idle, correct, wrong, dim }

class _ChoiceButton extends StatelessWidget {
  const _ChoiceButton({required this.label, required this.state, required this.onTap});
  final String label;
  final _ChoiceState state;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final kc = context.kc;
    final (bg, border, fg) = switch (state) {
      _ChoiceState.idle => (cs.surface, kc.cardBorder, cs.onSurface),
      _ChoiceState.correct => (Colors.green.withValues(alpha: 0.15), Colors.green, Colors.green.shade800),
      _ChoiceState.wrong => (cs.error.withValues(alpha: 0.12), cs.error, cs.error),
      _ChoiceState.dim => (cs.surface, kc.cardBorder.withValues(alpha: 0.4), cs.onSurface.withValues(alpha: 0.45)),
    };
    return Material(
      color: bg,
      borderRadius: BorderRadius.circular(14),
      child: InkWell(
        borderRadius: BorderRadius.circular(14),
        onTap: state == _ChoiceState.idle ? onTap : null,
        child: Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 14),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(14),
            border: Border.all(color: border, width: state == _ChoiceState.idle ? 1 : 2),
          ),
          child: Row(
            children: [
              Expanded(child: Text(label, style: TextStyle(fontSize: 16, color: fg, fontWeight: FontWeight.w600))),
              if (state == _ChoiceState.correct) const Icon(Icons.check_circle, color: Colors.green),
              if (state == _ChoiceState.wrong) Icon(Icons.cancel, color: cs.error),
            ],
          ),
        ),
      ),
    );
  }
}

class _JokerButton extends StatelessWidget {
  const _JokerButton({required this.icon, required this.label, required this.enabled, required this.onTap});
  final IconData icon;
  final String label;
  final bool enabled;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) => Padding(
        padding: const EdgeInsets.symmetric(horizontal: 4),
        child: OutlinedButton.icon(
          onPressed: enabled ? onTap : null,
          icon: Icon(icon, size: 18),
          label: Text(label),
        ),
      );
}

class _ResultView extends StatelessWidget {
  const _ResultView({required this.played, required this.score, required this.title, required this.mode, required this.recordKey});
  final List<_PlayQuestion> played;
  final int score;
  final String title;
  final QuizMode mode;
  final String recordKey;

  @override
  Widget build(BuildContext context) {
    final correct = played.where((p) => p.isCorrect).length;
    final best = context.watch<UserData>().quizBest(recordKey);
    final cs = context.cs;
    final ratio = played.isEmpty ? 0.0 : correct / played.length;
    final message = ratio >= 0.9
        ? 'Mâşâallah! İlmin artsın.'
        : ratio >= 0.6
            ? 'Çok güzel! Biraz daha gayretle zirvedesin.'
            : 'Her soru yeni bir öğrenme fırsatı. Açıklamaları okuyup tekrar dene.';
    return Scaffold(
      appBar: AppBar(title: const Text('Sonuç'), flexibleSpace: const OrnamentBackground(child: SizedBox.expand())),
      body: ReadableWidth(
        maxWidth: 720,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            OrnamentBackground(
              borderRadius: BorderRadius.circular(22),
              padding: const EdgeInsets.all(22),
              child: Column(
                children: [
                  Icon(Icons.emoji_events, color: context.kc.gold, size: 48),
                  Text('$score puan', style: TextStyle(fontSize: 34, fontWeight: FontWeight.w800, color: context.kc.onHeader)),
                  Text('$correct / ${played.length} doğru · Rekor: $best',
                      style: TextStyle(color: context.kc.onHeader.withValues(alpha: 0.85))),
                  const SizedBox(height: 8),
                  Text(message, textAlign: TextAlign.center, style: TextStyle(color: context.kc.gold, fontWeight: FontWeight.w700)),
                ],
              ),
            ),
            const SizedBox(height: 12),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton.icon(
                    onPressed: () => Navigator.pop(context),
                    icon: const Icon(Icons.home_outlined),
                    label: const Text('Menü'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FilledButton.icon(
                    onPressed: () {
                      final pool = <QuizQuestion>{...played.map((p) => p.q)}.toList();
                      final widget = context.findAncestorWidgetOfExactType<QuizPlayScreen>()!;
                      Navigator.of(context).pushReplacement(QuizPlayScreen.route(
                        mode: mode,
                        pool: widget.pool.isNotEmpty ? widget.pool : pool,
                        title: title,
                        recordKey: recordKey,
                      ));
                    },
                    icon: const Icon(Icons.replay),
                    label: const Text('Tekrar oyna'),
                  ),
                ),
              ],
            ),
            const OrnamentDivider(label: 'Cevaplar'),
            for (final p in played)
              Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: ExpansionTile(
                  leading: Icon(p.isCorrect ? Icons.check_circle : Icons.cancel, color: p.isCorrect ? Colors.green : cs.error),
                  title: Text(p.q.question, style: const TextStyle(fontSize: 14.5)),
                  subtitle: Text('Doğru cevap: ${p.choices[p.correct]}'),
                  childrenPadding: const EdgeInsets.fromLTRB(16, 0, 16, 12),
                  expandedCrossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    if (p.picked != null && !p.isCorrect) Text('Senin cevabın: ${p.choices[p.picked!]}', style: TextStyle(color: cs.error)),
                    if ((p.q.explanation ?? '').isNotEmpty) Text(p.q.explanation!, style: const TextStyle(height: 1.5)),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}
