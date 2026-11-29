import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../data/content_models.dart';
import '../../data/content_repository.dart';
import '../../data/models.dart';
import '../../data/quran_repository.dart';
import '../../services/ai_service.dart';
import '../../widgets/common.dart';
import '../../widgets/dua_card.dart';
import '../../widgets/ornaments.dart';
import '../zikir/zikirmatik_screen.dart';

IconData feelingIcon(String key) => switch (key) {
      'sikinti' => Icons.cloud_outlined,
      'uzgun' => Icons.sentiment_dissatisfied_outlined,
      'kaygi' => Icons.psychology_alt_outlined,
      'korku' => Icons.warning_amber_rounded,
      'yalniz' => Icons.person_outline,
      'ofke' => Icons.whatshot_outlined,
      'tovbe' => Icons.water_drop_outlined,
      'umutsuz' => Icons.sentiment_very_dissatisfied_outlined,
      'sifa' => Icons.healing_outlined,
      'yas' => Icons.local_florist_outlined,
      'borc' => Icons.account_balance_wallet_outlined,
      'adalet' => Icons.balance_outlined,
      'istihare' => Icons.explore_outlined,
      'yorgun' => Icons.battery_alert_outlined,
      'kiskanc' => Icons.visibility_outlined,
      'mutlu' => Icons.sentiment_very_satisfied_outlined,
      'sukur' => Icons.volunteer_activism_outlined,
      'huzur' => Icons.self_improvement,
      'umutlu' => Icons.wb_sunny_outlined,
      'sevgi' => Icons.favorite_outline,
      'basari' => Icons.emoji_events_outlined,
      'ozlem' => Icons.home_outlined,
      'tefekkur' => Icons.nights_stay_outlined,
      _ => Icons.favorite_border,
    };

/// "Hâlim" sekmesi: Sıkıntını, üzüntünü ya da sevincini anlat; hâline uygun
/// ayetleri, duayı ve zikri bul.
class FeelingsScreen extends StatefulWidget {
  const FeelingsScreen({super.key});

  @override
  State<FeelingsScreen> createState() => _FeelingsScreenState();
}

class _FeelingsScreenState extends State<FeelingsScreen> {
  final _controller = TextEditingController();
  late Future<List<Feeling>> _feelings;

