import 'dart:async';
import 'dart:js_interop';
import 'dart:js_interop_unsafe';

import 'compass_math.dart';
import 'heading_service.dart';

HeadingSource createHeadingSource() => _WebHeading();

/// Tarayıcı yön sensörü: Chrome/Android'de `deviceorientationabsolute`,
/// iPhone Safari'de `webkitCompassHeading` (izin gerekir).
class _WebHeading extends HeadingSource {
  JSObject? get _ctor => globalContext['DeviceOrientationEvent'] as JSObject?;

  @override
  bool get supported => _ctor != null;

  @override
  bool get needsPermission => _ctor?['requestPermission']?.typeofEquals('function') ?? false;

  @override
  Future<bool> requestPermission() async {
    final ctor = _ctor;
    if (ctor == null || !needsPermission) return supported;
    try {
      final r = await ctor.callMethod<JSPromise<JSString>>('requestPermission'.toJS).toDart;
      return r.toDart == 'granted';
    } catch (_) {
      return false;
    }
  }

  @override
  Stream<CompassReading> watch() {
    late final StreamController<CompassReading> controller;
    JSFunction? handler;
    String? eventName;
    double? heading;

    void onEvent(JSObject e) {
      double? h;
      final webkit = e['webkitCompassHeading'];
      if (webkit != null && webkit.typeofEquals('number')) {
        h = (webkit as JSNumber).toDartDouble; // iPhone: manyetik kuzeye göre
      } else {
        final alpha = e['alpha'];
        final absolute = e['absolute'];
        final isAbs = eventName == 'deviceorientationabsolute' ||
            (absolute != null && absolute.typeofEquals('boolean') && (absolute as JSBoolean).toDart);
        if (isAbs && alpha != null && alpha.typeofEquals('number')) {
          h = normalizeDeg(360 - (alpha as JSNumber).toDartDouble);
        }
      }
      if (h == null) return;
      heading = heading == null ? h : smoothAngle(heading!, h, 0.3);
      controller.add(CompassReading(heading!));
    }

    controller = StreamController<CompassReading>(
      onListen: () {
        handler = onEvent.toJS;
        eventName = globalContext.has('ondeviceorientationabsolute') ? 'deviceorientationabsolute' : 'deviceorientation';
        globalContext.callMethod<JSAny?>('addEventListener'.toJS, eventName!.toJS, handler);
      },
      onCancel: () {
        if (handler != null && eventName != null) {
          globalContext.callMethod<JSAny?>('removeEventListener'.toJS, eventName!.toJS, handler);
        }
      },
    );
    return controller.stream;
  }
}
