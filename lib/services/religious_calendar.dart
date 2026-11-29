import 'package:hijri/hijri_calendar.dart';

import '../core/turkish.dart';
import '../data/content_models.dart';

class UpcomingDay {
  const UpcomingDay(this.day, this.date, this.daysLeft);

  final ReligiousDay day;

  /// Kandiller için gecenin başladığı (bir önceki) gün.
  final DateTime date;
  final int daysLeft;
}

/// Hicrî takvim ve dinî günler (Ümmü'l-Kurâ hesabı; Diyanet takvimiyle
/// bir gün fark olabilir).
class ReligiousCalendar {
  const ReligiousCalendar();

  String hijriLabel(DateTime d) {
    final h = HijriCalendar.fromDate(d);
    return '${h.hDay} ${hijriMonths[h.hMonth - 1]} ${h.hYear}';
  }

  DateTime _toGregorian(int y, int m, int d) => HijriCalendar().hijriToGregorian(y, m, d);

  DateTime? _dateFor(ReligiousDay day, int hYear) {
    try {
      if (day.hijriDay == 0) {
        // Regaib: Recep ayının ilk Cuma gecesi (Perşembe akşamı)
        var d = _toGregorian(hYear, day.hijriMonth, 1);
        while (d.weekday != DateTime.friday) {
          d = d.add(const Duration(days: 1));
        }
        return d.subtract(const Duration(days: 1));
      }
      final g = _toGregorian(hYear, day.hijriMonth, day.hijriDay);
      return day.eveOf ? g.subtract(const Duration(days: 1)) : g;
    } catch (_) {
      return null;
    }
  }

  List<UpcomingDay> upcoming(List<ReligiousDay> days, {DateTime? now, int count = 3}) {
    final today = DateTime((now ?? DateTime.now()).year, (now ?? DateTime.now()).month, (now ?? DateTime.now()).day);
    final hYear = HijriCalendar.fromDate(today).hYear;
    final list = <UpcomingDay>[];
    for (final y in [hYear, hYear + 1]) {
      for (final d in days) {
        final g = _dateFor(d, y);
        if (g == null) continue;
        final gd = DateTime(g.year, g.month, g.day);
        final left = gd.difference(today).inDays;
        if (left >= 0) list.add(UpcomingDay(d, gd, left));
      }
    }
    list.sort((a, b) => a.date.compareTo(b.date));
    return list.take(count).toList();
  }
}
