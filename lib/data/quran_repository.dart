import 'dart:convert';

import 'package:flutter/foundation.dart' show compute;
import 'package:flutter/services.dart' show AssetBundle, rootBundle;

import '../core/turkish.dart';
import 'models.dart';

/// Uygulamayla birlikte gelen (çevrimdışı) Kur'an verilerine erişim katmanı.
///
/// Her katman (Arapça, okunuş, tefsir, her meal) `assets/quran/` altında
/// 114 sûrelik tek bir JSON dosyasıdır. Bir katman ilk kez gerektiğinde bir
/// kez yüklenir ve bellekte tutulur.
class QuranRepository {
  QuranRepository({AssetBundle? bundle}) : _bundle = bundle ?? rootBundle;

  final AssetBundle _bundle;

  late final List<SurahMeta> surahs;
  late final List<JuzMeta> juzs;
  late final List<MealSource> meals;
  late final Set<String> _sajdaKeys;
  late final String tefsirName;
  late final String tefsirDescription;
  bool _ready = false;

  final Map<int, _ArabicData> _arabic = {};
  final Map<int, List<String>> _okunus = {};
  final Map<String, List<String>> _meals = {};
  final Map<int, List<String>> _tefsir = {};

  /// Yüklenmiş (veya yüklenmekte olan) katman dosyaları.
  final Map<String, Future<List<dynamic>>> _layers = {};

  bool get isReady => _ready;

  Future<void> init() async {
    if (_ready) return;
    final raw = jsonDecode(await _bundle.loadString('assets/quran/meta.json'))
        as Map<String, dynamic>;
    surahs = (raw['surahs'] as List)
        .map((e) => SurahMeta.fromJson(e as Map<String, dynamic>))
        .toList(growable: false);
    juzs = (raw['juz'] as List)
        .map((e) => JuzMeta.fromJson(e as Map<String, dynamic>))
        .toList(growable: false);
    meals = (raw['meals'] as List)
        .map((e) => MealSource.fromJson(e as Map<String, dynamic>))
        .toList(growable: false);
    _sajdaKeys = (raw['sajdas'] as List)
        .map((e) => '${(e as Map)['s']}:${e['a']}')
        .toSet();
    final tf = raw['tefsir'] as Map<String, dynamic>;
    tefsirName = tf['name'] as String;
    tefsirDescription = tf['desc'] as String;
    _ready = true;
  }

  SurahMeta surah(int n) => surahs[n - 1];

  MealSource mealSource(String id) =>
      meals.firstWhere((m) => m.id == id, orElse: () => meals.first);

  bool isValid(AyahRef r) =>
      r.surah >= 1 && r.surah <= 114 && r.ayah >= 1 && r.ayah <= surah(r.surah).ayahCount;

  bool isSajda(AyahRef r) => _sajdaKeys.contains(r.key);

  /// Ayetin Kur'an genelindeki sırası (1..6236)
  int globalIndex(AyahRef r) => surah(r.surah).globalStart + r.ayah - 1;

  /// Kur'an genelindeki sıradan ayet referansı üretir.
  AyahRef fromGlobalIndex(int index) {
    var lo = 0, hi = surahs.length - 1;
    while (lo < hi) {
      final mid = (lo + hi + 1) >> 1;
      if (surahs[mid].globalStart <= index) {
        lo = mid;
      } else {
        hi = mid - 1;
      }
    }
    final s = surahs[lo];
    return AyahRef(s.number, index - s.globalStart + 1);
  }

  JuzMeta juzOf(AyahRef r) {
    for (final j in juzs.reversed) {
      if (r.compareTo(j.start) >= 0) return j;
    }
    return juzs.first;
  }

  static List<dynamic> _decodeList(String text) => jsonDecode(text) as List<dynamic>;

  /// Bir katman dosyasını bir kez yükler. Büyük JSON'lar mobil ve masaüstünde
  /// ayrı bir isolate'te çözülür; ham metin önbellekte tutulmaz.
  Future<List<dynamic>> _layer(String path) {
    final future = _layers[path] ??= () async {
      final text = await _bundle.loadString(path, cache: false);
      return compute(_decodeList, text);
    }();
    // Yükleme başarısız olursa bir sonraki denemede yeniden yüklensin.
    future.catchError((Object _) {
      _layers.remove(path);
      return const <dynamic>[];
    });
    return future;
  }

  Future<List<String>> _surahLayer(String path, int s) async =>
      ((await _layer(path))[s - 1] as List).cast<String>();

  Future<_ArabicData> _arabicData(int s) async {
    final cached = _arabic[s];
    if (cached != null) return cached;
    final j = (await _layer('assets/quran/ar.json'))[s - 1] as Map<String, dynamic>;
    final d = _ArabicData(
      (j['t'] as List).cast<String>(),
      (j['p'] as List).cast<String>(),
      (j['pg'] as List).cast<int>(),
      (j['j'] as List).cast<int>(),
    );
    _arabic[s] = d;
    return d;
  }

