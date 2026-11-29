import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';

/// Yapay zekâ özelliklerinin çalışma şekli.
enum AiMode {
  /// Uygulamanın kendi sunucusu (önerilen): API anahtarı sunucuda saklanır.
  server,

  /// Kullanıcının kendi Anthropic API anahtarı (kişisel kullanım).
  ownKey,

  /// Yapay zekâ kapalı; yalnızca çevrimdışı içerik kullanılır.
  off,
}

enum ArabicFont {
  hafs('Hafs', 'Medine Mushafı (KFGQPC Hafs)'),
  amiri('AmiriQuran', 'Amiri Kur\'an'),
  scheherazade('Scheherazade', 'Şehrazat (Nesih)');

  const ArabicFont(this.family, this.label);
  final String family;
  final String label;
}

/// Kullanıcı tercihleri. Değişiklikler anında kaydedilir.
class AppSettings extends ChangeNotifier {
  AppSettings(this._prefs, {FlutterSecureStorage? secure})
      : _secure = secure ?? const FlutterSecureStorage();

  final SharedPreferencesWithCache _prefs;
  final FlutterSecureStorage _secure;

  static const _kTheme = 'theme';
  static const _kDark = 'dark_mode';
  static const _kArabicFont = 'arabic_font';
  static const _kArabicSize = 'arabic_size';
  static const _kTextSize = 'text_size';
  static const _kShowArabic = 'show_arabic';
  static const _kShowOkunus = 'show_okunus';
  static const _kShowMeal = 'show_meal';
  static const _kMeal = 'meal';
  static const _kReciter = 'reciter';
  static const _kAutoScroll = 'auto_scroll';
  static const _kPlayMeal = 'play_meal_after';
  static const _kAiMode = 'ai_mode';
  static const _kServerUrl = 'ai_server_url';
  static const _kCity = 'city';
  static const _kKeepAwake = 'keep_awake';
  static const _kHaptics = 'haptics';
  static const _kOnboarded = 'onboarded';
  static const _kEzan = 'ezan_on';
  static const _kEzanVakit = 'ezan_vakitler';
  static const _kEzanSes = 'ezan_ses';
  static const _kApiKeySecure = 'anthropic_api_key';
  static const _kDiyanetTokenSecure = 'diyanet_token';

  /// Derleme sırasında `--dart-define=AI_SERVER_URL=https://...` ile verilebilir.
  static const defaultServerUrl = String.fromEnvironment('AI_SERVER_URL');

  static const Set<String> allKeys = {
    _kTheme, _kDark, _kArabicFont, _kArabicSize, _kTextSize, _kShowArabic,
    _kShowOkunus, _kShowMeal, _kMeal, _kReciter, _kAutoScroll, _kPlayMeal,
    _kAiMode, _kServerUrl, _kCity, _kKeepAwake, _kHaptics, _kOnboarded,
    _kEzan, _kEzanVakit, _kEzanSes,
    '$_kSecretPrefix$_kApiKeySecure', '$_kSecretPrefix$_kDiyanetTokenSecure',
  };

  static const _kSecretPrefix = 'secret_';

  /// Linux'ta sistem anahtar zinciri (Secret Service) her kurulumda bulunmaz
  /// ve güvenli depo eklentisi bu durumda uygulamayı yerel bir hatayla
  /// kapatır; bu yüzden Linux'ta anahtarlar uygulama ayarlarında tutulur.
  /// Diğer platformlarda Keychain / Keystore / DPAPI kullanılır.
  static bool get secureStorageAvailable =>
      kIsWeb || defaultTargetPlatform != TargetPlatform.linux;

  Future<String?> _readSecret(String key) async =>
      secureStorageAvailable ? _secure.read(key: key) : _prefs.getString('$_kSecretPrefix$key');

  Future<void> _writeSecret(String key, String? value) async {
    if (!secureStorageAvailable) {
      value == null
          ? await _prefs.remove('$_kSecretPrefix$key')
          : await _prefs.setString('$_kSecretPrefix$key', value);
    } else if (value == null) {
      await _secure.delete(key: key);
    } else {
      await _secure.write(key: key, value: value);
    }
  }

  String? _apiKey;
  String? _diyanetToken;

  /// Güvenli depodaki anahtarları belleğe alır.
  Future<void> loadSecrets() async {
    try {
      _apiKey = await _readSecret(_kApiKeySecure);
      _diyanetToken = await _readSecret(_kDiyanetTokenSecure);
    } catch (e) {
      debugPrint('Güvenli depo okunamadı: $e');
    }
  }

  void _set(String key, Object value) {
    switch (value) {
      case final bool v:
        _prefs.setBool(key, v);
      case final int v:
        _prefs.setInt(key, v);
      case final double v:
        _prefs.setDouble(key, v);
      case final String v:
        _prefs.setString(key, v);
    }
    notifyListeners();
  }

  // ---- Görünüm ----
  String get themeId => _prefs.getString(_kTheme) ?? 'osmanli';
  set themeId(String v) => _set(_kTheme, v);

  /// null: sistem ayarını izle
  bool? get darkMode {
    final v = _prefs.getString(_kDark);
    return v == null || v == 'system' ? null : v == 'dark';
  }

  set darkMode(bool? v) => _set(_kDark, v == null ? 'system' : (v ? 'dark' : 'light'));

  ArabicFont get arabicFont {
    final v = _prefs.getString(_kArabicFont);
    return ArabicFont.values.firstWhere((f) => f.name == v, orElse: () => ArabicFont.hafs);
  }

  set arabicFont(ArabicFont v) => _set(_kArabicFont, v.name);