  @override
  void initState() {
    super.initState();
    _feelings = context.read<ContentRepository>().feelings();
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    final text = _controller.text.trim();
    if (text.length < 3) return;
    FocusScope.of(context).unfocus();
    final feelings = await _feelings;
    if (!mounted) return;
    final matches = ContentRepository.rankByKeywords(text, feelings, (f) => [...f.keywords, f.name]);
    final ai = context.read<AiService>();
    if (ai.isConfigured) {
      Navigator.of(context).push(MaterialPageRoute(
        builder: (_) => _AiFeelingScreen(text: text, future: ai.feelingVerses(text), related: matches),
      ));
    } else if (matches.isNotEmpty) {
      Navigator.of(context).push(FeelingDetailScreen.route(matches.first, related: matches.skip(1).toList()));
    } else {
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
        content: Text('Hâline uygun başlık bulunamadı. Aşağıdaki hâllerden birini seçebilir veya '
            'yapay zekâyı ayarlayarak kendi cümlelerinle arama yapabilirsin.'),
      ));
    }
  }

  @override
  Widget build(BuildContext context) {
    final ai = context.watch<AppSettings>().aiConfigured;
    return Scaffold(
      body: CustomScrollView(
        slivers: [
          SliverAppBar(
            pinned: true,
            title: const Text('Hâlim'),
            flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
          ),
          SliverToBoxAdapter(
            child: ReadableWidth(
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: FutureBuilder<List<Feeling>>(
                  future: _feelings,
                  builder: (context, snap) {
                    final all = snap.data ?? const <Feeling>[];
                    return Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        OrnateHeader(
                          title: 'Hâlini anlat',
                          subtitle: 'Sıkıntını, üzüntünü, korkunu ya da sevincini, şükrünü yaz. Kur\'an\'dan hâline '
                              'uygun ayetleri, Peygamber Efendimizin dualarını ve zikirleri bulalım.',
                          arabic: 'إِنَّ مَعَ الْعُسْرِ يُسْرًا',
                          bottom: TextField(
                            controller: _controller,
                            minLines: 2,
                            maxLines: 6,
                            maxLength: 1500,
                            onSubmitted: (_) => _submit(),
                            decoration: InputDecoration(
                              fillColor: context.cs.surface,
                              hintText: 'Örn: Bugün işimi kaybettim, gelecek için çok endişeliyim…\n'
                                  'veya: Çocuğum dünyaya geldi, çok mutluyum!',
                              suffixIcon: IconButton(icon: const Icon(Icons.send), onPressed: _submit),
                            ),
                          ),
                        ),
                        if (!ai)
                          Padding(
                            padding: const EdgeInsets.only(top: 8),
                            child: Text(
                              'Yapay zekâ ayarlanmadığı için yazdıkların anahtar kelimelerle eşleştirilir. '
                              'Claude Opus 5.5 ile hâline özel ayet bulmak için Ayarlar > Yapay Zekâ bölümünü kullan.',
                              style: TextStyle(fontSize: 12.5, color: context.cs.onSurface.withValues(alpha: 0.65)),
                            ),
                          ),
                        const OrnamentDivider(label: 'Zor zamanlarda'),
                        _FeelingWrap(items: all.where((f) => !f.positive).toList()),
                        const OrnamentDivider(label: 'Güzel anlarda'),
                        _FeelingWrap(items: all.where((f) => f.positive).toList()),
                        const SizedBox(height: 16),
                        Text(
                          'Zor bir dönemden geçiyorsan yalnız değilsin. Kendine zarar verme düşüncesi varsa lütfen hemen '
                          'bir yakınına haber ver ve 112 Acil Çağrı Merkezi\'ni ara.',
                          textAlign: TextAlign.center,
                          style: TextStyle(fontSize: 12.5, color: context.cs.onSurface.withValues(alpha: 0.65)),
                        ),
                      ],
                    );
                  },
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _FeelingWrap extends StatelessWidget {
  const _FeelingWrap({required this.items});
  final List<Feeling> items;

  @override
  Widget build(BuildContext context) => Wrap(
        spacing: 8,
        runSpacing: 8,
        children: [
          for (final f in items)
            ActionChip(
              avatar: Icon(feelingIcon(f.emoji), size: 18, color: f.positive ? context.kc.gold : context.cs.primary),
              label: Text(f.name),
              onPressed: () => Navigator.of(context).push(FeelingDetailScreen.route(f)),
            ),
        ],
      );
}

/// Seçilen hâl için teselli, ayetler, dua, zikir ve öneriler.
class FeelingDetailScreen extends StatelessWidget {
  const FeelingDetailScreen({super.key, required this.feeling, this.related = const []});

  final Feeling feeling;
  final List<Feeling> related;

  static Route<void> route(Feeling f, {List<Feeling> related = const []}) =>
      MaterialPageRoute(builder: (_) => FeelingDetailScreen(feeling: f, related: related));

  @override
  Widget build(BuildContext context) {
    final f = feeling;
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(title: Text(f.name), flexibleSpace: const OrnamentBackground(child: SizedBox.expand())),
      body: ReadableWidth(
        child: ListView(
          padding: const EdgeInsets.all(14),
          children: [
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(feelingIcon(f.emoji), color: context.kc.gold, size: 30),
                    const SizedBox(width: 12),
                    Expanded(child: Text(f.comfort, style: const TextStyle(fontSize: 16, height: 1.6))),
                  ],
                ),
              ),
            ),
            const OrnamentDivider(label: 'Sana Ayetler'),
            for (final a in f.ayahs)
              Padding(padding: const EdgeInsets.only(bottom: 10), child: AyahRefCard(reference: a.ref, note: a.note)),
            if (f.dua != null) ...[
              const OrnamentDivider(label: 'Dua'),
              DuaCard(dua: f.dua!),
            ],
            if (f.zikirId != null) _ZikirButton(zikirId: f.zikirId!),
            if (f.advice.isNotEmpty) ...[
              const OrnamentDivider(label: 'Öneriler'),
              for (final a in f.advice)
                Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: Row(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Padding(
                        padding: const EdgeInsets.only(top: 3, right: 8),
                        child: Icon(Icons.check_circle_outline, size: 18, color: context.kc.gold),
                      ),
                      Expanded(child: Text(a, style: const TextStyle(height: 1.5))),
                    ],
                  ),
                ),
            ],
            if (related.isNotEmpty) ...[
              const OrnamentDivider(label: 'Benzer Hâller'),
              Wrap(
                spacing: 8,
                children: [
                  for (final r in related)
                    ActionChip(
                      avatar: Icon(feelingIcon(r.emoji), size: 18),
                      label: Text(r.name),
                      onPressed: () => Navigator.of(context).pushReplacement(FeelingDetailScreen.route(r)),
                    ),
                ],
              ),
            ],
            const SizedBox(height: 12),
            Text(
              'Ayet metinleri ve mealleri uygulamadaki mushaftan gösterilir.',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.55)),
            ),
          ],
        ),
      ),
    );
  }
}

