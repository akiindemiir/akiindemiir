import 'package:material_ui/material_ui.dart';

/// Temaların başlıklarında kullanılan geleneksel süsleme motifi.
enum OrnamentStyle {
  /// Selçuklu sekiz köşeli yıldız örgüsü
  seljukStar,

  /// Osmanlı lâle motifi
  tulip,

  /// İznik çinisi rozet (gül) motifi
  iznik,

  /// Altı köşeli yıldızlı girih örgüsü
  girih,

  /// Üç benek ve iki dalga: çintemani (Orta Asya – Osmanlı)
  cintemani,
}

/// Türk-İslam sanatından ilham alan bir tema tanımı.
class ThemeSpec {
  const ThemeSpec({
    required this.id,
    required this.name,
    required this.subtitle,
    required this.story,
    required this.primary,
    required this.secondary,
    required this.tertiary,
    required this.background,
    required this.surface,
    required this.ornament,
    this.dark = false,
  });

  final String id;
  final String name;
  final String subtitle;

  /// Temanın ilham aldığı sanat/dönem hakkında kısa bilgi
  final String story;
  final Color primary;
  final Color secondary;
  final Color tertiary;
  final Color background;
  final Color surface;
  final OrnamentStyle ornament;

  /// Tema kendiliğinden koyu mu (gece temaları)
  final bool dark;
}

