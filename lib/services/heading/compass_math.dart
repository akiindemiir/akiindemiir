import 'dart:math' as math;

/// Açıyı 0–360 aralığına getirir.
double normalizeDeg(double d) => (d % 360 + 360) % 360;

/// İki açı arasındaki en kısa işaretli fark (−180..180).
double angleDiff(double from, double to) {
  final d = normalizeDeg(to - from);
  return d > 180 ? d - 360 : d;
}

/// Açıyı daire üzerinde yumuşatır (0/360 geçişinde sıçramaz).
double smoothAngle(double previous, double next, double alpha) =>
    normalizeDeg(previous + alpha * angleDiff(previous, next));

/// İvmeölçer (yerçekimi dahil, Android yönelimi) ve manyetometre değerlerinden
/// cihazın üst kenarının manyetik kuzeye göre açısını hesaplar (saat yönünde,
/// derece). Android'in `SensorManager.getRotationMatrix` + `getOrientation`
/// hesabıyla aynıdır. Telefon dik tutulmuyorsa (yerçekimi zayıfsa) null döner.
double? headingFromSensors(double ax, double ay, double az, double ex, double ey, double ez) {
  // H = E × A  (doğu yönü)
  var hx = ey * az - ez * ay;
  var hy = ez * ax - ex * az;
  var hz = ex * ay - ey * ax;
  final normH = math.sqrt(hx * hx + hy * hy + hz * hz);
  if (normH < 0.1) return null; // serbest düşüş veya manyetik alan yok
  hx /= normH;
  hy /= normH;
  hz /= normH;
  final normA = math.sqrt(ax * ax + ay * ay + az * az);
  if (normA < 1e-3) return null;
  ax /= normA;
  ay /= normA;
  az /= normA;
  // M = A × H  (kuzey yönü)
  final my = az * hx - ax * hz;
  final azimuth = math.atan2(hy, my) * 180 / math.pi;
  return normalizeDeg(azimuth);
}
