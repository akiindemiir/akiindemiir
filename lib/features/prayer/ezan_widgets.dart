import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:material_ui/material_ui.dart';
import 'package:provider/provider.dart';

import '../../core/app_themes.dart';
import '../../core/settings.dart';
import '../../core/turkish.dart';
import '../../services/ezan_service.dart';
import '../../widgets/common.dart';
import '../../widgets/ornaments.dart';
import '../ilmihal/namaz_guide_screen.dart';

/// Ezan ayarları: aç/kapat, vakit seçimi, ses türü, deneme.
class EzanSettingsCard extends StatelessWidget {
  const EzanSettingsCard({super.key});

  @override
  Widget build(BuildContext context) {
    final s = context.watch<AppSettings>();
    final ezan = context.watch<EzanService>();
    final cs = context.cs;
    final mobile = EzanService.usesNotifications;
    final muted = TextStyle(fontSize: 12.5, color: cs.onSurface.withValues(alpha: 0.65), height: 1.4);
    final next = ezan.next;

    return SectionCard(
      title: 'Ezan',
      icon: Icons.campaign_outlined,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SwitchListTile(
            contentPadding: EdgeInsets.zero,
            title: const Text('Vakit girince ezan oku'),
            subtitle: Text(mobile
                ? 'Uygulama kapalıyken de bildirimle ezan okunur.'
                : 'Bu ${kIsWeb ? 'sayfa' : 'uygulama'} açık kaldığı sürece vakit girince ezan çalar.'),
            value: s.ezanEnabled,
            onChanged: (v) async {
              if (!v) {
                s.ezanEnabled = false;
                return;
              }
              final ok = await ezan.enable();
              if (!ok && context.mounted) {
                ScaffoldMessenger.of(context).showSnackBar(const SnackBar(
                  content: Text('Bildirim izni verilmedi. Telefon ayarlarından The Kur\'an için bildirimlere izin verin.'),
                ));
              }
            },
          ),
          if (s.ezanEnabled) ...[
            const SizedBox(height: 4),
            Wrap(
              spacing: 8,
              runSpacing: 6,
              children: [
                for (final id in AppSettings.ezanVakitIds)
                  FilterChip(
                    label: Text(EzanService.vakitName(id)),
                    selected: s.ezanVakitler.contains(id),
                    onSelected: (on) {
                      final set = {...s.ezanVakitler};
                      on ? set.add(id) : set.remove(id);
                      s.ezanVakitler = set;
                    },
                  ),
              ],
            ),
            if (mobile) ...[
              const SizedBox(height: 10),
              SegmentedButton<bool>(
                segments: const [
                  ButtonSegment(value: true, icon: Icon(Icons.record_voice_over_outlined), label: Text('Ezan sesi')),
                  ButtonSegment(value: false, icon: Icon(Icons.notifications_none), label: Text('Kısa bildirim')),
                ],
                selected: {s.ezanFullSound},
                onSelectionChanged: (v) => s.ezanFullSound = v.first,
              ),
            ],
            const SizedBox(height: 10),
            if (s.cityId == null)
              Text('Ezan vakitleri için önce şehrinizi seçin.', style: TextStyle(color: cs.error))
            else if (next != null)
              Text(
                'Sıradaki ezan: ${next.name} · ${formatHm(next.wall)}'
                '${mobile && ezan.scheduledCount > 0 ? '  (${ezan.scheduledCount} ezan kuruldu)' : ''}',
                style: const TextStyle(fontWeight: FontWeight.w600),
              ),
            if (ezan.error != null) ...[
              const SizedBox(height: 6),
              Text(ezan.error!, style: TextStyle(color: cs.error)),
            ],
            if (ezan.exactAllowed == false) ...[
              const SizedBox(height: 8),
              Card(
                margin: EdgeInsets.zero,
                color: cs.secondaryContainer,
                child: ListTile(
                  leading: const Icon(Icons.alarm),
                  title: const Text('Ezanın tam vaktinde okunması için izin verin'),
                  subtitle: const Text('Ayarlarda “Alarmlar ve hatırlatıcılar” iznini açın; aksi hâlde ezan '
                      'birkaç dakika gecikebilir.'),
                  trailing: TextButton(onPressed: ezan.requestExactAlarms, child: const Text('İzin ver')),
                ),
              ),
            ],
          ],
          const SizedBox(height: 8),
          Row(
            children: [
              OutlinedButton.icon(
                icon: Icon(ezan.isPlaying ? Icons.stop : Icons.play_arrow),
                label: Text(ezan.isPlaying ? 'Durdur' : 'Ezanı dinle'),
                onPressed: () => ezan.isPlaying ? ezan.stop() : ezan.playNow(),
              ),
              const SizedBox(width: 8),
              TextButton(
                onPressed: () => Navigator.of(context).push(EzanDuaScreen.route()),
                child: const Text('Ezan ve ezan duası'),
              ),
            ],
          ),
          const SizedBox(height: 6),
          Text(
            [
              'Sabah ezanı, sabah namazı vaktinin girdiği imsak vaktinde okunur; kayıttaki ezan öteki vakitlerin '
                  'ezanıdır, sabah ezanına özgü “es-salâtü hayrun mine’n-nevm” cümlesini içermez.',
              if (EzanService.isIOS) 'iOS bildirim sesini 30 saniyeyle sınırladığından bildirimde ezanın ilk kısmı okunur.',
              if (mobile) 'Ezanlar önümüzdeki günler için kurulur; uygulamayı haftada bir açmanız yeterlidir.',
              'Ses kaydı: “Beautiful adhan”, Adam-synagda, Wikimedia Commons (CC0).',
            ].join(' '),
            style: muted,
          ),
        ],
      ),
    );
  }
}

