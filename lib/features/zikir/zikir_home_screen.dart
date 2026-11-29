import 'package:flutter/services.dart' show MaxLengthEnforcement;
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/turkish.dart';
import '../../core/user_data.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../services/ai_service.dart';
import '../../widgets/common.dart';
import '../../widgets/dua_card.dart';
import '../../widgets/ornaments.dart';
import 'zikir_intent_screen.dart';
import 'zikirmatik_screen.dart';

/// Zikir sekmesi: "Ne için zikir çekmek istiyorsun?" sorusuyla başlar,
/// uygun zikirleri ve adetlerini gösterir, zikirmatiğe geçirir.
class ZikirHomeScreen extends StatefulWidget {
  const ZikirHomeScreen({super.key});

  @override
  State<ZikirHomeScreen> createState() => _ZikirHomeScreenState();
}

class _ZikirHomeScreenState extends State<ZikirHomeScreen> {
  final _controller = TextEditingController();
  List<ZikirIntent> _intents = const [];
  List<Zikir> _zikirs = const [];
  List<ZikirIntent> _matches = const [];
  String _query = '';
  Future<Map<String, dynamic>>? _ai;

  @override
  void initState() {
    super.initState();
    final content = context.read<ContentRepository>();
    Future.wait([content.zikirIntents(), content.zikirs()]).then((r) {
      if (!mounted) return;
      setState(() {
        _intents = r[0] as List<ZikirIntent>;
        _zikirs = r[1] as List<Zikir>;
      });
    });
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  void _search() {
    final q = _controller.text.trim();
    if (q.isEmpty) return;
    FocusScope.of(context).unfocus();
    final ai = context.read<AiService>();
    setState(() {
      _query = q;
      _matches = ContentRepository.rankByKeywords(q, _intents, (i) => [...i.keywords, i.name]);
      _ai = ai.isConfigured ? ai.zikirAdvice(q) : null;
    });
  }

  @override
  Widget build(BuildContext context) {
    final user = context.watch<UserData>();
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            pinned: true,
            title: const Text('Zikir'),
            flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
            actions: [
              IconButton(
                tooltip: 'Zikir geçmişim',
                icon: const Icon(Icons.insights_outlined),
                onPressed: () => Navigator.of(context).push(ZikirHistoryScreen.route()),
              ),
            ],
          ),
          SliverToBoxAdapter(
            child: ReadableWidth(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    OrnateHeader(
                      title: 'Ne için zikir çekmek istersin?',
                      subtitle: 'Niyetini veya ihtiyacını yaz; sana Kur\'an ve Sünnet\'e dayanan zikirleri, kaç kez '
                          'çekileceğini ve kaynaklarını gösterelim. Ardından zikirmatikle sayabilirsin.',
                      arabic: 'أَلَا بِذِكْرِ اللّٰهِ',
                      bottom: Column(
                        children: [
                          TextField(
                            controller: _controller,
                            textInputAction: TextInputAction.search,
                            onSubmitted: (_) => _search(),
                            minLines: 1,
                            maxLines: 3,
                            maxLength: 400,
                            maxLengthEnforcement: MaxLengthEnforcement.enforced,
                            decoration: InputDecoration(
                              counterText: '',
                              hintText: 'Örn: Rızkım artsın, sınavım var, içim daralıyor, şifa…',
                              fillColor: context.cs.surface,
                              suffixIcon: IconButton(icon: const Icon(Icons.send), onPressed: _search),
                            ),
                          ),
                          const SizedBox(height: 10),
                          Row(
                            children: [
                              Expanded(
                                child: FilledButton.tonalIcon(
                                  onPressed: () => Navigator.of(context).push(ZikirmatikScreen.route(ZikirTarget.free)),
                                  icon: const Icon(Icons.touch_app),
                                  label: const Text('Serbest zikirmatik'),
                                ),
                              ),
                              const SizedBox(width: 8),
                              Expanded(
                                child: FilledButton.tonalIcon(
                                  onPressed: () {
                                    final i = _intents.where((e) => e.id == 'tesbihat').firstOrNull;
                                    if (i != null) Navigator.of(context).push(ZikirIntentScreen.route(i));
                                  },
                                  icon: const Icon(Icons.mosque_outlined),
                                  label: const Text('Namaz tesbihatı'),
                                ),
                              ),
                            ],
                          ),
                        ],
                      ),
                    ),
                    if (_query.isNotEmpty) ...[
                      const SizedBox(height: 16),
                      if (_ai != null) _AiZikirResult(future: _ai!, zikirs: _zikirs),
                      if (_matches.isNotEmpty) ...[
                        const OrnamentDivider(label: 'Hazır Zikir Programları'),
                        for (final m in _matches) _IntentTile(intent: m, highlight: true),
                      ] else if (_ai == null)
                        const MessageView(
                          icon: Icons.search_off,
                          title: 'Eşleşen hazır program bulunamadı',
                          message: 'Aşağıdaki başlıklardan birini seçebilir veya yapay zekâyı ayarlayarak '
                              'kendi niyetine özel öneri alabilirsin.',
                        ),
                    ],
                    if (user.activeCounters.isNotEmpty) ...[
                      const OrnamentDivider(label: 'Yarım Kalan Zikirler'),
                      for (final e in user.activeCounters.entries)
                        Builder(builder: (context) {
                          final z = _zikirs.where((z) => z.id == e.key).firstOrNull;
                          if (z == null) return const SizedBox.shrink();
                          return Card(
                            margin: const EdgeInsets.only(bottom: 8),
                            child: ListTile(
                              leading: const Icon(Icons.play_circle_outline),
                              title: Text(z.name),
                              subtitle: Text('${e.value} / ${z.count} — kaldığın yerden devam et'),
                              onTap: () => Navigator.of(context).push(ZikirmatikScreen.route(ZikirTarget.fromZikir(z))),
                            ),
                          );
                        }),
                    ],
                    const OrnamentDivider(label: 'Niyete Göre Zikirler'),
                  ],
                ),
              ),
            ),
          ),
          SliverPadding(
            padding: const EdgeInsets.symmetric(horizontal: 14),
            sliver: SliverGrid.builder(
              gridDelegate: SliverGridDelegateWithMaxCrossAxisExtent(
                maxCrossAxisExtent: 220,
                // İsim iki satıra, açıklama iki satıra sığacak yükseklik
                // (yazı boyutu ayarı büyüdükçe kart da büyür).
                mainAxisExtent: 142 * MediaQuery.textScalerOf(context).scale(14) / 14,
                crossAxisSpacing: 10,
                mainAxisSpacing: 10,
              ),
              itemCount: _intents.length,
              itemBuilder: (context, i) => _IntentGridCard(intent: _intents[i]),
            ),
          ),
          SliverToBoxAdapter(
            child: ReadableWidth(
              child: Padding(
                padding: const EdgeInsets.fromLTRB(14, 8, 14, 24),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const OrnamentDivider(label: 'Tüm Zikirler'),
                    for (final z in _zikirs)
                      Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          title: Text(z.name, style: const TextStyle(fontWeight: FontWeight.w600)),
                          subtitle: Text(z.okunus, maxLines: 1, overflow: TextOverflow.ellipsis),
                          trailing: InfoPill('${z.count}'),
                          onTap: () => _showZikir(context, z),
                        ),
                      ),
                  ],
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }

  void _showZikir(BuildContext context, Zikir z) {
    showModalBottomSheet<void>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder: (ctx) => DraggableScrollableSheet(
        expand: false,
        initialChildSize: 0.7,
        maxChildSize: 0.95,
        builder: (ctx, controller) => ListView(
          controller: controller,
          padding: const EdgeInsets.fromLTRB(20, 0, 20, 24),
          children: [ZikirDetail(zikir: z)],
        ),
      ),
    );
  }
}

