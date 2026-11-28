/// Uygulama genelinde kullanılan veri modelleri.
library;

/// Bir ayete referans (sure:ayet).
class AyahRef implements Comparable<AyahRef> {
  const AyahRef(this.surah, this.ayah);

  final int surah;
  final int ayah;

  String get key => '$surah:$ayah';

  static AyahRef? tryParse(String? s) {
    if (s == null) return null;
    final m = RegExp(r'^\s*(\d{1,3})\s*[:/.\-]\s*(\d{1,3})\s*$').firstMatch(s);
    if (m == null) return null;
    return AyahRef(int.parse(m.group(1)!), int.parse(m.group(2)!));
  }

  @override
  bool operator ==(Object other) =>
      other is AyahRef && other.surah == surah && other.ayah == ayah;

  @override
  int get hashCode => Object.hash(surah, ayah);

  @override
  int compareTo(AyahRef other) =>
      surah != other.surah ? surah.compareTo(other.surah) : ayah.compareTo(other.ayah);

  @override
  String toString() => key;
}

/// Bir ayet aralığı (ör. 2:255 veya 2:284-286).
class AyahRange {
  const AyahRange(this.surah, this.from, this.to);

  final int surah;
  final int from;
  final int to;

  static AyahRange? tryParse(String? s) {
    if (s == null) return null;
    final m = RegExp(r'^\s*(\d{1,3})\s*:\s*(\d{1,3})(?:\s*-\s*(\d{1,3}))?\s*$').firstMatch(s);
    if (m == null) return null;
    final surah = int.parse(m.group(1)!);
    final from = int.parse(m.group(2)!);
    final to = m.group(3) == null ? from : int.parse(m.group(3)!);
    return AyahRange(surah, from, to < from ? from : to);
  }

  AyahRef get first => AyahRef(surah, from);
  bool get isSingle => from == to;
  Iterable<int> get ayahs sync* {
    for (var i = from; i <= to; i++) {
      yield i;
    }
  }

  String get label => isSingle ? '$surah:$from' : '$surah:$from-$to';
}

class SurahMeta {
  const SurahMeta({
    required this.number,
    required this.name,
    required this.arabicName,
    required this.latinName,
    required this.meaning,
    required this.place,
    required this.order,
    required this.ayahCount,
    required this.globalStart,
    required this.page,
    required this.juz,
    required this.sajda,
  });

  factory SurahMeta.fromJson(Map<String, dynamic> j) => SurahMeta(
        number: j['n'] as int,
        name: j['name'] as String,
        arabicName: j['ar'] as String,
        latinName: j['en'] as String,
        meaning: j['meaning'] as String,
        place: j['place'] as String,
        order: j['order'] as int,
        ayahCount: j['ayahs'] as int,
        globalStart: j['start'] as int,
        page: j['page'] as int,
        juz: (j['juz'] as List).cast<int>(),
        sajda: (j['sajda'] as List).cast<int>(),
      );

  final int number;
  final String name;
  final String arabicName;
  final String latinName;
  final String meaning;

  /// "Mekke" veya "Medine"
  final String place;

  /// Nüzul (iniş) sırası
  final int order;
  final int ayahCount;

  /// Kur'an genelindeki ilk ayetin sırası (1..6236)
  final int globalStart;
  final int page;
  final List<int> juz;
  final List<int> sajda;

  bool get isMeccan => place == 'Mekke';
  String get displayName => '$name Sûresi';

  /// Tevbe sûresi hariç her sûrenin başında besmele vardır.
  /// Fâtiha'da besmele ilk ayettir.
  bool get hasSeparateBasmala => number != 1 && number != 9;
}

class JuzMeta {
  const JuzMeta(this.number, this.start, this.end);

  factory JuzMeta.fromJson(Map<String, dynamic> j) => JuzMeta(
        j['n'] as int,
        AyahRef(j['s'] as int, j['a'] as int),
        AyahRef(j['es'] as int, j['ea'] as int),
      );

  final int number;
  final AyahRef start;
  final AyahRef end;
}

class MealSource {
  const MealSource(this.id, this.name, this.description);

  factory MealSource.fromJson(Map<String, dynamic> j) =>
      MealSource(j['id'] as String, j['name'] as String, j['desc'] as String);

  final String id;
  final String name;
  final String description;
}

/// Tek bir ayetin tüm katmanları.
class Ayah {
  const Ayah({
    required this.surah,
    required this.number,
    required this.arabic,
    required this.plain,
    required this.page,
    required this.juz,
    this.okunus,
    this.meal,
    this.mealGroupStart,
    this.tefsir,
    this.tefsirGroupStart,
    this.isSajda = false,
  });

  final int surah;
  final int number;
  final String arabic;

  /// Harekesiz Arapça metin (arama için)
  final String plain;
  final int page;
  final int juz;
  final String? okunus;
  final String? meal;

  /// Meal, önceki bir ayetle birlikte verildiyse o ayetin numarası.
  final int? mealGroupStart;
  final String? tefsir;
  final int? tefsirGroupStart;
  final bool isSajda;

  AyahRef get ref => AyahRef(surah, number);
}

/// Sûrelerin başında gösterilen tanıtım bilgileri.
class SurahIntro {
  const SurahIntro({
    required this.number,
    required this.summary,
    required this.nuzul,
    required this.topics,
    this.nameNote,
    this.virtues,
    this.notableAyahs = const [],
  });

  factory SurahIntro.fromJson(Map<String, dynamic> j) => SurahIntro(
        number: j['n'] as int,
        summary: j['ozet'] as String,
        nuzul: j['nuzul'] as String,
        topics: (j['konular'] as List? ?? const []).cast<String>(),
        nameNote: j['isim'] as String?,
        virtues: j['fazilet'] as String?,
        notableAyahs: ((j['onemli'] as List?) ?? const [])
            .map((e) => NotableAyah.fromJson(e as Map<String, dynamic>))
            .toList(),
      );

  final int number;

  /// Sûrenin genel tanıtımı
  final String summary;

  /// Nerede, ne zaman, hangi ortamda ve niçin indiği
  final String nuzul;
  final List<String> topics;

  /// Sûrenin adını nereden aldığı
  final String? nameNote;

  /// Sahih kaynaklarda geçen faziletleri
  final String? virtues;

  /// Nüzul sebebi bilinen veya öne çıkan ayetler
  final List<NotableAyah> notableAyahs;
}

class NotableAyah {
  const NotableAyah(this.range, this.note);

  factory NotableAyah.fromJson(Map<String, dynamic> j) =>
      NotableAyah(j['ayet'] as String, j['not'] as String);

  /// "1-5" gibi ayet aralığı
  final String range;
  final String note;
}