const List<ThemeSpec> appThemes = [
  ThemeSpec(
    id: 'osmanli',
    name: 'Osmanlı Sarayı',
    subtitle: 'Bordo, altın ve parşömen',
    story:
        'Topkapı Sarayı\'nın kadife bordoları, tezhip sanatının varak altınları ve '
        'el yazması mushafların parşömen sayfalarından ilham alır. Başlıklarda Osmanlı '
        'sanatının sembolü lâle motifi yer alır; "lâle" kelimesi ebced hesabında '
        '"Allah" lafzıyla aynı değeri taşıdığı için çok sevilmiştir.',
    primary: Color(0xFF7A1F2B),
    secondary: Color(0xFFC29B3A),
    tertiary: Color(0xFF2F5D50),
    background: Color(0xFFFBF5E9),
    surface: Color(0xFFFFFCF5),
    ornament: OrnamentStyle.tulip,
  ),
  ThemeSpec(
    id: 'selcuklu',
    name: 'Selçuklu Yıldızı',
    subtitle: 'Turkuaz, kerpiç ve taş',
    story:
        'Konya Karatay Medresesi\'nin turkuaz çinileri, Divriği Ulu Camii\'nin taş '
        'işçiliği ve kervansarayların kerpiç renklerinden ilham alır. Başlıklardaki '
        'sekiz köşeli Selçuklu yıldızı, Anadolu Selçuklu mimarisinin en tanınmış motifidir.',
    primary: Color(0xFF17625F),
    secondary: Color(0xFF9A6233),
    tertiary: Color(0xFF3B4A6B),
    background: Color(0xFFF4EFE6),
    surface: Color(0xFFFFFBF4),
    ornament: OrnamentStyle.seljukStar,
  ),
  ThemeSpec(
    id: 'iznik',
    name: 'İznik Çinisi',
    subtitle: 'Kobalt, turkuaz ve mercan',
    story:
        '16. yüzyıl İznik çinilerinin kobalt mavisi, turkuazı ve meşhur mercan kırmızısı. '
        'Sultanahmet ve Rüstem Paşa camilerini süsleyen bu çiniler, Türk seramik '
        'sanatının zirvesi kabul edilir.',
    primary: Color(0xFF1E3A8A),
    secondary: Color(0xFF0E8C96),
    tertiary: Color(0xFFC0392B),
    background: Color(0xFFF5F8FC),
    surface: Color(0xFFFFFFFF),
    ornament: OrnamentStyle.iznik,
  ),
  ThemeSpec(
    id: 'yesilkubbe',
    name: 'Yeşil Kubbe',
    subtitle: 'Ravza yeşili ve altın',
    story:
        'Mescid-i Nebevî\'deki Yeşil Kubbe (Kubbe-i Hadrâ) ve Osmanlı\'nın Haremeyn\'e '
        'gösterdiği hürmetten ilham alır. Kubbeyi bugünkü yeşil rengine 1837\'de Sultan '
        'II. Mahmud boyatmıştır.',
    primary: Color(0xFF0F5132),
    secondary: Color(0xFFC8A548),
    tertiary: Color(0xFF5B3A1E),
    background: Color(0xFFF2F6F1),
    surface: Color(0xFFFCFFFB),
    ornament: OrnamentStyle.girih,
  ),
  ThemeSpec(
    id: 'yesevi',
    name: 'Yesevî Türkistan',
    subtitle: 'Gök mavisi ve çintemani',
    story:
        'Türkistan\'daki Hoca Ahmed Yesevî Türbesi\'nin gök mavisi kubbesi ve Orta Asya\'dan '
        'Anadolu\'ya taşınan çintemani motifi (üç benek ve iki dalga). Türklerin İslâm ile '
        'buluştuğu coğrafyanın renkleri.',
    primary: Color(0xFF24527A),
    secondary: Color(0xFFD39B32),
    tertiary: Color(0xFF8C2F39),
    background: Color(0xFFF1F5F9),
    surface: Color(0xFFFFFFFF),
    ornament: OrnamentStyle.cintemani,
  ),
  ThemeSpec(
    id: 'lale',
    name: 'Lâle Devri',
    subtitle: 'Gül kurusu ve fildişi',
    story:
        '18. yüzyıl başlarında İstanbul\'da sanatın, hat ve tezhibin, bahçe kültürünün '
        'parladığı Lâle Devri. Minyatürlerin gül kurusu ve fildişi tonları.',
    primary: Color(0xFF8E2F55),
    secondary: Color(0xFFC49A6C),
    tertiary: Color(0xFF3E6B48),
    background: Color(0xFFFCF5F6),
    surface: Color(0xFFFFFBFC),
    ornament: OrnamentStyle.tulip,
  ),
  ThemeSpec(
    id: 'ahlat',
    name: 'Ahlat Taşı',
    subtitle: 'Volkan taşı ve kiremit',
    story:
        'Ahlat Selçuklu Meydan Mezarlığı\'nın işlemeli kırmızımsı taşları ve Doğu Anadolu\'nun '
        'sert, vakur dokusu. Malazgirt\'ten bu yana Anadolu\'nun kapısı.',
    primary: Color(0xFF5A4636),
    secondary: Color(0xFFA9532F),
    tertiary: Color(0xFF2E5266),
    background: Color(0xFFF2EEE9),
    surface: Color(0xFFFBF9F6),
    ornament: OrnamentStyle.seljukStar,
  ),
  ThemeSpec(
    id: 'seher',
    name: 'Seher Vakti',
    subtitle: 'Gece mavisi ve kandil ışığı',
    story:
        'Teheccüd ve seher vaktinin sükûneti; gece mavisi üzerinde kandil ışığı. Gece '
        'okumaları için gözü yormayan koyu tema.',
    primary: Color(0xFFD9B44A),
    secondary: Color(0xFF7FB3D5),
    tertiary: Color(0xFFE57373),
    background: Color(0xFF0D1726),
    surface: Color(0xFF15233A),
    ornament: OrnamentStyle.girih,
    dark: true,
  ),
  ThemeSpec(
    id: 'kabe',
    name: 'Kâbe Örtüsü',
    subtitle: 'Siyah ve sırma altın',
    story:
        'Kâbe örtüsünün (Kisve) siyahı ve üzerindeki sırma işlemeli altın kuşak. Osmanlı '
        'döneminde surre alaylarıyla her yıl İstanbul\'dan gönderilen hediyelerin hatırası.',
    primary: Color(0xFFCFAE57),
    secondary: Color(0xFFB08D3C),
    tertiary: Color(0xFF6FA287),
    background: Color(0xFF0F0F0F),
    surface: Color(0xFF1B1B1B),
    ornament: OrnamentStyle.cintemani,
    dark: true,
  ),
];

ThemeSpec themeById(String id) =>
    appThemes.firstWhere((t) => t.id == id, orElse: () => appThemes.first);

