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

  @override
  late final Future<void> ready = _probe();

  Future<void> _probe() async {
    try {
      final claude = globalContext['claude'];
      if (claude == null || !claude.isA<JSObject>()) return;
      final obj = claude as JSObject;
      if (!obj.has('use')) return;
      final promise = obj.callMethod<JSPromise<JSAny?>>('use'.toJS, 'sample'.toJS);
      // Görüntüleyici yanıt vermezse platform yaklaşık 10 sn sonra null döndürür.
      final result = await promise.toDart.timeout(const Duration(seconds: 15));
      if (result != null && result.isA<JSFunction>()) _sample = result as JSFunction;
    } catch (_) {
      _sample = null;
    }
  }

  JSObject _options({String? model, String? effort, JSObject? signal, JSFunction? onText}) {
    final o = JSObject();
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
  Stream<String> stream(String prompt, {String? model, String? effort}) {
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
      if (delta != null && delta.isA<JSString>() && !controller.isClosed) {
        controller.add((delta as JSString).toDart);
      }
    }

    final opts = _options(
      model: model,
      effort: effort,
      signal: abort['signal'] as JSObject?,
      onText: onText.toJS,
    );
    final promise = sample.callAsFunction(null, prompt.toJS, opts) as JSPromise<JSAny?>;
    promise.toDart.then((result) {
      if (controller.isClosed) return;
      final flag = result != null && result.isA<JSObject>() ? (result as JSObject)['truncated'] : null;
      final truncated = flag != null && flag.isA<JSBoolean>() && (flag as JSBoolean).toDart;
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
        return v != null && v.isA<JSString>() ? (v as JSString).toDart : null;
      }

      return HostClaudeError(str('code') ?? 'upstream_error', str('message') ?? '', str('reason'));
    } catch (_) {
      return HostClaudeError('upstream_error', e.toString());
    }
  }
}
