/// Uygulamadaki dinî içerik veritabanlarının modelleri
/// (dualar, zikirler, hadisler, duygular, yarışma soruları...).
library;

List<String> _strings(dynamic v) => v == null ? const [] : (v as List).cast<String>();

/// Bir dua, zikir veya ayet metninin ortak gösterimi.
class DuaText {
  const DuaText({
    required this.id,
    required this.title,
    this.arabic,
    this.ref,
    this.okunus,
    this.meal,
    this.source,
    this.virtue,
    this.note,
    this.count,
    this.context,
  });

  factory DuaText.fromJson(Map<String, dynamic> j) => DuaText(
        id: j['id'] as String,
        title: (j['ad'] ?? j['baslik']) as String,
        arabic: j['arapca'] as String?,
        ref: j['ref'] as String?,
        okunus: j['okunus'] as String?,
        meal: j['meal'] as String?,
        source: j['kaynak'] as String?,
        virtue: j['fazilet'] as String?,
        note: j['not'] as String?,
        count: j['adet'] as int?,
        context: j['hikaye'] as String?,
      );

  final String id;
  final String title;

  /// Arapça metin. Boşsa ve [ref] verildiyse metin Kur'an verisinden alınır.
  final String? arabic;

  /// Kur'an ayeti ise referansı (ör. "2:201" veya "2:285-286")
  final String? ref;
  final String? okunus;
  final String? meal;
  final String? source;
  final String? virtue;

  /// Sıhhat, okunuş adabı vb. açıklama
  final String? note;

  /// Önerilen tekrar sayısı
  final int? count;

  /// Duanın edildiği olay/hikâye
  final String? context;
}

class DuaCategory {
  const DuaCategory({
    required this.id,
    required this.name,
    required this.icon,
    required this.description,
    required this.duas,
  });

  factory DuaCategory.fromJson(Map<String, dynamic> j) => DuaCategory(
        id: j['id'] as String,
        name: j['ad'] as String,
        icon: j['ikon'] as String? ?? 'dua',
        description: j['aciklama'] as String? ?? '',
        duas: (j['dualar'] as List)
            .map((e) => DuaText.fromJson(e as Map<String, dynamic>))
            .toList(),
      );

  final String id;
  final String name;
  final String icon;
  final String description;
  final List<DuaText> duas;
}

class ProphetDua {
  const ProphetDua({required this.prophet, required this.dua});

  factory ProphetDua.fromJson(Map<String, dynamic> j) => ProphetDua(
        prophet: j['peygamber'] as String,
        dua: DuaText.fromJson(j),
      );

  final String prophet;
  final DuaText dua;
}

class Hadith {
  const Hadith({
    required this.id,
    required this.text,
    required this.narrator,
    required this.source,
    required this.topic,
    this.arabic,
  });

  factory Hadith.fromJson(Map<String, dynamic> j) => Hadith(
        id: j['id'] as String,
        text: j['metin'] as String,
        narrator: j['ravi'] as String? ?? '',
        source: j['kaynak'] as String,
        topic: j['konu'] as String? ?? '',
        arabic: j['arapca'] as String?,
      );

  final String id;
  final String text;
  final String narrator;
  final String source;
  final String topic;
  final String? arabic;
}

class FortyHadith {
  const FortyHadith(this.number, this.turkish, this.arabic, this.source);

  factory FortyHadith.fromJson(Map<String, dynamic> j) => FortyHadith(
        j['n'] as int,
        j['tr'] as String,
        j['ar'] as String? ?? '',
        j['source'] as String? ?? '',
      );

  final int number;
  final String turkish;
  final String arabic;
  final String source;
}

class DailyAyah {
  const DailyAyah(this.ref, this.theme);

  factory DailyAyah.fromJson(Map<String, dynamic> j) =>
      DailyAyah(j['ref'] as String, j['tema'] as String? ?? '');

  final String ref;
  final String theme;
}

/// Zikirmatik ve zikir önerileri için tek bir zikir.
class Zikir {
  const Zikir({
    required this.id,
    required this.name,
    required this.arabic,
    required this.okunus,
    required this.meaning,
    required this.count,
    required this.source,
    this.virtue,
    this.note,
  });

  factory Zikir.fromJson(Map<String, dynamic> j) => Zikir(
        id: j['id'] as String,
        name: j['ad'] as String,
        arabic: j['arapca'] as String? ?? '',
        okunus: j['okunus'] as String,
        meaning: j['anlam'] as String,
        count: j['adet'] as int? ?? 33,
        source: j['kaynak'] as String? ?? '',
        virtue: j['fazilet'] as String?,
        note: j['not'] as String?,
      );

  final String id;
  final String name;
  final String arabic;
  final String okunus;
  final String meaning;
  final int count;
  final String source;
  final String? virtue;
  final String? note;
}