/// Temaya özel ek renkler (ThemeExtension).
@immutable
class KuranColors extends ThemeExtension<KuranColors> {
  const KuranColors({
    required this.gold,
    required this.headerStart,
    required this.headerEnd,
    required this.onHeader,
    required this.arabicText,
    required this.ayahHighlight,
    required this.cardBorder,
    required this.ornament,
  });

  final Color gold;
  final Color headerStart;
  final Color headerEnd;
  final Color onHeader;
  final Color arabicText;
  final Color ayahHighlight;
  final Color cardBorder;
  final OrnamentStyle ornament;

  @override
  KuranColors copyWith({
    Color? gold,
    Color? headerStart,
    Color? headerEnd,
    Color? onHeader,
    Color? arabicText,
    Color? ayahHighlight,
    Color? cardBorder,
    OrnamentStyle? ornament,
  }) =>
      KuranColors(
        gold: gold ?? this.gold,
        headerStart: headerStart ?? this.headerStart,
        headerEnd: headerEnd ?? this.headerEnd,
        onHeader: onHeader ?? this.onHeader,
        arabicText: arabicText ?? this.arabicText,
        ayahHighlight: ayahHighlight ?? this.ayahHighlight,
        cardBorder: cardBorder ?? this.cardBorder,
        ornament: ornament ?? this.ornament,
      );

  @override
  KuranColors lerp(ThemeExtension<KuranColors>? other, double t) {
    if (other is! KuranColors) return this;
    return KuranColors(
      gold: Color.lerp(gold, other.gold, t)!,
      headerStart: Color.lerp(headerStart, other.headerStart, t)!,
      headerEnd: Color.lerp(headerEnd, other.headerEnd, t)!,
      onHeader: Color.lerp(onHeader, other.onHeader, t)!,
      arabicText: Color.lerp(arabicText, other.arabicText, t)!,
      ayahHighlight: Color.lerp(ayahHighlight, other.ayahHighlight, t)!,
      cardBorder: Color.lerp(cardBorder, other.cardBorder, t)!,
      ornament: t < 0.5 ? ornament : other.ornament,
    );
  }
}

extension KuranThemeX on BuildContext {
  KuranColors get kc => Theme.of(this).extension<KuranColors>()!;
  ColorScheme get cs => Theme.of(this).colorScheme;
  TextTheme get tt => Theme.of(this).textTheme;
}

Color _darken(Color c, double amount) {
  final hsl = HSLColor.fromColor(c);
  return hsl.withLightness((hsl.lightness - amount).clamp(0.0, 1.0)).toColor();
}