/// Bir zikrin ayrıntısı ve zikirmatiğe geçiş düğmesi.
class ZikirDetail extends StatelessWidget {
  const ZikirDetail({super.key, required this.zikir, this.count});

  final Zikir zikir;
  final int? count;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    final n = count ?? zikir.count;
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Text(zikir.name, style: context.tt.titleLarge?.copyWith(color: cs.primary)),
        const SizedBox(height: 8),
        if (zikir.arabic.isNotEmpty) ArabicText(zikir.arabic, family: 'Amiri', textAlign: TextAlign.center),
        Text(zikir.okunus, textAlign: TextAlign.center, style: TextStyle(fontStyle: FontStyle.italic, color: cs.primary, fontSize: 16)),
        const SizedBox(height: 6),
        Text(zikir.meaning, textAlign: TextAlign.center, style: const TextStyle(height: 1.5)),
        const SizedBox(height: 12),
        Wrap(
          alignment: WrapAlignment.center,
          spacing: 8,
          children: [InfoPill('$n kez', icon: Icons.repeat)],
        ),
        if (zikir.virtue != null) ...[
          const SizedBox(height: 12),
          Text('Fazileti', style: TextStyle(fontWeight: FontWeight.w700, color: context.kc.gold)),
          Text(zikir.virtue!, style: const TextStyle(height: 1.5)),
        ],
        if (zikir.note != null) ...[
          const SizedBox(height: 8),
          Text(zikir.note!, style: TextStyle(fontStyle: FontStyle.italic, color: cs.onSurface.withValues(alpha: 0.7))),
        ],
        const SizedBox(height: 8),
        Text('Kaynak: ${zikir.source}', style: TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.6))),
        const SizedBox(height: 16),
        FilledButton.icon(
          onPressed: () {
            Navigator.of(context).push(ZikirmatikScreen.route(ZikirTarget.fromZikir(zikir, count: n)));
          },
          icon: const Icon(Icons.touch_app),
          label: Text('Zikirmatik ile $n kez çek'),
        ),
      ],
    );
  }
}

