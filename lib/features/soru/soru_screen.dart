import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../services/ai_service.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import '../ilmihal/ilmihal_screen.dart';
import '../settings/ai_settings_screen.dart';

/// Dini Sorular: Claude ile ilmihal ve fıkıh soruları üzerine sohbet.
class SoruScreen extends StatefulWidget {
  const SoruScreen({super.key, this.initial, this.topic});

  /// Kutuya önceden yazılacak soru
  final String? initial;

  /// Bir ilmihal konusundan gelindiyse konu adı
  final String? topic;

  static Route<void> route({String? initial, String? topic}) =>
      MaterialPageRoute(builder: (_) => SoruScreen(initial: initial, topic: topic));

  @override
  State<SoruScreen> createState() => _SoruScreenState();
}

class _SoruScreenState extends State<SoruScreen> {
  static const _ornekler = [
    'Abdesti bozan durumlar nelerdir?',
    'Yolculukta namazlar nasıl kılınır?',
    'Oruçluyken iğne yaptırmak orucu bozar mı?',
    'Zekât kimlere verilir?',
    'Kaza namazı nasıl kılınır?',
    'Sehiv secdesi ne zaman yapılır?',
  ];

  late final _input = TextEditingController(
    text: widget.initial ?? (widget.topic == null ? '' : '“${widget.topic}” konusunda bir sorum var: '),
  );
  final _scroll = ScrollController();
  final List<ChatTurn> _turns = [];
  StreamSubscription<String>? _sub;
  String _answer = '';
  String? _error;
  List<FaqItem> _related = const [];

  bool get _busy => _sub != null;