/// Tema tanımından Material 3 tema üretir. [forceDark] verilirse açık temalar
/// için otomatik bir koyu varyant oluşturulur.
ThemeData buildTheme(ThemeSpec spec, {bool forceDark = false}) {
  final dark = spec.dark || forceDark;
  final Color primary;
  final Color background;
  final Color surface;
  if (dark && !spec.dark) {
    // Açık temanın gece varyantı: zemin koyulaşır, vurgu renkleri aydınlanır.
    final hsl = HSLColor.fromColor(spec.primary);
    primary = hsl.withLightness(0.68).withSaturation((hsl.saturation * 0.85).clamp(0, 1)).toColor();
    background = Color.alphaBlend(spec.primary.withValues(alpha: 0.10), const Color(0xFF111315));
    surface = Color.alphaBlend(spec.primary.withValues(alpha: 0.14), const Color(0xFF1A1C1F));
  } else {
    primary = spec.primary;
    background = spec.background;
    surface = spec.surface;
  }

  final base = ColorScheme.fromSeed(
    seedColor: spec.primary,
    brightness: dark ? Brightness.dark : Brightness.light,
  );
  final onPrimary = primary.computeLuminance() > 0.45 ? const Color(0xFF1A1A1A) : Colors.white;
  final scheme = base.copyWith(
    primary: primary,
    onPrimary: onPrimary,
    secondary: dark && !spec.dark
        ? HSLColor.fromColor(spec.secondary).withLightness(0.62).toColor()
        : spec.secondary,
    tertiary: spec.tertiary,
    surface: surface,
    surfaceContainerLowest: background,
    surfaceContainerLow: Color.alphaBlend(primary.withValues(alpha: 0.03), surface),
    surfaceContainer: Color.alphaBlend(primary.withValues(alpha: 0.06), surface),
    surfaceContainerHigh: Color.alphaBlend(primary.withValues(alpha: 0.09), surface),
    surfaceContainerHighest: Color.alphaBlend(primary.withValues(alpha: 0.12), surface),
  );

  final headerStart = spec.dark ? spec.surface : (dark ? _darken(spec.primary, 0.08) : spec.primary);
  final headerEnd = spec.dark
      ? Color.alphaBlend(spec.primary.withValues(alpha: 0.18), spec.background)
      : _darken(spec.primary, dark ? 0.16 : 0.12);
  final extension = KuranColors(
    gold: spec.dark ? spec.primary : (dark ? const Color(0xFFD8B65C) : spec.secondary),
    headerStart: headerStart,
    headerEnd: headerEnd,
    onHeader: spec.dark ? spec.primary : Colors.white,
    arabicText: dark ? const Color(0xFFF4EBD9) : const Color(0xFF1B1408),
    ayahHighlight: (dark ? spec.secondary : spec.secondary).withValues(alpha: dark ? 0.18 : 0.16),
    cardBorder: (spec.dark ? spec.primary : spec.secondary).withValues(alpha: dark ? 0.28 : 0.35),
    ornament: spec.ornament,
  );

  final theme = ThemeData(
    useMaterial3: true,
    fontFamily: 'NotoSans',
    colorScheme: scheme,
    brightness: dark ? Brightness.dark : Brightness.light,
    scaffoldBackgroundColor: background,
    extensions: [extension],
    appBarTheme: AppBarTheme(
      backgroundColor: headerStart,
      foregroundColor: extension.onHeader,
      elevation: 0,
      centerTitle: false,
      titleTextStyle: TextStyle(
        fontFamily: 'Playfair',
        fontSize: 21,
        fontWeight: FontWeight.w700,
        color: extension.onHeader,
      ),
    ),
    cardTheme: CardThemeData(
      color: surface,
      elevation: 0,
      margin: EdgeInsets.zero,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.circular(18),
        side: BorderSide(color: extension.cardBorder, width: 1),
      ),
    ),
    navigationBarTheme: NavigationBarThemeData(
      backgroundColor: surface,
      indicatorColor: primary.withValues(alpha: 0.16),
      labelTextStyle: WidgetStateProperty.resolveWith(
        (s) => TextStyle(
          fontSize: 12,
          fontWeight: s.contains(WidgetState.selected) ? FontWeight.w700 : FontWeight.w500,
        ),
      ),
    ),
    navigationRailTheme: NavigationRailThemeData(
      backgroundColor: surface,
      indicatorColor: primary.withValues(alpha: 0.16),
    ),
    chipTheme: ChipThemeData(
      side: BorderSide(color: extension.cardBorder),
      shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(12)),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: Color.alphaBlend(primary.withValues(alpha: 0.04), surface),
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: BorderSide(color: extension.cardBorder),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: BorderSide(color: extension.cardBorder),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(16),
        borderSide: BorderSide(color: primary, width: 1.6),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        padding: const EdgeInsets.symmetric(horizontal: 20, vertical: 14),
      ),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
        padding: const EdgeInsets.symmetric(horizontal: 18, vertical: 12),
      ),
    ),
    dividerTheme: DividerThemeData(color: extension.cardBorder.withValues(alpha: 0.6), space: 1),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: surface,
      showDragHandle: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
    ),
    snackBarTheme: const SnackBarThemeData(behavior: SnackBarBehavior.floating),
  );
  TextStyle? serif(TextStyle? t) => t?.copyWith(fontFamily: 'Playfair', fontWeight: FontWeight.w700);
  final tt = theme.textTheme;
  return theme.copyWith(
    textTheme: tt.copyWith(
      displaySmall: serif(tt.displaySmall),
      headlineLarge: serif(tt.headlineLarge),
      headlineMedium: serif(tt.headlineMedium),
      headlineSmall: serif(tt.headlineSmall),
      titleLarge: serif(tt.titleLarge),
    ),
  );
}
