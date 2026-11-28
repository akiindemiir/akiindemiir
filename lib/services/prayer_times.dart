import 'dart:math' as math;

import '../data/content_models.dart';

/// Namaz vakitleri. Saatler, şehrin yerel saatini temsil eden UTC nesneleridir
/// (duvar saati); karşılaştırmalar [cityNow] ile yapılmalıdır.
class PrayerDay {
  const PrayerDay({
    required this.date,
    required this.imsak,
    required this.gunes,
    required this.ogle,
    required this.ikindi,
    required this.aksam,
    required this.yatsi,
  });

  final DateTime date;
  final DateTime imsak;
  final DateTime gunes;
  final DateTime ogle;
  final DateTime ikindi;
  final DateTime aksam;
  final DateTime yatsi;

  List<(String, DateTime)> get entries => [
        ('İmsak', imsak),
        ('Güneş', gunes),
        ('Öğle', ogle),
        ('İkindi', ikindi),
        ('Akşam', aksam),
        ('Yatsı', yatsi),
      ];
}

/// Diyanet İşleri Başkanlığı'nın esas aldığı parametrelerle namaz vakti hesabı:
/// fecr açısı 18°, işâ açısı 17°, ikindi için asr-ı evvel (gölge = 1 boy),
/// temkin süreleri: güneş −7, öğle +5, ikindi +4, akşam +7 dakika.
///
/// Bu bir astronomik hesaplamadır; Diyanet'in yayımladığı takvimle bir iki
/// dakikalık farklar olabilir.
class PrayerCalculator {
  const PrayerCalculator();

  static const double fajrAngle = 18;
  static const double ishaAngle = 17;
  static const double kaabaLat = 21.4225;
  static const double kaabaLng = 39.8262;

  static double _dtr(double d) => d * math.pi / 180;
  static double _rtd(double r) => r * 180 / math.pi;
  static double _sin(double d) => math.sin(_dtr(d));
  static double _cos(double d) => math.cos(_dtr(d));
  static double _tan(double d) => math.tan(_dtr(d));
  static double _asin(double x) => _rtd(math.asin(x));
  static double _acos(double x) => _rtd(math.acos(x));
  static double _atan2(double y, double x) => _rtd(math.atan2(y, x));
  static double _acot(double x) => _rtd(math.atan(1 / x));
  static double _fix(double a, double b) {
    final r = a - b * (a / b).floorToDouble();
    return r < 0 ? r + b : r;
  }

  static double _julian(int y, int m, int d) {
    if (m <= 2) {
      y -= 1;
      m += 12;
    }
    final a = (y / 100).floor();
    final b = 2 - a + (a / 4).floor();
    return (365.25 * (y + 4716)).floorToDouble() +
        (30.6001 * (m + 1)).floorToDouble() +
        d +
        b -
        1524.5;
  }

  /// Güneşin deklinasyonu ve zaman denklemi
  static (double, double) _sunPosition(double jd) {
    final d = jd - 2451545.0;
    final g = _fix(357.529 + 0.98560028 * d, 360);
    final q = _fix(280.459 + 0.98564736 * d, 360);
    final l = _fix(q + 1.915 * _sin(g) + 0.020 * _sin(2 * g), 360);
    final e = 23.439 - 0.00000036 * d;
    final ra = _atan2(_cos(e) * _sin(l), _cos(l)) / 15;
    final eqt = q / 15 - _fix(ra, 24);
    final decl = _asin(_sin(e) * _sin(l));
    return (decl, eqt);
  }

  /// Verilen gün için şehrin UTC farkı (yaz saati dahil).
  static double offsetFor(City city, DateTime date) {
    var tz = city.tz;
    if (city.dst == 'eu' && _isEuDst(date)) tz += 1;
    if (city.dst == 'us' && _isUsDst(date)) tz += 1;
    return tz;
  }

  static DateTime _lastSunday(int year, int month) {
    final last = DateTime.utc(year, month + 1, 0);
    return last.subtract(Duration(days: last.weekday % 7));
  }

  static DateTime _nthSunday(int year, int month, int n) {
    final first = DateTime.utc(year, month, 1);
    final firstSunday = first.add(Duration(days: (7 - first.weekday % 7) % 7));
    return firstSunday.add(Duration(days: 7 * (n - 1)));
  }

  static bool _isEuDst(DateTime d) {
    final start = _lastSunday(d.year, 3);
    final end = _lastSunday(d.year, 10);
    final day = DateTime.utc(d.year, d.month, d.day);
    return !day.isBefore(start) && day.isBefore(end);
  }

  static bool _isUsDst(DateTime d) {
    final start = _nthSunday(d.year, 3, 2);
    final end = _nthSunday(d.year, 11, 1);
    final day = DateTime.utc(d.year, d.month, d.day);
    return !day.isBefore(start) && day.isBefore(end);
  }

