import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';

/// Türkçe metinleri (meal, tefsir, rüya tabiri) cihazın sesiyle okur.
class TtsService extends ChangeNotifier {
  FlutterTts? _tts;
  bool _speaking = false;
  String? _currentId;

  bool get isSpeaking => _speaking;
  String? get currentId => _currentId;

  Future<FlutterTts> _engine() async {
    final existing = _tts;
    if (existing != null) return existing;
    final tts = FlutterTts();
    try {
      await tts.setLanguage('tr-TR');
      await tts.setSpeechRate(kIsWeb ? 0.95 : 0.48);
      tts.setCompletionHandler(_done);
      tts.setCancelHandler(_done);
      tts.setErrorHandler((_) => _done());
    } catch (e) {
      debugPrint('TTS başlatılamadı: $e');
    }
    return _tts = tts;
  }

  void _done() {
    _speaking = false;
    _currentId = null;
    notifyListeners();
  }

  /// Metni okur; aynı kimlikle tekrar çağrılırsa okumayı durdurur.
  Future<void> toggle(String id, String text) async {
    if (_speaking && _currentId == id) {
      await stop();
      return;
    }
    final tts = await _engine();
    await tts.stop();
    _speaking = true;
    _currentId = id;
    notifyListeners();
    final clean = text
        .replaceAll(RegExp(r'[#*>•]'), ' ')
        .replaceAll(RegExp(r'[؀-ۿݐ-ݿࢠ-ࣿ]+'), ' ')
        .replaceAll(RegExp(r'\s+'), ' ');
    try {
      await tts.speak(clean);
    } catch (e) {
      debugPrint('TTS hatası: $e');
      _done();
    }
  }

  Future<void> stop() async {
    try {
      await _tts?.stop();
    } catch (_) {}
    _done();
  }

  @override
  void dispose() {
    _tts?.stop();
    super.dispose();
  }
}
