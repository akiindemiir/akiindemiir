import 'package:flutter_test/flutter_test.dart';
import 'package:the_kuran/services/audio_pack.dart';

void main() {
  final pack = AudioPack.parse({
    'reciter': 'diyanet_osman_sahin',
    'mime': 'audio/mp4',
    'files': ['/_blob/a', '/_blob/b'],
    'surahs': [
      // Fâtiha: besmele yok; 1-2 ilk parçada, 3 ikinci parçanın başında
      [null, [0, 0, 7413], [0, 7413, -1], [1, 0, 4000]],
      // Bakara: besmele ve 1. ayet ikinci parçada
      [[1, 4000, 11000], [1, 11000, -1]],
    ],
  });

  test('ayet bölümleri', () {
    final a1 = pack.segment(1, 1)!;
    expect(a1.file, '/_blob/a');
    expect(a1.startMs, 0);
    expect(a1.endMs, 7413);
    expect(pack.segment(1, 2)!.endMs, isNull, reason: 'parçanın son ayeti dosya sonuna kadar sürer');
    expect(pack.segment(1, 0), isNull, reason: 'Fâtiha\'nın ayrı besmelesi yok');
    expect(pack.segment(2, 0)!.startMs, 4000);
    expect(pack.segment(1, 9), isNull);
    expect(pack.segment(115, 1), isNull);
  });

  test('sonraki parça ve tür', () {
    expect(pack.fileAfter('/_blob/a'), '/_blob/b');
    expect(pack.fileAfter('/_blob/b'), isNull);
    expect(pack.mimeType, 'audio/mp4');
    expect(pack.reciterId, 'diyanet_osman_sahin');
  });
}
