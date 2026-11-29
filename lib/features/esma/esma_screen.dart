import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/ebced.dart';
import '../../core/turkish.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import '../zikir/zikirmatik_screen.dart';

/// Esmâü'l-Hüsnâ: Allah'ın 99 güzel ismi, anlamları ve zikirmatik.
class EsmaScreen extends StatefulWidget {
  const EsmaScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const EsmaScreen());

  @override
  State<EsmaScreen> createState() => _EsmaScreenState();
}

class _EsmaScreenState extends State<EsmaScreen> {
  late Future<List<EsmaName>> _future;
  String _q = '';

  @override
  void initState() {
    super.initState();
    _future = context.read<ContentRepository>().esma();
  }

  @override
  Widget build(BuildContext context) {
    final kc = context.kc;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Esmâü\'l-Hüsnâ'),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
      ),
      body: FutureBuilder<List<EsmaName>>(
        future: _future,
        builder: (context, snap) {
          if (!snap.hasData) return const LoadingView();
          final q = foldTr(_q);
          final list = snap.data!
              .where((e) => q.isEmpty || foldTr('${e.okunus} ${e.meaning} ${e.detail}').contains(q))
              .toList();
          return CustomScrollView(
            slivers: [
              SliverToBoxAdapter(
                child: ReadableWidth(
                  child: Padding(
                    padding: const EdgeInsets.all(12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(
                          '"En güzel isimler Allah\'ındır. O\'na o güzel isimlerle dua edin." (A\'râf 7:180)\n'
                          'Peygamberimiz (s.a.v.): "Allah\'ın doksan dokuz ismi vardır; kim onları sayar, anlar ve '
                          'gereğince yaşarsa cennete girer." (Buhârî, Tevhîd 12; Müslim, Zikir 5)',
                          style: TextStyle(height: 1.5, color: context.cs.onSurface.withValues(alpha: 0.8)),
                        ),
                        const SizedBox(height: 10),
                        TextField(
                          decoration: const InputDecoration(prefixIcon: Icon(Icons.search), hintText: 'İsim veya anlam ara', isDense: true),
                          onChanged: (v) => setState(() => _q = v),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
              SliverPadding(
                padding: const EdgeInsets.fromLTRB(12, 0, 12, 24),
                sliver: SliverGrid.builder(
                  gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
                    maxCrossAxisExtent: 200,
                    mainAxisExtent: 150,
                    mainAxisSpacing: 10,
                    crossAxisSpacing: 10,
                  ),
                  itemCount: list.length,
                  itemBuilder: (context, i) {
                    final e = list[i];
                    return Card(
                      child: InkWell(
                        borderRadius: BorderRadius.circular(18),
                        onTap: () => _show(context, e),
                        child: Padding(
                          padding: const EdgeInsets.all(10),
                          child: Column(
                            children: [
                              Align(
                                alignment: Alignment.topLeft,
                                child: Text('${e.number}', style: TextStyle(fontSize: 11, color: kc.gold, fontWeight: FontWeight.w700)),
                              ),
                              Expanded(
                                child: FittedBox(
                                  fit: BoxFit.scaleDown,
                                  child: Text(
                                    e.arabic,
                                    textDirection: TextDirection.rtl,
                                    style: TextStyle(fontFamily: 'Amiri', fontSize: 30, color: kc.arabicText),
                                  ),
                                ),
                              ),
                              Text(e.okunus, style: TextStyle(fontWeight: FontWeight.w700, color: context.cs.primary)),
                              Text(e.meaning, maxLines: 2, overflow: TextOverflow.ellipsis, textAlign: TextAlign.center, style: const TextStyle(fontSize: 12)),
                            ],
                          ),
                        ),
                      ),
                    );
                  },
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  void _show(BuildContext context, EsmaName e) {
    final count = esmaEbced(e.arabic);
    final yaName = e.number == 1 ? 'Yâ Allah' : 'Yâ ${e.okunus.replaceFirst(RegExp(r"^(el-|er-|es-|eş-|ed-|et-|ez-|en-|ez-)"), '')}';
    showModalBottomSheet<void>(
      context: context,
      useSafeArea: true,
      isScrollControlled: true,
      builder: (ctx) => Padding(
        padding: const EdgeInsets.fromLTRB(24, 0, 24, 24),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Text(
              e.arabic,
              textAlign: TextAlign.center,
              textDirection: TextDirection.rtl,
              style: TextStyle(fontFamily: 'Amiri', fontSize: 48, color: context.kc.gold),
            ),
            Text(e.okunus, textAlign: TextAlign.center, style: context.tt.headlineSmall?.copyWith(color: context.cs.primary)),
            const SizedBox(height: 6),
            Text(e.meaning, textAlign: TextAlign.center, style: const TextStyle(fontSize: 17, fontWeight: FontWeight.w600)),
            const SizedBox(height: 8),
            Text(e.detail, textAlign: TextAlign.center, style: const TextStyle(height: 1.5)),
            const SizedBox(height: 14),
            Text(
              'Ebced değeri: $count. Esmâ zikirlerinde ebced değeri kadar okumak Türk-İslâm geleneğinde yaygındır; '
              'ancak sünnette belirli bir sayı bildirilmemiştir.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12.5, color: context.cs.onSurface.withValues(alpha: 0.65)),
            ),
            const SizedBox(height: 14),
            Row(
              children: [
                Expanded(
                  child: OutlinedButton(
                    onPressed: () {
                      Navigator.pop(ctx);
                      Navigator.of(context).push(ZikirmatikScreen.route(ZikirTarget.custom(
                        id: 'esma:${e.number}',
                        title: yaName,
                        arabic: 'يَا ${e.arabic.replaceFirst(RegExp('^ال'), '')}',
                        okunus: yaName,
                        meaning: e.meaning,
                        count: 33,
                      )));
                    },
                    child: const Text('33 kez'),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: FilledButton(
                    onPressed: () {
                      Navigator.pop(ctx);
                      Navigator.of(context).push(ZikirmatikScreen.route(ZikirTarget.custom(
                        id: 'esma:${e.number}',
                        title: yaName,
                        arabic: e.number == 1 ? 'يَا اَللّٰهُ' : 'يَا ${e.arabic.replaceFirst(RegExp('^ال'), '')}',
                        okunus: yaName,
                        meaning: e.meaning,
                        count: count,
                        source: 'Ebced değeri ($count)',
                      )));
                    },
                    child: Text('Ebced: $count kez'),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}