/// Uygulama içinde ezan çalarken veya çalınamadığında gösterilen çubuk.
class EzanBar extends StatelessWidget {
  const EzanBar({super.key});

  @override
  Widget build(BuildContext context) {
    final ezan = context.watch<EzanService>();
    final kc = context.kc;
    final pending = ezan.pendingName;
    if (!ezan.isPlaying && pending == null) return const SizedBox.shrink();
    final title = ezan.isPlaying
        ? (ezan.isTestPlaying ? 'Ezan okunuyor' : '${ezan.playingName} ezanı okunuyor')
        : '$pending vakti girdi';
    return Material(
      color: Colors.transparent,
      child: OrnamentBackground(
        padding: const EdgeInsets.fromLTRB(14, 6, 6, 6),
        child: SafeArea(
          top: false,
          bottom: false,
          child: Row(
            children: [
              Icon(Icons.mosque_outlined, color: kc.gold),
              const SizedBox(width: 10),
              Expanded(
                child: Text(title,
                    style: TextStyle(color: kc.onHeader, fontWeight: FontWeight.w700), overflow: TextOverflow.ellipsis),
              ),
              TextButton(
                onPressed: () => Navigator.of(context).push(EzanDuaScreen.route()),
                child: Text('Ezan duası', style: TextStyle(color: kc.gold)),
              ),
              if (ezan.isPlaying)
                IconButton(
                  tooltip: 'Durdur',
                  icon: Icon(Icons.stop_circle_outlined, color: kc.onHeader),
                  onPressed: ezan.stop,
                )
              else ...[
                IconButton(
                  tooltip: 'Ezanı dinle',
                  icon: Icon(Icons.play_circle_outline, color: kc.onHeader),
                  onPressed: () => ezan.playNow(pending),
                ),
                IconButton(
                  tooltip: 'Kapat',
                  icon: Icon(Icons.close, color: kc.onHeader),
                  onPressed: ezan.dismissPending,
                ),
              ],
            ],
          ),
        ),
      ),
    );
  }
}

/// Ezan metni ve ezan duası (bildirime dokunulunca açılır).
class EzanDuaScreen extends StatelessWidget {
  const EzanDuaScreen({super.key, this.vakit});
  final String? vakit;

  static Route<void> route({String? vakit}) => MaterialPageRoute(builder: (_) => EzanDuaScreen(vakit: vakit));

  @override
  Widget build(BuildContext context) {
    final ezan = context.watch<EzanService>();
    final cs = context.cs;
    final name = vakit == null ? null : EzanService.vakitName(vakit!, friday: DateTime.now().weekday == DateTime.friday);
    return Scaffold(
      appBar: AppBar(
        title: Text(name == null ? 'Ezan ve Ezan Duası' : '$name Ezanı'),
        flexibleSpace: const OrnamentBackground(child: SizedBox.expand()),
      ),
      body: ReadableWidth(
        child: ListView(
          padding: const EdgeInsets.fromLTRB(14, 14, 14, 32),
          children: [
            Center(
              child: FilledButton.tonalIcon(
                icon: Icon(ezan.isPlaying ? Icons.stop : Icons.play_arrow),
                label: Text(ezan.isPlaying ? 'Durdur' : 'Ezanı dinle'),
                onPressed: () => ezan.isPlaying ? ezan.stop() : ezan.playNow(),
              ),
            ),
            const SizedBox(height: 12),
            Text(
              'Ezanı işiten kimse müezzinin söylediklerini tekrarlar; “Hayye ale’s-salâh” ve “Hayye ale’l-felâh” '
              'denildiğinde “Lâ havle ve lâ kuvvete illâ billâh” der. Ezan bitince salavât getirilip ezan duası okunur.',
              style: TextStyle(height: 1.5, color: cs.onSurface.withValues(alpha: 0.8)),
            ),
            const SizedBox(height: 8),
            const DuaById(id: 'ezan_duasi'),
            const DuaById(id: 'ezan', expanded: false),
          ],
        ),
      ),
    );
  }
}
