import 'dart:convert';

import 'package:http/http.dart' as http;

import '../core/settings.dart';

/// Diyanet İşleri Başkanlığı Açık Kaynak Kur'an API'si (isteğe bağlı).
///
/// Ücretsiz erişim anahtarı https://acikkaynakkuran-dev.diyanet.gov.tr
/// adresinden GitHub hesabıyla alınır ve Ayarlar > Diyanet bölümüne girilir.
/// Anahtar girildiğinde okuyucuda Diyanet'in güncel resmî meali ve sûre
/// tanıtımları (MealInfo) da gösterilir.
class DiyanetApi {
  DiyanetApi(this._settings, {http.Client? client}) : _client = client ?? http.Client();

  final AppSettings _settings;
  final http.Client _client;

  static const List<String> _bases = [
    'https://acikkaynakkuran-dev.diyanet.gov.tr/api/v1',
    'https://api.diyanet.gov.tr/api/v1',
  ];

  List<Map<String, dynamic>>? _chapters;
  final Map<int, List<String>> _meals = {};
  String? _workingBase;

  bool get isConfigured => (_settings.diyanetToken ?? '').isNotEmpty;

  Future<dynamic> _get(String path) async {
    final token = _settings.diyanetToken;
    if (token == null || token.isEmpty) throw StateError('Diyanet API anahtarı yok');
    Object? lastError;
    for (final base in [?_workingBase, ..._bases.where((b) => b != _workingBase)]) {
      try {
        final res = await _client.get(
          Uri.parse('$base$path'),
          headers: {'Authorization': 'Bearer $token', 'Content-Type': 'application/json'},
        ).timeout(const Duration(seconds: 20));
        if (res.statusCode == 200) {
          _workingBase = base;
          return jsonDecode(utf8.decode(res.bodyBytes));
        }
        lastError = 'HTTP ${res.statusCode}';
      } catch (e) {
        lastError = e;
      }
    }
    throw Exception('Diyanet API\'ye ulaşılamadı: $lastError');
  }

  static String _stripHtml(String s) => s
      .replaceAll(RegExp(r'<br\s*/?>', caseSensitive: false), '\n')
      .replaceAll(RegExp(r'</p>', caseSensitive: false), '\n\n')
      .replaceAll(RegExp(r'<[^>]*>'), '')
      .replaceAll('&nbsp;', ' ')
      .replaceAll('&quot;', '"')
      .replaceAll('&#39;', "'")
      .replaceAll('&amp;', '&')
      .replaceAll(RegExp(r'\n{3,}'), '\n\n')
      .trim();

  /// Diyanet'in resmî sûre tanıtımı (MealInfo).
  Future<String?> surahInfo(int surah) async {
    _chapters ??= ((await _get('/chapters'))['data'] as List).cast<Map<String, dynamic>>();
    for (final c in _chapters!) {
      if (c['SureId'] == surah) {
        final info = c['MealInfo'] as String?;
        return info == null ? null : _stripHtml(info);
      }
    }
    return null;
  }

  /// Diyanet'in güncel resmî meali (ayet sırasıyla).
  Future<List<String>> surahMeal(int surah) async {
    final cached = _meals[surah];
    if (cached != null) return cached;
    final data = ((await _get('/chapters/$surah'))['data'] as List).cast<Map<String, dynamic>>();
    final byAyah = <int, String>{};
    for (final v in data) {
      final n = v['verse_id_in_surah'] as int;
      final text = ((v['translation'] as Map?)?['text'] as String?) ?? '';
      byAyah.putIfAbsent(n, () => _stripHtml(text));
    }
    final keys = byAyah.keys.toList()..sort();
    final list = [for (final k in keys) byAyah[k]!];
    _meals[surah] = list;
    return list;
  }
}
