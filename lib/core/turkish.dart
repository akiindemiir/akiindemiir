/// Türkçe metinler için yardımcı fonksiyonlar.
library;

/// Türkçe kurallarına uygun küçük harf dönüşümü (I → ı, İ → i).
String trLower(String s) =>
    s.replaceAll('I', 'ı').replaceAll('İ', 'i').toLowerCase();

/// Türkçe kurallarına uygun büyük harf dönüşümü (i → İ, ı → I).
String trUpper(String s) =>
    s.replaceAll('i', 'İ').replaceAll('ı', 'I').toUpperCase();

const Map<String, String> _foldMap = {
  'â': 'a', 'á': 'a', 'à': 'a', 'ä': 'a',
  'î': 'i', 'í': 'i', 'ì': 'i', 'ï': 'i',
  'û': 'u', 'ú': 'u', 'ù': 'u',
  'ê': 'e', 'é': 'e',
  'ô': 'o', 'ó': 'o',
};

/// Arama için metni sadeleştirir: küçük harfe çevirir, şapkaları kaldırır,
/// kesme işaretleri ve noktalama işaretlerini temizler.
String foldTr(String s) {
  final lower = trLower(s);
  final b = StringBuffer();
  for (final rune in lower.runes) {
    final ch = String.fromCharCode(rune);
    final mapped = _foldMap[ch];
    if (mapped != null) {
      b.write(mapped);
    } else if (ch == "'" || ch == '’' || ch == '`' || ch == '´') {
      continue;
    } else if (RegExp(r'[\s\p{L}\p{N}]', unicode: true).hasMatch(ch)) {
      b.write(ch);
    } else {
      b.write(' ');
    }
  }
  return b.toString().replaceAll(RegExp(r'\s+'), ' ').trim();
}

/// Arapça metinden harekeleri ve Kur'an'a özgü işaretleri kaldırır.
String stripArabicMarks(String s) {
  return s
      .replaceAll(RegExp('[ؐ-ًؚ-ٰٟۖ-ࣰۭ-ࣿـ]'), '')
      .replaceAll('ٱ', 'ا')
      .replaceAll(RegExp('[أإآ]'), 'ا')
      .replaceAll('ى', 'ي')
      .replaceAll('ة', 'ه');
}

/// Bir sayıyı Arapça-Hint rakamlarıyla yazar (١٢٣).
String toArabicDigits(int n) {
  const digits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  return n.toString().split('').map((d) => digits[int.parse(d)]).join();
}

const List<String> trMonths = [
  'Ocak', 'Şubat', 'Mart', 'Nisan', 'Mayıs', 'Haziran',
  'Temmuz', 'Ağustos', 'Eylül', 'Ekim', 'Kasım', 'Aralık',
];

const List<String> trWeekdays = [
  'Pazartesi', 'Salı', 'Çarşamba', 'Perşembe', 'Cuma', 'Cumartesi', 'Pazar',
];

const List<String> hijriMonths = [
  'Muharrem', 'Safer', 'Rebîülevvel', 'Rebîülâhir', 'Cemâziyelevvel', 'Cemâziyelâhir',
  'Recep', 'Şâban', 'Ramazan', 'Şevval', 'Zilkâde', 'Zilhicce',
];

String formatTrDate(DateTime d, {bool weekday = true}) {
  final base = '${d.day} ${trMonths[d.month - 1]} ${d.year}';
  return weekday ? '$base ${trWeekdays[d.weekday - 1]}' : base;
}

String twoDigits(int n) => n.toString().padLeft(2, '0');

String formatHm(DateTime d) => '${twoDigits(d.hour)}:${twoDigits(d.minute)}';

String formatDuration(Duration d) {
  final h = d.inHours;
  final m = d.inMinutes.remainder(60);
  final s = d.inSeconds.remainder(60);
  if (h > 0) return '$h sa ${twoDigits(m)} dk';
  if (m > 0) return '$m dk ${twoDigits(s)} sn';
  return '$s sn';
}
