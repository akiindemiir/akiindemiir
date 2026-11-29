import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import 'core/app_themes.dart';
import 'core/settings.dart';
import 'core/user_data.dart';
import 'data/content_repository.dart';
import 'data/quran_repository.dart';
import 'features/prayer/ezan_widgets.dart';
import 'features/shell/root_shell.dart';
import 'services/ai_service.dart';
import 'services/audio_service.dart';
import 'services/diyanet_api.dart';
import 'services/ezan_service.dart';
import 'services/tts_service.dart';

/// Bildirimden gelen yönlendirmeler için kök gezgin.
final GlobalKey<NavigatorState> rootNavigatorKey = GlobalKey<NavigatorState>();

class TheKuranApp extends StatelessWidget {
  const TheKuranApp({
    super.key,
    required this.settings,
    required this.userData,
    required this.quran,
    required this.content,
  });

  final AppSettings settings;
  final UserData userData;
  final QuranRepository quran;
  final ContentRepository content;

  @override
  Widget build(BuildContext context) {
    return MultiProvider(
      providers: [
        ChangeNotifierProvider.value(value: settings),
        ChangeNotifierProvider.value(value: userData),
        Provider.value(value: quran),
        Provider.value(value: content),
        Provider(create: (_) => AiService(settings)),
        Provider(create: (_) => DiyanetApi(settings)),
        ChangeNotifierProvider(create: (_) {
          final audio = AudioController(quran);
          audio.setReciter(reciterById(settings.reciterId));
          return audio;
        }),
        ChangeNotifierProvider(create: (_) => TtsService()),
        ChangeNotifierProvider(
          lazy: false,
          create: (ctx) {
            final ezan = EzanService(settings, content, beforePlay: () {
              final audio = ctx.read<AudioController>();
              if (audio.isPlaying) audio.pause();
            });
            ezan.onNotificationTap =
                (vakit) => rootNavigatorKey.currentState?.push(EzanDuaScreen.route(vakit: vakit));
            ezan.init();
            return ezan;
          },
        ),
      ],
      child: Consumer<AppSettings>(
        builder: (context, s, _) {
          final spec = themeById(s.themeId);
          final light = buildTheme(spec);
          final dark = buildTheme(spec, forceDark: true);
          final mode = spec.dark
              ? ThemeMode.light // koyu temalar kendi renkleriyle gelir
              : switch (s.darkMode) {
                  null => ThemeMode.system,
                  true => ThemeMode.dark,
                  false => ThemeMode.light,
                };
          return MaterialApp(
            navigatorKey: rootNavigatorKey,
            title: 'The Kur\'an',
            debugShowCheckedModeBanner: false,
            theme: light,
            darkTheme: dark,
            themeMode: mode,
            locale: const Locale('tr', 'TR'),
            supportedLocales: const [Locale('tr', 'TR'), Locale('en')],
            localizationsDelegates: GlobalMaterialLocalizations.delegates,
            builder: (context, child) {
              final mq = MediaQuery.of(context);
              // Kullanıcının yazı boyutu ayarını tüm arayüze yansıt.
              final scale = (s.textSize / 16).clamp(0.8, 1.6);
              return MediaQuery(
                data: mq.copyWith(textScaler: TextScaler.linear(scale * mq.textScaler.scale(1))),
                child: child!,
              );
            },
            home: const RootShell(),
          );
        },
      ),
    );
  }
}
