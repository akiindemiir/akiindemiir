import 'package:flutter_test/flutter_test.dart';
import 'package:the_kuran/data/content_models.dart';
import 'package:the_kuran/services/ezan_service.dart';
import 'package:the_kuran/services/prayer_times.dart';

void main() {
  const istanbul = City('İstanbul', 41.0082, 28.9784, 3);
  const berlin = City('Berlin', 52.52, 13.405, 1, country: 'Almanya', dst: 'eu');
  const all = {'imsak', 'ogle', 'ikindi', 'aksam', 'yatsi'};

  test('vakitler gerçek ana (UTC) doğru çevrilir', () {
    // 10 Haziran 2027, İstanbul 00:00 (UTC 21:00, 9 Haziran)
    final now = DateTime.utc(2027, 6, 9, 21, 0);
    final events = EzanService.upcoming(istanbul, all, now, days: 0);
    expect(events.map((e) => e.id), ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi']);
    final day = const PrayerCalculator().compute(istanbul, DateTime.utc(2027, 6, 10));
    final ogle = events.firstWhere((e) => e.id == 'ogle');
    expect(ogle.wall, day.ogle);
    expect(ogle.instant, day.ogle.subtract(const Duration(hours: 3)));
  });

  test('yaz saati uygulanan şehirde fark mevsime göre değişir', () {
    final winter = EzanService.upcoming(berlin, {'ogle'}, DateTime.utc(2027, 1, 10), days: 0).single;
    final summer = EzanService.upcoming(berlin, {'ogle'}, DateTime.utc(2027, 7, 10), days: 0).single;
    expect(winter.wall.difference(winter.instant), const Duration(hours: 1));
    expect(summer.wall.difference(summer.instant), const Duration(hours: 2));
  });

  test('geçmiş vakitler atlanır, seçilmeyen vakitler eklenmez, sıralıdır', () {
    // İstanbul 14:00 (UTC 11:00): öğle geçti
    final now = DateTime.utc(2027, 6, 10, 11, 0);
    final events = EzanService.upcoming(istanbul, {'ogle', 'aksam'}, now, days: 2);
    expect(events.first.id, 'aksam');
    expect(events.every((e) => e.instant.isAfter(now)), isTrue);
    expect(events.map((e) => e.id).toSet(), {'ogle', 'aksam'});
    expect(events.length, 5); // bugün akşam + 2 gün x 2
    for (var i = 1; i < events.length; i++) {
      expect(events[i].instant.isAfter(events[i - 1].instant), isTrue);
    }
  });

  test('cuma günü öğle ezanı "Cuma" adını alır', () {
    // 11 Haziran 2027 Cuma
    final events = EzanService.upcoming(istanbul, {'ogle'}, DateTime.utc(2027, 6, 9, 21), days: 3);
    final friday = events.firstWhere((e) => e.wall.weekday == DateTime.friday);
    expect(friday.name, 'Cuma');
    expect(events.first.name, 'Öğle');
  });

  test('iOS sınırı: 11 günde en fazla 60 bildirim', () {
    final events = EzanService.upcoming(istanbul, all, DateTime.utc(2027, 3, 1), days: 11);
    expect(events.length, lessThanOrEqualTo(60));
  });
}