class _IntentGridCard extends StatelessWidget {
  const _IntentGridCard({required this.intent});
  final ZikirIntent intent;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return Card(
      child: InkWell(
        borderRadius: BorderRadius.circular(18),
        onTap: () => Navigator.of(context).push(ZikirIntentScreen.route(intent)),
        child: Padding(
          padding: const EdgeInsets.all(12),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Icon(iconFor(intent.icon), color: context.kc.gold),
              const SizedBox(height: 6),
              Text(
                intent.name,
                maxLines: 2,
                overflow: TextOverflow.ellipsis,
                style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary, height: 1.25),
              ),
              const SizedBox(height: 2),
              Expanded(
                child: Text(
                  intent.description,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.65)),
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _IntentTile extends StatelessWidget {
  const _IntentTile({required this.intent, this.highlight = false});
  final ZikirIntent intent;
  final bool highlight;

  @override
  Widget build(BuildContext context) => Card(
        margin: const EdgeInsets.only(bottom: 8),
        child: ListTile(
          leading: Icon(iconFor(intent.icon), color: context.kc.gold),
          title: Text(intent.name, style: const TextStyle(fontWeight: FontWeight.w700)),
          subtitle: Text(intent.description),
          trailing: const Icon(Icons.chevron_right),
          onTap: () => Navigator.of(context).push(ZikirIntentScreen.route(intent)),
        ),
      );
}

/// Yapay zekânın (Claude Opus 5.5) niyete özel zikir önerisi.
class _AiZikirResult extends StatelessWidget {
  const _AiZikirResult({required this.future, required this.zikirs});

  final Future<Map<String, dynamic>> future;
  final List<Zikir> zikirs;

  @override
  Widget build(BuildContext context) {
    final cs = context.cs;
    return FutureBuilder<Map<String, dynamic>>(
      future: future,
      builder: (context, snap) {
        if (snap.connectionState != ConnectionState.done) {
          return const Card(
            child: Padding(
              padding: EdgeInsets.all(8),
              child: LoadingView(message: 'Niyetine uygun zikirler hazırlanıyor…'),
            ),
          );
        }
        if (snap.hasError) {
          return Card(
            child: Padding(
              padding: const EdgeInsets.all(14),
              child: Text(
                'Yapay zekâ önerisi alınamadı: ${snap.error is AiException ? (snap.error as AiException).message : snap.error}\n'
                'Aşağıdaki hazır programları kullanabilirsin.',
              ),
            ),
          );
        }
        final r = snap.data!;
        final items = ((r['zikirler'] as List?) ?? const []).cast<Map<String, dynamic>>();
        final ayahs = ((r['ayetler'] as List?) ?? const []).cast<Map<String, dynamic>>();
        final steps = [
          for (var i = 0; i < items.length; i++)
            ZikirTarget.custom(
              id: 'ai:${foldTr(items[i]['okunus'] as String? ?? 'zikir$i').replaceAll(' ', '_')}',
              title: items[i]['ad'] as String? ?? 'Zikir',
              arabic: items[i]['arapca'] as String? ?? '',
              okunus: items[i]['okunus'] as String? ?? '',
              meaning: items[i]['anlam'] as String? ?? '',
              count: ((items[i]['adet'] as num?) ?? 33).toInt().clamp(1, 100000),
              source: items[i]['kaynak'] as String?,
            ),
        ];
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    Row(
                      children: [
                        Icon(Icons.auto_awesome, color: context.kc.gold),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(
                            r['niyet'] as String? ?? 'Önerilen zikirler',
                            style: context.tt.titleLarge?.copyWith(color: cs.primary),
                          ),
                        ),
                      ],
                    ),
                    const SizedBox(height: 8),
                    Text(r['aciklama'] as String? ?? '', style: const TextStyle(height: 1.5)),
                    const SizedBox(height: 12),
                    for (final s in steps) ...[
                      Container(
                        margin: const EdgeInsets.only(bottom: 10),
                        padding: const EdgeInsets.all(12),
                        decoration: BoxDecoration(
                          border: Border.all(color: context.kc.cardBorder),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            Row(
                              children: [
                                Expanded(child: Text(s.title, style: const TextStyle(fontWeight: FontWeight.w700))),
                                InfoPill('${s.count} kez', icon: Icons.repeat),
                              ],
                            ),
                            if (s.arabic.isNotEmpty) ArabicText(s.arabic, family: 'Amiri', scale: 0.8),
                            Text(s.okunus, style: TextStyle(fontStyle: FontStyle.italic, color: cs.primary)),
                            Text(s.meaning, style: const TextStyle(fontSize: 14, height: 1.45)),
                            if ((s.source ?? '').isNotEmpty)
                              Text('Kaynak: ${s.source}', style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.6))),
                            Align(
                              alignment: Alignment.centerRight,
                              child: TextButton.icon(
                                onPressed: () => Navigator.of(context).push(ZikirmatikScreen.route(s)),
                                icon: const Icon(Icons.touch_app, size: 18),
                                label: const Text('Zikirmatik'),
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                    if (steps.length > 1)
                      FilledButton.icon(
                        onPressed: () => Navigator.of(context).push(
                          ZikirmatikScreen.sequence(r['niyet'] as String? ?? 'Zikir programı', steps),
                        ),
                        icon: const Icon(Icons.playlist_play),
                        label: const Text('Hepsini sırayla çek'),
                      ),
                    if ((r['tavsiye'] as String? ?? '').isNotEmpty) ...[
                      const SizedBox(height: 12),
                      Text(r['tavsiye'] as String, style: TextStyle(fontStyle: FontStyle.italic, color: cs.onSurface.withValues(alpha: 0.8))),
                    ],
                    const SizedBox(height: 8),
                    Text(
                      'Yapay zekâ önerisidir; sayılar hadiste belirtilmemişse geleneksel tavsiye niteliğindedir.',
                      style: TextStyle(fontSize: 11.5, color: cs.onSurface.withValues(alpha: 0.55)),
                    ),
                  ],
                ),
              ),
            ),
            for (final a in ayahs)
              Padding(
                padding: const EdgeInsets.only(top: 8),
                child: AyahRefCard(
                  reference: '${a['sure']}:${a['ayet_bas']}${(a['ayet_son'] ?? a['ayet_bas']) != a['ayet_bas'] ? '-${a['ayet_son']}' : ''}',
                  note: a['neden'] as String?,
                  compact: true,
                ),
              ),
          ],
        );
      },
    );
  }
}