  @override
  void dispose() {
    _sub?.cancel();
    _input.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _send([String? text]) async {
    final q = (text ?? _input.text).trim();
    if (q.length < 3 || _busy) return;
    final ai = context.read<AiService>();
    final faq = await context.read<ContentRepository>().faq();
    if (!mounted) return;
    _input.clear();
    setState(() {
      _turns.add(ChatTurn(fromUser: true, text: q));
      _answer = '';
      _error = null;
      _related = ContentRepository.rankByKeywords(q, faq, (f) => [...f.keywords, f.question], max: 2);
    });
    _scrollDown();
    if (!ai.isConfigured) return;
    _sub = ai.askReligious(List.of(_turns)).listen(
      (chunk) {
        setState(() => _answer += chunk);
        _scrollDown();
      },
      onError: (Object e) => setState(() {
        _error = e is AiException ? e.message : 'Beklenmeyen bir hata oluştu.';
        _sub = null;
      }),
      onDone: () => setState(() {
        if (_answer.trim().isNotEmpty) _turns.add(ChatTurn(fromUser: false, text: _answer));
        _answer = '';
        _sub = null;
      }),
      cancelOnError: true,
    );
  }

  void _stop() {
    _sub?.cancel();
    setState(() {
      if (_answer.trim().isNotEmpty) _turns.add(ChatTurn(fromUser: false, text: '$_answer\n\n_(Durduruldu)_'));
      _answer = '';
      _sub = null;
    });
  }

  void _reset() {
    _sub?.cancel();
    setState(() {
      _turns.clear();
      _answer = '';
      _error = null;
      _related = const [];
      _sub = null;
    });
  }

  void _scrollDown() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(_scroll.position.maxScrollExtent,
            duration: const Duration(milliseconds: 200), curve: Curves.easeOut);
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final configured = context.watch<AppSettings>().aiConfigured;
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Dini Sorular'),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
        actions: [
          if (_turns.isNotEmpty)
            IconButton(tooltip: 'Yeni sohbet', icon: const Icon(Icons.add_comment_outlined), onPressed: _reset),
        ],
      ),
      body: Column(
        children: [
          Expanded(
            child: ReadableWidth(
              child: ListView(
                controller: _scroll,
                padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
                children: [
                  if (_turns.isEmpty) ...[
                    OrnateHeader(
                      title: 'Sorunu sor',
                      subtitle: 'İbadet, ilmihal ve günlük hayatla ilgili dinî sorularını yaz. Cevaplar Diyanet '
                          'çizgisinde, Hanefî mezhebine göre verilir; önemli Şâfiî farkları belirtilir.',
                      arabic: 'فَاسْأَلُوا',
                      icon: Icons.forum_outlined,
                    ),
                    const SizedBox(height: 12),
                    if (!configured) _NotConfigured(),
                    Wrap(
                      spacing: 8,
                      runSpacing: 8,
                      children: [
                        for (final o in _ornekler)
                          ActionChip(label: Text(o), onPressed: () => configured ? _send(o) : _input.text = o),
                      ],
                    ),
                  ],
                  for (final t in _turns) _Bubble(turn: t),
                  if (_busy)
                    _Bubble(
                      turn: ChatTurn(fromUser: false, text: _answer.isEmpty ? '' : _answer),
                      thinking: _answer.isEmpty,
                    ),
                  if (_error != null)
                    Card(
                      color: cs.errorContainer,
                      child: ListTile(
                        leading: Icon(Icons.error_outline, color: cs.onErrorContainer),
                        title: Text(_error!, style: TextStyle(color: cs.onErrorContainer)),
                        trailing: TextButton(
                          onPressed: () {
                            final last = _turns.lastOrNull;
                            if (last != null && last.fromUser) {
                              _turns.removeLast();
                              _send(last.text);
                            }
                          },
                          child: const Text('Tekrar dene'),
                        ),
                      ),
                    ),
                  if (_turns.isNotEmpty && !configured) _NotConfigured(),
                  if (_related.isNotEmpty && (!_busy || !configured)) ...[
                    const SizedBox(height: 6),
                    Text('İlmihalden ilgili cevaplar', style: TextStyle(color: context.kc.gold, fontWeight: FontWeight.w600)),
                    const SizedBox(height: 4),
                    for (final f in _related) FaqTile(item: f),
                  ],
                ],
              ),
            ),
          ),
          SafeArea(
            top: false,
            child: ReadableWidth(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(12, 4, 12, 8),
                child: Column(
                  children: [
                    Row(
                      crossAxisAlignment: CrossAxisAlignment.end,
                      children: [
                        Expanded(
                          child: TextField(
                            controller: _input,
                            minLines: 1,
                            maxLines: 5,
                            maxLength: 2000,
                            textInputAction: TextInputAction.send,
                            onSubmitted: (_) => _send(),
                            decoration: const InputDecoration(hintText: 'Sorunu yaz…', counterText: ''),
                          ),
                        ),
                        const SizedBox(width: 8),
                        _busy
                            ? IconButton.filledTonal(tooltip: 'Durdur', icon: const Icon(Icons.stop), onPressed: _stop)
                            : IconButton.filled(tooltip: 'Gönder', icon: const Icon(Icons.send), onPressed: _send),
                      ],
                    ),
                    const SizedBox(height: 4),
                    Text(
                      'Cevaplar yapay zekâ tarafından üretilir ve fetva yerine geçmez. Kesin hüküm için Diyanet ALO 190.',
                      textAlign: TextAlign.center,
                      style: TextStyle(fontSize: 11.5, color: cs.onSurface.withValues(alpha: 0.55)),
                    ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _NotConfigured extends StatelessWidget {
  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 12),
        child: ListTile(
          leading: Icon(Icons.key_outlined, color: context.kc.gold),
          title: const Text('Yapay zekâ ayarlanmamış'),
          subtitle: const Text('Sorular şimdilik ilmihaldeki hazır cevaplarla eşleştirilir. Claude ile cevap almak '
              'için sunucu adresini veya kendi API anahtarınızı girin.'),
          isThreeLine: true,
          trailing: const Icon(Icons.chevron_right),
          onTap: () => Navigator.of(context).push(AiSettingsScreen.route()),
        ),
      );
}

class _Bubble extends StatelessWidget {
  const _Bubble({required this.turn, this.thinking = false});
  final ChatTurn turn;
  final bool thinking;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final user = turn.fromUser;
    return Align(
      alignment: user ? Alignment.centerRight : Alignment.centerLeft,
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 640),
        child: Container(
          margin: EdgeInsets.only(bottom: 10, left: user ? 40 : 0, right: user ? 0 : 24),
          padding: const EdgeInsets.fromLTRB(14, 10, 14, 10),
          decoration: BoxDecoration(
            color: user ? cs.primary.withValues(alpha: 0.12) : cs.surfaceContainerHighest.withValues(alpha: 0.6),
            borderRadius: BorderRadius.only(
              topLeft: const Radius.circular(16),
              topRight: const Radius.circular(16),
              bottomLeft: Radius.circular(user ? 16 : 4),
              bottomRight: Radius.circular(user ? 4 : 16),
            ),
            border: Border.all(color: user ? cs.primary.withValues(alpha: 0.25) : context.kc.cardBorder),
          ),
          child: thinking
              ? Row(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)),
                    const SizedBox(width: 10),
                    Text('Düşünüyor…', style: TextStyle(color: cs.onSurface.withValues(alpha: 0.7))),
                  ],
                )
              : user
                  ? SelectableText(turn.text, style: const TextStyle(height: 1.45))
                  : Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        SimpleMarkdown(turn.text),
                        Align(
                          alignment: Alignment.centerRight,
                          child: IconButton(
                            tooltip: 'Kopyala',
                            visualDensity: VisualDensity.compact,
                            icon: const Icon(Icons.copy, size: 18),
                            onPressed: () => copyText(context, turn.text),
                          ),
                        ),
                      ],
                    ),
        ),
      ),
    );
  }
}
