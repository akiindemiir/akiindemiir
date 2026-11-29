import 'dart:convert';

import 'package:flutter/services.dart' show AssetBundle, rootBundle;

import '../core/turkish.dart';
import 'content_models.dart';
import 'models.dart';

/// Uygulamayla gelen dinî içerik veritabanları (`assets/data/*.json`).
class ContentRepository {
  ContentRepository({AssetBundle? bundle}) : _bundle = bundle ?? rootBundle;

  final AssetBundle _bundle;
  final Map<String, Object> _cache = {};

  Future<T> _load<T>(String name, T Function(dynamic json) parse) async {
    final cached = _cache[name];
    if (cached != null) return cached as T;
    final raw = jsonDecode(await _bundle.loadString('assets/data/$name.json'));
    final value = parse(raw) as Object;
    _cache[name] = value;
    return value as T;
  }

  List<T> _list<T>(dynamic raw, T Function(Map<String, dynamic>) f) =>
      (raw as List).map((e) => f(e as Map<String, dynamic>)).toList(growable: false);

  Future<Map<int, SurahIntro>> surahIntros() => _load('sure_tanitim', (raw) {
        final list = _list(raw, SurahIntro.fromJson);
        return {for (final i in list) i.number: i};
      });

  Future<SurahIntro?> surahIntro(int n) async => (await surahIntros())[n];

  Future<List<DailyAyah>> dailyAyahs() =>
      _load('gunluk_ayetler', (raw) => _list(raw, DailyAyah.fromJson));

  Future<List<Hadith>> hadiths() => _load('hadisler', (raw) => _list(raw, Hadith.fromJson));

  Future<List<FortyHadith>> fortyHadith() =>
      _load('kirk_hadis', (raw) => _list(raw, FortyHadith.fromJson));

  Future<List<ProphetDua>> prophetDuas() =>
      _load('peygamber_dualari', (raw) => _list(raw, ProphetDua.fromJson));

  Future<List<DuaCategory>> duaCategories() =>
      _load('dualar', (raw) => _list(raw, DuaCategory.fromJson));

  Future<DuaText?> duaById(String id) async {
    for (final c in await duaCategories()) {
      for (final d in c.duas) {
        if (d.id == id) return d;
      }
    }
    return (await namazGuide()).duas[id];
  }

  Future<List<IlmihalSection>> ilmihal() => _load('ilmihal',
      (raw) => _list((raw as Map<String, dynamic>)['bolumler'], IlmihalSection.fromJson));

  Future<(IlmihalSection, IlmihalTopic)?> ilmihalTopic(String id) async {
    for (final s in await ilmihal()) {
      for (final t in s.topics) {
        if (t.id == id) return (s, t);
      }
    }
    return null;
  }

  Future<List<FaqItem>> faq() => _load('sss', (raw) => _list(raw, FaqItem.fromJson));

  Future<NamazGuide> namazGuide() =>
      _load('namaz', (raw) => NamazGuide.fromJson(raw as Map<String, dynamic>));

  Future<List<Zikir>> zikirs() => _load('zikirler', (raw) => _list(raw, Zikir.fromJson));

  Future<Zikir?> zikirById(String id) async {
    for (final z in await zikirs()) {
      if (z.id == id) return z;
    }
    return null;
  }

  Future<List<ZikirIntent>> zikirIntents() =>
      _load('zikir_niyetleri', (raw) => _list(raw, ZikirIntent.fromJson));

  Future<List<Feeling>> feelings() => _load('duygular', (raw) => _list(raw, Feeling.fromJson));

  Future<List<QuizCategory>> quizCategories() => _load(
      'yarisma_kategorileri', (raw) => _list(raw, QuizCategory.fromJson));

  Future<List<QuizQuestion>> quizQuestions() =>
      _load('yarisma', (raw) => _list(raw, QuizQuestion.fromJson));

  Future<List<EsmaName>> esma() => _load('esma', (raw) => _list(raw, EsmaName.fromJson));

  Future<List<HeritageSection>> heritage() =>
      _load('miras', (raw) => _list(raw, HeritageSection.fromJson));

  Future<List<DreamSymbol>> dreamSymbols() =>
      _load('ruya_sembolleri', (raw) => _list(raw, DreamSymbol.fromJson));

  Future<List<City>> cities() => _load('sehirler', (raw) => _list(raw, City.fromJson));

  Future<List<ReligiousDay>> religiousDays() =>
      _load('dini_gunler', (raw) => _list(raw, ReligiousDay.fromJson));

  /// Metindeki anahtar kelimelere göre en uygun kayıtları puanlayarak sıralar.
  /// Yapay zekâ kullanılamadığında çevrimdışı eşleştirme için kullanılır.
  static List<T> rankByKeywords<T>(
    String text,
    List<T> items,
    List<String> Function(T) keywords, {
    int max = 3,
  }) {
    final folded = ' ${foldTr(text)} ';
    final scored = <(T, int)>[];
    for (final item in items) {
      var score = 0;
      for (final k in keywords(item)) {
        final fk = foldTr(k);
        if (fk.isEmpty) continue;
        if (folded.contains(' $fk')) {
          score += fk.length > 4 ? 3 : 2;
        } else if (fk.length > 4 && folded.contains(fk.substring(0, fk.length - 1))) {
          score += 1;
        }
      }
      if (score > 0) scored.add((item, score));
    }
    scored.sort((a, b) => b.$2.compareTo(a.$2));
    return scored.take(max).map((e) => e.$1).toList();
  }

  /// Günün indeksini (yılın günü) verir; günlük içerik seçimi için.
  static int dayIndex([DateTime? now]) {
    final d = now ?? DateTime.now();
    final start = DateTime(d.year);
    return d.difference(start).inDays + d.year * 366;
  }

  static AyahRange? parseRange(String ref) => AyahRange.tryParse(ref);
}
