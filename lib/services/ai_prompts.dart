import 'dart:convert';

import 'package:flutter/services.dart' show AssetBundle, rootBundle;

/// Yapay zekâ görevlerinin sistem talimatları ve çıktı şemaları.
///
/// Talimatlar `assets/ai/prompts.json` dosyasında tek bir kaynak olarak tutulur;
/// aynı dosya `server/` klasöründeki ara sunucu tarafından da okunur. Böylece
/// "Sunucu" ve "Kendi anahtarım" modları birebir aynı talimatlarla çalışır.
class AiPrompts {
  const AiPrompts({
    required this.model,
    required this.effort,
    required this.system,
    required this.schemas,
  });

  factory AiPrompts.fromJson(Map<String, dynamic> j) {
    final common = j['common'] as String;
    final system = (j['system'] as Map<String, dynamic>)
        .map((k, v) => MapEntry(k, (v as String).replaceAll('{common}', common)));
    return AiPrompts(
      model: j['model'] as String,
      effort: j['effort'] as String? ?? 'medium',
      system: system,
      schemas: (j['schemas'] as Map<String, dynamic>).cast<String, Map<String, dynamic>>(),
    );
  }

  static const assetPath = 'assets/ai/prompts.json';
  static AiPrompts? _cached;

  static Future<AiPrompts> load([AssetBundle? bundle]) async {
    final cached = _cached;
    if (cached != null) return cached;
    final raw = jsonDecode(await (bundle ?? rootBundle).loadString(assetPath)) as Map<String, dynamic>;
    return _cached = AiPrompts.fromJson(raw);
  }

  /// Kullanılan model (Claude Opus 5.5).
  final String model;
  final String effort;

  /// Görev adı (ruya, ayet, hal, zikir) → sistem talimatı
  final Map<String, String> system;

  /// Yapılandırılmış çıktı isteyen görevlerin JSON şemaları
  final Map<String, Map<String, dynamic>> schemas;
}

/// Kullanıcı arayüzünde gösterilen model adı.
const String aiModel = 'claude-opus-5-5';
