import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

import '../core/settings.dart';
import 'ai_prompts.dart';
import 'host_claude.dart';

class AiException implements Exception {
  AiException(this.message);
  final String message;

  @override
  String toString() => message;
}

/// Dini Sorular sohbetinde bir mesaj.
class ChatTurn {
  const ChatTurn({required this.fromUser, required this.text});
  final bool fromUser;
  final String text;
}

/// Yapay zekâ görevleri.
enum AiTask {
  dream('ruya', true),
  ayah('ayet', true),
  feeling('hal', false),
  zikir('zikir', false),
  soru('soru', true);

  const AiTask(this.path, this.streaming);
  final String path;
  final bool streaming;
}

/// Claude Opus 5.5 ile çalışan rüya tabiri, ayet açıklaması, hâl ayetleri ve
/// zikir önerisi servisi.
///
/// İki çalışma şekli vardır:
/// * **Sunucu** (önerilen): `server/` klasöründeki ara sunucu, API anahtarını
///   güvenle saklar ve talimatları sunucu tarafında uygular.
/// * **Kendi anahtarım**: Kişisel kullanım için Anthropic API'sine doğrudan
///   bağlanır (Dart için resmî SDK bulunmadığından REST API kullanılır).
class AiService {
  AiService(this._settings, {http.Client? client, HostClaude? host})
      : _client = client ?? http.Client(),
        _host = host ?? HostClaude.instance;

  final AppSettings _settings;
  final http.Client _client;
  final HostClaude _host;

  /// claude.ai'de yayınlanmış sayfada, sayfanın Claude'u kullanılır.
  bool get _useHost => _settings.aiMode != AiMode.off && _host.available;

  static const _anthropicUrl = 'https://api.anthropic.com/v1/messages';
  static const _apiVersion = '2026-10-21';
  static const _fallbackBeta = 'server-side-fallback-2026-07-01';
  static const _timeout = Duration(minutes: 4);

  bool get isConfigured => _useHost || _settings.aiConfigured;

  // ---------------- Görevler ----------------

  Stream<String> interpretDream(String dream, {String context = ''}) =>
      _stream(AiTask.dream, {'ruya': dream, 'baglam': context});

  Stream<String> explainAyah({
    required int surah,
    required int ayah,
    required String surahName,
    required String arabic,
    required String meal,
  }) =>
      _stream(AiTask.ayah, {
        'sure': surah,
        'ayet': ayah,
        'sure_adi': surahName,
        'arapca': arabic,
        'meal': meal,
      });

  Future<Map<String, dynamic>> feelingVerses(String text) =>
      _json(AiTask.feeling, {'metin': text});

  Future<Map<String, dynamic>> zikirAdvice(String intent) =>
      _json(AiTask.zikir, {'niyet': intent});

  /// Dini Sorular: çok turlu sohbet. Son mesaj kullanıcınındır.
  Stream<String> askReligious(List<ChatTurn> turns) async* {
    _ensureConfigured();
    final convo = trimConversation(turns);
    final prompts = await AiPrompts.load();
    if (_useHost) {
      yield* _host
          .chat([
            (true, 'Aşağıdaki talimatlara harfiyen uyarak yanıt ver.\n<talimatlar>\n${prompts.system['soru']}\n</talimatlar>'),
            for (final t in convo) (t.fromUser, t.text),
          ], model: prompts.model, effort: prompts.effort)
          .handleError((Object e) => throw _hostError(e));
      return;
    }
    final mesajlar = [
      for (final t in convo) {'rol': t.fromUser ? 'kullanici' : 'asistan', 'metin': t.text},
    ];
    final request = _settings.aiMode == AiMode.server
        ? _serverRequest(AiTask.soru, {'mesajlar': mesajlar})
        : _anthropicChatRequest(prompts, convo);
    yield* _streamResponse(request);
  }

  /// Sohbeti son 12 mesaj ve yaklaşık 16.000 karakterle sınırlar; ilk mesaj
  /// her zaman kullanıcınındır.
  static List<ChatTurn> trimConversation(List<ChatTurn> turns, {int maxTurns = 12, int maxChars = 16000}) {
    final out = <ChatTurn>[];
    var chars = 0;
    for (final t in turns.reversed) {
      if (out.length >= maxTurns || (out.isNotEmpty && chars + t.text.length > maxChars)) break;
      out.insert(0, t);
      chars += t.text.length;
    }
    while (out.isNotEmpty && !out.first.fromUser) {
      out.removeAt(0);
    }
    return out;
  }

