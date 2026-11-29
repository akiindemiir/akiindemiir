import 'package:flutter_test/flutter_test.dart';
import 'package:the_kuran/data/content_models.dart';
import 'package:the_kuran/features/ilmihal/namaz_steps.dart';

NamazSpec spec(int rekat, NamazKind kind, {bool cemaat = false}) =>
    NamazSpec(id: 'x', name: 'x', rekat: rekat, kind: kind, niyet: 'Niyet', cemaat: cemaat);

List<NamazStep> kiyamlar(List<NamazStep> s) => s.where((e) => e.posture == Posture.kiyam && e.rekat != null && e.title.contains('Kıyam')).toList();

void main() {
  test('iki rekâtlı sünnet: her rekâtta zamm-ı sure, son oturuş ve selam', () {
    final s = buildNamazSteps(spec(2, NamazKind.sunnetMuekked));
    final k = kiyamlar(s);
    expect(k.length, 2);
    expect(k[0].duaIds, containsAll(['subhaneke', 'euzu_besmele', 'k_fatiha']));
    expect(k[1].duaIds, isNot(contains('subhaneke')));
    expect(k.every((e) => e.duaIds.any((d) => d.startsWith('zamm_'))), isTrue);
    expect(s.where((e) => e.posture == Posture.secde).length, 4);
    expect(s.last.posture, Posture.selam);
    expect(s.where((e) => e.title.startsWith('İlk oturuş')), isEmpty);
  });

  test('dört rekâtlı farz: 3. ve 4. rekâtta yalnız Fâtiha, ilk oturuşta yalnız Ettehiyyâtü', () {
    final s = buildNamazSteps(spec(4, NamazKind.farz));
    final k = kiyamlar(s);
    expect(k.length, 4);
    expect(k[2].duaIds.any((d) => d.startsWith('zamm_')), isFalse);
    expect(k[3].duaIds.any((d) => d.startsWith('zamm_')), isFalse);
    expect(k[1].duaIds.any((d) => d.startsWith('zamm_')), isTrue);
    final ilk = s.firstWhere((e) => e.title.startsWith('İlk oturuş'));
    expect(ilk.duaIds, ['ettehiyyatu']);
    expect(s.where((e) => e.posture == Posture.secde).length, 8);
    expect(s.where((e) => e.posture == Posture.ruku).length, 4);
  });

  test('gayr-i müekked sünnet: ilk oturuşta salavât, 3. rekât Sübhâneke ile başlar', () {
    final s = buildNamazSteps(spec(4, NamazKind.sunnetGayriMuekked));
    final ilk = s.firstWhere((e) => e.title.startsWith('İlk oturuş'));
    expect(ilk.duaIds, ['ettehiyyatu', 'salli_barik']);
    expect(kiyamlar(s)[2].duaIds, contains('subhaneke'));
    expect(kiyamlar(s)[3].duaIds.any((d) => d.startsWith('zamm_')), isTrue);
  });

  test('vitir: üç rekât, 3. rekâtta Kunut, rükûdan önce', () {
    final s = buildNamazSteps(spec(3, NamazKind.vacip));
    final kunutIndex = s.indexWhere((e) => e.duaIds.contains('kunut1'));
    expect(kunutIndex, greaterThan(0));
    expect(s[kunutIndex].rekat, 3);
    expect(s[kunutIndex + 1].posture, Posture.ruku);
    expect(kiyamlar(s)[2].duaIds.any((d) => d.startsWith('zamm_')), isTrue);
  });

  test('akşam farzı: üç rekât, son rekâtta yalnız Fâtiha', () {
    final s = buildNamazSteps(spec(3, NamazKind.farz));
    expect(kiyamlar(s)[2].duaIds.any((d) => d.startsWith('zamm_')), isFalse);
    expect(s.where((e) => e.title.startsWith('İlk oturuş')).length, 1);
    expect(s.where((e) => e.duaIds.contains('kunut1')), isEmpty);
  });

  test('cemaatle Cuma farzı: cemaat kıraat yapmaz', () {
    final s = buildNamazSteps(spec(2, NamazKind.farz, cemaat: true));
    final k = kiyamlar(s);
    expect(k[0].duaIds, ['subhaneke']);
    expect(k[1].duaIds, isEmpty);
  });

  test('erkek ve kadın notları farklı', () {
    expect(postureNote(Posture.secde, woman: true), isNot(postureNote(Posture.secde, woman: false)));
  });
}
