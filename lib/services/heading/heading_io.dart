import 'dart:async';
import 'dart:io' show Platform;

import 'package:flutter/services.dart';
import 'package:sensors_plus/sensors_plus.dart';

import 'compass_math.dart';
import 'heading_service.dart';

HeadingSource createHeadingSource() {
  if (Platform.isAndroid) return _AndroidHeading();
  if (Platform.isIOS) return _IosHeading();
  return _NoHeading();
}

class _NoHeading extends HeadingSource {
  @override
  bool get supported => false;

  @override
  Stream<CompassReading> watch() => const Stream.empty();
}

/// iOS: AppDelegate'teki `the_kuran/heading` kanalı (CLLocationManager).
class _IosHeading extends HeadingSource {
  static const _channel = EventChannel('the_kuran/heading');

  @override
  bool get supported => true;

  @override
  Stream<CompassReading> watch() => _channel.receiveBroadcastStream().map((dynamic e) {
        final l = (e as List).cast<num>();
        final trueHeading = l[1].toDouble();
        final acc = l[2].toDouble();
        return trueHeading >= 0
            ? CompassReading(trueHeading, isTrue: true, accuracy: acc >= 0 ? acc : null)
            : CompassReading(l[0].toDouble(), accuracy: acc >= 0 ? acc : null);
      });
}

/// Android: ivmeölçer ve manyetometre (Android'in kalibre ettiği alan) birleştirilir.
class _AndroidHeading extends HeadingSource {
  @override
  bool get supported => true;

  @override
  Stream<CompassReading> watch() {
    late final StreamController<CompassReading> controller;
    StreamSubscription<AccelerometerEvent>? accSub;
    StreamSubscription<MagnetometerEvent>? magSub;
    List<double>? acc;
    List<double>? mag;
    double? heading;
    const k = 0.2; // alçak geçiren süzgeç katsayısı

    List<double> lowPass(List<double>? prev, double x, double y, double z) =>
        prev == null ? [x, y, z] : [prev[0] + k * (x - prev[0]), prev[1] + k * (y - prev[1]), prev[2] + k * (z - prev[2])];

    void emit() {
      final a = acc, m = mag;
      if (a == null || m == null) return;
      final h = headingFromSensors(a[0], a[1], a[2], m[0], m[1], m[2]);
      if (h == null) return;
      heading = heading == null ? h : smoothAngle(heading!, h, 0.25);
      controller.add(CompassReading(heading!));
    }

    controller = StreamController<CompassReading>(
      onListen: () {
        accSub = accelerometerEventStream(samplingPeriod: SensorInterval.uiInterval).listen(
          (e) => acc = lowPass(acc, e.x, e.y, e.z),
          onError: controller.addError,
        );
        magSub = magnetometerEventStream(samplingPeriod: SensorInterval.uiInterval).listen(
          (e) {
            mag = lowPass(mag, e.x, e.y, e.z);
            emit();
          },
          onError: controller.addError,
        );
      },
      onCancel: () async {
        await accSub?.cancel();
        await magSub?.cancel();
      },
    );
    return controller.stream;
  }
}
