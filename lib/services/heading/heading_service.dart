import 'heading_io.dart' if (dart.library.js_interop) 'heading_web.dart' as impl;

/// Pusula okuması.
class CompassReading {
  const CompassReading(this.heading, {this.isTrue = false, this.accuracy});

  /// Cihazın üst kenarının yönü (derece, kuzeyden saat yönünde).
  final double heading;

  /// true ise coğrafi (gerçek) kuzeye göre; değilse manyetik kuzeye göredir.
  final bool isTrue;

  /// Tahmini hata payı (derece), biliniyorsa.
  final double? accuracy;
}

/// Platforma göre pusula kaynağı: Android'de ivmeölçer + manyetometre,
/// iOS'ta CoreLocation, web'de tarayıcının yön sensörü.
abstract class HeadingSource {
  static HeadingSource create() => impl.createHeadingSource();

  /// Bu platformda pusula denenebilir mi?
  bool get supported;

  /// Kullanıcı izni gerekiyor mu (iPhone Safari)?
  bool get needsPermission => false;

  /// İzni ister; bir dokunuşla çağrılmalıdır.
  Future<bool> requestPermission() async => true;

  Stream<CompassReading> watch();
}