  // ---------------- İstem oluşturma ----------------

  static String userMessage(AiTask task, Map<String, dynamic> input) => switch (task) {
        AiTask.dream => 'Gördüğüm rüya:\n${input['ruya']}\n\n'
            '${(input['baglam'] as String?)?.trim().isNotEmpty == true ? 'Rüyayı gören hakkında ek bilgiler:\n${input['baglam']}\n\n' : ''}'
            'Bu rüyayı İslâmî tabir ilmine göre yorumlar mısın?',
        AiTask.ayah => '${input['sure_adi']} Sûresi (${input['sure']}. sûre), ${input['ayet']}. ayet\n\n'
            'Arapça: ${input['arapca']}\n\n'
            'Diyanet meali: ${input['meal']}\n\n'
            'Bu ayetin iniş ortamını, varsa nüzul sebebini ve anlamını açıklar mısın?',
        AiTask.feeling => 'Şu anki hâlim:\n${input['metin']}',
        AiTask.zikir => 'Zikir çekmek istediğim niyet / ihtiyaç:\n${input['niyet']}',
        AiTask.soru => '${input['soru'] ?? ''}',
      };

  void _ensureConfigured() {
    if (_useHost) return;
    switch (_settings.aiMode) {
      case AiMode.off:
        throw AiException('Yapay zekâ özellikleri ayarlardan kapatılmış.');
      case AiMode.server when _settings.serverUrl.isEmpty:
        throw AiException('Yapay zekâ sunucu adresi ayarlanmamış. Ayarlar > Yapay Zekâ bölümünden '
            'sunucu adresini girin veya kendi API anahtarınızı kullanın.');
      case AiMode.ownKey when (_settings.apiKey ?? '').isEmpty:
        throw AiException('Anthropic API anahtarı girilmemiş. Ayarlar > Yapay Zekâ bölümünden '
            'anahtarınızı ekleyin.');
      default:
        return;
    }
  }

  // ---------------- Akışlı (streaming) görevler ----------------

  Stream<String> _stream(AiTask task, Map<String, dynamic> input) async* {
    _ensureConfigured();
    if (_useHost) {
      final prompts = await AiPrompts.load();
      yield* _host
          .stream(await _hostPrompt(task, input), model: prompts.model, effort: prompts.effort)
          .handleError((Object e) => throw _hostError(e));
      return;
    }
    final request = _settings.aiMode == AiMode.server
        ? _serverRequest(task, input)
        : await _anthropicRequest(task, input, stream: true);
    yield* _streamResponse(request);
  }

  Stream<String> _streamResponse(http.Request request) async* {
    final http.StreamedResponse response;
    try {
      response = await _client.send(request).timeout(_timeout);
    } on TimeoutException {
      throw AiException('Yanıt zaman aşımına uğradı. Lütfen tekrar deneyin.');
    } catch (e) {
      throw AiException('Bağlantı kurulamadı. İnternet bağlantınızı kontrol edin. ($e)');
    }

    if (response.statusCode != 200) {
      final body = await response.stream.bytesToString();
      throw AiException(_describeError(response.statusCode, body));
    }

    final lines = response.stream.transform(utf8.decoder).transform(const LineSplitter());
    await for (final line in lines) {
      if (!line.startsWith('data:')) continue;
      final payload = line.substring(5).trim();
      if (payload.isEmpty || payload == '[DONE]') continue;
      Map<String, dynamic> event;
      try {
        event = jsonDecode(payload) as Map<String, dynamic>;
      } catch (_) {
        continue;
      }
      if (_settings.aiMode == AiMode.server) {
        if (event['error'] != null) throw AiException(event['error'].toString());
        final t = event['text'];
        if (t is String && t.isNotEmpty) yield t;
      } else {
        switch (event['type']) {
          case 'content_block_delta':
            final delta = event['delta'] as Map<String, dynamic>?;
            if (delta?['type'] == 'text_delta') {
              final t = delta!['text'] as String? ?? '';
              if (t.isNotEmpty) yield t;
            }
          case 'message_delta':
            final delta = event['delta'] as Map<String, dynamic>?;
            if (delta?['stop_reason'] == 'refusal') {
              throw AiException('Bu istek güvenlik nedeniyle yanıtlanamadı. Lütfen farklı ifadelerle tekrar deneyin.');
            }
          case 'error':
            final err = event['error'] as Map<String, dynamic>?;
            throw AiException(_friendly(err?['type'] as String?, err?['message'] as String?));
        }
      }
    }
  }