class ZikirStep {
  const ZikirStep(this.zikirId, this.count);

  factory ZikirStep.fromJson(Map<String, dynamic> j) =>
      ZikirStep(j['id'] as String, j['adet'] as int);

  final String zikirId;
  final int count;
}

/// "Ne için zikir çekmek istiyorsun?" sorusunun cevabı olan niyet/ihtiyaç.
class ZikirIntent {
  const ZikirIntent({
    required this.id,
    required this.name,
    required this.icon,
    required this.description,
    required this.keywords,
    required this.steps,
    required this.ayahs,
    this.advice,
  });

  factory ZikirIntent.fromJson(Map<String, dynamic> j) => ZikirIntent(
        id: j['id'] as String,
        name: j['ad'] as String,
        icon: j['ikon'] as String? ?? 'zikir',
        description: j['aciklama'] as String? ?? '',
        keywords: _strings(j['anahtar']),
        steps: (j['zikirler'] as List)
            .map((e) => ZikirStep.fromJson(e as Map<String, dynamic>))
            .toList(),
        ayahs: _strings(j['ayetler']),
        advice: j['tavsiye'] as String?,
      );

  final String id;
  final String name;
  final String icon;
  final String description;
  final List<String> keywords;
  final List<ZikirStep> steps;
  final List<String> ayahs;
  final String? advice;
}

class FeelingAyah {
  const FeelingAyah(this.ref, this.note);

  factory FeelingAyah.fromJson(Map<String, dynamic> j) =>
      FeelingAyah(j['ref'] as String, j['not'] as String? ?? '');

  final String ref;
  final String note;
}

/// Kullanıcının içinde bulunduğu hâl (sıkıntı, üzüntü, sevinç, şükür...).
class Feeling {
  const Feeling({
    required this.id,
    required this.name,
    required this.emoji,
    required this.positive,
    required this.keywords,
    required this.comfort,
    required this.ayahs,
    this.dua,
    this.zikirId,
    this.advice = const [],
  });

  factory Feeling.fromJson(Map<String, dynamic> j) => Feeling(
        id: j['id'] as String,
        name: j['ad'] as String,
        emoji: j['emoji'] as String? ?? '•',
        positive: j['olumlu'] as bool? ?? false,
        keywords: _strings(j['anahtar']),
        comfort: j['teselli'] as String,
        ayahs: (j['ayetler'] as List)
            .map((e) => FeelingAyah.fromJson(e as Map<String, dynamic>))
            .toList(),
        dua: j['dua'] == null ? null : DuaText.fromJson(j['dua'] as Map<String, dynamic>),
        zikirId: j['zikir'] as String?,
        advice: _strings(j['oneriler']),
      );

  final String id;
  final String name;
  final String emoji;
  final bool positive;
  final List<String> keywords;
  final String comfort;
  final List<FeelingAyah> ayahs;
  final DuaText? dua;
  final String? zikirId;
  final List<String> advice;
}

class QuizCategory {
  const QuizCategory(this.id, this.name, this.icon, this.description);

  factory QuizCategory.fromJson(Map<String, dynamic> j) => QuizCategory(
        j['id'] as String,
        j['ad'] as String,
        j['ikon'] as String? ?? 'quiz',
        j['aciklama'] as String? ?? '',
      );

  final String id;
  final String name;
  final String icon;
  final String description;
}

class QuizQuestion {
  const QuizQuestion({
    required this.category,
    required this.level,
    required this.question,
    required this.choices,
    required this.answer,
    this.explanation,
  });

  factory QuizQuestion.fromJson(Map<String, dynamic> j) => QuizQuestion(
        category: j['k'] as String,
        level: j['z'] as int? ?? 1,
        question: j['s'] as String,
        choices: _strings(j['c']),
        answer: j['d'] as int,
        explanation: j['a'] as String?,
      );

  final String category;

  /// 1: kolay, 2: orta, 3: zor
  final int level;
  final String question;
  final List<String> choices;
  final int answer;
  final String? explanation;
}

class EsmaName {
  const EsmaName(this.number, this.arabic, this.okunus, this.meaning, this.detail);

  factory EsmaName.fromJson(Map<String, dynamic> j) => EsmaName(
        j['n'] as int,
        j['ar'] as String,
        j['okunus'] as String,
        j['anlam'] as String,
        j['aciklama'] as String? ?? '',
      );

  final int number;
  final String arabic;
  final String okunus;
  final String meaning;
  final String detail;
}

class HeritageEntry {
  const HeritageEntry({
    required this.title,
    required this.subtitle,
    required this.body,
    this.works = const [],
    this.quote,
  });

