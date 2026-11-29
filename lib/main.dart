import 'package:flutter/foundation.dart';
import 'package:material_ui/material_ui.dart';
import 'package:shared_preferences/shared_preferences.dart';

import 'app.dart';
import 'core/settings.dart';
import 'core/user_data.dart';
import 'data/content_repository.dart';
import 'data/quran_repository.dart';
import 'services/host_claude.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();

  final prefs = await SharedPreferencesWithCache.create(
    cacheOptions: SharedPreferencesWithCacheOptions(
      allowList: {...AppSettings.allKeys, ...UserData.allKeys},
    ),
  );
  final settings = AppSettings(prefs);
  await settings.loadSecrets();
  // claude.ai'de yayınlanmış sayfada açıldıysa sayfanın Claude'unu kullan.
  HostClaude.instance.ready.then((_) => settings.hostAiAvailable = HostClaude.instance.available);
  final userData = UserData(prefs);

  final quran = QuranRepository();
  await quran.init();
  final content = ContentRepository();

  if (kDebugMode) {
    debugPrint('The Kur\'an: ${quran.surahs.length} sûre yüklendi.');
  }

  runApp(TheKuranApp(
    settings: settings,
    userData: userData,
    quran: quran,
    content: content,
  ));
}