class _ZikirButton extends StatelessWidget {
  const _ZikirButton({required this.zikirId});
  final String zikirId;

  @override
  Widget build(BuildContext context) {
    return FutureBuilder<Zikir?>(
      future: context.read<ContentRepository>().zikirById(zikirId),
      builder: (context, snap) {
        final z = snap.data;
        if (z == null) return const SizedBox.shrink();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            const OrnamentDivider(label: 'Zikir'),
            Card(
              child: ListTile(
                leading: Icon(Icons.radio_button_checked, color: context.kc.gold),
                title: Text(z.name, style: const TextStyle(fontWeight: FontWeight.w700)),
                subtitle: Text('${z.okunus}\n${z.meaning}'),
                isThreeLine: true,
                trailing: FilledButton(
                  onPressed: () => Navigator.of(context).push(ZikirmatikScreen.route(ZikirTarget.fromZikir(z))),
                  child: Text('${z.count}×'),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}

/// Claude Opus 5.5'in kullanıcının kendi cümlelerinden bulduğu ayetler.
class _AiFeelingScreen extends StatelessWidget {
  const _AiFeelingScreen({required this.text, required this.future, required this.related});

  final String text;
  final Future<Map<String, dynamic>> future;
  final List<Feeling> related;

  @override
  Widget build(BuildContext context) {
    final quran = context.read<QuranRepository>();
    final cs = context.cs;
    return Scaffold(
      appBar: AppBar(title: const Text('Hâline Uygun Ayetler')),
      body: FutureBuilder<Map<String, dynamic>>(
        future: future,
        builder: (context, snap) {
          if (snap.connectionState != ConnectionState.done) {
            return const LoadingView(message: 'Hâline uygun ayetler aranıyor…');
          }
          if (snap.hasError) {
            final msg = snap.error is AiException ? (snap.error as AiException).message : '${snap.error}';
            return MessageView(
              icon: Icons.cloud_off,
              title: 'Yapay zekâya ulaşılamadı',
              message: msg,
              action: related.isEmpty
                  ? null
                  : FilledButton(
                      onPressed: () => Navigator.of(context).pushReplacement(FeelingDetailScreen.route(related.first)),
                      child: Text('"${related.first.name}" ayetlerini göster'),
                    ),
            );
          }
          final r = snap.data!;
          final ayahs = ((r['ayetler'] as List?) ?? const []).cast<Map<String, dynamic>>().where((a) {
            final s = (a['sure'] as num?)?.toInt() ?? 0;
            final b = (a['ayet_bas'] as num?)?.toInt() ?? 0;
            return quran.isValid(AyahRef(s, b));
          }).toList();
          final dua = r['dua'] as Map<String, dynamic>?;
          final zikir = r['zikir'] as Map<String, dynamic>?;
          final advice = ((r['oneriler'] as List?) ?? const []).cast<String>();
          final warning = (r['uyari'] as String? ?? '').trim();
          return ReadableWidth(
            child: ListView(
              padding: const EdgeInsets.all(14),
              children: [
                if (warning.isNotEmpty)
                  Card(
                    color: cs.errorContainer,
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Icon(Icons.health_and_safety, color: cs.onErrorContainer),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Text(
                              '$warning\n\nAcil durumda 112\'yi arayın.',
                              style: TextStyle(color: cs.onErrorContainer, height: 1.5),
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                Card(
                  child: Padding(
                    padding: const EdgeInsets.all(16),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.stretch,
                      children: [
                        Text(r['ozet'] as String? ?? '',
                            style: TextStyle(fontWeight: FontWeight.w700, color: cs.primary, fontSize: 16, height: 1.5)),
                        const SizedBox(height: 8),
                        Text(r['teselli'] as String? ?? '', style: const TextStyle(fontSize: 16, height: 1.6)),
                      ],
                    ),
                  ),
                ),
                const OrnamentDivider(label: 'Sana Ayetler'),
                for (final a in ayahs)
                  Padding(
                    padding: const EdgeInsets.only(bottom: 10),
                    child: AyahRefCard(
                      reference: '${a['sure']}:${a['ayet_bas']}'
                          '${((a['ayet_son'] as num?)?.toInt() ?? 0) > ((a['ayet_bas'] as num?)?.toInt() ?? 0) ? '-${a['ayet_son']}' : ''}',
                      note: a['neden'] as String?,
                    ),
                  ),
                if (dua != null) ...[
                  const OrnamentDivider(label: 'Dua'),
                  DuaCard(
                    dua: DuaText(
                      id: 'ai-dua',
                      title: dua['baslik'] as String? ?? 'Dua',
                      okunus: dua['okunus'] as String?,
                      meal: dua['meal'] as String?,
                      source: dua['kaynak'] as String?,
                    ),
                  ),
                ],
                if (zikir != null) ...[
                  const OrnamentDivider(label: 'Zikir'),
                  Card(
                    child: ListTile(
                      leading: Icon(Icons.radio_button_checked, color: context.kc.gold),
                      title: Text(zikir['okunus'] as String? ?? ''),
                      subtitle: Text('${zikir['anlam'] ?? ''}\n${zikir['kaynak'] ?? ''}'),
                      isThreeLine: true,
                      trailing: FilledButton(
                        onPressed: () => Navigator.of(context).push(ZikirmatikScreen.route(ZikirTarget.custom(
                          id: 'ai-hal-zikir',
                          title: 'Zikir',
                          arabic: '',
                          okunus: zikir['okunus'] as String? ?? '',
                          meaning: zikir['anlam'] as String? ?? '',
                          count: ((zikir['adet'] as num?) ?? 33).toInt().clamp(1, 10000),
                          source: zikir['kaynak'] as String?,
                        ))),
                        child: Text('${zikir['adet'] ?? 33}×'),
                      ),
                    ),
                  ),
                ],
                if (advice.isNotEmpty) ...[
                  const OrnamentDivider(label: 'Öneriler'),
                  for (final a in advice)
                    Padding(
                      padding: const EdgeInsets.only(bottom: 8),
                      child: Row(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Padding(
                            padding: const EdgeInsets.only(top: 3, right: 8),
                            child: Icon(Icons.check_circle_outline, size: 18, color: context.kc.gold),
                          ),
                          Expanded(child: Text(a, style: const TextStyle(height: 1.5))),
                        ],
                      ),
                    ),
                ],
                if (related.isNotEmpty) ...[
                  const OrnamentDivider(label: 'Benzer Hâller'),
                  Wrap(
                    spacing: 8,
                    children: [
                      for (final f in related)
                        ActionChip(
                          avatar: Icon(feelingIcon(f.emoji), size: 18),
                          label: Text(f.name),
                          onPressed: () => Navigator.of(context).push(FeelingDetailScreen.route(f)),
                        ),
                    ],
                  ),
                ],
                const SizedBox(height: 12),
                Text(
                  'Ayetleri Claude Opus 5.5 seçti; metin ve mealler uygulamadaki mushaftan gösterilir. '
                  'Dua ve zikirlerin kaynaklarını kontrol etmenizi tavsiye ederiz.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 12, color: cs.onSurface.withValues(alpha: 0.55)),
                ),
              ],
            ),
          );
        },
      ),
    );
  }
}
