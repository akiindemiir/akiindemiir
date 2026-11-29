import 'package:flutter_test/flutter_test.dart';
import 'package:the_kuran/data/content_models.dart';
import 'package:the_kuran/services/prayer_times.dart';

int _minutes(DateTime d) => d.hour * 60 + d.minute;
int _hm(int h, int m) => h * 60 + m;

void main() {
  const calc = PrayerCalculator();
  const istanbul = City('İstanbul', 41.0082, 28.9784, 3);
  const berlin = City('Berlin', 52.52, 13.405, 1, country: 'Almanya', dst: 'eu');
  const newYork = City('New York', 40.7128, -74.006, -5, country: 'ABD', dst: 'us');

  group('Namaz vakitleri', () {
    test('vakitler doğru sırada', () {
      for (final city in [istanbul, berlin, newYork]) {
        for (var m = 1; m <= 12; m++) {
          final day = calc.compute(city, DateTime.utc(2026, m, 15));
          final times = day.entries.map((e) => e.$2).toList();
          for (var i = 1; i < times.length; i++) {
            expect(times[i].isAfter(times[i - 1]), isTrue, reason: '${city.name} $m. ay ${day.entries[i].$1}');
          }
        }
      }
    });

    test('İstanbul yaz gündönümü makul aralıkta', () {
      final d = calc.compute(istanbul, DateTime.utc(2026, 6, 21));
      // Gerçek gün doğumu ≈05:32, batımı ≈20:40 (temkin: güneş −7, akşam +7).
      expect(_minutes(d.gunes), inInclusiveRange(_hm(5, 20), _hm(5, 30)));
      expect(_minutes(d.ogle), inInclusiveRange(_hm(13, 8), _hm(13, 16)));
      expect(_minutes(d.ikindi), inInclusiveRange(_hm(17, 5), _hm(17, 18)));
      expect(_minutes(d.aksam), inInclusiveRange(_hm(20, 42), _hm(20, 52)));
      expect(_minutes(d.imsak), inInclusiveRange(_hm(3, 15), _hm(3, 35)));
      expect(_minutes(d.yatsi), inInclusiveRange(_hm(22, 25), _hm(22, 45)));
    });

    test('İstanbul kış makul aralıkta', () {
      final d = calc.compute(istanbul, DateTime.utc(2026, 12, 21));
      expect(_minutes(d.gunes), inInclusiveRange(_hm(8, 5), _hm(8, 25)));
      expect(_minutes(d.aksam), inInclusiveRange(_hm(17, 40), _hm(17, 55)));
    });

    test('yaz saati kuralları', () {
      expect(PrayerCalculator.offsetFor(berlin, DateTime.utc(2026, 1, 10)), 1);
      expect(PrayerCalculator.offsetFor(berlin, DateTime.utc(2026, 7, 10)), 2);
      expect(PrayerCalculator.offsetFor(newYork, DateTime.utc(2026, 1, 10)), -5);
      expect(PrayerCalculator.offsetFor(newYork, DateTime.utc(2026, 7, 10)), -4);
      expect(PrayerCalculator.offsetFor(istanbul, DateTime.utc(2026, 7, 10)), 3);
    });

    test('yüksek enlemde yaz aylarında da vakit üretilir', () {
      const oslo = City('Oslo', 59.9139, 10.7522, 1, country: 'Norveç', dst: 'eu');
      final d = calc.compute(oslo, DateTime.utc(2026, 6, 21));
      expect(d.imsak.isBefore(d.gunes), isTrue);
      expect(d.yatsi.isAfter(d.aksam), isTrue);
    });
  });

  group('Kıble', () {
    test('İstanbul için kıble açısı ve uzaklık', () {
      expect(PrayerCalculator.qibla(41.0082, 28.9784), closeTo(151.6, 0.5));
      expect(PrayerCalculator.distanceToKaaba(41.0082, 28.9784), closeTo(2405, 20));
    });

    test('Ankara ve Berlin', () {
      expect(PrayerCalculator.qibla(39.9334, 32.8597), closeTo(159.5, 1.5));
      expect(PrayerCalculator.qibla(52.52, 13.405), closeTo(136.5, 1.5));
    });
  });
}
