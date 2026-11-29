import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../services/audio_service.dart';
import '../dream/dream_screen.dart';
import '../feelings/feelings_screen.dart';
import '../home/home_screen.dart';
import '../ilmihal/ilmihal_screen.dart';
import '../prayer/ezan_widgets.dart';
import '../quran/audio_bar.dart';
import '../quran/quran_home_screen.dart';
import '../zikir/zikir_home_screen.dart';

/// Kök ekran: telefonlarda alt gezinme çubuğu, tablet ve masaüstünde yan menü.
class RootShell extends StatefulWidget {
  const RootShell({super.key});

  static RootShellState? of(BuildContext context) => context.findAncestorStateOfType<RootShellState>();

  @override
  State<RootShell> createState() => RootShellState();
}

class RootShellState extends State<RootShell> {
  int _index = 0;

  static const _destinations = [
    (Icons.home_outlined, Icons.home, 'Ana Sayfa'),
    (Icons.menu_book_outlined, Icons.menu_book, 'Kur\'an'),
    (Icons.mosque_outlined, Icons.mosque, 'İlmihal'),
    (Icons.nightlight_outlined, Icons.nightlight, 'Rüya'),
    (Icons.favorite_border, Icons.favorite, 'Hâlim'),
    (Icons.radio_button_unchecked, Icons.radio_button_checked, 'Zikir'),
  ];

  final _pages = const [
    HomeScreen(),
    QuranHomeScreen(),
    IlmihalScreen(),
    DreamScreen(),
    FeelingsScreen(),
    ZikirHomeScreen(),
  ];

  void goTo(int index) => setState(() => _index = index);

  @override
  Widget build(BuildContext context) {
    final wide = MediaQuery.sizeOf(context).width >= 900;
    final audio = context.watch<AudioController>();
    final body = IndexedStack(index: _index, children: _pages);

    if (wide) {
      return Scaffold(
        body: Row(
          children: [
            NavigationRail(
              extended: MediaQuery.sizeOf(context).width >= 1200,
              selectedIndex: _index,
              onDestinationSelected: goTo,
              labelType: MediaQuery.sizeOf(context).width >= 1200
                  ? NavigationRailLabelType.none
                  : NavigationRailLabelType.all,
              leading: Padding(
                padding: const EdgeInsets.symmetric(vertical: 16),
                child: Text(
                  'الْقُرْآن',
                  textDirection: TextDirection.rtl,
                  style: TextStyle(fontFamily: 'Amiri', fontSize: 26, color: context.kc.gold),
                ),
              ),
              destinations: [
                for (final d in _destinations)
                  NavigationRailDestination(
                    icon: Icon(d.$1),
                    selectedIcon: Icon(d.$2),
                    label: Text(d.$3),
                  ),
              ],
            ),
            const VerticalDivider(width: 1),
            Expanded(
              child: Column(
                children: [
                  Expanded(child: body),
                  const EzanBar(),
                  if (audio.isActive) const NowPlayingBar(),
                ],
              ),
            ),
          ],
        ),
      );
    }

    return Scaffold(
      body: body,
      bottomNavigationBar: Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          const EzanBar(),
          if (audio.isActive) const NowPlayingBar(),
          NavigationBar(
            selectedIndex: _index,
            onDestinationSelected: goTo,
            labelBehavior: NavigationDestinationLabelBehavior.alwaysShow,
            destinations: [
              for (final d in _destinations)
                NavigationDestination(icon: Icon(d.$1), selectedIcon: Icon(d.$2), label: d.$3),
            ],
          ),
        ],
      ),
    );
  }
}
