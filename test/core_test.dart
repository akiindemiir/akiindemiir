import 'package:flutter_test/flutter_test.dart';
import 'package:the_kuran/core/ebced.dart';
import 'package:the_kuran/core/turkish.dart';
import 'package:the_kuran/data/content_repository.dart';
import 'package:the_kuran/data/models.dart';

void main() {
  group('Türkçe metin', () {
    test('büyük/küçük harf dönüşümü Türkçe kurallarına uyar', () {
      expect(trLower('IŞIK İSTANBUL'), 'ışık istanbul');
      expect(trUpper('ikindi ılık'), 'İKİNDİ ILIK');
    });

    test('arama için sadeleştirme şapka ve kesme işaretlerini kaldırır', () {
      expect(foldTr("Kur'ân-ı Kerîm"), 'kuran ı kerim');
      expect(foldTr('  Âl-i İmrân  '), 'al i imran');
      expect(foldTr('Rahmân, Rahîm!'), 'rahman rahim');
    });

    test('Arapça harekeler kaldırılır', () {
      expect(stripArabicMarks('بِسْمِ ٱللَّهِ'), 'بسم الله');
      expect(stripArabicMarks('الرَّحْمَٰنِ'), 'الرحمن');
    });

    test('Arapça rakamlar ve süre biçimi', () {
      expect(toArabicDigits(286), '٢٨٦');
      expect(formatDuration(const Duration(hours: 1, minutes: 5, seconds: 9)), contains('05'));
      expect(formatHm(DateTime(2026, 1, 1, 7, 3)), '07:03');
    });

    test('tarih Türkçe yazılır', () {
      expect(formatTrDate(DateTime(2026, 11, 28)), contains('28 Kasım 2026'));
    });
  });

  group('Ebced', () {
    test('bilinen değerler', () {
      expect(ebced('الله'), 66);
      expect(ebced('بسم الله الرحمن الرحيم'), 786);
      expect(ebced('محمد'), 92);
    });

    test('harekeler sayılmaz', () {
      expect(ebced('بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ'), 786);
    });

    test('Esmâ zikri sayısında "el-" takısı atılır', () {
      expect(esmaEbced('الله'), 66);
      expect(esmaEbced('الرحمن'), 298); // Rahmân
      expect(esmaEbced('اللطيف'), 129); // Latîf
      expect(esmaEbced('الودود'), 20); // Vedûd
    });
  });

  group('Ayet referansları', () {
    test('tekil referans', () {
      final r = AyahRef.tryParse('2:255')!;
      expect(r.surah, 2);
      expect(r.ayah, 255);
      expect(AyahRef.tryParse('36/1'), const AyahRef(36, 1));
      expect(AyahRef.tryParse('abc'), isNull);
    });

    test('aralık', () {
      final r = AyahRange.tryParse('2:284-286')!;
      expect(r.surah, 2);
      expect(r.ayahs.toList(), [284, 285, 286]);
      expect(r.label, '2:284-286');
      expect(r.isSingle, isFalse);
      expect(AyahRange.tryParse('112:1')!.isSingle, isTrue);
      expect(AyahRange.tryParse('3:10-5')!.to, 10);
      expect(AyahRange.tryParse('3'), isNull);
    });

    test('sıralama', () {
      final list = [const AyahRef(2, 5), const AyahRef(1, 7), const AyahRef(2, 1)]..sort();
      expect(list, [const AyahRef(1, 7), const AyahRef(2, 1), const AyahRef(2, 5)]);
    });
  });

  group('Anahtar kelime eşleştirme', () {
    final items = [
      ('sikinti', ['sıkıntı', 'daralma', 'bunalım']),
      ('sukur', ['şükür', 'mutlu', 'sevinç']),
      ('korku', ['korku', 'endişe', 'kaygı']),
    ];

    test('Türkçe karakterlere duyarsız ve ek almış kelimeleri bulur', () {
      final r = ContentRepository.rankByKeywords('Çok büyük bir sıkıntıdayım, içim daralıyor',
          items, (e) => e.$2);
      expect(r.first.$1, 'sikinti');
    });

    test('eşleşme yoksa boş döner', () {
      expect(ContentRepository.rankByKeywords('merhaba', items, (e) => e.$2), isEmpty);
    });

    test('en çok puan alan önce gelir', () {
      final r = ContentRepository.rankByKeywords('Bugün çok mutluyum, sevinç içindeyim ama biraz endişe de var',
          items, (e) => e.$2, max: 3);
      expect(r.first.$1, 'sukur');
      expect(r.map((e) => e.$1), contains('korku'));
    });
  });
}