/// Zikir geçmişi ve toplamlar.
class ZikirHistoryScreen extends StatelessWidget {
  const ZikirHistoryScreen({super.key});

  static Route<void> route() => MaterialPageRoute(builder: (_) => const ZikirHistoryScreen());

  @override
  Widget build(BuildContext context) {
    final user = context.watch<UserData>();
    final sessions = user.zikirSessions;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Zikir Geçmişim'),
        actions: [
          if (sessions.isNotEmpty)
            IconButton(
              tooltip: 'Geçmişi temizle',
              icon: const Icon(Icons.delete_sweep_outlined),
              onPressed: () async {
                final ok = await showDialog<bool>(
                  context: context,
                  builder: (ctx) => AlertDialog(
                    title: const Text('Geçmişi temizle'),
                    content: const Text('Tüm zikir kayıtları silinsin mi?'),
                    actions: [
                      TextButton(onPressed: () => Navigator.pop(ctx, false), child: const Text('Vazgeç')),
                      FilledButton(onPressed: () => Navigator.pop(ctx, true), child: const Text('Sil')),
                    ],
                  ),
                );
                if (ok == true) user.clearZikirHistory();
              },
            ),
        ],
      ),
      body: sessions.isEmpty
          ? const MessageView(icon: Icons.radio_button_checked, title: 'Henüz kayıtlı zikir yok')
          : ReadableWidth(
              child: ListView(
                padding: const EdgeInsets.all(14),
                children: [
                  Card(
                    child: Padding(
                      padding: const EdgeInsets.all(18),
                      child: Column(
                        children: [
                          Text('${user.zikirGrandTotal}', style: const TextStyle(fontSize: 40, fontWeight: FontWeight.w800)),
                          const Text('toplam zikir'),
                        ],
                      ),
                    ),
                  ),
                  const SizedBox(height: 8),
                  for (final s in sessions)
                    ListTile(
                      leading: Icon(s.count >= s.target ? Icons.check_circle : Icons.timelapse, color: context.kc.gold),
                      title: Text(s.title),
                      subtitle: Text('${formatTrDate(s.date, weekday: false)} ${formatHm(s.date)}'),
                      trailing: Text('${s.count}/${s.target}', style: const TextStyle(fontWeight: FontWeight.w700)),
                    ),
                ],
              ),
            ),
    );
  }
}