  Future<List<String>> okunus(int s) async =>
      _okunus[s] ??= await _surahLayer('assets/quran/okunus.json', s);

  Future<List<String>> meal(String id, int s) async {
    final key = '$id/$s';
    return _meals[key] ??= await _surahLayer('assets/quran/meal/$id.json', s);
  }

  Future<List<String>> tefsir(int s) async =>
      _tefsir[s] ??= await _surahLayer('assets/quran/tefsir.json', s);

  /// Gruplanmış meal/tefsir metinlerini çözer. `^N` işareti, metnin N. ayetle
  /// birlikte verildiğini gösterir.
  static (String?, int?) _resolveGroup(List<String> texts, int index) {
    final t = texts[index];
    if (t.startsWith('^')) {
      final start = int.tryParse(t.substring(1));
      if (start != null && start >= 1 && start <= texts.length) {
        return (texts[start - 1], start);
      }
    }
    return (t, null);
  }

  /// Bir sûrenin bütün ayetlerini istenen katmanlarla yükler.
  Future<List<Ayah>> loadSurah(
    int s, {
    String mealId = 'diyanet',
    bool withOkunus = true,
    bool withMeal = true,
    bool withTefsir = false,
  }) async {
    final ar = await _arabicData(s);
    final ok = withOkunus ? await okunus(s) : null;
    final ml = withMeal ? await meal(mealId, s) : null;
    final tf = withTefsir ? await tefsir(s) : null;
    return List<Ayah>.generate(ar.text.length, (i) {
      final (mealText, mealGroup) = ml == null ? (null, null) : _resolveGroup(ml, i);
      final (tefText, tefGroup) = tf == null ? (null, null) : _resolveGroup(tf, i);
      return Ayah(
        surah: s,
        number: i + 1,
        arabic: ar.text[i],
        plain: ar.plain[i],
        page: ar.pages[i],
        juz: ar.juz[i],
        okunus: ok?[i],
        meal: mealText,
        mealGroupStart: mealGroup,
        tefsir: tefText,
        tefsirGroupStart: tefGroup,
        isSajda: _sajdaKeys.contains('$s:${i + 1}'),
      );
    }, growable: false);
  }

  Future<Ayah> ayah(AyahRef r, {String mealId = 'diyanet', bool withTefsir = false}) async {
    final list = await loadSurah(r.surah, mealId: mealId, withTefsir: withTefsir);
    return list[r.ayah - 1];
  }

  Future<String> tefsirOf(AyahRef r) async {
    final tf = await tefsir(r.surah);
    final (text, _) = _resolveGroup(tf, r.ayah - 1);
    return text ?? '';
  }

  /// Meal, okunuş ve Arapça metinde arama yapar.
  ///
  /// Sonuçlar bulundukça akış olarak döner; ekran yazarken takılmaz.
  Stream<SearchHit> search(
    String query, {
    String mealId = 'diyanet',
    int limit = 300,
  }) async* {
    final q = query.trim();
    if (q.length < 2) return;

    final ref = AyahRef.tryParse(q);
    if (ref != null && isValid(ref)) {
      final a = await ayah(ref, mealId: mealId);
      yield SearchHit(a, SearchField.reference);
      return;
    }

    final isArabic = RegExp('[؀-ۿ]').hasMatch(q);
    final needle = isArabic ? stripArabicMarks(q) : foldTr(q);
    if (needle.isEmpty) return;
    var count = 0;
    for (final s in surahs) {
      final ar = await _arabicData(s.number);
      final ml = await meal(mealId, s.number);
      final ok = isArabic ? null : await okunus(s.number);
      for (var i = 0; i < ar.text.length; i++) {
        SearchField? field;
        if (isArabic) {
          if (stripArabicMarks(ar.plain[i]).contains(needle)) field = SearchField.arabic;
        } else {
          final m = ml[i];
          if (!m.startsWith('^') && foldTr(m).contains(needle)) {
            field = SearchField.meal;
          } else if (foldTr(ok![i]).contains(needle)) {
            field = SearchField.okunus;
          }
        }
        if (field != null) {
          final (mealText, mealGroup) = _resolveGroup(ml, i);
          yield SearchHit(
            Ayah(
              surah: s.number,
              number: i + 1,
              arabic: ar.text[i],
              plain: ar.plain[i],
              page: ar.pages[i],
              juz: ar.juz[i],
              okunus: ok?[i],
              meal: mealText,
              mealGroupStart: mealGroup,
            ),
            field,
          );
          if (++count >= limit) return;
        }
      }
    }
  }
}

enum SearchField { reference, meal, okunus, arabic }

class SearchHit {
  const SearchHit(this.ayah, this.field);
  final Ayah ayah;
  final SearchField field;
}

class _ArabicData {
  const _ArabicData(this.text, this.plain, this.pages, this.juz);
  final List<String> text;
  final List<String> plain;
  final List<int> pages;
  final List<int> juz;
}
