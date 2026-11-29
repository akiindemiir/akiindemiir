import 'dart:async';
import 'dart:convert';
import 'dart:js_interop';
import 'dart:js_interop_unsafe';

import 'host_claude.dart';

HostClaude createHostClaude() => _WebHostClaude();

/// `window.claude.use("sample")` ile sayfanın Claude'una bağlanır.
class _WebHostClaude implements HostClaude {
  JSFunction? _sample;

  @override
  bool get available => _sample != null;

  String? _status = 'Denetleniyor…';

  @override
  String? get status => _status;

  @override
  late final Future<void> ready = _probe();

  // `isA<JSFunction>()` bir `instanceof Function` denetimidir ve platformun
  // nesneleri başka bir JavaScript bağlamından geliyorsa yanlış sonuç verir;
  // bu yüzden türler `typeof` ile denetlenir.
  static bool _isObject(JSAny? v) => v != null && (v.typeofEquals('object') || v.typeofEquals('function'));

  Future<void> _probe() async {
    try {
      final claude = globalContext['claude'];
      if (!_isObject(claude)) {
        // Normal bir web sitesi (ör. GitHub Pages) olarak açıldıysa bu bağlantı
        // söz konusu değildir; yalnızca bir çerçeve içindeyse uyarı gösterilir.
        final framed = !(globalContext['top']?.strictEquals(globalContext['self']).toDart ?? true);
        _status = framed ? 'Sayfa claude.ai görüntüleyicisinde açılmamış (window.claude yok).' : null;
        return;
      }
      final obj = claude as JSObject;
      if (!obj['use'].typeofEquals('function')) {
        _status = 'Görüntüleyici bu sayfaya Claude erişimi sunmuyor (claude.use yok).';
        return;
      }
      final promise = obj.callMethod<JSPromise<JSAny?>>('use'.toJS, 'sample'.toJS);
      // Görüntüleyici yanıt vermezse platform yaklaşık 10 sn sonra null döndürür.
      final result = await promise.toDart.timeout(const Duration(seconds: 20));
      if (result != null && result.typeofEquals('function')) {
        _sample = result as JSFunction;
        _status = 'Bağlı: istekler Claude hesabınız üzerinden gider.';
      } else if (result == null) {
        _status = 'Bu görüntüleyici sayfaya Claude erişimi vermedi (use("sample") boş döndü). '
            'Sayfayı tarayıcıda claude.ai üzerinden açmayı deneyin.';
      } else {
        _status = 'Beklenmeyen yanıt türü: ${result.typeofEquals('object') ? 'object' : 'diğer'}.';
      }
    } on TimeoutException {
      _status = 'Görüntüleyici 20 saniye içinde yanıt vermedi. Sayfayı yenileyin.';
    } catch (e) {
      _sample = null;
      _status = 'Claude bağlantısı kurulamadı: $e';
    }
  }

  JSObject _options({String? model, String? effort, JSObject? signal, JSFunction? onText, bool cache = true}) {
    final o = JSObject();
    if (!cache) o['cache'] = false.toJS;
    // Kişi belirli bir model istediyse adıyla istenir; kullanılamazsa
    // platform en yetenekli katmanla (complex) yanıtlar.
    o['modelTier'] = 'complex'.toJS;
    if (model != null) o['model'] = model.toJS;
    if (effort != null && const {'low', 'medium', 'high'}.contains(effort)) o['effort'] = effort.toJS;
    if (signal != null) o['signal'] = signal;
    if (onText != null) o['onText'] = onText;
    return o;
  }

  @override
  Stream<String> stream(String prompt, {String? model, String? effort}) =>
      _streamInput(prompt.toJS, model: model, effort: effort, cache: true);

  @override
  Stream<String> chat(List<(bool, String)> turns, {String? model, String? effort}) {
    final input = <JSObject>[
      for (final (fromUser, text) in turns)
        if (text.trim().isNotEmpty)
          (JSObject()
            ..['role'] = (fromUser ? 'user' : 'assistant').toJS
            ..['content'] = text.toJS),
    ].toJS;
    // Sohbette her mesaj yeni bir cevap ister; önbellek kapalı.
    return _streamInput(input, model: model, effort: effort, cache: false);
  }

  Stream<String> _streamInput(JSAny input, {String? model, String? effort, required bool cache}) {
    final sample = _sample;
    if (sample == null) {
      return Stream.error(HostClaudeError('capability_disabled', 'Sayfanın Claude özelliği yok.'));
    }
    final ctor = globalContext['AbortController'] as JSFunction;
    final abort = ctor.callAsConstructor<JSObject>();
    late final StreamController<String> controller;
    controller = StreamController<String>(
      onCancel: () {
        try {
          abort.callMethod<JSAny?>('abort'.toJS);
        } catch (_) {}
      },
    );

    void onText(JSObject update) {
      final delta = update['delta'];
      if (delta != null && delta.typeofEquals('string') && !controller.isClosed) {
        controller.add((delta as JSString).toDart);
      }
    }

    final opts = _options(
      model: model,
      effort: effort,
      signal: abort['signal'] as JSObject?,
      onText: onText.toJS,
      cache: cache,
    );
    final promise = sample.callAsFunction(null, input, opts) as JSPromise<JSAny?>;
    promise.toDart.then((result) {
      if (controller.isClosed) return;
      final flag = _isObject(result) ? (result as JSObject)['truncated'] : null;
      final truncated = flag != null && flag.typeofEquals('boolean') && (flag as JSBoolean).toDart;
      if (truncated) controller.add(hostTruncatedNote);
      controller.close();
    }, onError: (Object e) {
      if (controller.isClosed) return;
      controller.addError(_toError(e));
      controller.close();
    });
    return controller.stream;
  }

  @override
  Future<Object?> json(String prompt, {String? model, String? effort}) async {
    final sample = _sample;
    if (sample == null) throw HostClaudeError('capability_disabled', 'Sayfanın Claude özelliği yok.');
    try {
      final promise = sample.callMethod<JSPromise<JSAny?>>('json'.toJS, prompt.toJS, _options(model: model, effort: effort));
      final value = await promise.toDart;
      final jsonApi = globalContext['JSON'] as JSObject;
      final text = jsonApi.callMethod<JSString>('stringify'.toJS, value).toDart;
      return jsonDecode(text);
    } catch (e) {
      if (e is HostClaudeError) rethrow;
      throw _toError(e);
    }
  }

  static HostClaudeError _toError(Object e) {
    try {
      final o = e as JSObject;
      String? str(String k) {
        final v = o[k];
        return v != null && v.typeofEquals('string') ? (v as JSString).toDart : null;
      }

      return HostClaudeError(str('code') ?? 'upstream_error', str('message') ?? '', str('reason'));
    } catch (_) {
      return HostClaudeError('upstream_error', e.toString());
    }
  }
}