  /// Şehrin şu anki yerel saati (UTC nesnesi olarak).
  static DateTime cityNow(City city, [DateTime? now]) {
    final utc = (now ?? DateTime.now()).toUtc();
    final off = offsetFor(city, utc);
    return utc.add(Duration(minutes: (off * 60).round()));
  }

  PrayerDay compute(City city, DateTime date) {
    final lat = city.lat;
    final lng = city.lng;
    final tz = offsetFor(city, date);
    final jDate = _julian(date.year, date.month, date.day) - lng / (15 * 24);

    double midDay(double t) {
      final (_, eqt) = _sunPosition(jDate + t);
      return _fix(12 - eqt, 24);
    }

    double sunAngleTime(double angle, double t, {bool ccw = false}) {
      final (decl, _) = _sunPosition(jDate + t);
      final noon = midDay(t);
      final x = (-_sin(angle) - _sin(decl) * _sin(lat)) / (_cos(decl) * _cos(lat));
      if (x < -1 || x > 1) return double.nan;
      final h = _acos(x) / 15;
      return noon + (ccw ? -h : h);
    }

    double asrTime(double factor, double t) {
      final (decl, _) = _sunPosition(jDate + t);
      final angle = -_acot(factor + _tan((lat - decl).abs()));
      return sunAngleTime(angle, t);
    }

    // İlk tahminlerle bir kez yineleme (PrayTimes yaklaşımı)
    var fajr = sunAngleTime(fajrAngle, 5 / 24, ccw: true);
    var sunrise = sunAngleTime(0.833, 6 / 24, ccw: true);
    var dhuhr = midDay(12 / 24);
    var asr = asrTime(1, 13 / 24);
    var sunset = sunAngleTime(0.833, 18 / 24);
    var isha = sunAngleTime(ishaAngle, 18 / 24);

    fajr = sunAngleTime(fajrAngle, fajr / 24, ccw: true);
    sunrise = sunAngleTime(0.833, sunrise / 24, ccw: true);
    dhuhr = midDay(dhuhr / 24);
    asr = asrTime(1, asr / 24);
    sunset = sunAngleTime(0.833, sunset / 24);
    isha = sunAngleTime(ishaAngle, isha / 24);

    // Yüksek enlemlerde (yaz aylarında) fecr/işâ oluşmazsa gece süresinin
    // açı oranıyla belirlenen kısmı kullanılır.
    final night = 24 - (sunset - sunrise);
    if (fajr.isNaN || (sunrise - fajr) > night * fajrAngle / 60) {
      fajr = sunrise - night * fajrAngle / 60;
    }
    if (isha.isNaN || (isha - sunset) > night * ishaAngle / 60) {
      isha = sunset + night * ishaAngle / 60;
    }

    final shift = tz - lng / 15;
    DateTime at(double hours, int temkinMinutes) {
      final totalMinutes = ((hours + shift) * 60).round() + temkinMinutes;
      return DateTime.utc(date.year, date.month, date.day).add(Duration(minutes: totalMinutes));
    }

    return PrayerDay(
      date: DateTime.utc(date.year, date.month, date.day),
      imsak: at(fajr, 0),
      gunes: at(sunrise, -7),
      ogle: at(dhuhr, 5),
      ikindi: at(asr, 4),
      aksam: at(sunset, 7),
      yatsi: at(isha, 0),
    );
  }

  /// Kıble açısı (kuzeyden saat yönünde, derece).
  static double qibla(double lat, double lng) {
    final dl = _dtr(kaabaLng - lng);
    final p1 = _dtr(lat);
    final p2 = _dtr(kaabaLat);
    final y = math.sin(dl);
    final x = math.cos(p1) * math.tan(p2) - math.sin(p1) * math.cos(dl);
    return _fix(_rtd(math.atan2(y, x)), 360);
  }

  /// Kâbe'ye kuş uçuşu uzaklık (km).
  static double distanceToKaaba(double lat, double lng) {
    const r = 6371.0;
    final dLat = _dtr(kaabaLat - lat);
    final dLng = _dtr(kaabaLng - lng);
    final a = math.pow(math.sin(dLat / 2), 2) +
        math.cos(_dtr(lat)) * math.cos(_dtr(kaabaLat)) * math.pow(math.sin(dLng / 2), 2);
    return 2 * r * math.asin(math.sqrt(a));
  }

  /// Sıradaki vakit ve kalan süre.
  (String, DateTime, Duration)? next(City city, [DateTime? now]) {
    final cn = cityNow(city, now);
    final today = compute(city, DateTime.utc(cn.year, cn.month, cn.day));
    for (final (name, t) in today.entries) {
      if (t.isAfter(cn)) return (name, t, t.difference(cn));
    }
    final tomorrowDate = DateTime.utc(cn.year, cn.month, cn.day).add(const Duration(days: 1));
    final tomorrow = compute(city, tomorrowDate);
    return ('İmsak', tomorrow.imsak, tomorrow.imsak.difference(cn));
  }
}
