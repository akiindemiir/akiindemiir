import 'dart:async';

import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../core/app_themes.dart';
import '../services/ai_service.dart';
import '../services/tts_service.dart';
import 'common.dart';

/// Yapay zekâdan akış hâlinde gelen Markdown metnini gösterir.
class AiStreamView extends StatefulWidget {
  const AiStreamView({
    super.key,
    required this.start,
    this.onDone,
    this.shareTitle,
    this.footer,
  });

  /// Her denemede yeni bir akış başlatan fonksiyon.
  final Stream<String> Function() start;
  final void Function(String text)? onDone;
  final String? shareTitle;
  final Widget? footer;

  @override
  State<AiStreamView> createState() => _AiStreamViewState();
}

class _AiStreamViewState extends State<AiStreamView> {
  final _buffer = StringBuffer();
  StreamSubscription<String>? _sub;
  bool _done = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _run();
  }

  void _run() {
    _sub?.cancel();
    _buffer.clear();
    _done = false;
    _error = null;
    try {
      _sub = widget.start().listen(
        (chunk) => setState(() => _buffer.write(chunk)),
        onError: (Object e) => setState(() {
          _error = e is AiException ? e.message : 'Bir hata oluştu: $e';
          _done = true;
        }),
        onDone: () {
          if (!mounted) return;
          setState(() => _done = true);
          if (_error == null && _buffer.isNotEmpty) widget.onDone?.call(_buffer.toString());
        },
        cancelOnError: true,
      );
    } on AiException catch (e) {
      _error = e.message;
      _done = true;
    }
  }

  @override
  void dispose() {
    _sub?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final text = _buffer.toString();
    final cs = context.cs;
    if (_error != null) {
      return Column(
        children: [
          if (text.isNotEmpty) SimpleMarkdown(text),
          MessageView(
            icon: Icons.cloud_off_outlined,
            title: 'Yanıt alınamadı',
            message: _error,
            action: FilledButton.icon(
              onPressed: () => setState(_run),
              icon: const Icon(Icons.refresh),
              label: const Text('Tekrar dene'),
            ),
          ),
        ],
      );
    }
    if (text.isEmpty) {
      return const Padding(
        padding: EdgeInsets.symmetric(vertical: 24),
        child: LoadingView(message: 'Kaynaklar taranıyor ve yorum hazırlanıyor…\nBu işlem biraz sürebilir.'),
      );
    }
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        SimpleMarkdown(text),
        if (!_done)
          Padding(
            padding: const EdgeInsets.symmetric(vertical: 8),
            child: LinearProgressIndicator(color: context.kc.gold, backgroundColor: cs.surface),
          ),
        if (_done) ...[
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            runSpacing: 8,
            children: [
              OutlinedButton.icon(
                onPressed: () => copyText(context, text),
                icon: const Icon(Icons.copy, size: 18),
                label: const Text('Kopyala'),
              ),
              OutlinedButton.icon(
                onPressed: () => shareText(context, text, subject: widget.shareTitle),
                icon: const Icon(Icons.share_outlined, size: 18),
                label: const Text('Paylaş'),
              ),
              Consumer<TtsService>(
                builder: (context, tts, _) {
                  final id = 'ai-${text.hashCode}';
                  final speaking = tts.isSpeaking && tts.currentId == id;
                  return OutlinedButton.icon(
                    onPressed: () => tts.toggle(id, text),
                    icon: Icon(speaking ? Icons.stop : Icons.volume_up_outlined, size: 18),
                    label: Text(speaking ? 'Durdur' : 'Sesli oku'),
                  );
                },
              ),
            ],
          ),
          ?widget.footer,
        ],
      ],
    );
  }
}