  factory HeritageEntry.fromJson(Map<String, dynamic> j) => HeritageEntry(
        title: j['ad'] as String,
        subtitle: j['alt'] as String? ?? '',
        body: j['metin'] as String,
        works: _strings(j['eserler']),
        quote: j['soz'] as String?,
      );

  final String title;
  final String subtitle;
  final String body;
  final List<String> works;
  final String? quote;
}

class HeritageSection {
  const HeritageSection(this.id, this.name, this.description, this.entries);

  factory HeritageSection.fromJson(Map<String, dynamic> j) => HeritageSection(
        j['id'] as String,
        j['ad'] as String,
        j['aciklama'] as String? ?? '',
        (j['kayitlar'] as List)
            .map((e) => HeritageEntry.fromJson(e as Map<String, dynamic>))
            .toList(),
      );

  final String id;
  final String name;
  final String description;
  final List<HeritageEntry> entries;
}

class DreamSymbol {
  const DreamSymbol(this.symbol, this.meaning, this.category);

  factory DreamSymbol.fromJson(Map<String, dynamic> j) =>
      DreamSymbol(j['s'] as String, j['t'] as String, j['k'] as String? ?? '');

  final String symbol;
  final String meaning;
  final String category;
}

class City {
  const City(this.name, this.lat, this.lng, this.tz, {this.country = 'Türkiye', this.dst, this.declination = 0});

  factory City.fromJson(Map<String, dynamic> j) => City(
        j['ad'] as String,
        (j['lat'] as num).toDouble(),
        (j['lng'] as num).toDouble(),
        (j['tz'] as num).toDouble(),
        country: j['ulke'] as String? ?? 'Türkiye',
        dst: j['dst'] as String?,
        declination: (j['dek'] as num?)?.toDouble() ?? 0,
      );

  final String name;
  final double lat;
  final double lng;

  /// UTC farkı (saat)
  final double tz;
  final String country;

  /// Yaz saati kuralı: "eu" (Avrupa) veya "us" (Kuzey Amerika)
  final String? dst;

  /// Manyetik sapma (derece, doğuya pozitif; WMM 2025, 2027.0 için).
  /// Pusulanın manyetik kuzeyini coğrafi kuzeye çevirmekte kullanılır.
  final double declination;

  String get id => '$country/$name';
}

class ReligiousDay {
  const ReligiousDay(this.name, this.hijriMonth, this.hijriDay, this.description,
      {this.eveOf = false});

  factory ReligiousDay.fromJson(Map<String, dynamic> j) => ReligiousDay(
        j['ad'] as String,
        j['ay'] as int,
        j['gun'] as int,
        j['aciklama'] as String? ?? '',
        eveOf: j['gece'] as bool? ?? false,
      );

  final String name;
  final int hijriMonth;
  final int hijriDay;
  final String description;

  /// Kandil gibi, bir önceki günün akşamından başlayan geceler
  final bool eveOf;
}

// ---------------------------------------------------------------------------
// İlmihal
// ---------------------------------------------------------------------------

/// İlmihalin bir bölümü (İman, Temizlik, Namaz…).
class IlmihalSection {
  const IlmihalSection({
    required this.id,
    required this.name,
    required this.icon,
    required this.description,
    required this.topics,
  });

  factory IlmihalSection.fromJson(Map<String, dynamic> j) => IlmihalSection(
        id: j['id'] as String,
        name: j['ad'] as String,
        icon: j['ikon'] as String? ?? 'ilmihal',
        description: j['aciklama'] as String? ?? '',
        topics: (j['konular'] as List).map((e) => IlmihalTopic.fromJson(e as Map<String, dynamic>)).toList(),
      );

  final String id;
  final String name;
  final String icon;
  final String description;
  final List<IlmihalTopic> topics;
}

class IlmihalTopic {
  const IlmihalTopic({
    required this.id,
    required this.title,
    required this.summary,
    required this.body,
    required this.source,
    this.duaIds = const [],
    this.ayahRefs = const [],
    this.link,
  });

  factory IlmihalTopic.fromJson(Map<String, dynamic> j) => IlmihalTopic(
        id: j['id'] as String,
        title: j['baslik'] as String,
        summary: j['ozet'] as String? ?? '',
        body: j['metin'] as String,
        source: j['kaynak'] as String? ?? '',
        duaIds: _strings(j['dualar']),
        ayahRefs: _strings(j['ayetler']),
        link: j['ara'] as String?,
      );

  final String id;
  final String title;
  final String summary;

  /// Basit Markdown biçiminde metin
  final String body;
  final String source;
  final List<String> duaIds;
  final List<String> ayahRefs;

  /// Uygulama içi bağlantı: namaz_rehberi, namaz_vakitleri, esma, abdest_adim
  final String? link;
}

/// Sık sorulan soru (çevrimdışı).
class FaqItem {
  const FaqItem(this.question, this.answer, this.keywords, this.topicId);