  // ---------------- Yapılandırılmış (JSON) görevler ----------------

  Future<Map<String, dynamic>> _json(AiTask task, Map<String, dynamic> input) async {
    _ensureConfigured();
    if (_useHost) {
      final prompts = await AiPrompts.load();
      final Object? value;
      try {
        value = await _host.json(await _hostPrompt(task, input), model: prompts.model, effort: prompts.effort);
      } catch (e) {
        throw _hostError(e);
      }
      if (value is! Map) throw AiException('Yanıt okunamadı. Lütfen tekrar deneyin.');
      return value.cast<String, dynamic>();
    }
    final request = _settings.aiMode == AiMode.server
        ? _serverRequest(task, input)
        : await _anthropicRequest(task, input, stream: false);
    final http.Response response;
    try {
      response = await http.Response.fromStream(await _client.send(request).timeout(_timeout));
    } on TimeoutException {
      throw AiException('Yanıt zaman aşımına uğradı. Lütfen tekrar deneyin.');
    } catch (e) {
      throw AiException('Bağlantı kurulamadı. İnternet bağlantınızı kontrol edin. ($e)');
    }
    final body = utf8.decode(response.bodyBytes);
    if (response.statusCode != 200) {
      throw AiException(_describeError(response.statusCode, body));
    }
    final decoded = jsonDecode(body) as Map<String, dynamic>;
    if (_settings.aiMode == AiMode.server) {
      if (decoded['error'] != null) throw AiException(decoded['error'].toString());
      return (decoded['result'] as Map).cast<String, dynamic>();
    }
    if (decoded['stop_reason'] == 'refusal') {
      throw AiException('Bu istek güvenlik nedeniyle yanıtlanamadı. Lütfen farklı ifadelerle tekrar deneyin.');
    }
    if (decoded['stop_reason'] == 'max_tokens') {
      throw AiException('Yanıt yarım kaldı. Lütfen daha kısa bir metinle tekrar deneyin.');
    }
    final blocks = (decoded['content'] as List).cast<Map<String, dynamic>>();
    final text = blocks.where((b) => b['type'] == 'text').map((b) => b['text'] as String).join();
    try {
      return jsonDecode(text) as Map<String, dynamic>;
    } catch (_) {
      throw AiException('Yanıt okunamadı. Lütfen tekrar deneyin.');
    }
  }

  // ---------------- Sayfanın Claude'u (claude.ai Artifact) ----------------

  /// Sayfanın Claude çağrısında sistem talimatı ayrı verilemez; talimat,
  /// kullanıcı mesajı ve (varsa) JSON şeması tek metinde gönderilir.
  static Future<String> _hostPrompt(AiTask task, Map<String, dynamic> input) async {
    final prompts = await AiPrompts.load();
    final b = StringBuffer()
      ..writeln('Aşağıdaki talimatlara harfiyen uyarak yanıt ver.')
      ..writeln('<talimatlar>')
      ..writeln(prompts.system[task.path])
      ..writeln('</talimatlar>')
      ..writeln()
      ..writeln(userMessage(task, input));
    final schema = prompts.schemas[task.path];
    if (schema != null) {
      b
        ..writeln()
        ..writeln('Yanıtını yalnızca aşağıdaki JSON şemasına uyan tek bir JSON nesnesi olarak ver; '
            'başka hiçbir metin yazma. Şemadaki bütün alanlar zorunludur.')
        ..writeln(jsonEncode(schema));
    }
    return b.toString();
  }

  static AiException _hostError(Object e) {
    if (e is AiException) return e;
    if (e is! HostClaudeError) return AiException('Claude\'a ulaşılamadı. Lütfen tekrar deneyin.');
    return AiException(switch (e.code) {
      'not_granted' => 'Bu sayfanın Claude\'u kullanmasına izin verilmedi. İzin vermek için sayfayı yenileyip tekrar deneyin.',
      'sampling_disabled' || 'capability_disabled' || 'capability_removed' || 'not_declared' =>
        'Claude bu hesapta veya bu görüntüleyicide kullanılamıyor.',
      'rate_limited' => e.reason == 'usage_limit'
          ? 'Claude kullanım sınırınıza ulaştınız. Bir süre sonra tekrar deneyin.'
          : 'Çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar deneyin.',
      'session_expired' => 'Oturumunuzun süresi dolmuş. claude.ai\'de yeniden giriş yapıp tekrar deneyin.',
      'refused' => 'Bu istek güvenlik nedeniyle yanıtlanamadı. Lütfen farklı ifadelerle tekrar deneyin.',
      'prompt_too_large' => 'Metin çok uzun. Lütfen daha kısa yazıp tekrar deneyin.',
      'cancelled' => 'İstek iptal edildi.',
      'empty_completion' || 'invalid_json' => 'Yanıt okunamadı. Lütfen tekrar deneyin.',
      _ => 'Claude\'a ulaşılamadı. Lütfen tekrar deneyin.',
    });
  }

