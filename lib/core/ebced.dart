/// Ebced hesabı: Arap harflerinin geleneksel sayı değerleri.
library;

const Map<String, int> _values = {
  'ا': 1, 'أ': 1, 'إ': 1, 'آ': 1, 'ء': 1, 'ٱ': 1, 'ب': 2, 'ج': 3, 'د': 4, 'ه': 5, 'ة': 5,
  'و': 6, 'ؤ': 6, 'ز': 7, 'ح': 8, 'ط': 9, 'ي': 10, 'ى': 10, 'ئ': 10, 'ك': 20, 'ل': 30,
  'م': 40, 'ن': 50, 'س': 60, 'ع': 70, 'ف': 80, 'ص': 90, 'ق': 100, 'ر': 200, 'ش': 300,
  'ت': 400, 'ث': 500, 'خ': 600, 'ذ': 700, 'ض': 800, 'ظ': 900, 'غ': 1000,
};

final RegExp _marks = RegExp('[ؐ-ًؚ-ٰٟۖ-ۭ]');

/// Metnin ebced değerini hesaplar (harekeler yok sayılır).
int ebced(String text) {
  final clean = text.replaceAll(_marks, '');
  var sum = 0;
  for (final r in clean.runes) {
    sum += _values[String.fromCharCode(r)] ?? 0;
  }
  return sum;
}

/// Esmâü'l-Hüsnâ zikri için geleneksel sayı: tek kelimelik isimlerde
/// baştaki "el-" takısı hesaba katılmaz ("Allah" lafzı hariç).
int esmaEbced(String arabicName) {
  final clean = arabicName.replaceAll(_marks, '').trim();
  if (clean == 'الله') return ebced(clean);
  if (!clean.contains(' ') && clean.startsWith('ال')) return ebced(clean.substring(2));
  return ebced(clean);
}