  double get arabicSize => _prefs.getDouble(_kArabicSize) ?? 28;
  set arabicSize(double v) => _set(_kArabicSize, v.clamp(18, 56).toDouble());

  double get textSize => _prefs.getDouble(_kTextSize) ?? 16;
  set textSize(double v) => _set(_kTextSize, v.clamp(12, 28).toDouble());

  // ---- Okuma ----
  bool get showArabic => _prefs.getBool(_kShowArabic) ?? true;
  set showArabic(bool v) => _set(_kShowArabic, v);

  bool get showOkunus => _prefs.getBool(_kShowOkunus) ?? true;
  set showOkunus(bool v) => _set(_kShowOkunus, v);

  bool get showMeal => _prefs.getBool(_kShowMeal) ?? true;
  set showMeal(bool v) => _set(_kShowMeal, v);

  String get mealId => _prefs.getString(_kMeal) ?? 'diyanet';
  set mealId(String v) => _set(_kMeal, v);

  bool get keepAwake => _prefs.getBool(_kKeepAwake) ?? true;
  set keepAwake(bool v) => _set(_kKeepAwake, v);

  // ---- Ses ----
  String get reciterId => _prefs.getString(_kReciter) ?? 'diyanet_osman_sahin';
  set reciterId(String v) => _set(_kReciter, v);

  bool get autoScroll => _prefs.getBool(_kAutoScroll) ?? true;
  set autoScroll(bool v) => _set(_kAutoScroll, v);

  /// Her ayetten sonra Diyanet'in sesli Türkçe mealini de çal.
  bool get playMealAfter => _prefs.getBool(_kPlayMeal) ?? false;
  set playMealAfter(bool v) => _set(_kPlayMeal, v);

  // ---- Zikir ----
  bool get haptics => _prefs.getBool(_kHaptics) ?? true;
  set haptics(bool v) => _set(_kHaptics, v);

  // ---- Namaz vakitleri ----
  String? get cityId => _prefs.getString(_kCity);
  set cityId(String? v) {
    if (v == null) {
      _prefs.remove(_kCity);
      notifyListeners();
    } else {
      _set(_kCity, v);
    }
  }

  // ---- Ezan ----
  /// Vakit girince ezan okunsun mu?
  bool get ezanEnabled => _prefs.getBool(_kEzan) ?? false;
  set ezanEnabled(bool v) => _set(_kEzan, v);

  static const ezanVakitIds = ['imsak', 'ogle', 'ikindi', 'aksam', 'yatsi'];

  /// Ezan okunacak vakitler ([ezanVakitIds] alt kümesi).
  Set<String> get ezanVakitler {
    final v = _prefs.getString(_kEzanVakit);
    if (v == null) return ezanVakitIds.toSet();
    return v.split(',').where(ezanVakitIds.contains).toSet();
  }

  set ezanVakitler(Set<String> v) => _set(_kEzanVakit, ezanVakitIds.where(v.contains).join(','));

  /// true: tam ezan sesi, false: yalnızca kısa bildirim sesi.
  bool get ezanFullSound => _prefs.getString(_kEzanSes) != 'bildirim';
  set ezanFullSound(bool v) => _set(_kEzanSes, v ? 'ezan' : 'bildirim');

  // ---- Yapay zekâ ----
  AiMode get aiMode {
    final v = _prefs.getString(_kAiMode);
    if (v == null) {
      return serverUrl.isNotEmpty ? AiMode.server : AiMode.ownKey;
    }
    return AiMode.values.firstWhere((m) => m.name == v, orElse: () => AiMode.server);
  }

  set aiMode(AiMode v) => _set(_kAiMode, v.name);

  String get serverUrl => _prefs.getString(_kServerUrl) ?? defaultServerUrl;
  set serverUrl(String v) => _set(_kServerUrl, v.trim().replaceAll(RegExp(r'/+$'), ''));

  String? get apiKey => _apiKey;
  Future<void> setApiKey(String? v) async {
    _apiKey = (v == null || v.trim().isEmpty) ? null : v.trim();
    try {
      await _writeSecret(_kApiKeySecure, _apiKey);
    } catch (e) {
      debugPrint('Anahtar kaydedilemedi: $e');
    }
    notifyListeners();
  }

  /// Diyanet Açık Kaynak Kur'an API erişim anahtarı (isteğe bağlı).
  String? get diyanetToken => _diyanetToken;
  Future<void> setDiyanetToken(String? v) async {
    _diyanetToken = (v == null || v.trim().isEmpty) ? null : v.trim();
    try {
      await _writeSecret(_kDiyanetTokenSecure, _diyanetToken);
    } catch (e) {
      debugPrint('Diyanet anahtarı kaydedilemedi: $e');
    }
    notifyListeners();
  }

  bool _hostAi = false;

  /// Uygulama claude.ai'de yayınlanmış bir sayfa içinde açıldıysa ve sayfanın
  /// Claude'u kullanılabiliyorsa true olur (bkz. `HostClaude`).
  bool get hostAiAvailable => _hostAi;
  set hostAiAvailable(bool v) {
    if (_hostAi == v) return;
    _hostAi = v;
    notifyListeners();
  }

  bool get aiConfigured => switch (aiMode) {
        AiMode.off => false,
        _ when _hostAi => true,
        AiMode.server => serverUrl.isNotEmpty,
        AiMode.ownKey => (_apiKey ?? '').isNotEmpty,
      };

  bool get onboarded => _prefs.getBool(_kOnboarded) ?? false;
  set onboarded(bool v) => _set(_kOnboarded, v);
}
