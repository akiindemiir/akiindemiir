import 'package:flutter/services.dart' show rootBundle;
import 'package:flutter_test/flutter_test.dart';
import 'package:the_kuran/data/content_repository.dart';
import 'package:the_kuran/data/models.dart';
import 'package:the_kuran/data/quran_repository.dart';
import 'package:the_kuran/features/ilmihal/namaz_steps.dart';
import 'package:the_kuran/services/ai_prompts.dart';

/// Uygulama ile gelen tüm verilerin tutarlılığını denetler:
/// ayet sayıları, mealler, okunuşlar ve içerik dosyalarındaki her ayet referansı.
void main() {
  TestWidgetsFlutterBinding.ensureInitialized();
  final quran = QuranRepository();
  final content = ContentRepository();

  setUpAll(() => quran.init());

  void expectValidRange(String ref, String where) {
    final r = AyahRange.tryParse(ref);
    expect(r, isNotNull, reason: '$where: "$ref" çözümlenemedi');
    expect(r!.surah, inInclusiveRange(1, 114), reason: '$where: $ref');
    final count = quran.surah(r.surah).ayahCount;
    expect(r.from, inInclusiveRange(1, count), reason: '$where: $ref');
    expect(r.to, inInclusiveRange(1, count), reason: '$where: $ref');
  }

  group('Kur\'an verisi', () {
    test('114 sûre, 6236 ayet', () {
      expect(quran.surahs.length, 114);
      expect(quran.surahs.fold<int>(0, (s, m) => s + m.ayahCount), 6236);
      expect(quran.surah(1).ayahCount, 7);
      expect(quran.surah(2).ayahCount, 286);
      expect(quran.surah(114).ayahCount, 6);
    });

    test('her sûrede Arapça, okunuş, meal ve tefsir eksiksiz', () async {
      for (final s in quran.surahs) {
        final ayahs = await quran.loadSurah(s.number, withOkunus: true, withMeal: true, withTefsir: true);
        expect(ayahs.length, s.ayahCount, reason: 'sûre ${s.number}');
        for (final a in ayahs) {
          final where = '${s.number}:${a.number}';
          expect(a.arabic.trim(), isNotEmpty, reason: where);
          expect(a.okunus?.trim(), isNotEmpty, reason: where);
          expect(a.meal?.trim(), isNotEmpty, reason: where);
          expect(a.tefsir?.trim(), isNotEmpty, reason: where);
          expect(a.juz, inInclusiveRange(1, 30), reason: where);
          expect(a.page, inInclusiveRange(1, 604), reason: where);
        }
      }
    });

    test('tüm mealler aynı uzunlukta', () async {
      for (final m in quran.meals) {
        for (final n in [1, 2, 18, 36, 114]) {
          final list = await quran.meal(m.id, n);
          expect(list.length, quran.surah(n).ayahCount, reason: '${m.id} $n');
        }
      }
    });

    test('secde ayetleri ve küresel indeks', () {
      expect(quran.isSajda(const AyahRef(96, 19)), isTrue);
      expect(quran.isSajda(const AyahRef(1, 1)), isFalse);
      expect(quran.globalIndex(const AyahRef(1, 1)), 1);
      expect(quran.fromGlobalIndex(6236), const AyahRef(114, 6));
      expect(quran.juzOf(const AyahRef(2, 142)).number, 2);
    });

    test('arama: referans, meal ve Arapça', () async {
      final byRef = await quran.search('2:255').toList();
      expect(byRef.single.ayah.number, 255);
      final byMeal = await quran.search('Rahmân', limit: 20).toList();
      expect(byMeal, isNotEmpty);
      final byArabic = await quran.search('الصمد').toList();
      expect(byArabic.any((h) => h.ayah.surah == 112), isTrue);
    });
  });

  group('İçerik dosyaları', () {
    test('sûre tanıtımları ve nüzul bilgileri', () async {
      final intros = await content.surahIntros();
      expect(intros.length, 114);
      for (final i in intros.values) {
        expect(i.nuzul.length, greaterThan(120), reason: 'sûre ${i.number}');
        for (final n in i.notableAyahs) {
          expectValidRange('${i.number}:${n.range}', 'tanıtım ${i.number}');
        }
      }
    });

    test('günün ayetleri', () async {
      final list = await content.dailyAyahs();
      expect(list.length, greaterThan(100));
      for (final d in list) {
        expectValidRange(d.ref, 'günlük ayet');
      }
    });

    test('dualar ve peygamber duaları', () async {
      final cats = await content.duaCategories();
      final ids = <String>{};
      for (final c in cats) {
        for (final d in c.duas) {
          expect(ids.add(d.id), isTrue, reason: 'tekrarlanan dua kimliği ${d.id}');
          expect(d.arabic != null || d.ref != null, isTrue, reason: d.id);
          if (d.ref != null) expectValidRange(d.ref!, 'dua ${d.id}');
        }
      }
      expect(ids, containsAll(['kenzul_ars', 'ismi_azam_bureyde']));
      for (final p in await content.prophetDuas()) {
        if (p.dua.ref != null) expectValidRange(p.dua.ref!, 'peygamber duası ${p.dua.id}');
      }
    });

    test('hâl ayetleri ve zikir programları', () async {
      final zikirIds = (await content.zikirs()).map((z) => z.id).toSet();
      for (final f in await content.feelings()) {
        expect(f.ayahs, isNotEmpty, reason: f.id);
        for (final a in f.ayahs) {
          expectValidRange(a.ref, 'hâl ${f.id}');
        }
        if (f.zikirId != null) expect(zikirIds, contains(f.zikirId), reason: f.id);
      }
      for (final i in await content.zikirIntents()) {
        expect(i.steps, isNotEmpty, reason: i.id);
        for (final s in i.steps) {
          expect(zikirIds, contains(s.zikirId), reason: 'niyet ${i.id}');
          expect(s.count, greaterThan(0));
        }
        for (final r in i.ayahs) {
          expectValidRange(r, 'niyet ${i.id}');
        }
      }
    });

    test('bilgi yarışması soruları', () async {
      final cats = (await content.quizCategories()).map((c) => c.id).toSet();
      final qs = await content.quizQuestions();
      expect(qs.length, greaterThan(250));
      final seen = <String>{};
      for (final q in qs) {
        expect(cats, contains(q.category), reason: q.question);
        expect(q.choices.length, 4, reason: q.question);
        expect(q.choices.toSet().length, 4, reason: 'tekrarlanan şık: ${q.question}');
        expect(q.answer, inInclusiveRange(0, 3), reason: q.question);
        expect(q.level, inInclusiveRange(1, 3), reason: q.question);
        expect(seen.add(q.question), isTrue, reason: 'tekrarlanan soru: ${q.question}');
      }
    });

    test('Esmâü\'l-Hüsnâ, hadisler, şehirler', () async {
      final esma = await content.esma();
      expect(esma.length, 99);
      expect(esma.map((e) => e.number).toSet().length, 99);
      expect((await content.hadiths()).length, greaterThan(100));
      expect((await content.fortyHadith()).length, 42);
      final cities = await content.cities();
      expect(cities.map((c) => c.id).toSet().length, cities.length);
      expect(cities.any((c) => c.name == 'İstanbul'), isTrue);
      expect((await content.religiousDays()).length, greaterThanOrEqualTo(10));
      expect((await content.dreamSymbols()).length, greaterThan(50));
    });
  });

  group('İlmihal', () {
    test('konular, dualar ve ayet referansları geçerli', () async {
      final sections = await content.ilmihal();
      expect(sections.length, greaterThanOrEqualTo(10));
      final ids = <String>{};
      for (final s in sections) {
        expect(s.topics, isNotEmpty, reason: s.id);
        for (final t in s.topics) {
          expect(ids.add(t.id), isTrue, reason: 'tekrarlanan konu: ${t.id}');
          expect(t.body.length, greaterThan(200), reason: t.id);
          for (final d in t.duaIds) {
            expect(await content.duaById(d), isNotNull, reason: '${t.id}: $d');
          }
          for (final r in t.ayahRefs) {
            expectValidRange(r, t.id);
          }
        }
      }
      final faq = await content.faq();
      expect(faq.length, greaterThanOrEqualTo(30));
      for (final f in faq) {
        if (f.topicId != null) expect(ids, contains(f.topicId), reason: f.question);
      }
    });

    test('namaz rehberi: her vakit ve özel namazın duaları mevcut', () async {
      final g = await content.namazGuide();
      expect(g.vakitler.map((v) => v.id), containsAll(['sabah', 'ogle', 'ikindi', 'aksam', 'yatsi', 'cuma']));
      Future<void> check(Iterable<String> duaIds, String where) async {
        for (final d in duaIds) {
          expect(await content.duaById(d), isNotNull, reason: '$where: $d');
        }
      }
      for (final v in g.vakitler) {
        for (final p in v.prayers) {
          final steps = buildNamazSteps(p);
          expect(steps.first.title, contains('Niyet'), reason: p.id);
          await check(steps.expand((s) => s.duaIds), p.id);
        }
      }
      for (final sp in g.special) {
        await check(sp.steps.expand((s) => s.duaIds), sp.id);
      }
    });
  });

  test('yapay zekâ talimatları', () async {
    final p = await AiPrompts.load(rootBundle);
    expect(p.model, 'claude-opus-5-5');
    expect(p.system.keys, containsAll(['ruya', 'ayet', 'hal', 'zikir', 'soru']));
    for (final s in p.system.values) {
      expect(s.contains('{common}'), isFalse);
    }
    expect(p.schemas.keys, containsAll(['hal', 'zikir']));
  });
}