  // ---------------- İstek oluşturucular ----------------

  http.Request _serverRequest(AiTask task, Map<String, dynamic> input) {
    final uri = Uri.parse('${_settings.serverUrl}/api/${task.path}');
    return http.Request('POST', uri)
      ..headers['content-type'] = 'application/json'
      ..headers['accept'] = task.streaming ? 'text/event-stream' : 'application/json'
      ..body = jsonEncode(input);
  }

  http.Request _anthropicChatRequest(AiPrompts prompts, List<ChatTurn> convo) {
    final body = <String, dynamic>{
      'model': prompts.model,
      'max_tokens': 8000,
      'system': prompts.system['soru'],
      'messages': [
        for (final t in convo) {'role': t.fromUser ? 'user' : 'assistant', 'content': t.text},
      ],
      'output_config': {'effort': prompts.effort},
      'fallbacks': 'default',
      'stream': true,
    };
    return http.Request('POST', Uri.parse(_anthropicUrl))
      ..headers.addAll(_anthropicHeaders)
      ..body = jsonEncode(body);
  }

  Map<String, String> get _anthropicHeaders => {
        'content-type': 'application/json',
        'x-api-key': _settings.apiKey ?? '',
        'anthropic-version': _apiVersion,
        'anthropic-beta': _fallbackBeta,
        // Web sürümünde tarayıcıdan doğrudan erişim için gereklidir.
        if (kIsWeb) 'anthropic-dangerous-direct-browser-access': 'true',
      };

  Future<http.Request> _anthropicRequest(AiTask task, Map<String, dynamic> input, {required bool stream}) async {
    final prompts = await AiPrompts.load();
    final schema = prompts.schemas[task.path];
    final body = <String, dynamic>{
      'model': prompts.model,
      'max_tokens': stream ? 16000 : 8000,
      'system': prompts.system[task.path],
      'messages': [
        {'role': 'user', 'content': userMessage(task, input)},
      ],
      'output_config': {
        'effort': prompts.effort,
        'format': ?(schema == null ? null : {'type': 'json_schema', 'schema': schema}),
      },
      // Güvenlik sınıflandırıcısı reddederse Anthropic'in önerdiği modelle
      // sunucu tarafında yeniden dener.
      'fallbacks': 'default',
      if (stream) 'stream': true,
    };
    return http.Request('POST', Uri.parse(_anthropicUrl))
      ..headers.addAll(_anthropicHeaders)
      ..body = jsonEncode(body);
  }

  String _describeError(int status, String body) {
    String? type;
    String? message;
    try {
      final j = jsonDecode(body) as Map<String, dynamic>;
      final err = j['error'];
      if (err is Map) {
        type = err['type'] as String?;
        message = err['message'] as String?;
      } else if (err is String) {
        message = err;
      }
    } catch (_) {}
    if (status == 401) return 'API anahtarı geçersiz. Lütfen ayarlardan kontrol edin.';
    if (status == 429) return 'Çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar deneyin.';
    if (status == 529 || status == 503) return 'Servis şu an yoğun. Lütfen birkaç dakika sonra tekrar deneyin.';
    return _friendly(type, message ?? 'Beklenmeyen bir hata oluştu (HTTP $status).');
  }

  String _friendly(String? type, String? message) => switch (type) {
        'overloaded_error' => 'Servis şu an yoğun. Lütfen birkaç dakika sonra tekrar deneyin.',
        'rate_limit_error' => 'Çok fazla istek gönderildi. Lütfen biraz bekleyip tekrar deneyin.',
        'authentication_error' => 'API anahtarı geçersiz. Lütfen ayarlardan kontrol edin.',
        'permission_error' => 'Bu API anahtarının bu modele erişim izni yok.',
        _ => message ?? 'Beklenmeyen bir hata oluştu.',
      };
}
