import 'package:flutter_test/flutter_test.dart';
import 'package:the_kuran/services/heading/compass_math.dart';

void main() {
  // Telefon yatay, ekran yukarı: yerçekimi tepkisi +z. Türkiye'de manyetik alan
  // kuzeye ve aşağıya doğrudur (eğim ~55°).
  const g = 9.81;
  const bh = 26.0; // yatay bileşen (µT)
  const bz = 38.0; // düşey bileşen (aşağı)

  test('üst kenar kuzeyi gösteriyorsa 0°', () {
    expect(headingFromSensors(0, 0, g, 0, bh, -bz), closeTo(0, 0.01));
  });

  test('üst kenar doğuyu gösteriyorsa 90°', () {
    // Kuzey cihazın solunda (−x)
    expect(headingFromSensors(0, 0, g, -bh, 0, -bz), closeTo(90, 0.01));
  });

  test('üst kenar güneyi gösteriyorsa 180°, batıyı gösteriyorsa 270°', () {
    expect(headingFromSensors(0, 0, g, 0, -bh, -bz), closeTo(180, 0.01));
    expect(headingFromSensors(0, 0, g, bh, 0, -bz), closeTo(270, 0.01));
  });

  test('hafif eğik tutulsa da doğru yönü verir', () {
    // Telefon 20° öne eğik, üst kenar kuzeyde
    const t = 0.349;
    final ay = g * 0.342, az = g * 0.940; // sin/cos(20°)
    final ey = bh * 0.940 - (-bz) * 0.342 * -1; // döndürülmüş alan (yaklaşık)
    final ez = -bz * 0.940 + bh * -0.342;
    expect(t, isNonZero);
    expect(headingFromSensors(0, ay, az, 0, ey, ez), closeTo(0, 1.0));
  });

  test('geçersiz veride null', () {
    expect(headingFromSensors(0, 0, 0, 0, 0, 0), isNull);
  });

  test('açı yardımcıları', () {
    expect(normalizeDeg(-10), 350);
    expect(angleDiff(350, 10), closeTo(20, 1e-9));
    expect(angleDiff(10, 350), closeTo(-20, 1e-9));
    expect(smoothAngle(350, 10, 0.5), closeTo(0, 1e-9));
  });
}