  factory FaqItem.fromJson(Map<String, dynamic> j) =>
      FaqItem(j['s'] as String, j['c'] as String, _strings(j['k']), j['konu'] as String?);

  final String question;
  final String answer;
  final List<String> keywords;
  final String? topicId;
}

// ---------------------------------------------------------------------------
// Namaz rehberi
// ---------------------------------------------------------------------------

enum NamazKind {
  farz('Farz'),
  vacip('Vacip'),
  sunnetMuekked('Müekked sünnet'),
  sunnetGayriMuekked('Gayr-i müekked sünnet');

  const NamazKind(this.label);
  final String label;

  static NamazKind parse(String s) => switch (s) {
        'farz' => farz,
        'vacip' => vacip,
        'sunnet_gayrimuekked' => sunnetGayriMuekked,
        _ => sunnetMuekked,
      };
}

/// Bir vaktin içindeki tek namaz (ör. öğlenin ilk sünneti).
class NamazSpec {
  const NamazSpec({
    required this.id,
    required this.name,
    required this.rekat,
    required this.kind,
    required this.niyet,
    this.cehri = false,
    this.cemaat = false,
  });

  factory NamazSpec.fromJson(Map<String, dynamic> j) => NamazSpec(
        id: j['id'] as String,
        name: j['ad'] as String,
        rekat: j['rekat'] as int,
        kind: NamazKind.parse(j['tur'] as String),
        niyet: j['niyet'] as String,
        cehri: j['cehri'] as bool? ?? false,
        cemaat: j['cemaat'] as bool? ?? false,
      );

  final String id;
  final String name;
  final int rekat;
  final NamazKind kind;
  final String niyet;

  /// İmam kıraati sesli mi okur?
  final bool cehri;

  /// Yalnız cemaatle kılınır (Cuma farzı)
  final bool cemaat;

  bool get isVitir => kind == NamazKind.vacip;
}

class NamazVakit {
  const NamazVakit({required this.id, required this.name, required this.description, required this.prayers});

  factory NamazVakit.fromJson(Map<String, dynamic> j) => NamazVakit(
        id: j['id'] as String,
        name: j['ad'] as String,
        description: j['aciklama'] as String? ?? '',
        prayers: (j['namazlar'] as List).map((e) => NamazSpec.fromJson(e as Map<String, dynamic>)).toList(),
      );

  final String id;
  final String name;
  final String description;
  final List<NamazSpec> prayers;

  int get totalRekat => prayers.fold(0, (s, p) => s + p.rekat);
}

/// Namazdaki duruşlar.
enum Posture { kiyam, tekbir, ruku, kavme, secde, celse, kade, selam }

/// Namaz rehberinde bir adım.
class NamazStep {
  const NamazStep({
    required this.posture,
    required this.title,
    this.text,
    this.duaIds = const [],
    this.rekat,
  });

  factory NamazStep.fromJson(Map<String, dynamic> j) => NamazStep(
        posture: Posture.values.firstWhere((p) => p.name == j['durus'], orElse: () => Posture.kiyam),
        title: j['baslik'] as String,
        text: j['metin'] as String?,
        duaIds: _strings(j['dualar']),
      );

  final Posture posture;
  final String title;
  final String? text;
  final List<String> duaIds;

  /// Kaçıncı rekâtta olduğu (özel namazlarda null)
  final int? rekat;
}

/// Bayram ve cenaze gibi adımları özel olarak tanımlanmış namazlar.
class SpecialNamaz {
  const SpecialNamaz({required this.id, required this.name, required this.description, required this.steps});

  factory SpecialNamaz.fromJson(Map<String, dynamic> j) => SpecialNamaz(
        id: j['id'] as String,
        name: j['ad'] as String,
        description: j['aciklama'] as String? ?? '',
        steps: (j['adimlar'] as List).map((e) => NamazStep.fromJson(e as Map<String, dynamic>)).toList(),
      );

  final String id;
  final String name;
  final String description;
  final List<NamazStep> steps;
}

class NamazGuide {
  const NamazGuide({required this.duas, required this.vakitler, required this.special});

  factory NamazGuide.fromJson(Map<String, dynamic> j) => NamazGuide(
        duas: {
          for (final d in (j['dualar'] as List).map((e) => DuaText.fromJson(e as Map<String, dynamic>))) d.id: d,
        },
        vakitler: (j['vakitler'] as List).map((e) => NamazVakit.fromJson(e as Map<String, dynamic>)).toList(),
        special: (j['ozel'] as List).map((e) => SpecialNamaz.fromJson(e as Map<String, dynamic>)).toList(),
      );

  final Map<String, DuaText> duas;
  final List<NamazVakit> vakitler;
  final List<SpecialNamaz> special;
}
